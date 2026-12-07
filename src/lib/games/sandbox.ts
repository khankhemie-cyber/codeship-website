/**
 * Ship It! Arcade — shared JavaScript sandbox helpers for the text-coding games
 * (Focus Lab, Snack Detective, Fact or Fake Feed, Budget Quest).
 *
 * Student code never runs on the page. Each game has a self-contained runner
 * (no imports, no closures over module scope) that is stringified into a
 * throwaway Web Worker by `runInWorker`, with a hard timeout. Inside, every
 * loop body is guarded by `guardLoops` (a step cap), so an accidental infinite
 * loop stops with a friendly message instead of freezing the tab.
 *
 * Keep this file free of React and browser-only imports: the Node level tests
 * import it directly.
 */

/** Max loop iterations (all loops together) before a run is stopped. */
export const LOOP_CAP = 20000;

/**
 * Inserts `__loop();` at the start of every `for` / `while` loop body that is
 * written with braces. `__loop` is a counter the runner passes in; it throws
 * `{ __stop: "loop" }` past the cap. Strings, template strings and comments are
 * skipped. Loops without braces are still covered by the worker timeout.
 */
export function guardLoops(code: string): string {
  let out = "";
  let i = 0;
  const n = code.length;
  const isId = (ch: string) => /[A-Za-z0-9_$]/.test(ch);
  while (i < n) {
    const ch = code[i];
    const next = code[i + 1];
    // Comments
    if (ch === "/" && next === "/") {
      const end = code.indexOf("\n", i);
      const stop = end < 0 ? n : end;
      out += code.slice(i, stop);
      i = stop;
      continue;
    }
    if (ch === "/" && next === "*") {
      const end = code.indexOf("*/", i + 2);
      const stop = end < 0 ? n : end + 2;
      out += code.slice(i, stop);
      i = stop;
      continue;
    }
    // Strings
    if (ch === '"' || ch === "'" || ch === "`") {
      let j = i + 1;
      while (j < n && code[j] !== ch) {
        if (code[j] === "\\") j++;
        else if (ch !== "`" && code[j] === "\n") break;
        j++;
      }
      out += code.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    // Keywords
    const word = code.slice(i).match(/^(for|while)\b/);
    if (word && (i === 0 || !isId(code[i - 1]))) {
      let j = i + word[1].length;
      while (j < n && /\s/.test(code[j])) j++;
      if (code[j] === "(") {
        // Find the matching ")" (skipping strings inside the header).
        let depth = 0;
        let k = j;
        for (; k < n; k++) {
          const c = code[k];
          if (c === '"' || c === "'" || c === "`") {
            k++;
            while (k < n && code[k] !== c) {
              if (code[k] === "\\") k++;
              k++;
            }
            continue;
          }
          if (c === "(") depth++;
          else if (c === ")") {
            depth--;
            if (depth === 0) break;
          }
        }
        let m = k + 1;
        while (m < n && /\s/.test(code[m])) m++;
        if (k < n && code[m] === "{") {
          out += code.slice(i, m + 1) + " __loop();";
          i = m + 1;
          continue;
        }
      }
      out += word[1];
      i += word[1].length;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

/** Lines that "count" toward par: ignores blanks, comments, and lone brackets. */
export function countLines(code: string) {
  return code
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("//") && !/^[{}();\s]*$/.test(l) && !/^}\s*else\s*{$/.test(l)).length;
}

/** A thrown error as plain data (it has to cross the worker boundary). */
export interface RawError {
  /** Set when the runner stopped the code on purpose ("loop", or a game rule). */
  stop?: string;
  name?: string;
  message: string;
}

/**
 * Kid-friendly wording for a JavaScript error. Bugs are clues, not failures.
 * `commands` lists the game's own functions so we can suggest the spelling.
 */
export function friendlyError(raw: RawError, commands: string[] = []): string {
  if (raw.stop === "loop")
    return "Whoa, too many steps! A loop might never end. Check that your loop’s stop condition can become false.";
  if (raw.stop === "timeout") return "Your code took too long to finish — it might be stuck in a loop that never ends.";
  if (raw.stop) return raw.message;
  const msg = raw.message;
  let m = msg.match(/^(\w+) is not defined/);
  if (m) {
    const near = commands.find((c) => c.toLowerCase() === m![1].toLowerCase());
    return near
      ? `I don’t know "${m[1]}". Did you mean ${near}? Code is case-sensitive.`
      : `I don’t know "${m[1]}". Check the spelling, or create it first with let.`;
  }
  if ((m = msg.match(/(\S+) is not a function/))) return `"${m[1]}" isn’t a function I know. Did you misspell it?`;
  if (/Assignment to constant/.test(msg)) return "You tried to change a const. Use let for a variable that changes.";
  if ((m = msg.match(/Cannot read propert(?:y|ies) of undefined \(reading '(\w+)'\)/)))
    return `Something is undefined, so I can’t read ".${m[1]}" from it. Is a list index past the end?`;
  if (/Unexpected end of input/.test(msg)) return "Something is missing at the end — every { needs a matching } and every ( needs a ).";
  if (/Unexpected token/.test(msg) || raw.name === "SyntaxError")
    return `Syntax hiccup: ${msg}. Look closely at brackets, quotes and commas.`;
  if (/already been declared/.test(msg)) return `${msg}. Use let only the first time you create a variable.`;
  return msg;
}

/**
 * Runs `runner(payload)` in a throwaway Web Worker with a hard timeout.
 * `runner` must be self-contained: it is turned into source text with
 * toString(), so it may not use imports or anything outside its own body.
 * `onTimeout` builds the result to return when the worker is stopped.
 */
export function runInWorker<P, R>(
  runner: (payload: P) => R,
  payload: P,
  onTimeout: () => R,
  timeoutMs = 1500,
): Promise<R> {
  return new Promise((resolve) => {
    let worker: Worker | null = null;
    let url = "";
    try {
      const src = `const __run = (${runner.toString()});
self.onmessage = (e) => {
  let out;
  try { out = __run(e.data); } catch (err) { out = { __crash: String(err) }; }
  self.postMessage(out);
};`;
      url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      worker = new Worker(url);
    } catch {
      // Workers unavailable (very old browser): run inline. The loop guard still stops most runaway loops.
      resolve(runner(payload));
      return;
    }
    const timer = window.setTimeout(() => {
      worker?.terminate();
      URL.revokeObjectURL(url);
      resolve(onTimeout());
    }, timeoutMs);
    worker.onmessage = (e: MessageEvent<R>) => {
      window.clearTimeout(timer);
      worker?.terminate();
      URL.revokeObjectURL(url);
      const data = e.data as R & { __crash?: string };
      resolve(data && data.__crash ? onTimeout() : data);
    };
    worker.onerror = () => {
      window.clearTimeout(timer);
      worker?.terminate();
      URL.revokeObjectURL(url);
      resolve(onTimeout());
    };
    worker.postMessage(payload);
  });
}
