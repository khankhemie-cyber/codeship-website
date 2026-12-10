/**
 * CODEship Robot Lab simulator. Pure logic, no DOM, no timers: the student's
 * program calls the robot API synchronously, every call advances a virtual
 * clock, and the run produces a trace of frames that the page plays back.
 * The worker, the page and the acceptance tests all run this same file, so
 * what a test checks is exactly what a student sees.
 *
 * Units: centimetres and seconds. Heading is in degrees, 0 = facing right,
 * 90 = facing up the mat (turning left adds to the heading). Screen y grows
 * downward, so moving "up" subtracts from y.
 */

export type ColourName = "white" | "black" | "red" | "green" | "blue" | "yellow" | "purple" | "orange" | "pink" | "grey";
export type LedColour = "off" | "red" | "green" | "blue" | "yellow" | "white" | "purple";
export const LED_COLOURS: LedColour[] = ["off", "red", "green", "blue", "yellow", "white", "purple"];

/** The two buttons on the robot, like CyberPi's A and B (and Edison's buttons in the clinic). */
export type ButtonName = "a" | "b";
export const BUTTONS: ButtonName[] = ["a", "b"];
/** A friend presses a button at this time (seconds from the start of the run). */
export type Press = { t: number; button: ButtonName };

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type Zone = Rect & { colour: ColourName; label?: string; id?: string };
export type LightZone = Rect & { level: number; label?: string };
export type Item = { id: string; x: number; y: number; colour: ColourName; label?: string; kind?: ItemKind; /** What item_rgb() reads for this item (before noise). Defaults to a typical value for its colour. */ rgb?: [number, number, number] };
export type ItemKind = "block" | "package" | "fruit" | "flag" | "snack" | "bottle" | "kitten";
/** Things the robot collects (or cleans) just by driving over them. */
export type Collectible = Pt & { id: string; kind: "egg" | "gem" | "panel" | "treasure" | "star" | "pearl" | "mitten" | "ball" };
/** Things the robot sprays with water (spray()) when it faces them from close by. */
export type Target = Pt & { id: string; kind: "fire" | "plant" };
export const NOTES = ["C", "D", "E", "F", "G", "A", "B", "C2"] as const;
export type Note = (typeof NOTES)[number];
export const PEN_COLOURS = ["red", "blue", "green", "yellow", "purple", "orange", "black"] as const;
export type Place = Pt & { label: string; kind?: "flower" | "house" | "flag" | "spot"; id?: string; /** Seconds the robot must stay still here to finish it (flowers bloom). */ hold?: number };
export type RobotKind = "scout" | "racer" | "rover";

export type World = {
  /** Mat size in cm. */
  w: number;
  h: number;
  /** Black tape lines (polylines). */
  lines: { points: Pt[]; width?: number }[];
  /** Coloured floor areas. The colour sensor reads them. Later zones sit on top. */
  zones: Zone[];
  /** Solid obstacles. The distance sensor sees them; the robot can't drive through them. */
  walls: Rect[];
  /** Small objects the robot can pick up and drop. */
  items: Item[];
  /** Labels drawn on the mat (flowers, houses, flags). Decoration plus goal checks. */
  places: Place[];
  /** Room light, 0 (dark) to 100 (bright). */
  light: number;
  lightZones: LightZone[];
  /**
   * Seconds (from the start of the run) when a friend waves a hand in front
   * of the robot. Curriculum v1.2: the wave replaces the clap, like the
   * Edison obstacle sensor detecting a hand.
   */
  waves: number[];
  /**
   * When a friend presses button A or B (curriculum v1.2: matches CyberPi's
   * buttons). Like waves, a press waits until the program asks for it, so no
   * press is lost. Optional: most missions have none.
   */
  presses?: Press[];
  /**
   * Colour sensors get noisy when the room is dim: below this light level (0
   * to 100) the sensor sometimes reports a nearby colour instead of the real
   * one, more often the darker it is. Reads are repeatable (same run, same
   * mistakes) so a majority of three readings can fix them. Optional: most
   * missions have none.
   */
  dimColourBelow?: number;
  /** Passcodes visitors type, in order (next_code() hands them out one at a time). */
  codes?: string[];
  /** Chat messages a person sends the robot, in order (next_message()). */
  messages?: string[];
  /**
   * A practice vault: try_code(code) says whether the code opens it, and the
   * run counts the tries. The code is a string of digits, like "314".
   */
  vault?: { code: string };
  /**
   * item_rgb(): when the light is below `below`, readings are scaled by
   * `factor` (a dim lamp makes every colour look darker).
   */
  rgbDim?: { below: number; factor: number };
  collectibles?: Collectible[];
  targets?: Target[];
  /** Locked doors: solid until unlock() is called. */
  doors?: Rect[];
  /** Temperature in °C (temperature()), with hotter or colder patches. */
  temp?: number;
  heatZones?: (Rect & { temp: number })[];
  /** The robot starts holding this item. */
  startCarrying?: string;
  /** Distance sensor wobble in cm (0 = perfect). Deterministic, so runs repeat exactly. */
  distanceNoise: number;
  /** Show a 10 cm grid. */
  grid: boolean;
  start: { x: number; y: number; heading: number };
  robot: RobotKind;
};

export type Sensors = {
  lineLeft: boolean;
  lineRight: boolean;
  onLine: boolean;
  distance: number;
  obstacle: boolean;
  light: number;
  colour: ColourName;
  itemColour: ColourName | "none";
};

export type Frame = {
  t: number;
  x: number;
  y: number;
  heading: number;
  led: LedColour;
  display: string;
  carrying: string | null;
  /** Positions of items that have moved, by id (only the ones that differ from the world). */
  items: Record<string, Pt>;
  sensors: Sensors;
  bumped: boolean;
  /** Ids of collectibles, targets and held places finished so far. */
  done: string[];
  /** Pen colour while the pen is down. */
  pen: string | null;
  /** A thrown snack in flight: position on the mat and height above it (cm). */
  ball: { x: number; y: number; z: number } | null;
  spraying: boolean;
  /** When launch() was called (-1 = not yet). */
  launchAt: number;
  unlocked: boolean;
  /** When the last photo was taken (-1 = none yet). */
  photoAt: number;
};

export type LogLine = { t: number; text: string };
export type DataRow = { t: number; name: string; value: number | string };
export type SoundEvent = { t: number; kind: "beep" | "wave" | "note" | "launch" | "spray" | "toss" | "photo" | "unlock" | "collect" | "press"; note?: Note; button?: ButtonName };

export type RunStats = {
  distance: number;
  bumps: number;
  beeps: number;
  pickUps: number;
  drops: { t: number; id: string; x: number; y: number }[];
  /** First time the robot moved or turned (-1 if it never did). */
  firstMoveAt: number;
  /** Total degrees turned, either way. */
  turned: number;
  /** pick_up() calls that found nothing in reach. */
  missedPickUps: number;
  /** When each passcode / message was read. */
  codeReads: number[];
  messageReads: number[];
  collected: { id: string; t: number }[];
  sprayed: { id: string; t: number }[];
  notes: { note: Note; t: number }[];
  tosses: { x: number; y: number; t: number }[];
  launches: number[];
  /** When unlock() was called, and how many passcodes had been read by then. */
  unlocks: { t: number; codesRead: number }[];
  photos: number[];
  /** When waitForWave() was called, each time (so a missions can tell a wait inside a repeat from one above it). */
  waitCalls: number[];
  /** try_code() calls on the practice vault, in order. */
  tries: { code: string; ok: boolean; t: number }[];
  /** item_rgb() readings: the item in front (id, or "" if none) and the (r, g, b) the robot got. */
  rgbReads: { item: string; rgb: [number, number, number]; t: number }[];
  /** Centimetres driven with the pen down. */
  inked: number;
  /** Where the pen first went down. */
  penStart: Pt | null;
};

export type Trace = {
  frames: Frame[];
  log: LogLine[];
  data: DataRow[];
  sounds: SoundEvent[];
  stats: RunStats;
  /** Set when the run stopped early (time limit). Student errors are reported separately. */
  stoppedReason: string | null;
  endTime: number;
};

export const ROBOT_RADIUS: Record<RobotKind, number> = { scout: 4.5, racer: 6, rover: 7.5 };
/** Longest run, in simulated seconds. Stops a `while True:` that keeps driving forever. */
export const TIME_LIMIT = 180;
const FRAME_DT = 0.05;
const DEFAULT_SPEED = 15; // cm/s
const TURN_SPEED = 150; // degrees/s
const LINE_WIDTH = 2; // cm (real electrical tape is 1.5; a little wider is kinder on screen)
const LINE_SENSOR_FORWARD = 3.2;
const LINE_SENSOR_SIDE = 1.1;
const DISTANCE_MAX = 200;
const OBSTACLE_CM = 15;
const REACH = 7; // how far in front of the robot's edge it can grab or see an item
const COLLECT = 3; // how close (beyond the robot's edge) a collectible has to be
const SPRAY_REACH = 30; // the hose reaches this far in front of the robot
const TOSS_MAX = 150;
/** How fast driveFor() drives: 20 cm every second. */
export const DRIVE_FOR_SPEED = 20;
/** item_rgb() noise: each channel is off by up to this much. */
const RGB_NOISE = 8;
/** What the colour sensor reads for a plain item of each colour (r, g, b). */
export const TYPICAL_RGB: Record<ColourName, [number, number, number]> = {
  white: [240, 240, 240], black: [25, 25, 25], red: [205, 45, 45], green: [45, 160, 75], blue: [45, 85, 205],
  yellow: [235, 215, 55], purple: [130, 55, 165], orange: [230, 130, 35], pink: [230, 115, 165], grey: [128, 128, 128],
};
/** Most often a colour reading is wrong, in complete darkness. */
const DIM_WRONG_MAX = 0.45;
/** What a dim colour sensor mixes each colour up with. */
const CONFUSED_WITH: Record<ColourName, ColourName[]> = {
  red: ["orange", "pink"],
  orange: ["red", "yellow"],
  yellow: ["orange", "white"],
  green: ["blue", "grey"],
  blue: ["purple", "green"],
  purple: ["blue", "pink"],
  pink: ["red", "purple"],
  white: ["grey", "yellow"],
  grey: ["white", "black"],
  black: ["grey", "blue"],
};

export class TimeUp extends Error {
  constructor() {
    super(`Time's up: the robot ran for ${TIME_LIMIT} seconds, so the run was stopped. If you used a loop that never ends, that is fine; this is where it stops.`);
    this.name = "TimeUp";
  }
}

export class RobotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RobotError";
  }
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const round1 = (n: number) => Math.round(n * 10) / 10;

function inRect(p: Pt, r: Rect) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function distToSegment(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = a.x + t * dx;
  const cy = a.y + t * dy;
  return Math.hypot(p.x - cx, p.y - cy);
}

function circleHitsRect(c: Pt, r: number, rect: Rect) {
  const nx = Math.max(rect.x, Math.min(c.x, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(c.y, rect.y + rect.h));
  return Math.hypot(c.x - nx, c.y - ny) < r;
}

/** Distance along a ray to a rectangle's edge, or Infinity. */
function rayToRect(o: Pt, dx: number, dy: number, r: Rect) {
  let tmin = -Infinity;
  let tmax = Infinity;
  for (const [p, d, lo, hi] of [
    [o.x, dx, r.x, r.x + r.w],
    [o.y, dy, r.y, r.y + r.h],
  ] as const) {
    if (Math.abs(d) < 1e-9) {
      if (p < lo || p > hi) return Infinity;
    } else {
      let t1 = (lo - p) / d;
      let t2 = (hi - p) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return Infinity;
    }
  }
  if (tmax < 0) return Infinity;
  return tmin >= 0 ? tmin : 0;
}

/** Small deterministic pseudo-random sequence (same run, same wobble). */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Sim {
  readonly world: World;
  x: number;
  y: number;
  heading: number;
  t = 0;
  speed = DEFAULT_SPEED;
  led: LedColour = "off";
  display = "";
  carrying: string | null = null;
  bumped = false;
  items: Map<string, Pt>;
  frames: Frame[] = [];
  log: LogLine[] = [];
  data: DataRow[] = [];
  sounds: SoundEvent[] = [];
  stats: RunStats = {
    distance: 0, bumps: 0, beeps: 0, pickUps: 0, drops: [], firstMoveAt: -1, turned: 0, missedPickUps: 0, codeReads: [], messageReads: [],
    collected: [], sprayed: [], notes: [], tosses: [], launches: [], unlocks: [], photos: [], waitCalls: [], tries: [], rgbReads: [], inked: 0, penStart: null,
  };
  done = new Set<string>();
  pen: string | null = null;
  ball: { x: number; y: number; z: number } | null = null;
  spraying = false;
  launchAt = -1;
  unlocked = false;
  photoAt = -1;
  private stillSince = 0;
  private wavesSeen = 0;
  /** Presses already handed to the program, per button. */
  private pressesSeen: Record<ButtonName, number> = { a: 0, b: 0 };
  private rand: () => number;
  private colourRand: () => number;
  private rgbRand: () => number;
  readonly radius: number;

  constructor(world: World) {
    this.world = world;
    this.x = world.start.x;
    this.y = world.start.y;
    this.heading = world.start.heading;
    this.items = new Map(world.items.map((it) => [it.id, { x: it.x, y: it.y }]));
    this.radius = ROBOT_RADIUS[world.robot];
    this.rand = mulberry32(20270112);
    this.colourRand = mulberry32(20270113);
    this.rgbRand = mulberry32(20270114);
    if (world.startCarrying) this.carrying = world.startCarrying;
    for (const w of world.waves ?? []) this.sounds.push({ t: w, kind: "wave" });
    for (const p of world.presses ?? []) this.sounds.push({ t: p.t, kind: "press", button: p.button });
    this.snap();
  }

  // ---------- sensing ----------

  private floorAt(p: Pt): ColourName {
    for (const line of this.world.lines) {
      const half = (line.width ?? LINE_WIDTH) / 2;
      for (let i = 1; i < line.points.length; i++) {
        if (distToSegment(p, line.points[i - 1], line.points[i]) <= half) return "black";
      }
    }
    for (let i = this.world.zones.length - 1; i >= 0; i--) {
      if (inRect(p, this.world.zones[i])) return this.world.zones[i].colour;
    }
    return "white";
  }

  private sensorPoint(forward: number, side: number): Pt {
    const h = rad(this.heading);
    // "side" positive = robot's left.
    return {
      x: this.x + Math.cos(h) * forward - Math.sin(h) * side,
      y: this.y - Math.sin(h) * forward - Math.cos(h) * side,
    };
  }

  private rawDistance(): number {
    const h = rad(this.heading);
    const dx = Math.cos(h);
    const dy = -Math.sin(h);
    const front = this.sensorPoint(this.radius, 0);
    let best = Infinity;
    const W = this.world;
    const edges: Rect[] = [
      { x: -10, y: -10, w: W.w + 20, h: 10 },
      { x: -10, y: W.h, w: W.w + 20, h: 10 },
      { x: -10, y: 0, w: 10, h: W.h },
      { x: W.w, y: 0, w: 10, h: W.h },
    ];
    for (const r of [...this.solids(), ...edges]) best = Math.min(best, rayToRect(front, dx, dy, r));
    return Math.min(DISTANCE_MAX, best);
  }

  /**
   * The object the gripper can reach: just in front of the robot, or under
   * its front half (a child who counts squares to the toy drives right up
   * onto it, and that has to count as reaching it).
   */
  private itemInReach(): string | null {
    let bestId: string | null = null;
    let bestD = Infinity;
    const front = this.sensorPoint(this.radius + REACH / 2, 0);
    const h = rad(this.heading);
    for (const [id, p] of this.items) {
      if (id === this.carrying) continue;
      const dx = p.x - this.x;
      const dy = p.y - this.y;
      const along = dx * Math.cos(h) - dy * Math.sin(h);
      const side = Math.abs(dx * Math.sin(h) + dy * Math.cos(h));
      const inFront = Math.hypot(p.x - front.x, p.y - front.y) <= REACH;
      const underFront = along >= -this.radius / 2 && along <= this.radius + REACH && side <= this.radius;
      const d = Math.hypot(p.x - front.x, p.y - front.y);
      if ((inFront || underFront) && d < bestD) {
        bestD = d;
        bestId = id;
      }
    }
    return bestId;
  }

  private solids(): Rect[] {
    return this.unlocked ? this.world.walls : [...this.world.walls, ...(this.world.doors ?? [])];
  }

  temperature(): number {
    let t = this.world.temp ?? 20;
    for (const z of this.world.heatZones ?? []) if (inRect(this, z)) t = z.temp;
    return t;
  }

  /** Watts from the solar panels: 40 for each clean one. */
  power(): number {
    return (this.world.collectibles ?? []).filter((c) => c.kind === "panel" && this.done.has(c.id)).length * 40;
  }

  lightLevel(): number {
    let level = this.world.light;
    for (const z of this.world.lightZones) if (inRect(this, z)) level = z.level;
    return level;
  }

  sensors(): Sensors {
    const lineLeft = this.floorAt(this.sensorPoint(LINE_SENSOR_FORWARD, LINE_SENSOR_SIDE)) === "black";
    const lineRight = this.floorAt(this.sensorPoint(LINE_SENSOR_FORWARD, -LINE_SENSOR_SIDE)) === "black";
    const onLine = this.floorAt(this.sensorPoint(LINE_SENSOR_FORWARD, 0)) === "black";
    const distance = Math.round(this.rawDistance());
    const reach = this.itemInReach();
    const itemColour = reach ? this.world.items.find((i) => i.id === reach)!.colour : "none";
    return {
      lineLeft,
      lineRight,
      onLine,
      distance,
      obstacle: distance < OBSTACLE_CM,
      light: this.lightLevel(),
      colour: this.floorAt(this) === "black" ? "black" : this.floorAt(this),
      itemColour,
    };
  }

  // ---------- frames ----------

  private snap() {
    const moved: Record<string, Pt> = {};
    for (const it of this.world.items) {
      const p = this.items.get(it.id)!;
      if (p.x !== it.x || p.y !== it.y) moved[it.id] = { x: round1(p.x), y: round1(p.y) };
    }
    this.frames.push({
      done: [...this.done],
      pen: this.pen,
      ball: this.ball,
      spraying: this.spraying,
      launchAt: this.launchAt,
      unlocked: this.unlocked,
      photoAt: this.photoAt,
      t: Math.round(this.t * 1000) / 1000,
      x: round1(this.x),
      y: round1(this.y),
      heading: round1(this.heading),
      led: this.led,
      display: this.display,
      carrying: this.carrying,
      items: moved,
      sensors: this.sensors(),
      bumped: this.bumped,
    });
  }

  private tick(dt: number, moved = false) {
    this.t += dt;
    if (this.carrying) {
      const p = this.sensorPoint(this.radius + 2.5, 0);
      this.items.set(this.carrying, p);
    }
    for (const c of this.world.collectibles ?? []) {
      if (!this.done.has(c.id) && Math.hypot(c.x - this.x, c.y - this.y) <= this.radius + COLLECT) {
        this.done.add(c.id);
        this.stats.collected.push({ id: c.id, t: this.t });
        this.sounds.push({ t: this.t, kind: "collect" });
      }
    }
    // held places (a flower blooms when the robot stays beside it long enough)
    if (moved) this.stillSince = this.t;
    for (const p of this.world.places) {
      if (!p.hold || !p.id || this.done.has(p.id)) continue;
      if (Math.hypot(p.x - this.x, p.y - this.y) <= this.radius + 4 && this.t - this.stillSince >= p.hold - 1e-6) this.done.add(p.id);
    }
    this.snap();
    if (this.t > TIME_LIMIT) throw new TimeUp();
  }

  private markMove() {
    if (this.stats.firstMoveAt < 0) this.stats.firstMoveAt = this.t;
  }

  private collides(x: number, y: number) {
    const r = this.radius;
    const W = this.world;
    if (x - r < 0 || y - r < 0 || x + r > W.w || y + r > W.h) return true;
    return this.solids().some((w) => circleHitsRect({ x, y }, r, w));
  }

  // ---------- the robot API (each call advances time) ----------

  private num(v: unknown, name: string): number {
    const n = Number(v);
    if (!Number.isFinite(n)) {
      const got = typeof v === "number" && Number.isNaN(v) ? "NaN (not a number). Check the maths or the variable that made it" : typeof v === "undefined" ? "nothing (undefined)" : JSON.stringify(v);
      throw new RobotError(`${name} needs a number, but got ${got}.`);
    }
    return n;
  }

  drive(cm: unknown) {
    let remaining = this.num(cm, "forward");
    const dir = remaining < 0 ? -1 : 1;
    remaining = Math.abs(remaining);
    this.markMove();
    this.bumped = false;
    while (remaining > 1e-6) {
      const step = Math.min(remaining, this.speed * FRAME_DT);
      const h = rad(this.heading);
      const nx = this.x + Math.cos(h) * step * dir;
      const ny = this.y - Math.sin(h) * step * dir;
      if (this.collides(nx, ny)) {
        this.bumped = true;
        this.stats.bumps++;
        this.tick(FRAME_DT);
        return false;
      }
      this.x = nx;
      this.y = ny;
      this.stats.distance += step;
      if (this.pen) this.stats.inked += step;
      remaining -= step;
      this.tick(step / this.speed, true);
    }
    return true;
  }

  turn(deg: unknown) {
    let remaining = this.num(deg, "turn");
    const dir = remaining < 0 ? -1 : 1;
    remaining = Math.abs(remaining);
    this.markMove();
    while (remaining > 1e-6) {
      const step = Math.min(remaining, TURN_SPEED * FRAME_DT);
      this.heading = (((this.heading + step * dir) % 360) + 360) % 360;
      this.stats.turned += step;
      remaining -= step;
      this.tick(step / TURN_SPEED, true);
    }
  }

  wait(seconds: unknown) {
    let s = Math.max(0, this.num(seconds, "wait"));
    while (s > 1e-6) {
      const step = Math.min(s, FRAME_DT * 4);
      s -= step;
      this.tick(step);
    }
  }

  setSpeed(cmPerSecond: unknown) {
    const n = this.num(cmPerSecond, "set speed");
    this.speed = Math.max(2, Math.min(40, n));
  }

  setLed(colour: unknown) {
    const c = String(colour).toLowerCase() as LedColour;
    if (!LED_COLOURS.includes(c)) throw new RobotError(`The light can be ${LED_COLOURS.join(", ")}. "${colour}" isn't one of them.`);
    this.led = c;
    this.tick(0.05);
  }

  setDisplay(text: unknown) {
    this.display = String(text ?? "").slice(0, 24);
    this.tick(0.05);
  }

  beep() {
    this.sounds.push({ t: this.t, kind: "beep" });
    this.stats.beeps++;
    this.wait(0.3);
  }

  pickUp(): boolean {
    if (this.carrying) {
      this.tick(0.2);
      return false;
    }
    const id = this.itemInReach();
    this.tick(0.3);
    if (!id) {
      this.stats.missedPickUps++;
      return false;
    }
    this.carrying = id;
    this.stats.pickUps++;
    this.tick(0.2);
    return true;
  }

  drop(): boolean {
    if (!this.carrying) {
      this.tick(0.2);
      return false;
    }
    const id = this.carrying;
    const p = this.sensorPoint(this.radius + 3, 0);
    this.items.set(id, p);
    this.carrying = null;
    this.stats.drops.push({ t: this.t, id, x: round1(p.x), y: round1(p.y) });
    this.tick(0.3);
    return true;
  }

  penDown(colour: unknown = "blue") {
    const c = String(colour ?? "blue").toLowerCase();
    if (!(PEN_COLOURS as readonly string[]).includes(c)) throw new RobotError(`The pen can be ${PEN_COLOURS.join(", ")}. "${colour}" isn't one of them.`);
    this.pen = c;
    if (!this.stats.penStart) this.stats.penStart = { x: this.x, y: this.y };
    this.tick(0.1);
  }

  penUp() {
    this.pen = null;
    this.tick(0.1);
  }

  play(note: unknown) {
    const n = String(note ?? "").toUpperCase() as Note;
    if (!(NOTES as readonly string[]).includes(n)) throw new RobotError(`play() knows the notes ${NOTES.join(", ")}. "${note}" isn't one of them.`);
    this.sounds.push({ t: this.t, kind: "note", note: n });
    this.stats.notes.push({ note: n, t: this.t });
    this.wait(0.45);
  }

  /** Throw the snack the robot is holding (or a snack from its basket) cm forward. */
  toss(cm: unknown) {
    const d = Math.max(0, Math.min(TOSS_MAX, this.num(cm, "toss")));
    const h = rad(this.heading);
    const from = this.sensorPoint(this.radius + 1, 0);
    const to = { x: from.x + Math.cos(h) * d, y: from.y - Math.sin(h) * d };
    this.sounds.push({ t: this.t, kind: "toss" });
    const flight = 0.4 + d / 100;
    const steps = Math.max(4, Math.round(flight / FRAME_DT));
    for (let k = 1; k <= steps; k++) {
      const f = k / steps;
      this.ball = { x: round1(from.x + (to.x - from.x) * f), y: round1(from.y + (to.y - from.y) * f), z: round1(4 * (5 + d * 0.1) * f * (1 - f)) };
      this.tick(flight / steps);
    }
    this.stats.tosses.push({ x: round1(to.x), y: round1(to.y), t: this.t });
    this.ball = { x: round1(to.x), y: round1(to.y), z: 0 };
    this.tick(0.2);
  }

  /** Spray water straight ahead (reaches about 30 cm). */
  spray() {
    this.sounds.push({ t: this.t, kind: "spray" });
    this.spraying = true;
    const h = rad(this.heading);
    for (const tg of this.world.targets ?? []) {
      if (this.done.has(tg.id)) continue;
      const dx = tg.x - this.x;
      const dy = tg.y - this.y;
      const along = dx * Math.cos(h) - dy * Math.sin(h);
      const side = Math.abs(dx * Math.sin(h) + dy * Math.cos(h));
      if (along > 0 && along <= this.radius + SPRAY_REACH && side <= 8) {
        this.done.add(tg.id);
        this.stats.sprayed.push({ id: tg.id, t: this.t });
      }
    }
    this.wait(1);
    this.spraying = false;
    this.tick(0.05);
  }

  launch() {
    if (this.launchAt < 0) this.launchAt = this.t;
    this.stats.launches.push(this.t);
    this.sounds.push({ t: this.t, kind: "launch" });
    this.wait(0.5);
  }

  unlock() {
    this.unlocked = true;
    this.stats.unlocks.push({ t: this.t, codesRead: this.stats.codeReads.length });
    this.sounds.push({ t: this.t, kind: "unlock" });
    this.wait(0.6);
  }

  photo() {
    this.photoAt = this.t;
    this.stats.photos.push(this.t);
    this.sounds.push({ t: this.t, kind: "photo" });
    this.wait(0.5);
  }

  /** Drive straight at a steady 20 cm every second, for this many seconds. */
  driveFor(seconds: unknown) {
    const n = this.num(seconds, "drive for");
    const old = this.speed;
    this.speed = DRIVE_FOR_SPEED;
    try {
      return this.drive(DRIVE_FOR_SPEED * n);
    } finally {
      this.speed = old;
    }
  }

  /**
   * Try a code on the practice vault. Gives true when it is right (the door
   * opens). A code can be a list of digits like [3, 1, 4] or text like "314".
   */
  tryCode(code: unknown): boolean {
    const vault = this.world.vault;
    if (!vault) throw new RobotError("There is no vault here to try a code on.");
    let text: string;
    if (typeof code === "string" || typeof code === "number") text = String(code).replace(/\D/g, "");
    else if (code && typeof (code as Iterable<unknown>)[Symbol.iterator] === "function") text = Array.from(code as Iterable<unknown>).map((d) => String(d).replace(/\D/g, "")).join("");
    else throw new RobotError("try_code needs a code, like [3, 1, 4].");
    this.tick(0.1);
    const ok = text === vault.code;
    this.stats.tries.push({ code: text, ok, t: Math.round(this.t * 10) / 10 });
    if (ok && !this.unlocked) {
      this.unlocked = true;
      this.stats.unlocks.push({ t: this.t, codesRead: this.stats.codeReads.length });
      this.sounds.push({ t: this.t, kind: "unlock" });
    }
    return ok;
  }

  /**
   * The colour sensor's raw reading of the object in front: three numbers
   * (red, green, blue), 0 to 255. Each reading wobbles a little, and a dim
   * room (World.rgbDim) makes every colour darker. [0, 0, 0] with nothing there.
   */
  itemRgb(): [number, number, number] {
    this.tick(0.1);
    const id = this.itemInReach();
    let rgb: [number, number, number] = [0, 0, 0];
    if (id) {
      const item = this.world.items.find((i) => i.id === id)!;
      const typical = item.rgb ?? TYPICAL_RGB[item.colour];
      const dim = this.world.rgbDim && this.lightLevel() < this.world.rgbDim.below ? this.world.rgbDim.factor : 1;
      rgb = typical.map((v) => Math.max(0, Math.min(255, Math.round(v * dim + (this.rgbRand() * 2 - 1) * RGB_NOISE)))) as [number, number, number];
    }
    this.stats.rgbReads.push({ item: id ?? "", rgb, t: Math.round(this.t * 10) / 10 });
    return rgb;
  }

  /** Wait until the next wave. Returns false (after a short wait) if nobody waves again. */
  waitForWave(): boolean {
    this.stats.waitCalls.push(Math.round(this.t * 10) / 10);
    const next = (this.world.waves ?? [])[this.wavesSeen];
    if (next === undefined) {
      this.wait(1);
      return false;
    }
    if (next > this.t) this.wait(next - this.t);
    this.wavesSeen++;
    return true;
  }

  private buttonName(b: unknown): ButtonName {
    const name = String(b ?? "").toLowerCase();
    if (name !== "a" && name !== "b") throw new RobotError(`The robot has buttons "a" and "b". "${b}" isn't one of them.`);
    return name;
  }

  /** The scheduled presses of one button, in order. */
  private pressTimes(button: ButtonName): number[] {
    return (this.world.presses ?? []).filter((p) => p.button === button).map((p) => p.t).sort((x, y) => x - y);
  }

  /**
   * Wait for a button press. With a button ("a" or "b") it waits for the next
   * press of that one and gives its name. With none it waits for whichever
   * comes first. Gives "" (after a short wait) when nobody presses again.
   */
  waitForButton(button?: unknown): ButtonName | "" {
    const which: ButtonName[] = button === undefined || button === null || button === "" ? BUTTONS : [this.buttonName(button)];
    let best: { t: number; b: ButtonName } | null = null;
    for (const b of which) {
      const next = this.pressTimes(b)[this.pressesSeen[b]];
      if (next !== undefined && (!best || next < best.t)) best = { t: next, b };
    }
    if (!best) {
      this.wait(1);
      return "";
    }
    if (best.t > this.t) this.wait(best.t - this.t);
    this.pressesSeen[best.b]++;
    return best.b;
  }

  /** True once for each press of the button since the last check (so presses can be counted). */
  pressed(button: unknown): boolean {
    const b = this.buttonName(button);
    this.tick(0.02);
    const next = this.pressTimes(b)[this.pressesSeen[b]];
    if (next !== undefined && next <= this.t) {
      this.pressesSeen[b]++;
      return true;
    }
    return false;
  }

  /** The next passcode a visitor types, or "" when nobody else is waiting. */
  nextCode(): string {
    const list = this.world.codes ?? [];
    const i = this.stats.codeReads.length;
    this.tick(0.3);
    if (i >= list.length) return "";
    this.stats.codeReads.push(this.t);
    return list[i];
  }

  /** The next chat message, or "" when the conversation is over. */
  nextMessage(): string {
    const list = this.world.messages ?? [];
    const i = this.stats.messageReads.length;
    this.tick(0.3);
    if (i >= list.length) return "";
    this.stats.messageReads.push(this.t);
    return list[i];
  }

  /** True once for each wave that has happened since the last check (so waves can be counted). */
  waved(): boolean {
    this.tick(0.02);
    const next = (this.world.waves ?? [])[this.wavesSeen];
    if (next !== undefined && next <= this.t) {
      this.wavesSeen++;
      return true;
    }
    return false;
  }

  // Sensor reads take a moment, like a real robot, so a loop that only
  // reads sensors still moves the clock and can't spin forever.
  readTemperature(): number {
    this.tick(0.02);
    return this.temperature();
  }

  readPower(): number {
    this.tick(0.02);
    return this.power();
  }

  /**
   * In dim light the colour sensor sometimes guesses a nearby colour (see
   * World.dimColourBelow). The chance grows as the light falls.
   */
  private noisyColour(colour: ColourName | "none"): ColourName | "none" {
    const below = this.world.dimColourBelow;
    if (!below || colour === "none") return colour;
    const light = this.lightLevel();
    if (light >= below) return colour;
    const chance = DIM_WRONG_MAX * Math.min(1, (below - light) / below);
    if (this.colourRand() >= chance) return colour;
    const options = CONFUSED_WITH[colour];
    return options[Math.floor(this.colourRand() * options.length)];
  }

  read<K extends keyof Sensors>(key: K): Sensors[K] {
    this.tick(0.02);
    const s = this.sensors();
    if (key === "colour" || key === "itemColour") return this.noisyColour(s[key] as ColourName | "none") as Sensors[K];
    if (key === "distance" && this.world.distanceNoise > 0) {
      const wobble = (this.rand() * 2 - 1) * this.world.distanceNoise;
      return Math.max(0, Math.round(s.distance + wobble)) as Sensors[K];
    }
    return s[key];
  }

  print(text: string) {
    this.log.push({ t: Math.round(this.t * 10) / 10, text });
  }

  record(name: unknown, value: unknown) {
    const v = typeof value === "number" ? value : Number.isFinite(Number(value)) ? Number(value) : String(value);
    this.data.push({ t: Math.round(this.t * 10) / 10, name: String(name), value: v });
    this.tick(0.05);
  }

  trace(stoppedReason: string | null): Trace {
    return {
      frames: this.frames,
      log: this.log,
      data: this.data,
      sounds: this.sounds.sort((a, b) => a.t - b.t),
      stats: this.stats,
      stoppedReason,
      endTime: this.t,
    };
  }
}

/** Names students use, per language, mapped onto the simulator. */
export function robotApi(sim: Sim) {
  const s = sim;
  return {
    forward: (cm: number) => s.drive(cm),
    backward: (cm: number) => s.drive(-Number(cm)),
    turnLeft: (deg: number) => s.turn(deg),
    turnRight: (deg: number) => s.turn(-Number(deg)),
    wait: (sec: number) => s.wait(sec),
    setSpeed: (n: number) => s.setSpeed(n),
    led: (c: string) => s.setLed(c),
    display: (text: unknown) => s.setDisplay(text),
    beep: () => s.beep(),
    pickUp: () => s.pickUp(),
    drop: () => s.drop(),
    waitForWave: () => s.waitForWave(),
    waved: () => s.waved(),
    waitForButton: (button?: string) => s.waitForButton(button),
    pressed: (button: string) => s.pressed(button),
    lineLeft: () => s.read("lineLeft"),
    lineRight: () => s.read("lineRight"),
    onLine: () => s.read("onLine"),
    distance: () => s.read("distance"),
    obstacle: () => s.read("obstacle"),
    light: () => s.read("light"),
    colour: () => s.read("colour"),
    itemColour: () => s.read("itemColour"),
    record: (name: string, value: unknown) => s.record(name, value),
    nextCode: () => s.nextCode(),
    nextMessage: () => s.nextMessage(),
    penDown: (colour?: string) => s.penDown(colour),
    penUp: () => s.penUp(),
    play: (note: string) => s.play(note),
    toss: (cm: number) => s.toss(cm),
    spray: () => s.spray(),
    launch: () => s.launch(),
    unlock: () => s.unlock(),
    photo: () => s.photo(),
    driveFor: (seconds: number) => s.driveFor(seconds),
    tryCode: (code: unknown) => s.tryCode(code),
    itemRgb: () => s.itemRgb(),
    temperature: () => s.readTemperature(),
    power: () => s.readPower(),
    print: (...parts: unknown[]) => s.print(parts.map(String).join(" ")),
  };
}

export type RobotApi = ReturnType<typeof robotApi>;

/** Python spellings (snake_case) for the same functions. */
export const PYTHON_NAMES: Record<string, keyof RobotApi> = {
  forward: "forward",
  backward: "backward",
  turn_left: "turnLeft",
  turn_right: "turnRight",
  wait: "wait",
  set_speed: "setSpeed",
  led: "led",
  display: "display",
  beep: "beep",
  pick_up: "pickUp",
  drop: "drop",
  wait_for_wave: "waitForWave",
  waved: "waved",
  wait_for_button: "waitForButton",
  pressed: "pressed",
  line_left: "lineLeft",
  line_right: "lineRight",
  on_line: "onLine",
  distance: "distance",
  obstacle: "obstacle",
  light: "light",
  colour: "colour",
  color: "colour",
  item_colour: "itemColour",
  item_color: "itemColour",
  record: "record",
  next_code: "nextCode",
  next_message: "nextMessage",
  pen_down: "penDown",
  pen_up: "penUp",
  play: "play",
  toss: "toss",
  spray: "spray",
  launch: "launch",
  unlock: "unlock",
  photo: "photo",
  drive_for: "driveFor",
  try_code: "tryCode",
  item_rgb: "itemRgb",
  temperature: "temperature",
  power: "power",
};

/** The JavaScript names, in the order the reference card lists them. */
export const JS_NAMES = Object.keys(robotApi(null as unknown as Sim)) as (keyof RobotApi)[];

/** Student code saved before curriculum v1.2 called the old trigger names; they now mean the wave. */
export function migrateCode(code: string): string {
  return code.replace(/\bwaitForClap\(/g, "waitForWave(").replace(/\bwait_for_clap\(/g, "wait_for_wave(").replace(/\bclapped\(/g, "waved(");
}
