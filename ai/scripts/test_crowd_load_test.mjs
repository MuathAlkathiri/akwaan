// Run with: node --test ai/scripts/test_crowd_load_test.mjs
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import {
  assertAllowed,
  readOptions,
  Results,
  run,
  testPhoneId,
} from "./crowd_load_test.mjs";

const staging = "https://akwaan-api-staging.onrender.com";

test("production, and anything unknown, is refused", () => {
  for (const address of [
    "https://playakwaan.com",
    "https://www.playakwaan.com",
    "https://api.playakwaan.com",
    "https://akwaan-api.onrender.com",
    "https://akwaan-api-staging.onrender.com.example.com",
    "https://localhost.example.com",
    "https://akwaan-api-staging.onrender.com@playakwaan.com",
    "http://akwaan-api-staging.onrender.com",
  ]) {
    assert.throws(() => assertAllowed(address), /Refused/, address);
    assert.throws(() => readOptions(["mini", "--api", address]), /Refused/);
    assert.throws(() => readOptions(["mini", "--web", address]), /Refused/);
  }
  assert.equal(assertAllowed(staging), "staging");
  assert.equal(assertAllowed("http://localhost:3000"), "local");
});

test("staging takes a small run, and a big one only when it is said", () => {
  const ask = (...more) => readOptions(["mini", "--api", staging, ...more]);
  assert.equal(ask("--people", "20", "--seconds", "120").people, 20);
  assert.throws(() => ask("--people", "21"), /--full-run/);
  assert.throws(() => ask("--seconds", "121"), /--full-run/);
  assert.equal(ask("--people", "300", "--full-run").people, 300);
  assert.throws(() => ask("--many-addresses"), /this machine only/);
});

test("a wrong option is said, not guessed", () => {
  assert.throws(() => readOptions([]), /mini or bomb/);
  assert.throws(() => readOptions(["mini", "--peple", "5"]), /Unknown option/);
  assert.throws(() => readOptions(["mini", "--people", "0"]), /whole number/);
  assert.throws(() => readOptions(["mini", "--people"]), /needs a value/);
});

test("its phones are valid ids that can be recognised, each its own", () => {
  const ids = Array.from({ length: 200 }, testPhoneId);
  for (const id of ids) {
    assert.match(
      id,
      /^10ad7e57-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  }
  assert.equal(new Set(ids).size, 200);
});

test("a refusal does not count as a fast answer", () => {
  const results = new Results();
  results.add("open", 100, "ok");
  results.add("open", 1, "refused", "JOIN_RATE_EXCEEDED");
  assert.match(
    results.table(),
    /open\s+1\s+1\s+0\s+100\s+100\s+100\s+JOIN_RATE_EXCEEDED×1/,
  );
});

/** The bomb's server as its contract says it, and what it was asked. */
async function bombServer(answers = {}) {
  const asked = [];
  const server = createServer((request, response) => {
    let text = "";
    request.on("data", (chunk) => (text += chunk));
    request.on("end", () => {
      const step = `${request.method} ${request.url}`;
      asked.push({
        step,
        phone: request.headers["x-bomb-phone"],
        body: text ? JSON.parse(text) : undefined,
      });
      const { status = 200, ...body } = {
        "GET /health": {},
        "GET /bomb/board": { data: { enabled: true } },
        "GET /bomb/me": { data: { lockedUntil: null, openTurn: null } },
        "POST /bomb/counts": { data: {} },
        "POST /bomb/offers": { data: { offerId: "o1", count: 3 } },
        "POST /bomb/turns": {
          data: {
            turnId: "t1",
            question: { prompt: "؟", options: [{ id: "a", text: "أ" }] },
          },
        },
        "POST /bomb/turns/t1/start": { data: { seconds: 2 } },
        "POST /bomb/turns/t1/answer": { data: { outcome: "survived" } },
        "POST /bomb/turns/t1/throw": { data: { throwId: "w1", link: null } },
        "GET /bomb/throws/w1": { data: { state: "waiting" } },
        ...answers,
      }[step] ?? { status: 404 };
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    asked,
    options: {
      scenario: "bomb",
      api: `http://127.0.0.1:${server.address().port}`,
      people: 1,
      seconds: 1,
    },
    close: () => server.close(),
  };
}

test("a bomb turn follows the contract to the throw", async () => {
  const bomb = await bombServer();
  const said = [];
  const { results } = await run(bomb.options, (line) => said.push(line));
  bomb.close();
  const turn = bomb.asked.filter(({ phone }) => phone);
  assert.deepEqual(turn.map(({ step }) => step).slice(3), [
    "POST /bomb/offers",
    "POST /bomb/turns",
    "POST /bomb/turns/t1/start",
    "POST /bomb/turns/t1/answer",
    "POST /bomb/turns/t1/throw",
    "GET /bomb/throws/w1",
    "GET /bomb/board",
  ]);
  assert.deepEqual(turn.find(({ step }) => step.endsWith("/answer")).body, {
    optionId: "a",
  });
  assert.equal(new Set(turn.map(({ phone }) => phone)).size, 1);
  assert.match(turn[0].phone, /^10ad7e57-/);
  assert.equal(results.total("failed"), 0);
});

test("a bomb that goes off is not thrown, and a full server is a limit", async () => {
  const off = await bombServer({
    "POST /bomb/turns/t1/answer": { data: { outcome: "blew-up" } },
  });
  await run(off.options, () => undefined);
  off.close();
  assert.ok(!off.asked.some(({ step }) => step.endsWith("/throw")));

  const busy = await bombServer({
    "POST /bomb/offers": { status: 429, code: "BOMB_BUSY" },
  });
  const { results, stopped } = await run(busy.options, () => undefined);
  busy.close();
  assert.equal(results.total("refused"), 1);
  assert.equal(results.total("failed"), 0);
  assert.deepEqual([...stopped], [["BOMB_BUSY", 1]]);
});

test("it says so when the bomb's server is not there yet", async () => {
  const none = await bombServer({ "GET /bomb/board": { status: 404 } });
  await assert.rejects(
    run(none.options, () => undefined),
    /not at this address yet/,
  );
  none.close();
});

test("a redirect is a failure, never followed", async () => {
  const moved = await bombServer({ "GET /bomb/me": { status: 307 } });
  const { results } = await run(moved.options, () => undefined);
  moved.close();
  assert.equal(results.total("failed"), 1);
});
