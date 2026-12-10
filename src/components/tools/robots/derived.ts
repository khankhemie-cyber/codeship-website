/**
 * Robot Lab missions that stretch one of the semester challenges (curriculum
 * v1.2 class packs: "Egg hunt after the wave", "Dance party stretch" and so
 * on). Each keeps the challenge's mat and adds one rule, so a learner meets
 * the same place again with a harder job. The challenges themselves stay in
 * missions.ts; they are handed in here to avoid a circular import.
 */
import { inZone, notYet, pass, type Mission, type Trace } from "./kit";
import { screenSeq, spotAt } from "./labs/shared";

type Challenges = Record<"eggHunt" | "concert" | "disco" | "nightTrain" | "rocket" | "beachToss", Mission>;

/** When the robot had turned a full 355 degrees in all (-1 if it never did). */
function spinDoneAt(trace: Trace): number {
  let total = 0;
  for (let i = 1; i < trace.frames.length; i++) {
    const d = trace.frames[i].heading - trace.frames[i - 1].heading;
    total += Math.abs(((d + 540) % 360) - 180);
    if (total >= 355) return trace.frames[i].t;
  }
  return -1;
}

const startedEarly = (t: Parameters<Mission["check"]>[0], sec: number) => t.stats.firstMoveAt >= 0 && t.stats.firstMoveAt < sec - 0.01;

export function deriveMissions(c: Challenges): Mission[] {
  const { eggHunt, disco, nightTrain, rocket } = c;
  const tunnels = nightTrain.world.lightZones;
  return [
    {
      ...eggHunt,
      id: "egg-hunt-wave",
      title: "Egg hunt after the wave",
      story: { who: "Farmer Rosa", face: "👩‍🌾", says: "Same egg hunt, but wait for my wave first! Then count the 3 eggs with a beep each, and park in the basket." },
      goal: "Wait for the wave first. Then stop on each egg and beep once. Park in the basket.",
      hint: "Start with wait for a wave. Then forward 20, beep, three times, and drive on to the basket.",
      challenge: undefined,
      world: { ...eggHunt.world, waves: [3] },
      check: (trace, world) => (startedEarly(trace, 3) ? notYet("You left before the wave. Put wait for a wave first.") : eggHunt.check(trace, world)),
      starter: { js: "// Egg hunt after the wave\nwaitForWave();\n", py: "# Egg hunt after the wave\nwait_for_wave()\n" },
    },
    {
      ...disco,
      id: "dance-caption",
      title: "Dance party stretch: add a caption",
      story: { who: "DJ Zara", face: "🎧", says: "Same dance party hello, but now add a caption! After the spin, show a new message on the screen: a thank-you for the crowd." },
      goal: "Do your dance party hello. After the spin, show a second message on the screen.",
      hint: "Your hello stays the same. After turn 360, add one more show block with a caption.",
      challenge: undefined,
      check(trace, world) {
        const first = disco.check(trace, world);
        if (!first.ok) return first;
        const seq = screenSeq(trace);
        const done = spinDoneAt(trace);
        const after = trace.frames.find((f) => f.t >= done && f.display && f.display !== seq[0]);
        if (seq.length < 2 || !after) return notYet("Add a caption: a second show block after the spin.");
        return pass("A hello AND a caption after the spin. The crowd can read it!");
      },
      starter: { js: '// Dance party stretch: add a caption\ndisplay("Hi!");\n', py: '# Dance party stretch: add a caption\ndisplay("Hi!")\n' },
    },
    {
      ...disco,
      id: "dance-twice",
      title: "Dance party stretch: do it twice",
      story: { who: "DJ Zara", face: "🎧", says: "Encore! Do the whole dance party hello twice. The second time, use a different light colour so the crowd can tell them apart." },
      goal: "Do the whole routine twice: show the name, flash colours, beep and spin. The second time, use a different light colour.",
      hint: "Do your hello, then do it again. In the second one, change a light colour.",
      challenge: undefined,
      check(trace, world) {
        const first = disco.check(trace, world);
        if (!first.ok) return first;
        if (trace.stats.turned < 715 || trace.stats.beeps < 2) return notYet("Do the whole routine twice: two spins and two beeps.");
        const done = spinDoneAt(trace);
        const before = new Set(trace.frames.filter((f) => f.t <= done && f.led !== "off").map((f) => f.led));
        const after = new Set(trace.frames.filter((f) => f.t > done && f.led !== "off").map((f) => f.led));
        if (![...after].some((c) => !before.has(c))) return notYet("The second time needs a light colour you did not use the first time.");
        return pass("Twice, with a new colour the second time. Encore, encore!");
      },
      starter: { js: '// Dance party stretch: do it twice\ndisplay("Hi!");\n', py: '# Dance party stretch: do it twice\ndisplay("Hi!")\n' },
    },
    {
      ...nightTrain,
      id: "train-record",
      title: "Train through the tunnels: write down the dark",
      story: { who: "Conductor Kofi", face: "🧑‍✈️", says: "Engineers keep a logbook! Drive the whole line with your headlight working, and record the light reading inside each tunnel. The Data tab is your logbook." },
      goal: "Do the train run (light on in the tunnels, off outside). Also record a light reading inside each tunnel.",
      hint: "Add record light reading in the dark branch of your if / else, so it only happens inside a tunnel.",
      challenge: undefined,
      check(trace, world) {
        const first = nightTrain.check(trace, world);
        if (!first.ok) return first;
        const rows = trace.data.filter((d) => /light/i.test(d.name) && typeof d.value === "number");
        const missing = tunnels.findIndex((z) => !rows.some((r) => inZone(spotAt(trace, r.t), { ...z, x: z.x + 3, w: z.w - 3, colour: "black" }) && (r.value as number) < 30));
        if (missing >= 0) return notYet(`No light reading from tunnel ${missing + 1} yet. Record the light while you are inside it.`);
        return pass("A reading from every tunnel in your logbook. Ready for the page!");
      },
      starter: { js: "// Train through the tunnels: write down the dark\nfor (let i = 0; i < 10; i++) {\n  forward(2);\n}\n", py: "# Train through the tunnels: write down the dark\nfor i in range(10):\n    forward(2)\n" },
    },
    {
      ...rocket,
      id: "rocket-log",
      title: "Rocket countdown: write the log",
      story: { who: "Commander Lin", face: "👩‍🚀", says: "Mission control wants a log! Do the same countdown, but print a log line each second so we can read it back after launch." },
      goal: "Count down 5 to 1 on the screen, and also print a log line each second. Then launch and reverse onto the viewing deck.",
      hint: "Put a print line inside the function that shows the time, so every second writes one line.",
      check(trace, world) {
        const first = rocket.check(trace, world);
        if (!first.ok) return first;
        const lines = trace.log.length;
        return lines >= 5 ? pass("Five countdown lines in the log, one per second. Now there is proof.") : notYet(`Print a log line every second: ${lines} of 5 so far.`);
      },
      starter: { js: "// Rocket countdown: write the log\nlet time = 5;\ndisplay(time);\n", py: "# Rocket countdown: write the log\ntime = 5\ndisplay(time)\n" },
    },
    {
      ...rocket,
      id: "rocket-alert",
      title: "Rocket countdown: the alert",
      story: { who: "Commander Lin", face: "👩‍🚀", says: "Add an alert! When the count reaches the end, play a 3-note alert before the launch so the crew knows." },
      goal: "Count down 5 to 1, play a 3-note alert at the end, then launch and reverse onto the viewing deck.",
      hint: "Write alert() as its own function: play three notes. Call it after the last number, before launch().",
      check(trace, world) {
        const first = rocket.check(trace, world);
        if (!first.ok) return first;
        const at = trace.stats.launches[0] ?? Infinity;
        const notes = trace.sounds.filter((x) => (x.kind === "note" || x.kind === "beep") && x.t <= at).length;
        const late = trace.sounds.filter((x) => (x.kind === "note" || x.kind === "beep") && x.t <= at && x.t >= at - 3).length;
        if (notes < 3) return notYet("Play 3 notes for the alert before the launch.");
        return late >= 3 ? pass("Countdown, a 3-note alert, then liftoff!") : notYet("Play the alert at the end of the countdown, just before the launch.");
      },
      starter: { js: "// Rocket countdown: the alert\nfunction alert3() {\n  // play 3 notes\n}\nlet time = 5;\n", py: "# Rocket countdown: the alert\ndef alert3():\n    # play 3 notes\n    pass\n\ntime = 5\n" },
    },
    {
      ...rocket,
      id: "signal-loop",
      title: "Signal colours: in a loop",
      story: { who: "Commander Lin", face: "👩‍🚀", says: "The space station asks for the signal three times in a row. Use your flash(colour) function inside a loop of 3." },
      goal: "Write flash(colour). Send red, green, blue, and repeat the whole signal 3 times with a loop.",
      hint: 'for (let i = 0; i < 3; i++) { flash("red"); flash("green"); flash("blue"); }',
      challenge: undefined,
      scene: { theme: "rooftop", decor: [{ kind: "dish", x: 15, y: 12 }, { kind: "moon", x: 85, y: 10, r: 4 }] },
      world: { ...rocket.world, w: 100, h: 60, start: { x: 50, y: 32, heading: 90 }, zones: [] },
      check(trace) {
        const seq: string[] = [];
        for (const f of trace.frames) if (f.led !== "off" && seq[seq.length - 1] !== f.led) seq.push(f.led);
        const want = "red,green,blue,red,green,blue,red,green,blue";
        return seq.join(",").includes(want) ? pass("Three full signals from one function and one loop.") : notYet(seq.length ? `Your signal was ${seq.join(", ")}. Send red, green, blue three times.` : "Call flash() for red, green, blue, inside a loop of 3.");
      },
      starter: { js: "// Signal colours: in a loop\nfunction flash(colour) {\n  led(colour);\n  wait(0.5);\n  led(\"off\");\n  wait(0.2);\n}\n", py: "# Signal colours: in a loop\ndef flash(colour):\n    led(colour)\n    wait(0.5)\n    led(\"off\")\n    wait(0.2)\n" },
    },
  ];
}
