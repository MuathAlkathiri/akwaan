#!/usr/bin/env node
// A crowd arriving from a post, played by this machine.
//
//   node ai/scripts/crowd_load_test.mjs mini --people 20 --seconds 60
//   node ai/scripts/crowd_load_test.mjs bomb --people 20 --seconds 60
//
//   --api <address>     the API (http://localhost:3000)
//   --web <address>     also load the page itself from here
//   --people <n>        how many arrive, spread over the first two thirds
//   --seconds <n>       how long the whole run is
//   --world <slug>      mini: only this World (all that are open, in turn)
//   --keep-rooms        mini: do not wait two minutes to close the rooms
//   --many-addresses    localhost only: each person comes from their own
//                       address (the API needs TRUST_PROXY=1)
//   --full-run          staging above 20 people or 2 minutes. Only with the
//                       planning session's go-ahead.
//
// It refuses every address that is not this machine or staging. Its phones all
// have an id that begins with 10ad7e57, and its players are «اختبار ضغط …».
// It ends the rooms it opened itself, and nothing else. The bomb has nothing
// to end: its turns stay under its own phone ids.
//
// Node only. The live socket is `socket.io-client` from this repository's own
// `npm ci`; nothing is installed.
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const STAGING = new Set([
  "akwaan-api-staging.onrender.com",
  "stg.playakwaan.com",
]);
const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);
const SMALL_RUN = { people: 20, seconds: 120 };
const PLAYER = "اختبار ضغط";
/** `MINI_MATCH_AWAY_END_MS` in the backend, and a little more. */
const AWAY_MS = 125_000;
/** `ROOM_POLL_MS` in player-join-page.tsx. */
const ROOM_POLL_MS = 2_000;
const REQUEST_TIMEOUT_MS = 30_000;

/** Throws unless this address is this machine or staging. */
export function assertAllowed(address) {
  const url = new URL(address);
  if (LOCAL.has(url.hostname)) return "local";
  if (STAGING.has(url.hostname) && url.protocol === "https:") return "staging";
  throw new Error(
    `Refused: ${url.hostname} is neither this machine nor staging.`,
  );
}

export function readOptions(argv) {
  const [scenario, ...rest] = argv;
  if (!["mini", "bomb"].includes(scenario)) {
    throw new Error("Say which: mini or bomb.");
  }
  const options = {
    scenario,
    api: "http://localhost:3000",
    people: 10,
    seconds: 60,
  };
  const flags = {
    "--keep-rooms": "keepRooms",
    "--many-addresses": "manyAddresses",
    "--full-run": "fullRun",
  };
  for (let at = 0; at < rest.length; at += 1) {
    const name = rest[at];
    if (flags[name]) {
      options[flags[name]] = true;
      continue;
    }
    const value = rest[(at += 1)];
    if (value === undefined) throw new Error(`${name} needs a value.`);
    if (["--api", "--web", "--world"].includes(name)) {
      options[name.slice(2)] = value.replace(/\/+$/, "");
    } else if (["--people", "--seconds"].includes(name)) {
      const number = Number(value);
      if (!Number.isInteger(number) || number < 1) {
        throw new Error(`${name} must be a whole number above 0.`);
      }
      options[name.slice(2)] = number;
    } else throw new Error(`Unknown option ${name}.`);
  }
  const where = [options.api, options.web].filter(Boolean).map(assertAllowed);
  const onStaging = where.includes("staging");
  if (
    onStaging &&
    !options.fullRun &&
    (options.people > SMALL_RUN.people || options.seconds > SMALL_RUN.seconds)
  ) {
    throw new Error(
      `Refused: above ${SMALL_RUN.people} people or ${SMALL_RUN.seconds} seconds on staging needs --full-run, with the planning session's go-ahead.`,
    );
  }
  if (onStaging && options.manyAddresses) {
    throw new Error("Refused: --many-addresses is for this machine only.");
  }
  return options;
}

/** A phone id anybody can recognise in the database as this test's. */
export function testPhoneId() {
  const random = randomBytes(10).toString("hex");
  return `10ad7e57-${random.slice(0, 4)}-4${random.slice(4, 7)}-8${random.slice(7, 10)}-${randomBytes(6).toString("hex")}`;
}

/** What every step took, and how it ended. */
export class Results {
  steps = new Map();

  add(step, milliseconds, outcome, code) {
    const row = this.steps.get(step) ?? {
      times: [],
      ok: 0,
      refused: 0,
      failed: 0,
      codes: new Map(),
    };
    this.steps.set(step, row);
    row[outcome] += 1;
    // A refusal is quick: counted with the rest it would flatter the server.
    if (outcome === "ok") row.times.push(milliseconds);
    if (code) row.codes.set(code, (row.codes.get(code) ?? 0) + 1);
  }

  total(outcome) {
    return [...this.steps.values()].reduce((sum, row) => sum + row[outcome], 0);
  }

  table() {
    const at = (times, share) =>
      times.length
        ? `${Math.round(times[Math.min(times.length - 1, Math.floor(times.length * share))])}`
        : "-";
    const lines = [
      ["step", "ok", "limited", "failed", "p50 ms", "p95 ms", "max ms", ""],
    ];
    for (const [step, row] of this.steps) {
      const times = row.times.sort((left, right) => left - right);
      lines.push([
        step,
        row.ok,
        row.refused,
        row.failed,
        at(times, 0.5),
        at(times, 0.95),
        at(times, 1),
        [...row.codes].map(([code, count]) => `${code}×${count}`).join(" "),
      ]);
    }
    const widths = lines[0].map((_, column) =>
      Math.max(...lines.map((line) => String(line[column]).length)),
    );
    return lines
      .map((line) =>
        line
          .map((cell, column) =>
            column === 0
              ? String(cell).padEnd(widths[0])
              : column === 7
                ? String(cell)
                : String(cell).padStart(widths[column]),
          )
          .join("  ")
          .trimEnd(),
      )
      .join("\n");
  }
}

/** The step did not go through; it is counted already. */
class Stopped extends Error {
  constructor(code, body) {
    super(code);
    this.code = code;
    this.body = body;
  }
}

/** One person's phone: its requests, timed and counted. */
class Phone {
  static count = 0;

  constructor(options, results, headers = {}) {
    this.options = options;
    this.results = results;
    this.headers = { "content-type": "application/json", ...headers };
    if (options.manyAddresses) {
      const n = (Phone.count += 1);
      this.headers["x-forwarded-for"] =
        `10.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}`;
    }
  }

  async page(path, name = path) {
    if (!this.options.web) return;
    await this.timed(`page ${name}`, async (signal) => {
      const response = await fetch(this.options.web + path, {
        redirect: "manual",
        signal,
      });
      await response.arrayBuffer();
      return { status: response.status };
    });
  }

  /** `fine` lists the refusals that are part of the game, not of the load. */
  async ask(step, method, path, { body, credential, fine = [] } = {}) {
    return this.timed(
      step,
      async (signal) => {
        const response = await fetch(this.options.api + path, {
          method,
          headers: {
            ...this.headers,
            ...(credential ? { authorization: `Bearer ${credential}` } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
          // Followed, a redirect could lead anywhere, production included.
          redirect: "manual",
          signal,
        });
        const text = await response.text();
        let json;
        try {
          json = JSON.parse(text);
        } catch {
          json = undefined;
        }
        return { status: response.status, json };
      },
      fine,
    );
  }

  async timed(step, send, fine = []) {
    const from = performance.now();
    let answer;
    try {
      answer = await send(AbortSignal.timeout(REQUEST_TIMEOUT_MS));
    } catch (error) {
      const code = error.name === "TimeoutError" ? "TIMEOUT" : "NO_ANSWER";
      this.results.add(step, 0, "failed", code);
      throw new Stopped(code);
    }
    const took = performance.now() - from;
    const { status, json } = answer;
    if (status >= 200 && status < 300) {
      this.results.add(step, took, "ok");
      return json?.data ?? json;
    }
    const code = json?.code ?? json?.error?.code ?? `HTTP_${status}`;
    const outcome = fine.includes(code)
      ? "ok"
      : status === 429 || code === "BOMB_BUSY"
        ? "refused"
        : "failed";
    this.results.add(step, took, outcome, code);
    throw new Stopped(code, json);
  }
}

/** Between two and six seconds, as a person reads and taps. */
const think = (from = 2_000, to = 6_000) =>
  sleep(from + Math.random() * (to - from));

let socketClient;
function io(...input) {
  socketClient ??= createRequire(
    new URL("../../frontend/package.json", import.meta.url),
  )("socket.io-client").io;
  return socketClient(...input);
}

/** The live connection of a seat, until its first snapshot. */
function connect(options, results, seat) {
  const from = performance.now();
  const socket = io(`${options.api}/live-game-sessions`, {
    auth: { token: seat.credential },
    transports: ["websocket"],
    forceNew: true,
  });
  const ask = () =>
    socket.emit("live-session:request-snapshot", { sessionId: seat.sessionId });
  // What the page asks again for (realtime/live-session-socket.ts).
  for (const event of [
    "live-session:participant-joined",
    "live-session:participant-presence-changed",
    "live-session:state-changed",
  ]) {
    socket.on(event, ask);
  }
  const heartbeat = setInterval(
    () =>
      socket.emit("live-session:participant-heartbeat", {
        sessionId: seat.sessionId,
      }),
    30_000,
  );
  socket.on("connect", () =>
    socket.emit("live-session:participant-subscribe", {
      sessionId: seat.sessionId,
    }),
  );
  const close = () => {
    clearInterval(heartbeat);
    socket.close();
  };
  const ready = new Promise((resolve) => {
    let settled = false;
    const settle = (outcome, code) => {
      if (settled) return;
      settled = true;
      clearTimeout(limit);
      results.add("live room", performance.now() - from, outcome, code);
      resolve(outcome === "ok");
    };
    const limit = setTimeout(
      () => settle("failed", "TIMEOUT"),
      REQUEST_TIMEOUT_MS,
    );
    socket.once("live-session:snapshot", () => settle("ok"));
    socket.once("connect_error", () => settle("failed", "CONNECT_ERROR"));
    socket.once("disconnect", () => settle("failed", "DISCONNECTED"));
  });
  return { ready, close };
}

/** Two people: one opens `/mini` and a room, the other opens the link. */
async function miniPair(options, results, pair, rooms, until) {
  const first = new Phone(options, results);
  const phoneId = testPhoneId();
  await first.page("/mini");
  const status = await first.ask("mini open?", "GET", "/mini-match");
  if (!status.enabled) throw new Stopped("MINI_MATCH_OFF");
  const worlds = (await first.ask("Worlds", "GET", "/worlds")).filter(
    (world) =>
      world.availability === "available" &&
      status.worldSlugs.includes(world.slug) &&
      (!options.world || world.slug === options.world),
  );
  if (!worlds.length) throw new Stopped("NO_OPEN_WORLD");
  await think();
  const worldId = worlds[pair % worlds.length].id;
  const { selectedScopeIds } = await first.ask(
    "draw Scopes",
    "POST",
    "/mini-match/scopes",
    { body: { phoneId, worldId } },
  );
  await think();
  const seat = await first.ask("open a room", "POST", "/mini-match", {
    body: {
      phoneId,
      worldId,
      selectedScopeIds,
      displayName: `${PLAYER} ${pair + 1} أ`,
      requestId: randomUUID(),
    },
  });
  const room = { first, seat, connections: [] };
  rooms.push(room);
  const code = `/live-game-session-join/${seat.joinCode}`;
  await first.page(`/join/live-session/${seat.joinCode}`, "/join");
  await Promise.all([
    first.ask("read the room", "GET", code),
    first.ask("take the seat", "POST", "/live-game-participants/reconnect", {
      credential: seat.credential,
    }),
  ]);
  const own = connect(options, results, seat);
  room.connections.push(own);
  await own.ready;
  // The link travels, and the friend opens it.
  await think();
  const friend = new Phone(options, results);
  await friend.page(`/join/live-session/${seat.joinCode}`, "/join");
  const typing = Date.now() + 4_000 + Math.random() * 6_000;
  for (;;) {
    await friend.ask("read the room", "GET", code);
    if (Date.now() >= typing) break;
    await sleep(ROOM_POLL_MS);
  }
  const second = await friend.ask("friend joins", "POST", code, {
    body: {
      displayName: `${PLAYER} ${pair + 1} ب`,
      joinRequestId: randomUUID(),
    },
  });
  const theirs = connect(options, results, second);
  room.connections.push(theirs);
  room.full = await theirs.ready;
  await sleep(Math.max(0, until - Date.now()));
}

/** Ends the rooms of this run, as a player left alone in one may. */
async function endRooms(rooms, say) {
  if (!rooms.length) return;
  say(`Closing ${rooms.length} rooms: a player must be gone two minutes.`);
  await sleep(AWAY_MS);
  let ended = 0;
  // A few at a time: this is not part of the test.
  const left = [...rooms];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let room = left.pop(); room; room = left.pop()) {
        const quiet = new Phone(room.first.options, new Results());
        await quiet
          .ask(
            "end",
            "POST",
            `/live-game-sessions/${room.seat.sessionId}/mini-match/end`,
            { credential: room.seat.credential },
          )
          .then(
            () => (ended += 1),
            () => undefined,
          );
      }
    }),
  );
  say(`Closed ${ended} of ${rooms.length} rooms.`);
}

/**
 * One turn of «قنبلة أكوان», as its contract has it: open, catch, answer, and
 * throw it on if it did not go off.
 */
async function bombTurn(options, results) {
  const phone = new Phone(options, results, { "x-bomb-phone": testPhoneId() });
  await phone.page("/bomb");
  const [board, me] = await Promise.all([
    phone.ask("board", "GET", "/bomb/board"),
    phone.ask("me", "GET", "/bomb/me"),
    phone.ask("count", "POST", "/bomb/counts", { body: { event: "open" } }),
  ]);
  if (!board.enabled) throw new Stopped("BOMB_OFF");
  if (me.lockedUntil) return;
  const offer = await phone.ask("offer", "POST", "/bomb/offers", { body: {} });
  await think();
  const turn = await phone.ask("catch", "POST", "/bomb/turns", {
    body: { offerId: offer.offerId, region: null },
  });
  const at = `/bomb/turns/${turn.turnId}`;
  const { seconds } = await phone.ask("start", "POST", `${at}/start`, {});
  await think(1_000, Math.max(1_500, seconds * 1_000 - 1_000));
  const choices = turn.question.options;
  const picked = choices[Math.floor(Math.random() * choices.length)];
  const answer = await phone.ask("answer", "POST", `${at}/answer`, {
    body: { optionId: picked?.id ?? null },
  });
  await think(1_000, 3_000);
  if (answer.outcome === "survived") {
    const { throwId } = await phone.ask("throw", "POST", `${at}/throw`, {
      body: { to: "stranger" },
    });
    await phone.ask("throw state", "GET", `/bomb/throws/${throwId}`);
  }
  await phone.ask("board", "GET", "/bomb/board");
}

/** Whether the bomb's server is there at all, before a crowd is sent to it. */
async function bombIsThere(options) {
  const response = await fetch(`${options.api}/bomb/board`, {
    redirect: "manual",
    signal: AbortSignal.timeout(90_000),
  });
  await response.arrayBuffer();
  return response.status !== 404;
}

export async function run(options, say = console.log) {
  // Staging sleeps when nobody uses it; waking it is not what is measured.
  const wake = performance.now();
  const health = await fetch(`${options.api}/health`, {
    redirect: "manual",
    signal: AbortSignal.timeout(90_000),
  });
  await health.arrayBuffer();
  say(
    `${options.api} answered in ${Math.round(performance.now() - wake)} ms. ${options.scenario}: ${options.people} people in ${options.seconds} s.`,
  );
  if (options.scenario === "bomb" && !(await bombIsThere(options))) {
    throw new Error(
      "The bomb's server is not at this address yet: /bomb/board answers 404.",
    );
  }
  const results = new Results();
  const stopped = new Map();
  const rooms = [];
  const from = Date.now();
  const until = from + options.seconds * 1_000;
  const groups =
    options.scenario === "mini"
      ? Math.max(1, Math.round(options.people / 2))
      : options.people;
  const every = (options.seconds * 1_000 * (2 / 3)) / groups;
  await Promise.all(
    Array.from({ length: groups }, async (_, n) => {
      // Not a drum beat: each arrives somewhere in their own slot.
      await sleep(every * (n + Math.random()));
      try {
        if (options.scenario === "mini") {
          await miniPair(options, results, n, rooms, until);
        } else await bombTurn(options, results);
      } catch (error) {
        if (!(error instanceof Stopped)) throw error;
        stopped.set(error.code, (stopped.get(error.code) ?? 0) + 1);
      }
    }),
  );
  for (const room of rooms) for (const each of room.connections) each.close();
  say(results.table());
  if (options.scenario === "mini") {
    say(
      `Rooms opened: ${rooms.length} of ${groups}. With both phones in: ${rooms.filter((room) => room.full).length}.`,
    );
  }
  if (stopped.size) {
    say(
      `Stopped on the way: ${[...stopped].map(([code, count]) => `${code}×${count}`).join(" ")}`,
    );
  }
  if (!options.keepRooms) await endRooms(rooms, say);
  return { results, rooms, stopped, groups };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const { results, stopped } = await run(readOptions(process.argv.slice(2)));
    // A limit reached is an answer, a failure is a fault.
    if (results.total("failed") || stopped.has("BOMB_OFF")) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
