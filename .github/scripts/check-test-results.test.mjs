// Run with: node --test .github/scripts/check-test-results.test.mjs
//
// The reports are real: one tiny test file for each way a file can end, run by
// this repository's own Jest and Vitest. An upgrade that changes what a crash
// looks like fails here, before it can make a crash look like a pass.
import assert from "node:assert/strict";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, "check-test-results.mjs");

const ENDINGS = {
  ok: "it('fine', () => {});",
  mixed: `describe('group', () => {
    it('passes', () => { expect(1).toBe(1); });
    it('fails', () => { expect(1).toBe(2); });
    it.each([1, 2])('same name', (n) => { expect(n).toBe(1); });
    it.skip('is skipped', () => {});
    it.todo('is a todo');
    it('has a name\\n   on two lines', () => { expect(1).toBe(2); });
  });`,
  crash: "throw new Error('cannot load');",
  syntax: "it('one', () => {",
  empty: "",
  emptygroup: "describe('a', () => {});",
  allskipped: "describe.skip('a', () => { it('one', () => {}); });",
  only: `it.only('runs', () => {});
  it('is left out', () => { expect(1).toBe(2); });`,
  beforeall: `describe('a', () => {
    beforeAll(() => { throw new Error('no database'); });
    it('one', () => {});
  });`,
  afterall: `describe('a', () => {
    afterAll(() => { throw new Error('close failed'); });
    it('one', () => {});
  });`,
  failandhook: `describe('a', () => {
    afterAll(() => { throw new Error('close failed'); });
    it('one', () => { expect(1).toBe(2); });
  });`,
  unhandled: `it('one', async () => {
    setTimeout(() => Promise.reject(new Error('late rejection')), 5);
    await new Promise((done) => setTimeout(done, 30));
  });`,
  lateafterskip: `it('one', () => {});
  it.skip('two', () => {});
  afterAll(async () => {
    setTimeout(() => { throw new Error('closed twice'); }, 5);
    await new Promise((done) => setTimeout(done, 30));
  });`,
  shaky: `let tries = 0;
  it('needs another try', () => { tries += 1; expect(tries).toBe(2); });`,
  // Jest runs files in processes and Vitest in threads: each dies its own way.
  killed: "it('one', () => { process.kill(process.pid, 'SIGKILL'); });",
  memory: `it('one', () => {
    const kept = [];
    for (;;) kept.push(new Array(1e5).fill(Math.random()));
  });`,
};

const write = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const temporaryFolder = () =>
  realpathSync(mkdtempSync(path.join(tmpdir(), "check-results-")));

const lab = temporaryFolder();

/** Runs every ending but `without`, and returns the runner's report. */
async function capture({ workspace, extension, without, binary, args, env }) {
  const folder = path.join(lab, workspace);
  for (const [name, text] of Object.entries(ENDINGS)) {
    if (name === without) continue;
    write(path.join(folder, "src", `${name}.${extension}`), text);
  }
  const { resolve } = createRequire(
    path.join(here, "../..", workspace, "package.json"),
  );
  const output = path.join(folder, "report.json");
  const log = await new Promise((done) => {
    execFile(
      process.execPath,
      [resolve(binary), ...args(output)],
      { cwd: folder, env: { ...process.env, ...env } },
      // Both runners fail here, on purpose. What counts is their report.
      (_error, stdout, stderr) => done(stdout + stderr),
    );
  });
  assert.ok(existsSync(output), `No report from ${binary}:\n${log}`);
  return JSON.parse(readFileSync(output, "utf8"));
}

const [jest, vitest] = await Promise.all([
  capture({
    workspace: "backend",
    extension: "spec.ts",
    without: "memory",
    binary: "jest/bin/jest",
    args: (output) => [
      `--config=${JSON.stringify({ cacheDirectory: path.join(lab, "cache") })}`,
      "--rootDir=src",
      "--maxWorkers=2",
      "--json",
      `--outputFile=${output}`,
    ],
  }),
  capture({
    workspace: "frontend",
    extension: "test.ts",
    without: "killed",
    binary: "vitest/vitest.mjs",
    args: (output) => [
      "run",
      "--globals",
      "--retry=2",
      `--reporter=${path.join(here, "vitest-json-reporter.mjs")}`,
      `--outputFile.json=${output}`,
    ],
    env: { NODE_OPTIONS: "--max-old-space-size=200" },
  }),
]);
const captured = { jest, vitest };
rmSync(lab, { recursive: true, force: true });

/** The captured report, cut down to the named files. */
function report(runner, ...files) {
  // A worker that dies leaves an error that names no file.
  const named = (file = "memory") =>
    files.includes(path.basename(file).split(".")[0]);
  const { testResults, errorsOutsideTests, ...rest } = structuredClone(
    captured[runner],
  );
  return {
    ...rest,
    testResults: testResults.filter(({ name }) => named(name)),
    errorsOutsideTests: errorsOutsideTests?.filter(({ file }) => named(file)),
  };
}

/** Every line a list could hold for these results. */
const everyName = ({ testResults }) =>
  testResults.flatMap(({ name, assertionResults }) =>
    assertionResults.map(({ ancestorTitles, title }) =>
      [path.relative(lab, name), ...ancestorTitles.filter(Boolean), title].join(
        " › ",
      ),
    ),
  );

/** A throwaway repository with result files and lists of known failures. */
function run(t, { args, results = {}, known = {}, testFiles = [] }) {
  const root = temporaryFolder();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(results)) {
    const text =
      typeof content === "string" ? content : JSON.stringify(content);
    write(
      path.join(root, "results", name),
      text.replaceAll(`${lab}/`, `${root}/`),
    );
  }
  for (const suite of ["backend-unit", "backend-integration", "frontend"]) {
    write(
      path.join(root, ".github/known-failures", `${suite}.txt`),
      ["# A comment", "", ...(known[suite] ?? [])].join("\n") + "\n",
    );
  }
  for (const file of testFiles) write(path.join(root, file), "");
  if (args[0] === "report") {
    execFileSync("git", ["init", "--quiet"], { cwd: root });
    execFileSync("git", ["add", "."], { cwd: root });
  }

  const summary = path.join(root, "summary.md");
  write(summary, "");
  // The workflow keeps the results outside the repository and passes full paths.
  const full = args.map((arg) => arg.replace("--results=", `$&${root}/`));
  const ended = spawnSync(process.execPath, [script, ...full], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, GITHUB_STEP_SUMMARY: summary },
  });
  return {
    code: ended.status,
    out: ended.stdout + ended.stderr,
    summary: readFileSync(summary, "utf8"),
  };
}

/** Red on purpose: a verdict and its reason, not a crash of the checker. */
function assertRed({ code, out }, ...reasons) {
  assert.equal(code, 1, out);
  assert.match(out, /^RED/m);
  for (const reason of reasons) {
    assert.ok(
      reason instanceof RegExp ? reason.test(out) : out.includes(reason),
      out,
    );
  }
}

function assertGreen({ code, out }) {
  assert.equal(code, 0, out);
  assert.match(out, /^GREEN/m);
}

const jobArgs = (suite, outcome) => [
  "job",
  `--suite=${suite}`,
  "--results=results/one.json",
  `--outcome=${outcome}`,
];

/** One job of a suite: its report, and how the test command ended. */
function job(t, suite, content, { known = [], outcome } = {}) {
  const failed = content.testResults.some((file) => file.status === "failed");
  return run(t, {
    args: jobArgs(suite, outcome ?? (failed ? "failure" : "success")),
    results: { "one.json": content },
    known: { [suite]: known },
  });
}

const MIXED = [
  "backend/src/mixed.spec.ts › group › fails",
  "backend/src/mixed.spec.ts › group › same name",
  "backend/src/mixed.spec.ts › group › has a name on two lines",
  "backend/src/mixed.spec.ts › group › is skipped",
  "backend/src/mixed.spec.ts › group › is a todo",
];

test("a job passes when every test passes", (t) => {
  assertGreen(job(t, "backend-unit", report("jest", "ok")));
  assertGreen(job(t, "frontend", report("vitest", "ok")));
});

test("a job passes when every failure is on the list", (t) => {
  assertGreen(
    job(t, "backend-unit", report("jest", "ok", "mixed"), { known: MIXED }),
  );
});

test("a failure that is not on the list fails the job, with its name and message", (t) => {
  const ended = job(t, "backend-unit", report("jest", "ok", "mixed"), {
    known: MIXED.slice(1),
  });
  assertRed(ended, MIXED[0], "Expected: 2");
  assert.doesNotMatch(ended.out, /› same name/);
});

test("a failure on another suite's list does not count", (t) => {
  const ended = run(t, {
    args: jobArgs("backend-unit", "failure"),
    results: { "one.json": report("jest", "mixed") },
    known: { frontend: MIXED },
  });
  assertRed(ended, ...MIXED);
});

test("a test listed as failing only sometimes may fail", (t) => {
  const known = [`[sometimes] ${MIXED[0]}`, ...MIXED.slice(1)];
  assertGreen(job(t, "backend-unit", report("jest", "mixed"), { known }));
});

test("two failing tests with one name need two lines on the list", (t) => {
  const both = report("jest", "mixed");
  for (const result of both.testResults[0].assertionResults) {
    if (result.title === "same name") result.status = "failed";
  }
  assertRed(job(t, "backend-unit", both, { known: MIXED }), MIXED[1]);
  assertGreen(job(t, "backend-unit", both, { known: [...MIXED, MIXED[1]] }));
});

for (const [suite, runner, endings] of [
  [
    "backend-unit",
    "jest",
    {
      crash: "cannot load",
      syntax: "syntax.spec.ts",
      empty: "must contain at least one test",
      emptygroup: "must contain at least one test",
      afterall: "close failed",
      failandhook: "close failed",
      lateafterskip: "closed twice",
      killed: "SIGKILL",
    },
  ],
  [
    "frontend",
    "vitest",
    {
      crash: "cannot load",
      syntax: "syntax.test.ts",
      empty: "No test suite found",
      emptygroup: "No test found",
      beforeall: "no database",
      afterall: "close failed",
      failandhook: "close failed",
      unhandled: "late rejection",
      lateafterskip: "closed twice",
      memory: "out of memory",
    },
  ],
]) {
  for (const [ending, reason] of Object.entries(endings)) {
    test(`${runner}: a file that ends like «${ending}» fails the job, whatever the list says`, (t) => {
      const content = report(runner, "ok", ending);
      const ended = job(t, suite, content, { known: everyName(content) });
      assertRed(ended, `src/${ending}.`, reason);
    });
  }
}

for (const [suite, runner] of [
  ["backend-unit", "jest"],
  ["frontend", "vitest"],
]) {
  test(`${runner}: a skipped test needs a line on the list, like a failure`, (t) => {
    const content = report(runner, "ok", "allskipped");
    const [name] = everyName(report(runner, "allskipped"));
    assertRed(job(t, suite, content), `Newly skipped: ${name}`);
    assertGreen(job(t, suite, content, { known: [name] }));
  });
}

test("a broken file is one problem, also when its tests never ran", (t) => {
  const ended = job(t, "frontend", report("vitest", "ok", "beforeall"));
  assertRed(ended, "RED: 1 problem,", "no database");
});

test("a forgotten `.only` fails the job, with the names of the tests it leaves out", (t) => {
  const ended = job(t, "backend-unit", report("jest", "ok", "only"));
  assertRed(ended, "Newly skipped: backend/src/only.spec.ts › is left out");
});

test("vitest: a report without the errors outside the tests fails the job", (t) => {
  const plain = report("vitest", "ok");
  delete plain.errorsOutsideTests;
  assertRed(job(t, "frontend", plain), "vitest-json-reporter.mjs");
});

test("a command that failed although every test passed fails the job", (t) => {
  assertRed(
    job(t, "backend-unit", report("jest", "ok"), { outcome: "failure" }),
    /although no test did/,
  );
});

test("a listed skipped test does not explain a command that failed", (t) => {
  assertRed(
    job(t, "backend-unit", report("jest", "ok", "allskipped"), {
      known: ["backend/src/allskipped.spec.ts › a › one"],
      outcome: "failure",
    }),
    /although no test did/,
  );
});

test("a test step that was cut off fails the job", (t) => {
  assertRed(
    job(t, "backend-unit", report("jest", "ok"), { outcome: "cancelled" }),
    /cancelled/,
  );
});

test("a run with no test files in it fails the job", (t) => {
  assertRed(job(t, "backend-unit", report("jest")), /no test file/i);
});

test("missing and unreadable reports fail the job", (t) => {
  const args = jobArgs("backend-unit", "success");
  assertRed(run(t, { args }), /results\/one\.json/);
  assertRed(
    run(t, { args, results: { "one.json": '{"testRes' } }),
    /results\/one\.json/,
  );
});

/** A whole run in which everything passed, changed by the test that needs it. */
function whole(
  t,
  { results = {}, known = {}, jobs = {}, testFiles = [] } = {},
) {
  const ended = { "backend-unit": "success", checks: "success", ...jobs };
  const needs = Object.entries(ended).map(([name, result]) => [
    name,
    { result, outputs: {} },
  ]);
  return run(t, {
    args: [
      "report",
      "--results=results",
      `--jobs=${JSON.stringify(Object.fromEntries(needs))}`,
    ],
    results: {
      "backend-unit-1.json": report("jest", "ok"),
      "backend-integration-1.json": integration(report("jest", "ok")),
      "frontend-1.json": report("vitest", "ok"),
      ...results,
    },
    known,
    testFiles: [
      "backend/src/ok.spec.ts",
      "backend/test/integration/ok.integration-spec.ts",
      "frontend/src/ok.test.ts",
      ...testFiles,
    ],
  });
}

function integration(content) {
  const moved = (name) =>
    name
      .replace("/backend/src/", "/backend/test/integration/")
      .replace(".spec.ts", ".integration-spec.ts");
  return {
    ...content,
    testResults: content.testResults.map((file) => ({
      ...file,
      name: moved(file.name),
    })),
  };
}

test("the report passes when every suite passed", (t) => {
  assertGreen(whole(t));
});

test("the report adds up the jobs of a suite", (t) => {
  const ended = whole(t, {
    results: { "backend-unit-2.json": report("jest", "mixed") },
    known: { "backend-unit": MIXED },
    testFiles: ["backend/src/mixed.spec.ts"],
  });
  assertGreen(ended);
  // «ok» has 1 passing test. «mixed» has 2 passing, 3 failing and 2 skipped.
  // Columns: files, tests, passed, known failures, new failures, skipped.
  assert.match(ended.out, /Backend unit +2 +8 +3 +3 +0 +2/);
  assert.match(
    ended.summary,
    /\| Backend unit \| 2 \| 8 \| 3 \| 3 \| 0 \| 2 \|/,
  );
});

test("the report names a new failure again, so one page is enough", (t) => {
  const ended = whole(t, {
    results: { "backend-unit-2.json": report("jest", "mixed") },
    known: { "backend-unit": MIXED.slice(1) },
    testFiles: ["backend/src/mixed.spec.ts"],
  });
  assertRed(ended, MIXED[0]);
  assert.ok(ended.summary.includes(MIXED[0]));
});

test("a failed job whose failures are named is not one more problem", (t) => {
  const ended = whole(t, {
    results: { "backend-unit-2.json": report("jest", "mixed") },
    known: { "backend-unit": MIXED.slice(1) },
    testFiles: ["backend/src/mixed.spec.ts"],
    jobs: { "backend-unit": "failure" },
  });
  assertRed(ended, "RED: 1 problem,", MIXED[0]);
  assertRed(
    whole(t, { jobs: { "backend-unit": "failure" } }),
    "backend-unit: failure",
  );
});

/** Runs with one line on the backend unit list, and returns the advice on it. */
function adviceOn(t, line, options = {}) {
  const ended = whole(t, { ...options, known: { "backend-unit": [line] } });
  // Line 3: the lists in these workspaces open with a comment and a blank line.
  const [, advice] =
    ended.out.match(
      /::warning file=\.github\/known-failures\/backend-unit\.txt,line=3[^:]*::(.*)/,
    ) ?? [];
  const name = line.replace("[sometimes] ", "");
  assert.equal(ended.summary.includes(name), Boolean(advice), ended.summary);
  return { ...ended, advice };
}

test("the report names a test that passed only on another try", (t) => {
  const name = "frontend/src/shaky.test.ts › needs another try";
  const ended = whole(t, {
    results: { "frontend-1.json": report("vitest", "ok", "shaky") },
    testFiles: ["frontend/src/shaky.test.ts"],
  });
  assertGreen(ended);
  assert.match(
    ended.out,
    /::warning file=frontend\/src\/shaky\.test\.ts,title=Needed another try::.*needs another try$/m,
  );
  assert.ok(ended.summary.includes(name), ended.summary);
  assert.doesNotMatch(whole(t).out, /another try/);
});

test("the report asks to remove a listed test that passes again", (t) => {
  const ended = adviceOn(t, "backend/src/ok.spec.ts › fine");
  assertGreen(ended);
  assert.match(ended.advice, /^Passes again: .* › fine$/);
});

test("the report asks to remove a listed test that no longer exists", (t) => {
  for (const line of [
    "backend/src/ok.spec.ts › renamed",
    "backend/src/gone.spec.ts › one",
  ]) {
    const ended = adviceOn(t, line);
    assertGreen(ended);
    assert.match(ended.advice, /^No such test: /);
  }
});

test("the report keeps the line of a test that fails only sometimes, unless it is gone", (t) => {
  const passed = adviceOn(t, "[sometimes] backend/src/ok.spec.ts › fine");
  assertGreen(passed);
  assert.equal(passed.advice, undefined);
  assert.match(
    adviceOn(t, "[sometimes] backend/src/ok.spec.ts › renamed").advice,
    /^No such test: backend/,
  );
});

test("the report gives no advice on the tests of a file that did not run", (t) => {
  const lost = adviceOn(t, "backend/src/lost.spec.ts › one", {
    testFiles: ["backend/src/lost.spec.ts"],
  });
  assertRed(lost);
  assert.equal(lost.advice, undefined);

  const crashed = adviceOn(t, "backend/src/crash.spec.ts › one", {
    results: { "backend-unit-2.json": report("jest", "crash") },
    testFiles: ["backend/src/crash.spec.ts"],
  });
  assertRed(crashed);
  assert.equal(crashed.advice, undefined);
});

test("test files that no job ran fail the report, as one problem", (t) => {
  assertRed(
    whole(t, {
      testFiles: ["backend/src/lost.spec.ts", "backend/src/lost-too.spec.ts"],
    }),
    "RED: 1 problem,",
    "backend/src/lost.spec.ts",
    "backend/src/lost-too.spec.ts",
  );
});

test("a test file whose name no runner looks for fails the report", (t) => {
  for (const file of [
    "backend/src/lost.test.ts",
    "backend/scripts/lost.spec.mjs",
    "backend/test/integration/lost.spec.ts",
    "frontend/src/lost.spec.tsx",
  ]) {
    assertRed(whole(t, { testFiles: [file] }), "RED: 1 problem,", file);
  }
});

test("browser tests and files that only sound like a test may stay out", (t) => {
  assertGreen(
    whole(t, {
      testFiles: ["frontend/e2e/game.spec.ts", "frontend/src/mic-test.tsx"],
    }),
  );
});

test("a run without any results fails the report", (t) => {
  assertRed(
    run(t, {
      args: ["report", "--results=results", "--jobs={}"],
      testFiles: ["backend/src/ok.spec.ts", "frontend/src/ok.test.ts"],
    }),
    "backend/src/ok.spec.ts",
    "frontend/src/ok.test.ts",
  );
});

for (const result of ["failure", "cancelled", "skipped"]) {
  test(`a job that ended as «${result}» fails the report`, (t) => {
    assertRed(
      whole(t, { jobs: { checks: result } }),
      `checks: ${result}\n    Its own log says why.`,
    );
  });
}
