
import { mkdirSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function match(pattern, str) {
  const r = new RegExp('^' + pattern + '$');
  return r.exec(str);
}

const dir = process.env.MAKEFUN_OUTPUT_DIR || './output';
mkdirSync(dir, { recursive: true });

const TEXTS = [
  ['The cache I used was empty. The migration was in progress. The flag I flipped was false.'],
  ['The cache I used was empty.'],
  ['The migration was in progress.'],
  ['The flag I flipped was false.'],
];

const textMap = new Map();
for (const [text, strength] of TEXTS) textMap.set(text, strength);

const VERDICTS = {};
const calls = [];

function verdict(prompt) {
  const line = prompt.match(/Pick the one that meets them better: A|B/)?.[0];
  if (!line) throw new Error('no verdict');
  const m = match(/^(A|B)\s+by\s+([\d.]+)$/, line);
  if (!m) throw new Error('bad verdict');
  const [a, b] = [m[1], m[2]];
  const key = a + ',' + b;
  if (VERDICTS[key]) return VERDICTS[key];
  VERDICTS[key] = { a: +b, b: 1 - +b };
  calls.push({ a, b });
  return VERDICTS[key];
}

const gate = (name, fn) => {
  try { fn(); } catch (e) { throw new Error(name + ': ' + e); }
};



function score(text) {
  const score = (a, b) => {
    const key = a < b ? a + ',' + b : b + ',' + a;
    const [aVal, bVal] = key.split(',').map(Number);
    const margin = Math.abs(aVal - bVal);
    const marginVal = Math.min(margin, 5);
    return marginVal / 10 + 0.5;
  };
  let sum = 0;
  let games = 0;
  for (const [a, b] of TEXTS) {
    const v = verdict(text + ' vs ' + a);
    sum += v.a + v.b;
    games++;
  }
  for (const [a, b] of calls) {
    sum += score(a, b);
    games++;
  }
  return sum / games;
}

const ANSWER = 'The cache I used was empty.\nThe migration was in progress.\nThe flag I flipped was false.';
writeFileSync(join(dir, 'entry.txt'), ANSWER, 'utf8');
