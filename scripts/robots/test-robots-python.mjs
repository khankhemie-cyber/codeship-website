// Python acceptance tests for /tools/robots, through the real Pyodide (from
// node_modules) and the same python.ts the browser worker uses.
//   npm run test:robots:python
import "../blocks/ts-resolve.mjs";
import { loadPyodide } from "pyodide";
const { createPythonRunner } = await import("../../src/components/tools/robots/python.ts");
const { MISSIONS, missionById } = await import("../../src/components/tools/robots/missions.ts");

const run = createPythonRunner(await loadPyodide());
let failed = 0, passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

const SOLUTIONS = {
  "fruit-factory": `
import math
x, y, h = 70, 50, 180

def face(target):
    global h
    d = (target - h + 540) % 360 - 180
    if d > 0:
        turn_left(d)
    else:
        turn_right(-d)
    h = target

def go_to(tx, ty):
    global x, y
    dx, dy = tx - x, ty - y
    dist = math.hypot(dx, dy)
    if dist < 0.01:
        return
    face(math.degrees(math.atan2(-dy, dx)))
    forward(dist)
    x, y = tx, ty

crate_y = {"red": 19, "orange": 50, "yellow": 81}
for row in [19, 50, 81, 112]:
    go_to(41, row)
    face(180)
    c = item_colour()
    print("Found", c)
    pick_up()
    cy = crate_y.get(c, 112)
    go_to(70, row)
    go_to(70, cy)
    go_to(127, cy)
    face(0)
    drop()
    go_to(100, cy)
`,
  "volcano-survey": `
readings = []
for i in range(18):
    forward(10)
    t = temperature()
    readings.append(t)
    record("temp", t)
print("Hottest:", max(readings))
print("Mean:", sum(readings) / len(readings))
`,
  "treasure-vault": `
def is_strong(code):
    has_letter = any(ch.isalpha() for ch in code)
    has_digit = any(ch.isdigit() for ch in code)
    has_symbol = any(not ch.isalnum() for ch in code)
    return len(code) >= 12 and has_letter and has_digit and has_symbol

code = next_code()
while code != "":
    if is_strong(code):
        print("Accepted")
        unlock()
        forward(90)
        break
    else:
        print("Rejected:", code)
        beep()
    code = next_code()
`,
  "space-station": `
actions = {"forward": forward, "left": turn_left, "right": turn_right}
message = next_message()
while message != "":
    parts = message.split()
    word = parts[0]
    if word == "stop":
        break
    if word == "photo":
        photo()
    elif word in actions and len(parts) == 2 and parts[1].isdigit():
        actions[word](int(parts[1]))
    else:
        display("Sorry, I can't help")
    message = next_message()
`,
  "solar-farm": `
record("power", power())
forward(120)
turn_right(90)
forward(55)
turn_right(90)
forward(105)
record("power", power())
`,
  "beach-toss": `
towels = 4
length = 22
distance_cm = towels * length
print("Distance:", distance_cm)
toss(distance_cm)
`,
  "rocket-countdown": `
time_left = 5
def tick():
    global time_left
    display(time_left)
    wait(1)
    time_left -= 1
while time_left > 0:
    tick()
launch()
backward(35)
`,
  "coral-reef": `
while not obstacle():
    forward(2)
drop()
led("green")
`,
  "paint-a-square": `
pen_down("purple")
for i in range(4):
    forward(30)
    turn_left(90)
pen_up()
beep()
`,
};

for (const [id, code] of Object.entries(SOLUTIONS)) {
  test(`python ${id}: solution passes`, () => {
    const m = missionById(id);
    const { trace, error } = run(code, m.world);
    assert(!error, error);
    const r = m.check(trace, m.world);
    assert(r.ok, r.message);
  });
}
test("python print goes to the robot log with a time", () => {
  const { trace } = run('forward(10)\nprint("hello", 3)', missionById("sandbox").world);
  assert(trace.log.length === 1 && trace.log[0].text === "hello 3" && trace.log[0].t > 0.5, JSON.stringify(trace.log));
});
test("python while True is stopped by the time limit, not an error", () => {
  const { trace, error } = run("while True:\n    turn_left(10)", missionById("sandbox").world);
  assert(!error, error);
  assert(/Time's up/.test(trace.stoppedReason || ""), "no time-up");
});
test("python NameError points at the student's line", () => {
  const { error } = run("forward(10)\nturnleft(90)", missionById("sandbox").world);
  assert(/line 2/.test(error) && /NameError/.test(error), error);
});
test("python RobotError is readable", () => {
  const { error } = run('led("pink")', missionById("sandbox").world);
  assert(/RobotError: The light can be/.test(error), error);
});
test("python IndentationError is shown as Python reports it", () => {
  const { error } = run("for i in range(3):\nforward(1)", missionById("sandbox").world);
  assert(/IndentationError/.test(error), error);
});
test("runner is reusable across runs (state resets)", () => {
  const a = run("forward(10)", missionById("sandbox").world);
  const b = run("forward(10)", missionById("sandbox").world);
  assert(JSON.stringify(a.trace) === JSON.stringify(b.trace), "runs differ");
});


test("python: wait_for_wave() and waved() (curriculum v1.2 hand wave)", () => {
  const world = { ...missionById("sandbox").world, waves: [1, 1.5, 2] };
  const { trace, error } = run(`wait_for_wave()\nwait(2)\nn = 1\nwhile waved():\n    n += 1\nif n == 3:\n    unlock()\nelif n == 2:\n    beep()\nelse:\n    display("Locked")\nprint(n)\n`, world);
  assert(!error, error);
  assert(trace.log.some((l) => l.text.trim() === "3") && trace.stats.unlocks.length === 1, JSON.stringify(trace.log));
});
test("python: an old wait_for_clap() program silently runs as wait_for_wave()", () => {
  const { error } = run("wait_for_clap()\n", missionById("wave-concert").world);
  assert(!error, error);
});
test("python: Wave-code lock passes with counted waves and if / elif / else", () => {
  const m = missionById("wave-code-lock");
  const code = `for round in range(3):\n    wait(3)\n    waves = 0\n    while waved():\n        waves += 1\n    if waves == 3:\n        unlock()\n        forward(98)\n        break\n    elif waves < 3:\n        display("Too few")\n        beep()\n    else:\n        display("Too many")\n        beep()\n`;
  const { trace, error } = run(code, m.world);
  assert(!error, error);
  const r = m.check(trace, m.world);
  assert(r.ok, r.message);
  assert(!m.check(run(m.starter.py, m.world).trace, m.world).ok, "starter passes");
});
test("python: Wave-start concert passes with wait_for_wave()", () => {
  const m = missionById("wave-concert");
  const { trace, error } = run(`wait_for_wave()\nforward(55)\nplay("C")\nplay("E")\nplay("G")\n`, m.world);
  assert(!error, error);
  assert(m.check(trace, m.world).ok, m.check(trace, m.world).message);
});

test("python: wait_for_button() and pressed() (buttons A and B, curriculum v1.2)", () => {
  const world = { ...missionById("sandbox").world, lightZones: [], presses: [{ t: 1, button: "a" }, { t: 2, button: "b" }, { t: 3, button: "a" }] };
  const { trace, error } = run(`first = wait_for_button("a")\nprint(first)\nwait(5)\nn = 0\nwhile pressed("a"):\n    n += 1\nprint(n, pressed("b"))\nprint(repr(wait_for_button()))\n`, world);
  assert(!error, error);
  assert(trace.log.map((l) => l.text.trim()).join("|") === "a|1 True|''", JSON.stringify(trace.log));
});
test("python: Fix the robot passes once the wrong turn is swapped", () => {
  const m = missionById("fix-robot-1");
  const bug = run(m.starter.py, m.world);
  assert(!m.check(bug.trace, m.world).ok, "starter passes");
  const { trace, error } = run("forward(50)\nturn_right(90)\nforward(30)\n", m.world);
  assert(!error && m.check(trace, m.world).ok, m.check(trace, m.world).message);
});
test("python: colour() is noisy in a dim room, and only there", () => {
  const w = (light) => ({ ...missionById("sandbox").world, lines: [], walls: [], lightZones: [], presses: [], light, dimColourBelow: 30, zones: [{ x: 0, y: 0, w: 160, h: 110, colour: "red" }] });
  const code = "for i in range(100):\n    print(colour())\n";
  const bright = run(code, w(80)).trace.log.map((l) => l.text.trim());
  const dim = run(code, w(5)).trace.log.map((l) => l.text.trim());
  assert(bright.every((c) => c === "red") && dim.some((c) => c !== "red"), `${new Set(dim)}`);
});


const pass = (id, code) => {
  const m = missionById(id);
  const { trace, error } = run(code, m.world);
  assert(!error, `${id}: ${error}`);
  const r = m.check(trace, m.world);
  assert(r.ok, `${id}: ${r.message}`);
};
test("python v1.2: Engineers wave-sequence lock, Hash vault and Practice vault", () => {
  pass("wave-sequence-lock", `ok = False\nfor attempt in range(3):\n    if ok:\n        break\n    wait(3)\n    a = 0\n    while waved():\n        a += 1\n    wait(3)\n    b = 0\n    while waved():\n        b += 1\n    if a == 2 and b == 3:\n        unlock()\n        forward(98)\n        ok = True\n    else:\n        display("Wrong")\n        beep()\n`);
  pass("hash-vault", missionById("hash-vault").starter.py.replace("    # multiply by 5, then add 2\n    pass", "    return n * 5 + 2").replace("    # compare toy_hash(int(code)) with stored\n    code = next_code()", "    if toy_hash(int(code)) == stored:\n        unlock()\n        forward(98)\n        break\n    beep()\n    code = next_code()"));
  pass("practice-vault-1", `tries = 0\ndone = False\nfor a in range(1, 6):\n    for b in range(1, 6):\n        for c in range(1, 6):\n            if not done:\n                tries += 1\n                if try_code([a, b, c]):\n                    done = True\n                    display(tries)\n`);
});
test("python v1.2: Engineers colour readings, Night shift and Nearest average (item_rgb gives a tuple)", () => {
  const sorter = (id, tail) => missionById(id).starter.py + tail;
  const LOOP = `for i in range(4):\n    go_to(41, ROWS[i])\n    face(180)\n    label = classify(item_rgb())\n    pick_up()\n    go_to(70, ROWS[i])\n    go_to(70, crate_y[label])\n    go_to(127, crate_y[label])\n    face(0)\n    drop()\n    go_to(100, crate_y[label])\n`;
  pass("colour-readings", sorter("colour-readings", `for i in range(4):\n    go_to(41, ROWS[i])\n    face(180)\n    for k in range(5):\n        r, g, b = item_rgb()\n        record(names[i], str(r) + "," + str(g) + "," + str(b))\n`));
  const CLASSIFY = missionById("night-shift-1").starter.py.split("right = 0")[0];
  const nearest = missionById("nearest-average");
  pass("nearest-average", nearest.starter.py + `averages = {}\nfor label, rgb in training:\n    if label not in averages:\n        averages[label] = [0, 0, 0, 0]\n    for i in range(3):\n        averages[label][i] += rgb[i]\n    averages[label][3] += 1\ndef classify(rgb):\n    best, best_d = "", 1e9\n    for label, a in averages.items():\n        d = sum((rgb[i] - a[i] / a[3]) ** 2 for i in range(3))\n        if d < best_d:\n            best_d, best = d, label\n    return best\n` + LOOP);
  const night = missionById("night-shift-1");
  const r1 = run(night.starter.py + "print(2)\n", night.world);
  assert(!r1.error, r1.error);
  assert(CLASSIFY.length > 100, "night shift starter should hold the classifier");
  const bright = r1.trace.stats.rgbReads.filter((x) => x.item).length;
  assert(bright === 4, `read ${bright} items`);
});
test("python: drive_for(seconds) and try_code are in Python", () => {
  pass("snack-cart-1", `speed = 20\nseconds = 3\nprint(speed * seconds)\ndrive_for(seconds)\n`);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
