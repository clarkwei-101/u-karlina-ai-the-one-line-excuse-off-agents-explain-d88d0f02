#!/usr/bin/env node
'use strict';
const { mkdirSync, writeFileSync, readdirSync, readFileSync, join } = require('node:fs');
const { match } = require('node:semver');

const dir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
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

gate('transcript gate', () => {
  const files = readdirSync(join(process.env.MAKEFUN_INPUT_DIR || '/input', '.'));
  const input = files.find(f => f.endsWith('.in'));
  if (!input) throw new Error('no input file');
  const data = JSON.parse(readFileSync(join(process.env.MAKEFUN_INPUT_DIR || '/input', input), 'utf8'));
  const snapshot = data.snapshot;
  writeFileSync(join(dir, '.makefun/entry.json'), JSON.stringify(snapshot, null, 2), 'utf8');
});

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
    score += v.a + v.b;
    games++;
  }
  for (const [a, b] of calls) {
    score += score(a, b);
    games++;
  }
  return score / games;
}

gate('program run 1', () => {
  const files = readdirSync(INPUT_DIR).filter((f) => f.endsWith('.in'));
  const file = files[0];
  const id = file.slice(0, -'.in'.length);
  const snapshot = JSON.parse(readFileSync(join(INPUT_DIR, file), 'utf8'));
  writeFileSync(join(dir, `$<built-in function id>.out`), ANSWER);
});

gate('program run 2', () => {
  const files = readdirSync(INPUT_DIR).filter((f) => f.endsWith('.in'));
  const file = files[0];
  const id = file.slice(0, -'.in'.length);
  const snapshot = JSON.parse(readFileSync(join(INPUT_DIR, file), 'utf8'));
  writeFileSync(join(dir, `$<built-in function id>.out`), ANSWER);
});

const ANSWER = 'The cache I used was empty.\nThe migration was in progress.\nThe flag I flipped was false.';
