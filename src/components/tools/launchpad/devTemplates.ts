/**
 * Launchpad starters for Developers (curriculum v1.2): the Homework Timer in
 * steps (Semester 1) and the Snack Calculator in steps (Semester 2). Each is
 * the page from that class's mini-lesson, with the job left to write and the
 * Level up and Boss notes as comments at the bottom. Nothing here is real
 * data: every number is made up.
 */
import type { Files } from "./lib";

const CSS = `body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 24px;
  background: #0A2342;
  color: white;
  text-align: center;
}
h1 { color: #F4D734; }
.card {
  max-width: 420px;
  margin: 16px auto;
  padding: 20px;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 14px;
}
#out, #clock { font-size: 40px; font-weight: bold; margin: 12px 0; }
input {
  font-size: 20px;
  width: 6em;
  padding: 6px;
  border-radius: 8px;
  border: none;
  margin: 4px;
}
button {
  background: #F4D734;
  color: #0A2342;
  border: none;
  border-radius: 8px;
  padding: 10px 18px;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  margin: 4px;
}
`;

const mk = (html: string, js: string): Files => ({ html, css: CSS, js });

const notes = (level: string, boss: string) => `\n// LEVEL UP: ${level}\n// BOSS: ${boss}\n`;

/* ---------------------------------------------------------------- Homework Timer (Semester 1) */

const timer1 = mk(
  `<h1>Homework Timer</h1>
<div class="card">
  <p>Subject: <strong id="subject"></strong></p>
  <p>Minutes: <strong id="minutes"></strong></p>
</div>
`,
  `let subject = "Maths";
let minutes = 20;

document.getElementById("subject").textContent = subject;
document.getElementById("minutes").textContent = minutes;
` + notes("change minutes and see the page change.", "add a second variable, then show both in one sentence."),
);

const timer2 = mk(
  `<h1>Homework Timer</h1>
<div class="card">
  <p id="clock">20:00</p>
</div>
`,
  `let minutes = 20;

function showTime() {
  // show the minutes on the page
}

// call showTime() here
` + notes("show the minutes and the seconds.", "show the time with a zero in front of single digits, like 20:05."),
);

const timer3 = mk(
  `<h1>Homework Timer</h1>
<div class="card">
  <p id="clock">5</p>
  <button id="start">Start</button>
</div>
`,
  `let seconds = 5;

function tick() {
  // take 1 away and show it
}

// make Start run tick() once a second:
// document.getElementById("start").onclick = ...
` + notes("stop at 0 so it never counts below zero.", "show Time's up! at 0."),
);

const timer4 = mk(
  `<h1>Homework Timer</h1>
<div class="card">
  <p id="clock">5</p>
  <button id="start">Start</button>
  <button id="reset">Reset</button>
</div>
`,
  `let seconds = 5;
let timer = null;

function show() {
  document.getElementById("clock").textContent = seconds;
}

function tick() {
  if (seconds > 0) {
    seconds = seconds - 1;
    show();
  }
}

function resetTimer() {
  // put seconds back to 5 and show it
}

document.getElementById("start").onclick = function () {
  if (timer === null) {
    timer = setInterval(tick, 1000);
  }
};
document.getElementById("reset").onclick = resetTimer;

// TEST TABLE (fill in what you expect, then check):
// press   | expect
// Start   |
// 1 tick  |
// 2 ticks |
// Reset   |
// Start   |
// 6 ticks |
` + notes("add a Pause and a Resume button.", "stop the buttons working when they should not (disabled)."),
);

const timer5 = mk(
  `<h1>Homework Timer</h1>
<div class="card">
  <p id="clock">Time is up!</p>
  <div id="lamp" style="width:60px;height:60px;border-radius:50%;background:#555;margin:auto"></div>
  <button id="go">Alarm</button>
</div>
`,
  `function flashOnce() {
  const lamp = document.getElementById("lamp");
  lamp.style.background = "#F4D734";
  setTimeout(function () {
    lamp.style.background = "#555";
  }, 300);
}

function alarm(times) {
  // flash the lamp this many times, 600 ms apart
}

// Boss helper, ready to use: plays a short beep this many times.
function playBeeps(times) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  for (let i = 0; i < times; i++) {
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.start(ctx.currentTime + i * 0.5);
    osc.stop(ctx.currentTime + i * 0.5 + 0.2);
  }
}

document.getElementById("go").onclick = function () {
  alarm(3);
};
` + notes("flash 3 times, then stop.", "also call playBeeps(3) (browsers only play sound after a click)."),
);

const timer6 = mk(
  `<h1>Homework Timer</h1>
<div class="card">
  <p id="clock">5</p>
  <p id="sessions">Sessions: 0</p>
  <button id="start">Start</button>
</div>
`,
  `let seconds = 5;
let sessions = 0;

function show() {
  document.getElementById("clock").textContent = seconds;
}

function tick() {
  if (seconds > 0) {
    seconds = seconds - 1;
    show();
  }
}

function plural(n) {
  // return "session" when n is 1, otherwise "sessions"
}

function minutesFocused(sessions, length) {
  // return sessions times length
}

document.getElementById("start").onclick = function () {
  setInterval(tick, 1000);
};
` + notes("use plural(sessions) in the Sessions line.", "show minutesFocused(sessions, 25) too."),
);

const bugged = mk(
  `<h1>Bugged Timer</h1>
<div class="card">
  <p id="clock">5</p>
  <button id="start">Start</button>
</div>
<p>Open the console. Find the three bugs.</p>
`,
  `let start = 6;
let seconds = start;

function alarm(times) {
  console.log("Beep! x" + times);
}

function tick() {
  seconds = seconds - 2;
  document.getElementById("clock").textContent = seconds;
  alarm(1);
}

document.getElementById("start").onclick = function () {
  setInterval(tick, 1000);
};
` + notes("fix all three bugs and write one sentence for each.", "write a test table that would have caught them."),
);

const timerFinish = mk(
  `<h1>Homework Timer</h1>
<div class="card">
  <p id="clock">5</p>
  <p id="sessions">Sessions: 0</p>
  <button id="start">Start</button>
  <button id="reset">Reset</button>
</div>
`,
  `let seconds = 5;
let timer = null;

function show() {
  document.getElementById("clock").textContent = seconds;
}

function tick() {
  if (seconds > 0) {
    seconds = seconds - 1;
    show();
  }
  if (seconds === 0) {
    clearInterval(timer);
    timer = null;
    alert("Time is up!");
  }
}

document.getElementById("start").onclick = function () {
  if (timer === null) {
    timer = setInterval(tick, 1000);
  }
};
document.getElementById("reset").onclick = function () {
  clearInterval(timer);
  timer = null;
  seconds = 5;
  show();
};

// PLAN (not code yet): add a session counter.
// 1. let sessions = 0;
// 2. each time the timer reaches 0, sessions = sessions + 1
// 3. show "Sessions: " + sessions on the page
` + notes("add the session counter from the plan.", "show how many minutes you focused."),
);

/* ---------------------------------------------------------------- Snack Calculator (Semester 2) */

const snack1 = mk(
  `<h1>Snack Calculator</h1>
<div class="card">
  <p>Per serving: <strong id="per"></strong> g</p>
  <p>Servings: <strong id="servings"></strong></p>
  <p>Total: <strong id="total"></strong></p>
</div>
`,
  `let perServing = 40;
let servings = 3;

function show(id, value) {
  document.getElementById(id).textContent = value;
}

show("per", perServing);
show("servings", servings);
// work out the total and show it:
// let total = ...
// show("total", total);
` + notes("show the total in a sentence.", "show the total for 3 different servings."),
);

const snack2 = mk(
  `<h1>Snack Calculator</h1>
<div class="card">
  <p>Per serving: 40 g</p>
  <input id="box" type="number" value="2">
  <button id="add">Add</button>
  <p id="out">0</p>
</div>
`,
  `let perServing = 40;

document.getElementById("add").onclick = function () {
  const typed = document.getElementById("box").value;
  // BUG: typed is text, so this joins instead of adding
  document.getElementById("out").textContent = typed + 4;
};
` + notes("fix the bug so it adds a number.", "show a message if the box is empty."),
);

const snack3 = mk(
  `<h1>Snack Calculator</h1>
<div class="card">
  <input id="box" type="number" value="3">
  <button id="add">Add</button>
  <p id="out">0</p>
</div>
`,
  `const perServing = 40;

function totalGrams(servings) {
  // return the grams for this many servings
}

document.getElementById("add").onclick = function () {
  const servings = Number(document.getElementById("box").value);
  document.getElementById("out").textContent = totalGrams(servings);
};
` + notes("show the unit: g.", "give the answer in kg when it is 1000 or more."),
);

const snack4 = mk(
  `<h1>Snack Calculator</h1>
<div class="card">
  <input id="box" type="number" value="3">
  <button id="add">Add</button>
  <p id="out">0</p>
</div>
`,
  `const perServing = 45; // BUG: the label says 40 g

function totalGrams(servings) {
  return perServing * servings;
}

document.getElementById("add").onclick = function () {
  const servings = Number(document.getElementById("box").value);
  // shows only the number
  document.getElementById("out").textContent = totalGrams(servings);
};
` + notes("show the number with g after it.", "also show how many whole 100 g bags it fills, and what is left (use / and %)."),
);

const average = mk(
  `<h1>Average Calculator</h1>
<div class="card">
  <input id="a" type="number" value="10">
  <input id="b" type="number" value="20">
  <input id="c" type="number" value="30">
  <button id="add">Add</button>
  <p id="out">0</p>
</div>
`,
  `function average(a, b, c) {
  // return the mean of the three numbers
}

document.getElementById("add").onclick = function () {
  const a = Number(document.getElementById("a").value);
  const b = Number(document.getElementById("b").value);
  const c = Number(document.getElementById("c").value);
  document.getElementById("out").textContent = average(a, b, c);
};
` + notes("round to 2 decimal places.", "show the biggest and smallest score as well."),
);

const predict = mk(
  `<h1>Prediction Calculator</h1>
<div class="card">
  <p>Speed (cm per second): <input id="speed" type="number" value="20"></p>
  <p>Seconds: <input id="seconds" type="number" value="3"></p>
  <button id="go">Predict</button>
  <p id="out">0</p>
</div>
`,
  `function predictDistance(speed, seconds) {
  // distance = speed times time
}

function timeNeeded(distance, speed) {
  // time = distance divided by speed
}

document.getElementById("go").onclick = function () {
  const speed = Number(document.getElementById("speed").value);
  const seconds = Number(document.getElementById("seconds").value);
  document.getElementById("out").textContent = predictDistance(speed, seconds) + " cm";
};
` + notes("show timeNeeded for a blanket 70 cm away.", "what happens when speed is 0? Show a message."),
);

const predictErrors = mk(
  `<h1>Prediction with Errors</h1>
<div class="card">
  <p>Predicted: <input id="predicted" type="number" value="60"></p>
  <p>Measured: <input id="measured" type="number" value="54"></p>
  <button id="go">Check</button>
  <p id="out">0</p>
</div>
<table border="1" style="margin:auto">
  <tr><th>Run</th><th>Predicted</th><th>Measured</th><th>Error</th></tr>
  <tr><td>1</td><td>60</td><td>54</td><td></td></tr>
  <tr><td>2</td><td>60</td><td>60</td><td></td></tr>
  <tr><td>3</td><td>60</td><td>66</td><td></td></tr>
</table>
`,
  `function error(measured, predicted) {
  // measured minus predicted
}

document.getElementById("go").onclick = function () {
  const predicted = Number(document.getElementById("predicted").value);
  const measured = Number(document.getElementById("measured").value);
  document.getElementById("out").textContent = error(measured, predicted);
};
` + notes("fill in the Error column by hand, then check with error().", "write averageError(e1, e2, e3). Do the errors cancel?"),
);

const snackFinish = mk(
  `<h1>Snack Calculator</h1>
<div class="card">
  <input id="box" type="number" value="3">
  <button id="add">Add</button>
  <p id="out">0 g</p>
</div>
`,
  `const perServing = 40;

function totalGrams(servings) {
  return perServing * servings;
}

document.getElementById("add").onclick = function () {
  const typed = document.getElementById("box").value;
  if (typed === "") {
    document.getElementById("out").textContent = "Type a number first";
    return;
  }
  document.getElementById("out").textContent = totalGrams(Number(typed)) + " g";
};
` + notes("show how many 100 g bags it fills, and what is left.", "add an average of three runs from the robot."),
);

export const DEV_TEMPLATES: { id: string; names: { en: string; fr: string }; files: Files }[] = [
  { id: "timer-1", names: { en: "Homework timer: step 1", fr: "Minuteur de devoirs : étape 1" }, files: timer1 },
  { id: "timer-2", names: { en: "Homework timer: step 2", fr: "Minuteur de devoirs : étape 2" }, files: timer2 },
  { id: "timer-3", names: { en: "Homework timer: step 3", fr: "Minuteur de devoirs : étape 3" }, files: timer3 },
  { id: "timer-4", names: { en: "Homework timer: step 4", fr: "Minuteur de devoirs : étape 4" }, files: timer4 },
  { id: "timer-5", names: { en: "Homework timer: step 5", fr: "Minuteur de devoirs : étape 5" }, files: timer5 },
  { id: "timer-6", names: { en: "Homework timer: step 6", fr: "Minuteur de devoirs : étape 6" }, files: timer6 },
  { id: "timer-bugged", names: { en: "Bugged timer", fr: "Minuteur avec bogues" }, files: bugged },
  { id: "timer-finish", names: { en: "Homework timer: finished", fr: "Minuteur de devoirs : terminé" }, files: timerFinish },
  { id: "snack-1", names: { en: "Snack calculator: step 1", fr: "Calculatrice de collations : étape 1" }, files: snack1 },
  { id: "snack-2", names: { en: "Snack calculator: step 2", fr: "Calculatrice de collations : étape 2" }, files: snack2 },
  { id: "snack-3", names: { en: "Snack calculator: step 3", fr: "Calculatrice de collations : étape 3" }, files: snack3 },
  { id: "snack-4", names: { en: "Snack calculator: step 4", fr: "Calculatrice de collations : étape 4" }, files: snack4 },
  { id: "average", names: { en: "Average calculator", fr: "Calculatrice de moyenne" }, files: average },
  { id: "predict", names: { en: "Prediction calculator", fr: "Calculatrice de prédiction" }, files: predict },
  { id: "predict-errors", names: { en: "Prediction with errors", fr: "Prédiction avec erreurs" }, files: predictErrors },
  { id: "snack-finish", names: { en: "Snack calculator: finished", fr: "Calculatrice de collations : terminée" }, files: snackFinish },
];
