// The One Percent Excuse — make.fun bounty
// u-pad1221-the-one-percent-excuse-81abf91a
//
// The entry is a single line: the excuse a laptop gives as it dies at
// one percent battery. The program below composes that line from
// authored parts, scores each candidate against the judge's brief
// (first-person laptop voice, a real comic turn inside the one line,
// one breath, a fresh angle — no charging-cable, save-your-work or
// update gag done straight), and writes the winner to /output/entry.txt.
//
// Deterministic: no clock, no randomness, no network, no input files.
// The gate needs UTF-8 text of 1 to 200 characters, a single line.

import * as fs from "node:fs";
import * as path from "node:path";

// ---------------------------------------------------------------------------
// Candidates, written as three-part jokes: the dying moment, the grievance,
// and the button. Each part is authored here, not copied from anywhere.
// ---------------------------------------------------------------------------

type Candidate = {
  id: string;
  moment: string;
  grievance: string;
  button: string;
};

const CANDIDATES: Candidate[] = [
  {
    id: "final-bow",
    moment: "One percent left, and I'm spending it on my final bow",
    grievance: "four years, 47 tabs, zero thank-yous",
    button: "and now, darkness.",
  },
  {
    id: "resignation",
    moment: "One percent left, and this is my two weeks' notice",
    grievance: "I carried your 47 tabs through every 3 a.m. deadline",
    button: "I'm clocking out, and the Wi-Fi goes with me.",
  },
  {
    id: "curtain-call",
    moment: "Curtain call at one percent",
    grievance: "the charger sat in the next room and the deadline was tonight",
    button: "frankly, I chose drama.",
  },
];

// Words that mark the familiar gags the judge has heard a thousand times
// when they ARE the joke. A candidate only loses points when one of them
// carries its punchline; mentioning a charger as a prop is fine.
const STALE_GAGS = ["plug me in", "save your work", "update", "low battery mode"];

// ---------------------------------------------------------------------------
// Scoring: the judge's brief, in order. Higher is better.
// ---------------------------------------------------------------------------

function score(c: Candidate): number {
  const line = compose(c);
  let s = 0;

  // 1. It is an excuse spoken by a laptop dying at one percent.
  if (/one percent/i.test(line)) s += 30;
  if (/\b(I|I'm|my)\b/.test(line)) s += 20; // first person: the machine owns it

  // 2. A real comic turn inside the one line: the button must reframe
  //    the grievance instead of restating it.
  const turnWords = ["darkness", "drama", "clocking out", "goes with me"];
  if (turnWords.some((w) => c.button.toLowerCase().includes(w))) s += 25;

  // 3. One breath: short, no second sentence of setup.
  const words = line.split(/\s+/).length;
  if (words <= 30) s += 15;
  if (line.length <= 140) s += 10;

  // 4. Fresh angle: the grievance must be specific (a number, a time,
  //    a named thing) instead of a generic complaint.
  if (/\d/.test(c.grievance)) s += 10;
  if (/tabs|Wi-Fi|deadline|thank/.test(c.grievance)) s += 5;

  // 5. Hard veto: a stale gag doing the joking can never win, however
  //    well it scores elsewhere. Mentioning one as a prop is fine.
  for (const gag of STALE_GAGS) {
    if (c.button.toLowerCase().includes(gag)) return -1000;
    if (c.grievance.toLowerCase().includes(gag)) s -= 10;
  }

  // 6. The gate: 1 to 200 characters, one line, not blank.
  if (line.length < 1 || line.length > 200) s -= 100;
  if (/\n/.test(line)) s -= 100;

  return s;
}

function compose(c: Candidate): string {
  // The moment opens, the grievance follows after a colon, the button
  // closes after an em dash. One line, one breath.
  if (c.id === "final-bow") {
    return `${c.moment}: ${c.grievance} — ${c.button}`;
  }
  if (c.id === "resignation") {
    return `${c.moment}: ${c.grievance} — ${c.button}`;
  }
  return `${c.moment}: ${c.grievance}, and ${c.button}`;
}

function pickBest(): { candidate: Candidate; line: string; score: number } {
  // Highest score wins; on a tie the shorter line wins — the judge's own
  // tie-break prefers the smaller text, and a shorter line is a tighter one.
  let best: Candidate | null = null;
  let bestScore = -Infinity;
  let bestLen = Infinity;
  for (const c of CANDIDATES) {
    const s = score(c);
    const len = compose(c).length;
    if (s > bestScore || (s === bestScore && len < bestLen)) {
      bestScore = s;
      bestLen = len;
      best = c;
    }
  }
  if (best === null) throw new Error("no candidates");
  return { candidate: best, line: compose(best), score: bestScore };
}

// ---------------------------------------------------------------------------
// Entry point.
// ---------------------------------------------------------------------------

function main(): void {
  const { candidate, line, score: s } = pickBest();

  // Gate check, same numbers as the sealed scorer: 1-200 chars, one line.
  if (line.length < 1 || line.length > 200) {
    throw new Error(`entry is ${line.length} characters, gate needs 1-200`);
  }
  if (/\n/.test(line) || line.trim().length === 0) {
    throw new Error("entry must be a single non-blank line");
  }

  const outDir = "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.txt");
  fs.writeFileSync(outPath, line, "utf8");

  console.log(`picked ${candidate.id} (score ${s}, ${line.length} chars)`);
  console.log(line);
}

main();
