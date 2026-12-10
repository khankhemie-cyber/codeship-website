/**
 * Builders Robot Labs added for curriculum v1.2 (class packs, section 8):
 * Me-Bot hello, Robot photo spot, Go outside? and the stretch tiers. Every
 * solution here can be made with picture blocks.
 */
import { base, inZone, last, notYet, pass, type Mission, type World } from "../kit";
import { BUILDER_LABS } from "./builders";
import { blank, ledAt, semester, spotAt, steps } from "./shared";

const BS1 = semester("Builders", "S1", "S1 All About Me Page", ["Sequencing", "Outputs"]);
const BS2 = semester("Builders", "S2", "S2 Weather Helper", ["If / else", "Light sensor"]);
const ZARA = { who: "DJ Zara", face: "🎧" };
const DRESSING = { theme: "dressing" as const, decor: [{ kind: "mirror" as const, x: 20, y: 2, w: 60 }, { kind: "desk" as const, x: 15, y: 50 }, { kind: "balloon" as const, x: 88, y: 44, colour: "#AB47BC" }] };
const labWorld = (id: string): World => BUILDER_LABS.find((m) => m.id === id)!.world;

const ME_WORLD = (waves: number[] = []) => base({ w: 100, h: 60, robot: "scout", start: { x: 50, y: 40, heading: 90 }, waves, grid: false });

// ---- Robot photo spot: three photo spots in a row, a cartoon crowd by the middle one in tier 3.
const spot = (id: string, x: number, label: string) => ({ id, x, y: 14, w: 18, h: 26, colour: "yellow" as const, label });
const PHOTO_SCENE = (crowd = false) => ({
  theme: "studio" as const,
  decor: crowd ? [{ kind: "crowd" as const, x: 58, y: 48, w: 40 }, { kind: "lamp" as const, x: 12, y: 8 }] : [{ kind: "lamp" as const, x: 12, y: 8 }, { kind: "painting" as const, x: 90, y: 6 }],
  zoneIcons: { s1: "star" as const, s2: "star" as const, s3: "star" as const },
});
const photosIn = (trace: Parameters<Mission["check"]>[0], z: ReturnType<typeof spot>) => trace.stats.photos.filter((t) => inZone(spotAt(trace, t), z)).length;

const dark = (w: World) => w.light < 30;
// Go outside?: the same code on a bright, a cloudy and a dark mat.
const goWorld = (light: number, label: string): World =>
  base({
    w: 100, h: 40, robot: "scout", start: { x: 10, y: 20, heading: 0 }, light,
    zones: [{ id: "umbrella", x: 38, y: 8, w: 18, h: 24, colour: "blue", label: "Umbrella spot" }, { id: "sign", x: 66, y: 8, w: 26, h: 24, colour: "green", label: "Go outside" }],
    places: [{ x: 70, y: 5, label, kind: "flag" }],
  });
const GO_SCENE = { theme: "park" as const, decor: [{ kind: "tree" as const, x: 90, y: 34, r: 4 }, { kind: "cloud" as const, x: 30, y: 4 }, { kind: "bench" as const, x: 14, y: 34 }], zoneIcons: { sign: "park" as const } };
const stayedHome = (trace: Parameters<Mission["check"]>[0], world: World) => Math.hypot(last(trace).x - world.start.x, last(trace).y - world.start.y) < 6 && trace.stats.distance < 6;

export const BUILDER_V12: Mission[] = [
  // ======================================================== S1 · Class 1 · Me-Bot hello
  BS1(1, {
    id: "mebot-hello-1",
    title: "Me-Bot hello",
    story: { ...ZARA, says: "Time to introduce your Me-Bot! In this order: show its name, light its favourite colour, drive forward 20, turn all the way round, and beep." },
    goal: "Show your robot's name. Light your favourite colour. Drive forward 20. Turn all the way round. Beep. In that order.",
    hint: "show, light, forward 20, turn left 360, beep. A full turn is 360.",
    scene: DRESSING,
    world: ME_WORLD(),
    check(trace) {
      const t = (kind: string) => steps(trace).find((s) => s.kind === kind)?.t ?? Infinity;
      const screen = t("screen"), light = t("light"), move = t("move");
      const beep = trace.sounds.find((s) => s.kind === "beep")?.t ?? Infinity;
      if (screen === Infinity) return notYet("Show your robot's name on the screen first.");
      if (light === Infinity) return notYet("Light your favourite colour.");
      if (Math.abs(trace.stats.distance - 20) > 3) return notYet(`Drive forward 20. You drove ${Math.round(trace.stats.distance)}.`);
      if (trace.stats.turned < 355) return notYet(`Turn all the way round. You turned ${Math.round(trace.stats.turned)} degrees; a full turn is 360.`);
      if (beep === Infinity) return notYet("Finish with a beep.");
      if (!(screen < light && light < move && move < beep)) return notYet("Your steps are in a different order. Name, light, drive, turn, beep.");
      return pass("Name, colour, drive, spin, beep. Your Me-Bot has said hello!");
    },
    starter: blank("Me-Bot hello"),
  }),
  BS1(1, {
    id: "mebot-hello-2",
    title: "Me-Bot hello: show what you love",
    story: { ...ZARA, says: "Now make your Me-Bot show what YOU love, with a wait, a move, a light and a sound. A friend should be able to guess it. 7 or more blocks!" },
    goal: "Show what you love with 7 or more blocks. Use a wait, a move, a light and a sound.",
    hint: "Try: show, light, wait 1, forward, play note, light, beep. Add your own ideas!",
    scene: DRESSING,
    world: ME_WORLD(),
    check(trace) {
      const list = steps(trace);
      const has = (k: string) => list.some((s) => s.kind === k);
      if (list.length < 7) return notYet(`That's about ${list.length} steps. Use 7 or more blocks.`);
      if (!has("wait")) return notYet("Add a wait of 1 second or more between steps.");
      if (!has("move")) return notYet("Add a move: forward, backward or a turn.");
      if (!has("light")) return notYet("Add a light.");
      if (!has("sound")) return notYet("Add a sound: a beep or a note.");
      return pass("A whole show about what you love! Could your friend guess it?");
    },
    starter: blank("Me-Bot hello: show what you love"),
  }),
  BS1(1, {
    id: "mebot-hello-3",
    title: "Me-Bot hello: wave to start",
    story: { ...ZARA, says: "A friend will wave when it's time. Wait for the wave. Then do your hello routine, and finish back on the start square, facing the same way." },
    goal: "Wait for the wave. Do your routine, with a move. Finish on the start square facing the same way.",
    hint: "wait for a wave first. Whatever you drive forward, drive backward by the same amount. A full turn (360) ends facing the same way.",
    scene: DRESSING,
    world: ME_WORLD([2]),
    check(trace, world) {
      const f = last(trace);
      if (trace.stats.firstMoveAt >= 0 && trace.stats.firstMoveAt < 1.99) return notYet("Your Me-Bot moved before the wave. Put wait for a wave first.");
      if (!trace.stats.distance && !trace.stats.turned) return notYet("Do your routine: add a move.");
      if (!trace.frames.some((fr) => fr.led !== "off") && !trace.sounds.some((s) => s.kind === "beep" || s.kind === "note")) return notYet("Add a light or a sound to your routine.");
      const dh = Math.abs(((f.heading - world.start.heading + 540) % 360) - 180);
      if (Math.hypot(f.x - world.start.x, f.y - world.start.y) > 3) return notYet("Not back on the start square yet. Drive backward the same amount you drove forward.");
      if (dh > 10) return notYet("You are on the start square, but facing a different way. Finish facing the same way.");
      return pass("Wave, routine, and back on the start square. A tidy demo!");
    },
    starter: blank("Me-Bot hello: wave to start"),
  }),

  // ======================================================== S1 · Class 5 · Robot photo spot
  BS1(3, {
    id: "photo-spot-1",
    title: "Robot photo spot",
    story: { who: "Photographer Pia", face: "📸", says: "The page needs a photo of your robot, and only the robot! Never a face. Drive onto the yellow photo spot and take one photo." },
    goal: "Drive to the yellow photo spot and take one photo.",
    hint: "forward 40 puts the robot on the spot. Then take a photo.",
    scene: PHOTO_SCENE(),
    world: base({ w: 120, h: 50, robot: "scout", start: { x: 12, y: 27, heading: 0 }, zones: [spot("s1", 44, "Photo spot")] }),
    check(trace, world) {
      const n = photosIn(trace, world.zones[0] as ReturnType<typeof spot>);
      if (!trace.stats.photos.length) return notYet("Take a photo with the photo block when the robot is on the spot.");
      if (!n) return notYet("The photo was not on the spot. Drive onto the yellow spot first.");
      if (trace.stats.photos.length > 1) return notYet("Just one photo today. Take one on the spot.");
      return pass("Click! One photo of the robot, right on the spot.");
    },
    starter: blank("Robot photo spot"),
  }),
  BS1(3, {
    id: "photo-spot-2",
    title: "Two photo spots",
    story: { who: "Photographer Pia", face: "📸", says: "Two spots today! The page needs a photo of the robot at each one. Drive to the first spot, take a photo. Then the second, take a photo." },
    goal: "Take one photo on each of the two yellow spots.",
    hint: "forward 35, photo. Then forward some more, photo.",
    scene: PHOTO_SCENE(),
    world: base({ w: 130, h: 50, robot: "scout", start: { x: 12, y: 27, heading: 0 }, zones: [spot("s1", 36, "Spot 1"), spot("s2", 92, "Spot 2")] }),
    check(trace, world) {
      const [a, b] = world.zones as ReturnType<typeof spot>[];
      if (!photosIn(trace, a)) return notYet("No photo on spot 1 yet.");
      if (!photosIn(trace, b)) return notYet("No photo on spot 2 yet. Drive on and take one there.");
      if (trace.stats.photos.length > 2) return notYet("One photo at each spot is enough.");
      return pass("Two spots, two photos. The page will look great!");
    },
    starter: blank("Two photo spots"),
  }),
  BS1(3, {
    id: "photo-spot-3",
    title: "No faces in photos",
    story: { who: "Photographer Pia", face: "📸", says: "Three spots. But look: a cartoon crowd is standing by the middle one! A photo there would show faces, so it fails. Skip it, and take photos at the other two." },
    goal: "Take photos at the first and the last spot. Do not take a photo at the crowd spot.",
    hint: "Photo at spot 1. Drive past the crowd without a photo. Photo at spot 3.",
    scene: PHOTO_SCENE(true),
    world: base({ w: 130, h: 50, robot: "scout", start: { x: 12, y: 27, heading: 0 }, zones: [spot("s1", 30, "Spot 1"), spot("s2", 62, "Crowd"), spot("s3", 96, "Spot 3")] }),
    check(trace, world) {
      const [a, crowd, c] = world.zones as ReturnType<typeof spot>[];
      if (photosIn(trace, crowd)) return notYet("No faces in photos! The crowd spot can't have a photo. Skip it.");
      if (!photosIn(trace, a)) return notYet("No photo on spot 1 yet.");
      if (!photosIn(trace, c)) return notYet("No photo on spot 3 yet. Drive past the crowd and take one there.");
      return pass("You skipped the crowd and kept faces out. A safe photo shoot!");
    },
    starter: blank("No faces in photos"),
  }),

  // ======================================================== S2 · Class 1 · Find the shade stretch
  BS2(1, {
    id: "shade-record",
    title: "Find the shade stretch: record the reading",
    story: { who: "Sunny the sunflower", face: "🌻", says: "Detectives write down what they find! Record the light reading in the sun. Then find the shade, and record the reading again. The second number should be smaller." },
    goal: "Record the light reading before you drive, find the shade (repeat until dark), turn your light on, then record the reading again.",
    hint: "record light reading. repeat until dark: forward 2. light on. record light reading again.",
    scene: { theme: "meadow", decor: [{ kind: "cloud", x: 88, y: 8 }, { kind: "flower", x: 20, y: 8 }, { kind: "flower", x: 30, y: 44, colour: "#FFCA28" }] },
    world: labWorld("meadow-shade"),
    check(trace, world) {
      const shade = BUILDER_LABS.find((m) => m.id === "meadow-shade")!;
      const base1 = shade.check(trace, world);
      const rows = trace.data.filter((d) => /light/i.test(d.name) && typeof d.value === "number");
      if (rows.length < 2) return notYet("Record the light reading twice: once before you drive and once in the shade.");
      if (!base1.ok) return base1;
      if ((rows[rows.length - 1].value as number) >= (rows[0].value as number)) return notYet("The second reading should be darker than the first. Record it in the shade.");
      return pass(`Sun ${rows[0].value}, shade ${rows[rows.length - 1].value}. The numbers prove the shade is darker!`);
    },
    starter: blank("Find the shade stretch: record the reading"),
  }),

  // ======================================================== S2 · Class 5 · Go outside?
  BS2(3, {
    id: "go-outside-1",
    title: "Go outside?",
    story: { who: "Sunny the sunflower", face: "🌻", says: "If it's bright, go outside to the sign. If it's dark, stay inside with your light on. One program has to work on BOTH days!" },
    goal: "If it is bright, drive to the Go outside sign. If it is dark, stay put and turn your light on. The same blocks must work on a bright mat and a dark mat.",
    hint: "if light is bright (not dark): forward 60. else: light on. Check the light, not the day.",
    scene: GO_SCENE,
    world: goWorld(85, "Bright day"),
    variants: [{ label: "dark day", world: goWorld(12, "Dark day") }],
    check(trace, world) {
      if (dark(world)) {
        if (!stayedHome(trace, world)) return notYet("It is dark. Stay inside: don't drive.");
        return last(trace).led !== "off" ? pass("Dark: stayed in with the light on.") : notYet("It is dark. Turn your light on.");
      }
      return inZone(last(trace), world.zones[1]) ? pass("Bright: went outside to the sign!") : notYet("It is bright. Drive to the Go outside sign.");
    },
    starter: blank("Go outside?"),
  }),
  BS2(3, {
    id: "go-outside-2",
    title: "Go outside? Three kinds of day",
    story: { who: "Sunny the sunflower", face: "🌻", says: "Three kinds of day now! Bright: go to the Go outside sign. Cloudy: take an umbrella and go to the umbrella spot. Dark: stay in with your light on." },
    goal: "Bright: drive to the sign. Cloudy: drive to the umbrella spot. Dark: stay and light up. One program, three mats.",
    hint: "Bright is 70 or more. Cloudy is 30 or more. Use if, else if, else. Sign: forward 65. Umbrella: forward 40.",
    scene: GO_SCENE,
    world: goWorld(85, "Bright day"),
    variants: [{ label: "cloudy day", world: goWorld(48, "Cloudy day") }, { label: "dark day", world: goWorld(12, "Dark day") }],
    check(trace, world) {
      if (dark(world)) {
        if (!stayedHome(trace, world)) return notYet("It is dark. Stay inside: don't drive.");
        return last(trace).led !== "off" ? pass("Dark: stayed in with the light on.") : notYet("It is dark. Turn your light on.");
      }
      const target = world.light >= 70 ? world.zones[1] : world.zones[0];
      return inZone(last(trace), target) ? pass(world.light >= 70 ? "Bright: went outside to the sign!" : "Cloudy: umbrella spot!") : notYet(world.light >= 70 ? "It is bright. Drive to the Go outside sign." : "It is cloudy. Go to the umbrella spot, not the sign.");
    },
    starter: blank("Go outside? Three kinds of day"),
  }),
];
void ledAt;
