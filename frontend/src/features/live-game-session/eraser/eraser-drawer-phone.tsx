"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import {
  QuestionButton,
  QuestionFrame,
  QuestionSheet,
} from "../match/components/stage/question-frame";
import { EraserBoard, type BoardHand } from "./eraser-board";
import { SIZE } from "./eraser-canvas";
import { DRAWING_COLOURS } from "./eraser-paint";
import {
  EraserPageStage,
  GuardTray,
  type PhoneTimer,
} from "./eraser-phone-parts";
import type { TracingShape } from "./eraser-shapes";
import {
  follow,
  shapeOp,
  shapesFor,
  Stroke,
  type Point,
  type Tool,
} from "./eraser-tools";
import styles from "./eraser.module.css";
import type { EraserDrawing } from "./use-eraser-drawing";

const SEND_EVERY_MS = 40;
/** The page as a tracing shape is placed on it. */
const PAPER = 1000;

interface Placed {
  shape: TracingShape;
  x: number;
  y: number;
  size: number;
  turn: number;
  flip: 1 | -1;
}

const place = ({ shape, x, y, size, turn, flip }: Placed) =>
  `translate(${x} ${y}) rotate(${turn}) scale(${(flip * size) / shape.size} ${size / shape.size}) translate(${-shape.size / 2} ${-shape.size / 2})`;

/** The traced line as cells, for the pen to walk on. */
function traced(placed: Placed): Point[] {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", placed.shape.d);
  const length = path.getTotalLength?.() ?? 0;
  if (!length) return [];
  const { shape, x, y, size, turn, flip } = placed;
  const scale = size / shape.size;
  const angle = (turn * Math.PI) / 180;
  const steps = Math.min(1500, Math.max(60, (length * scale) / 4));
  const cells: Point[] = [];
  for (let step = 0; step <= steps; step += 1) {
    const at = path.getPointAtLength((length * step) / steps);
    const u = (at.x - shape.size / 2) * scale * flip;
    const v = (at.y - shape.size / 2) * scale;
    cells.push([
      Math.round(
        ((x + u * Math.cos(angle) - v * Math.sin(angle)) * SIZE) / PAPER,
      ),
      Math.round(
        ((y + u * Math.sin(angle) + v * Math.cos(angle)) * SIZE) / PAPER,
      ),
    ]);
  }
  return cells.filter((cell) => cell.every((at) => at >= 0 && at < SIZE));
}

const TOOLS: readonly { tool: Tool; name: string }[] = [
  { tool: "pen", name: "قلم" },
  { tool: "line", name: "خط" },
  { tool: "oval", name: "دايرة" },
  { tool: "box", name: "مربع" },
  { tool: "fill", name: "تعبئة" },
  { tool: "rubber", name: "ممحاة" },
];

function ToolButton({
  name,
  pressed,
  onClick,
  testId,
}: {
  name: string;
  pressed?: boolean;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      {...(pressed === undefined ? {} : { "aria-pressed": pressed })}
      onClick={onClick}
      className={styles.tool}
    >
      {name}
    </button>
  );
}

/**
 * The drawer's phone: the word, the page, the tools and nine colours, and
 * «صدّ!» under the thumb, all on one screen with nothing to scroll.
 *
 * What the finger does is on the page at once and leaves for the server every
 * 40 ms. A tracing shape stays on this phone: nobody else is ever sent it.
 */
export function EraserDrawerPhone({
  drawing,
  word,
  accepted,
  rivalSlot,
  timer,
  elapsedMs,
}: {
  drawing: EraserDrawing;
  word: string;
  accepted: readonly string[];
  rivalSlot: TeamSlot;
  timer?: PhoneTimer;
  elapsedMs: number;
}) {
  const [tool, setTool] = useState<Tool>("pen");
  const [colour, setColour] = useState(0);
  const [mirror, setMirror] = useState(false);
  const [mode, setMode] = useState<"draw" | "pick" | "place">("draw");
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [said, setSaid] = useState<{ text: string; key: number }>();
  const { client, refresh } = drawing;
  const tint = `hsl(var(--team-${rivalSlot}-base))`;

  const acceptedKey = JSON.stringify(accepted);
  const tray = useMemo(
    () => shapesFor([word, ...(JSON.parse(acceptedKey) as string[])]),
    [word, acceptedKey],
  );
  const near = useMemo(
    () => (placed && mode === "draw" ? traced(placed) : []),
    [placed, mode],
  );

  useEffect(() => {
    if (!said) return;
    const timeout = window.setTimeout(() => setSaid(undefined), 2_200);
    return () => window.clearTimeout(timeout);
  }, [said]);

  /** A number no action in this drawing has had, on this phone or before it. */
  const lastId = useRef(-1);
  const nextId = () => {
    const known = client ? [...client.sync.log, ...client.sync.unsent()] : [];
    for (const op of known)
      if (op[0] !== "e" && op[0] !== "b" && op[0] !== "u")
        lastId.current = Math.max(lastId.current, op[1]);
    lastId.current += 1;
    return lastId.current;
  };

  const stroke = useRef<Stroke | null>(null);
  const soft = useRef<Point>([0, 0]);
  const finger = useRef<Point>([0, 0]);
  const shape = useRef<{ id: number; from: Point; to: Point } | null>(null);
  const grab = useRef<Point | null>(null);

  const sendStroke = useCallback(() => {
    const op = stroke.current?.take();
    if (op) client?.draw(op);
  }, [client]);
  useEffect(() => {
    const beat = window.setInterval(sendStroke, SEND_EVERY_MS);
    return () => window.clearInterval(beat);
  }, [sendStroke]);

  const flip: 0 | 1 = mirror ? 1 : 0;
  const show = () => {
    if (!client) return;
    client.sync.preview = stroke.current?.waiting() ?? null;
    if (shape.current && (tool === "line" || tool === "box" || tool === "oval"))
      client.sync.preview = shapeOp(
        tool,
        shape.current.id,
        colour,
        flip,
        shape.current.from,
        shape.current.to,
      );
    refresh();
  };
  const hand: BoardHand = {
    down: (at) => {
      if (!client || mode === "pick") return false;
      if (mode === "place") {
        if (!placed) return false;
        grab.current = [
          (at[0] * PAPER) / SIZE - placed.x,
          (at[1] * PAPER) / SIZE - placed.y,
        ];
        return;
      }
      if (tool === "fill") {
        const op = ["f", nextId(), colour, flip, at[0], at[1]] as const;
        // Tried here first: an open shape would leak, so nothing is sent.
        const tried = client.sync.view();
        client.sync.preview = [...op];
        const after = client.sync.view();
        client.sync.preview = null;
        if (after.every((ink, cell) => ink === tried[cell])) {
          if (tried[at[1] * SIZE + at[0]] !== colour)
            setSaid({ text: "سكّر الشكل أول، بعدين عبّيه", key: Date.now() });
          return false;
        }
        client.draw([...op]);
        refresh();
        return false;
      }
      if (tool === "pen" || tool === "rubber") {
        const start = tool === "pen" ? follow(at, at, near).at : at;
        soft.current = at;
        finger.current = at;
        stroke.current = new Stroke(
          tool === "pen" ? "p" : "r",
          nextId(),
          colour,
          flip,
          start[0],
          start[1],
        );
      } else {
        shape.current = { id: nextId(), from: at, to: at };
      }
      show();
    },
    move: (at) => {
      if (grab.current) {
        const inside = (value: number) => Math.max(0, Math.min(PAPER, value));
        const [x, y] = [
          inside((at[0] * PAPER) / SIZE - grab.current[0]),
          inside((at[1] * PAPER) / SIZE - grab.current[1]),
        ];
        setPlaced((now) => (now ? { ...now, x, y } : now));
        return;
      }
      if (stroke.current) {
        if (tool === "pen") {
          const next = follow(soft.current, at, near);
          finger.current = at;
          soft.current = next.soft;
          stroke.current.add(next.at[0], next.at[1]);
        } else {
          stroke.current.add(at[0], at[1]);
        }
      } else if (shape.current) {
        shape.current.to = at;
      } else {
        return;
      }
      show();
    },
    up: () => {
      grab.current = null;
      if (stroke.current) {
        // The calm pen is still behind the finger: it ends where that did, or
        // a shape would never close.
        if (tool === "pen") {
          const end = follow(finger.current, finger.current, near).at;
          stroke.current.add(end[0], end[1]);
        }
        for (let op = stroke.current.take(); op; op = stroke.current.take())
          client?.draw(op);
        stroke.current = null;
      } else if (shape.current && client?.sync.preview) {
        client.draw(client.sync.preview);
      }
      shape.current = null;
      if (client) client.sync.preview = null;
      refresh();
    },
  };

  const act = (op: "undo" | "clear") => {
    if (!client || stroke.current || shape.current) return;
    if (op === "undo") client.draw(["u"]);
    else if (client.sync.grid.some((ink) => ink >= 0))
      client.draw(["c", nextId()]);
    refresh();
  };
  const fit = (change: (now: Placed) => Partial<Placed>) =>
    setPlaced((now) => (now ? { ...now, ...change(now) } : now));
  const guarded = useRef(0);
  const guard = () => {
    // The press and its click are one tap.
    if (Date.now() - guarded.current < 600) return;
    guarded.current = Date.now();
    client?.guard();
  };

  const placing: {
    key: string;
    name: string;
    run: () => void;
  }[] = [
    {
      key: "big",
      name: "كبّره",
      run: () => fit(({ size }) => ({ size: Math.min(1100, size * 1.2) })),
    },
    {
      key: "small",
      name: "صغّره",
      run: () => fit(({ size }) => ({ size: Math.max(90, size / 1.2) })),
    },
    {
      key: "turn",
      name: "لِفّه",
      run: () => fit(({ turn }) => ({ turn: (turn + 30) % 360 })),
    },
    {
      key: "flip",
      name: "اقلبه",
      run: () => fit((now) => ({ flip: now.flip === 1 ? -1 : 1 })),
    },
    { key: "other", name: "غيّره", run: () => setMode("pick") },
    {
      key: "off",
      name: "شيله",
      run: () => {
        setPlaced(null);
        setMode("draw");
      },
    },
  ];

  let controls: ReactNode;
  if (mode === "pick") {
    controls = (
      <>
        <div
          role="group"
          aria-label="أشكال تشفّها"
          data-testid="eraser-tray"
          className={styles.shapes}
        >
          {tray.map((one) => (
            <button
              key={`${one.names[0]}:${one.d.slice(0, 24)}`}
              type="button"
              aria-label={one.names[0]}
              onClick={() => {
                setPlaced({
                  shape: one,
                  x: placed?.x ?? 500,
                  y: placed?.y ?? 500,
                  size: placed?.size ?? 420,
                  turn: 0,
                  flip: 1,
                });
                setMode("place");
              }}
            >
              <svg
                viewBox={one.size === 24 ? "-2 -2 28 28" : "0 0 1000 1000"}
                aria-hidden
                className="block size-full"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={one.d} vectorEffect="non-scaling-stroke" />
              </svg>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setMode(placed ? "place" : "draw")}
          className={styles.tool}
        >
          رجوع للرسم
        </button>
      </>
    );
  } else if (mode === "place") {
    controls = (
      <>
        <div className={styles.tools} data-columns="6">
          {placing.map(({ key, name, run }) => (
            <ToolButton
              key={key}
              name={name}
              testId={`eraser-place-${key}`}
              onClick={run}
            />
          ))}
        </div>
        <QuestionButton
          data-testid="eraser-trace"
          onClick={() => {
            setTool("pen");
            setMode("draw");
          }}
          className={styles.trace}
        >
          شفّه
        </QuestionButton>
      </>
    );
  } else {
    controls = (
      <>
        <div role="group" aria-label="الأدوات" className={styles.tools}>
          {TOOLS.map(({ tool: one, name }) => (
            <ToolButton
              key={one}
              name={name}
              pressed={tool === one}
              testId={`eraser-tool-${one}`}
              onClick={() => setTool(one)}
            />
          ))}
          <ToolButton
            name="مرآة"
            pressed={mirror}
            testId="eraser-tool-mirror"
            onClick={() => setMirror((on) => !on)}
          />
          <ToolButton
            name="أشكال"
            testId="eraser-tool-shapes"
            onClick={() => setMode(placed ? "place" : "pick")}
          />
          <ToolButton
            name="تراجع"
            testId="eraser-tool-undo"
            onClick={() => act("undo")}
          />
          <ToolButton
            name="من جديد"
            testId="eraser-tool-clear"
            onClick={() => act("clear")}
          />
        </div>
        <div role="group" aria-label="الألوان" className={styles.colours}>
          {DRAWING_COLOURS.map(({ name, hex }, index) => (
            <button
              key={hex}
              type="button"
              aria-label={name}
              aria-pressed={colour === index}
              onClick={() => {
                setColour(index);
                if (tool === "rubber") setTool("pen");
              }}
              style={{ background: hex }}
            />
          ))}
        </div>
      </>
    );
  }

  return (
    <QuestionFrame testId="eraser-phone-drawer" className={styles.page}>
      <EraserPageStage
        {...(timer ? { timer } : {})}
        title={word}
        line={said?.text ?? "بدون حروف ولا أرقام"}
      >
        <EraserBoard
          drawing={drawing}
          rivalSlot={rivalSlot}
          label="لوحة الرسم"
          rubber={drawing.rubber}
          hand={hand}
          className={cn(mirror && styles.mirrored)}
          paper={
            placed && (
              <svg
                viewBox={`0 0 ${PAPER} ${PAPER}`}
                aria-hidden
                data-testid="eraser-paper"
                data-placing={mode === "place"}
                className={styles.paper}
              >
                <g transform={place(placed)}>
                  <path d={placed.shape.d} vectorEffect="non-scaling-stroke" />
                </g>
              </svg>
            )
          }
        />
      </EraserPageStage>
      <QuestionSheet
        className={styles.sheet}
        tray={
          <GuardTray
            rival={drawing.rival}
            elapsedMs={elapsedMs}
            tint={tint}
            onGuard={guard}
          />
        }
      >
        {controls}
      </QuestionSheet>
    </QuestionFrame>
  );
}
