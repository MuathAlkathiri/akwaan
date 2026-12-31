/**
 * How many people a second «قنبلة أكوان» holds. Each one opens the page, takes
 * a bomb, answers (often wrong) and throws it. Local server or staging only:
 *
 *     node ai/scripts/bomb_load_test.mjs --api=http://localhost:3911 --rate=15 --seconds=20
 *
 * `--pid=<server>` also measures the CPU each player costs, for a local
 * server. The bomb must be switched on. Everybody here comes from one network
 * address, whose limit is 200 requests a second: about 18 players a second.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

const option = (name, fallback) =>
  process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1] ??
  fallback;
const API = new URL(option("api", "http://localhost:3911"));
const RATE = Number(option("rate", 10));
const SECONDS = Number(option("seconds", 20));
const PID = option("pid");
const LOCAL = ["localhost", "127.0.0.1"].includes(API.hostname);
if (!LOCAL && !/(^|[.-])(staging|stg)([.-]|$)/.test(API.hostname)) {
  console.error("Only a local server or staging: never production.");
  process.exit(1);
}

const times = {};
const answers = {};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function ask(step, phone, method, path, body) {
  const from = performance.now();
  let status = "no answer";
  try {
    const response = await fetch(new URL(`/bomb${path}`, API), {
      method,
      headers: { "x-bomb-phone": phone, "content-type": "application/json" },
      signal: AbortSignal.timeout(8000),
      ...(body && { body: JSON.stringify(body) }),
    });
    status = response.status;
    const text = await response.text();
    if (response.ok) return text ? JSON.parse(text) : {};
    throw new Error(`${step} ${status}`);
  } finally {
    (times[step] ??= []).push(performance.now() - from);
    answers[`${step} ${status}`] = (answers[`${step} ${status}`] ?? 0) + 1;
  }
}

let finished = 0;
let stopped = 0;
const REGIONS = ["riyadh", "western", "eastern", "qassim", "hail", null];
async function player(index) {
  const phone = randomUUID();
  const post = (step, path, body) => ask(step, phone, "POST", path, body);
  const get = (step, path) => ask(step, phone, "GET", path);
  try {
    await Promise.all([
      get("board", "/board"),
      get("me", "/me"),
      post("count", "/counts", { event: "open" }),
    ]);
    const { offerId } = await post("offer", "/offers", {});
    await wait(500);
    const { turnId, question } = await post("catch", "/turns", {
      offerId,
      region: REGIONS[index % REGIONS.length],
    });
    await post("start", `/turns/${turnId}/start`, {});
    await wait(1500);
    const { outcome } = await post("answer", `/turns/${turnId}/answer`, {
      optionId: question.options[index % question.options.length].id,
    });
    await get("board", "/board");
    if (outcome === "survived") {
      const { throwId } = await post("throw", `/turns/${turnId}/throw`, {
        to: "stranger",
      });
      for (const pause of [3500, 4500]) {
        await wait(pause);
        await get("follow", `/throws/${throwId}`);
      }
    }
    finished += 1;
  } catch {
    stopped += 1;
  }
}

/** Seconds of CPU the server has used. */
const cpu = () =>
  PID
    ? execFileSync("ps", ["-o", "time=", "-p", PID])
        .toString()
        .trim()
        .split(":")
        .reduce((all, part) => all * 60 + Number(part), 0)
    : 0;

const before = cpu();
const start = performance.now();
const players = [];
while (players.length < RATE * SECONDS) {
  players.push(player(players.length));
  await wait(start + (players.length / RATE) * 1000 - performance.now());
}
await Promise.all(players);

const at = (sorted, share) =>
  Math.round(sorted[Math.floor((sorted.length - 1) * share)]);
console.table(
  Object.fromEntries(
    Object.entries(times).map(([step, all]) => {
      const sorted = all.sort((a, b) => a - b);
      return [
        step,
        {
          asked: all.length,
          p50: at(sorted, 0.5),
          p95: at(sorted, 0.95),
          max: at(sorted, 1),
        },
      ];
    }),
  ),
);
console.log({ rate: RATE, finished, stopped });
console.log(Object.entries(answers).filter(([key]) => !/ 20\d$/.test(key)));
if (PID)
  console.log(
    `CPU for one player: ${(((cpu() - before) * 1000) / players.length).toFixed(1)} ms`,
  );
