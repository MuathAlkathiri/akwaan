// Decides whether the tests that ran on GitHub count as a pass.
//
// Some tests fail on `main` today, and a few are skipped on purpose. They are
// listed by name, one per line, in .github/known-failures/<suite>.txt. A test
// that did not pass and is not listed turns the check red. `[sometimes]` before a
// name marks a test that also passes now and then.
//
// The lists excuse nothing else: a file that could not run, an error outside its
// tests, a missing report and a test file that no job ran are always red. Jest
// hides two things from this check: a broken `beforeAll` looks like a failure of
// each test it was meant for, and a worker that died is replaced without a word.
//
//   check-test-results.mjs scope --base <the branch the pull request goes to>
//   check-test-results.mjs job --suite <suite> --results <file> --outcome <success or failure>
//   check-test-results.mjs report --results <folder> --jobs <the `needs` context as JSON>
//
// `scope` decides, before any test, whether the backend's jobs may be skipped.
// `job` judges one job right after its tests. `report` judges the whole run,
// checks that no test file was left out, says which lines to take off a list and
// names the tests that passed only on another try.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const SUITES = {
  "backend-unit": {
    title: "Backend unit",
    folders: ["backend", ":!backend/test/integration"],
    backend: true,
  },
  "backend-integration": {
    title: "Backend integration",
    folders: ["backend/test/integration"],
    backend: true,
  },
  frontend: {
    title: "Frontend",
    folders: ["frontend", ":!frontend/e2e"],
    vitest: true,
  },
};

const root = process.cwd();
const oneLine = (text) => text.replace(/\s+/g, " ").trim();
const listOf = (suite) => `.github/known-failures/${suite}.txt`;

/** The first lines of an error, without terminal colours. */
function excerpt(text, lines) {
  const kept = (text ?? "")
    .replace(/\u001b\[[0-9;]*m/g, "")
    .split("\n")
    .filter((line) => line.trim());
  const more = kept.length > lines ? ["…"] : [];
  return [...kept.slice(0, lines), ...more].join("\n");
}

function readKnownFailures(suite) {
  return readFileSync(path.join(root, listOf(suite)), "utf8")
    .split("\n")
    .map((text, index) => {
      const [, sometimes, id] = oneLine(text).match(/^(\[sometimes\] )?(.*)$/);
      return { id, line: index + 1, sometimes: Boolean(sometimes) };
    })
    .filter(({ id }) => id && !id.startsWith("#"));
}

/** What failed around the tests of a file: its imports, a hook, a rejection. */
function errorsAround(result, outside, vitest) {
  if (vitest) {
    const own = outside.filter(({ file }) => file === result.name);
    return own.map(({ message }) => message);
  }
  if (/Test suite failed to run/.test(result.message)) return [result.message];
  // Jest leaves a late error with the last test it saw, even a skipped one.
  return result.assertionResults.flatMap((test) =>
    test.status === "failed" ? [] : (test.failureMessages ?? []),
  );
}

/** Why no list can excuse a file, or null when its tests speak for themselves. */
function whyBroken({ status, assertionResults: tests }, errors, vitest) {
  const some = (wanted) => tests.some((test) => test.status === wanted);
  if (!tests.length) return "It could not run";
  if (errors.length || (status === "failed" && !some("failed"))) {
    return "Something outside its tests failed, usually a hook";
  }
  // Vitest leaves a test `pending` when its worker died before the end, and
  // still calls the file passed. In Jest `pending` is an ordinary skip.
  if (vitest && some("pending")) {
    return "It stopped before all of its tests ran";
  }
  return null;
}

/** One report as files, named tests and what is always red. */
function readReport(file, suite) {
  const found = { files: [], tests: [], problems: [] };
  const { vitest } = SUITES[suite];
  let report;
  try {
    report = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    found.problems.push({
      what: `No readable results in ${file}`,
      detail: `The test command crashed before it could write them. ${error.message}`,
    });
    return found;
  }
  if (!report.testResults.length) {
    found.problems.push({ what: `No test file ran in ${file}` });
  }
  if (vitest && !report.errorsOutsideTests) {
    found.problems.push({
      what: `${file} does not say what failed outside the tests`,
      detail: "Run Vitest with .github/scripts/vitest-json-reporter.mjs.",
    });
  }

  const outside = report.errorsOutsideTests ?? [];
  for (const result of report.testResults) {
    const name = path.relative(root, result.name);
    const tests = result.assertionResults.map((test) => {
      const titles = [...test.ancestorTitles, test.title].map(oneLine);
      return {
        file: name,
        id: [name, ...titles.filter(Boolean)].join(" › "),
        status: test.status,
        // A test that passed on another try keeps the errors of the first one.
        message: test.failureMessages?.join("\n"),
      };
    });
    found.files.push(name);
    found.tests.push(...tests);

    const errors = errorsAround(result, outside, vitest);
    const broken = whyBroken(result, errors, vitest);
    if (broken) {
      const detail = errors.join("\n") || result.message;
      found.problems.push({ what: `${broken}: ${name}`, file: name, detail });
    }
  }
  // A worker that dies leaves an error that names no file.
  const files = new Set(report.testResults.map(({ name }) => name));
  for (const { file: where, message } of outside) {
    if (!files.has(where)) {
      const what = "Something failed outside every test file";
      found.problems.push({ what, detail: message });
    }
  }
  return found;
}

/** The files that are a problem already, whatever their tests say. */
const brokenFiles = ({ problems }) => new Set(problems.map(({ file }) => file));

/** Splits what did not pass into listed and new, and keeps the unused lines. */
function compare(found, known) {
  const lines = new Map();
  for (const entry of known) {
    lines.set(entry.id, [...(lines.get(entry.id) ?? []), entry]);
  }
  const listed = [];
  const fresh = [];
  const broken = brokenFiles(found);
  const judged = found.tests.filter(
    ({ status, file }) =>
      status === "failed" || (status !== "passed" && !broken.has(file)),
  );
  for (const test of judged) {
    // Each line excuses one test, so a second one of the same name is new.
    (lines.get(test.id)?.pop() ? listed : fresh).push(test);
  }
  const unused = [...lines.values()].flat().sort((a, b) => a.line - b.line);
  return { listed, fresh, unused };
}

const asProblem = ({ id, file, status, message }) => ({
  what: `${status === "failed" ? "New failure" : "Newly skipped"}: ${id}`,
  file,
  detail: message,
});

const count = (tests, wanted) =>
  tests.filter(({ status }) => status === wanted).length;

function printProblems(problems, lines) {
  for (const { what, detail } of problems) {
    console.log(`\n✗ ${what}`);
    const text = excerpt(detail, lines);
    if (text) console.log(text.replace(/^/gm, "    "));
  }
}

function verdict(problems, green) {
  const number = `${problems.length} ${problems.length === 1 ? "problem" : "problems"}`;
  console.log(
    problems.length ? `\nRED: ${number}, listed above.` : `\nGREEN: ${green}`,
  );
  process.exitCode = problems.length ? 1 : 0;
}

/** GitHub shows ten annotations of a kind per step; the log has all of them. */
function annotate(kind, entries) {
  for (const { file, line, title, text } of entries.slice(0, 10)) {
    const where = [
      file && `file=${file}`,
      line && `line=${line}`,
      `title=${title}`,
    ];
    const escaped = text
      .replaceAll("%", "%25")
      .replaceAll("\r", "%0D")
      .replaceAll("\n", "%0A");
    console.log(`::${kind} ${where.filter(Boolean).join(",")}::${escaped}`);
  }
}

/**
 * Every path that the checked-out merge changes in its base. A renamed file
 * counts with its old and its new path.
 */
function changedFiles() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
  // Only a merge has a second parent, and only then is the first one the base.
  git("rev-parse", "--verify", "--quiet", "HEAD^2");
  return git("diff", "--name-only", "--no-renames", "-z", "HEAD^1", "HEAD")
    .split("\0")
    .filter(Boolean);
}

/** Why the backend's tests must run, or null when nothing can touch them. */
function whyBackendRuns(base) {
  if (base !== "tmp/scope-proof-base") return "Only a pull request to staging may skip it";
  let files;
  try {
    files = changedFiles();
  } catch (error) {
    return `The changed files are unknown (${oneLine(error.message)})`;
  }
  if (!files.length) return "The list of changed files is empty";
  const outside = files.find((file) => !file.startsWith("frontend/"));
  // Quoted, because the name comes from the pull request and this is a log.
  return outside
    ? `This is outside frontend/: ${JSON.stringify(outside)}`
    : null;
}

function decideScope({ base }) {
  const why = whyBackendRuns(base);
  console.log(
    why
      ? `Everything runs. ${why}.`
      : "The backend is skipped: only the frontend changed.",
  );
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `backend=${why ? "run" : "skip"}\n`,
  );
}

function judgeJob({ suite, results, outcome }) {
  const found = readReport(results, suite);
  const { listed, fresh } = compare(found, readKnownFailures(suite));
  const problems = [...found.problems, ...fresh.map(asProblem)];
  if (outcome !== "success" && outcome !== "failure") {
    problems.push({ what: `The test step ended as «${outcome}»` });
  } else if (
    outcome === "failure" &&
    !problems.length &&
    !count(listed, "failed")
  ) {
    problems.push({
      what: "The test command failed although no test did",
      detail: "Its own output, in the step above, says why.",
    });
  }

  console.log(
    `${SUITES[suite].title}: ${found.files.length} files, ${found.tests.length} tests, ` +
      `${count(found.tests, "passed")} passed, ${listed.length} on the list, ${fresh.length} new.`,
  );
  printProblems(problems, 25);
  verdict(problems, `every test passed or is in ${listOf(suite)}.`);
  annotate(
    "error",
    problems.map(({ what, file, detail }) => ({
      file,
      title: "Test check",
      text: [what, excerpt(detail, 4)].filter(Boolean).join("\n"),
    })),
  );
}

/** Every file named like a test, also when no runner looks for such a name. */
function testFilesOf(suite) {
  const { folders } = SUITES[suite];
  return execFileSync("git", ["ls-files", "-z", "--", ...folders], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter((file) => /\.(integration-)?(spec|test)\.[cm]?[jt]sx?$/.test(file));
}

/** The lines that can go, but only from files that ran to their end. */
function removable(suite, unused, found, allFiles) {
  const ran = new Set(found.tests.map(({ id }) => id));
  const broken = brokenFiles(found);
  return unused
    .filter(({ id, sometimes }) => {
      if (sometimes && ran.has(id)) return false;
      const [file] = id.split(" › ");
      return (
        !allFiles.includes(file) ||
        (found.files.includes(file) && !broken.has(file))
      );
    })
    .map(({ id, line }) => ({
      file: listOf(suite),
      line,
      text: `${ran.has(id) ? "Passes again" : "No such test"}: ${id}`,
    }));
}

function judgeSuite(suite, folder) {
  const names = existsSync(folder) ? readdirSync(folder) : [];
  const reports = names
    .filter((name) => new RegExp(`^${suite}-\\d+\\.json$`).test(name))
    .map((name) => readReport(path.join(folder, name), suite));
  const all = (key) => reports.flatMap((report) => report[key]);
  const found = {
    files: all("files"),
    tests: all("tests"),
    problems: all("problems"),
  };
  const { listed, fresh, unused } = compare(found, readKnownFailures(suite));

  const allFiles = testFilesOf(suite);
  const missing = allFiles.filter((file) => !found.files.includes(file));
  const problems = [...found.problems, ...fresh.map(asProblem)];
  const passed = count(found.tests, "passed");
  const knownFailures = count(listed, "failed");
  const newFailures = count(fresh, "failed");
  if (missing.length) {
    problems.push({
      what: `${SUITES[suite].title}: ${missing.length} of ${allFiles.length} test files did not run`,
      detail: missing.join("\n"),
    });
  }
  return {
    suite,
    problems,
    removable: removable(suite, unused, found, allFiles),
    retried: found.tests
      .filter(({ status, message }) => status === "passed" && message)
      .map(({ file, id }) => ({ file, text: id })),
    row: [
      SUITES[suite].title,
      found.files.length,
      found.tests.length,
      passed,
      knownFailures,
      newFailures,
      found.tests.length - passed - knownFailures - newFailures,
    ],
  };
}

const BACKEND_SKIPPED =
  "The backend was skipped because only the frontend changed.";

/** A suite that was left out on purpose: nothing to judge, and no advice. */
const skippedSuite = (suite) => ({
  suite,
  skipped: true,
  problems: [],
  removable: [],
  retried: [],
  row: [SUITES[suite].title, "skipped", "-", "-", "-", "-", "-"],
});

function judgeRun({ results, jobs }) {
  const needs = JSON.parse(jobs);
  const maySkip =
    needs.scope?.result === "success" &&
    needs.scope.outputs?.backend === "skip";
  const suites = Object.keys(SUITES).map((suite) =>
    maySkip && SUITES[suite].backend && needs[suite]?.result === "skipped"
      ? skippedSuite(suite)
      : judgeSuite(suite, results),
  );
  const ended = [
    ...new Set(["scope", ...Object.keys(SUITES), ...Object.keys(needs)]),
  ].map((name) => ({ name, result: needs[name]?.result ?? "missing" }));
  const problems = suites.flatMap((suite) => suite.problems);
  for (const { name, result } of ended) {
    // A test job fails because of its suite's problems, which are already here.
    const explained = suites.some(
      (s) => s.suite === name && (s.skipped || s.problems.length),
    );
    if (result !== "success" && !explained) {
      problems.push({
        what: `Job ${name}: ${result}`,
        detail: "Its own log says why.",
      });
    }
  }
  const notes = [
    {
      title: "This line can go",
      heading: "Lines that can come off the lists",
      entries: suites.flatMap((suite) => suite.removable),
    },
    {
      title: "Needed another try",
      heading: "Tests that passed only on another try",
      entries: suites.flatMap((suite) => suite.retried),
    },
  ].filter(({ entries }) => entries.length);
  const head = [
    "Suite",
    "Files",
    "Tests",
    "Passed",
    "Known failures",
    "New failures",
    "Skipped",
  ];
  const rows = suites.map(({ row }) => row);

  const pad = (cell, i) =>
    i ? String(cell).padStart(head[i].length + 2) : cell.padEnd(20);
  console.log([head, ...rows].map((row) => row.map(pad).join("")).join("\n"));
  const skipped = suites.some((suite) => suite.skipped) && BACKEND_SKIPPED;
  if (skipped) console.log(`\n${skipped}`);
  printProblems(problems, 8);
  for (const { heading, entries } of notes) {
    console.log(`\n${heading}:`);
    for (const entry of entries) console.log(`  ${withPlace(entry)}`);
  }
  verdict(
    problems,
    skipped
      ? "every frontend test file ran, and every test passed or is listed."
      : "every test file ran, and every test passed or is listed.",
  );
  for (const { title, entries } of notes) {
    annotate(
      "warning",
      entries.map((entry) => ({ ...entry, title })),
    );
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      summaryOf({ head, rows, ended, skipped, problems, notes }),
    );
  }
}

const withPlace = ({ file, line, text }) =>
  line ? `${file}:${line}  ${text}` : text;

function summaryOf({ head, rows, ended, skipped, problems, notes }) {
  const table = [head, head.map((_, i) => (i ? "---:" : "---")), ...rows];
  const block = (texts) => ["````text", ...texts, "````"].join("\n");
  const parts = [
    problems.length ? "## ❌ Red" : "## ✅ Green",
    table.map((row) => `| ${row.join(" | ")} |`).join("\n"),
  ];
  if (skipped) parts.push(skipped);
  if (problems.length) {
    const text = ({ what, detail }) =>
      `${what}\n${excerpt(detail, 4).replace(/^(?=.)/gm, "    ")}`;
    parts.push("### What made it red", block(problems.map(text)));
  }
  for (const { heading, entries } of notes) {
    parts.push(`### ${heading}`, block(entries.map(withPlace)));
  }
  parts.push(ended.map(({ name, result }) => `${name}: ${result}`).join(" · "));
  return `${parts.join("\n\n")}\n`;
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    suite: { type: "string" },
    results: { type: "string" },
    outcome: { type: "string" },
    jobs: { type: "string" },
    base: { type: "string" },
  },
});

if (positionals[0] === "scope") decideScope(values);
else if (positionals[0] === "job" && SUITES[values.suite]) judgeJob(values);
else if (positionals[0] === "report") judgeRun(values);
else throw new Error("Use `scope`, `job` with a known --suite, or `report`.");
