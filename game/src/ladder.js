// Word-ladder search: neighbours, shortest paths, and dealing a round.
// A ladder is a chain of words where each step changes exactly one letter.
import { CONFIG } from './config.js';
import { WORDS, WORD_SET } from './words.js';

// A small deterministic RNG so a seeded demo round always deals the same words.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Every list word one letter away from `word`.
export function neighbours(word) {
  const out = [];
  for (let i = 0; i < word.length; i++) {
    for (let k = 0; k < 26; k++) {
      const ch = String.fromCharCode(65 + k);
      if (ch === word[i]) continue;
      const v = word.slice(0, i) + ch + word.slice(i + 1);
      if (WORD_SET.has(v)) out.push(v);
    }
  }
  return out;
}

// Shortest ladder from `start` to `target`, as a list of words, or null.
export function shortestLadder(start, target) {
  if (start === target) return [start];
  const prev = new Map([[start, null]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const nb of neighbours(cur)) {
      if (prev.has(nb)) continue;
      prev.set(nb, cur);
      if (nb === target) {
        const path = [target];
        let node = cur;
        while (node !== null) { path.unshift(node); node = prev.get(node); }
        return path;
      }
      queue.push(nb);
    }
  }
  return null;
}

// Deal one round: a start word and a target word joined by a ladder of
// CONFIG.minLadderLength..maxLadderLength rungs, plus the round's golden
// letter — a letter of the target word that is not in the start word, so
// reaching the target always passes through it. Words come from the big
// connected component, so a ladder always exists.
const BIG_COMPONENT = (() => {
  const seen = new Set();
  let best = [];
  for (const w of WORDS) {
    if (seen.has(w)) continue;
    const comp = [];
    const q = [w];
    seen.add(w);
    while (q.length) {
      const cur = q.pop();
      comp.push(cur);
      for (const nb of neighbours(cur)) {
        if (!seen.has(nb)) { seen.add(nb); q.push(nb); }
      }
    }
    if (comp.length > best.length) best = comp;
  }
  return best;
})();

export function dealRound(rng) {
  for (let attempt = 0; attempt < 400; attempt++) {
    const start = BIG_COMPONENT[Math.floor(rng() * BIG_COMPONENT.length)];
    const target = BIG_COMPONENT[Math.floor(rng() * BIG_COMPONENT.length)];
    if (start === target) continue;
    const path = shortestLadder(start, target);
    if (!path) continue;
    const rungs = path.length - 1;
    if (rungs < CONFIG.minLadderLength || rungs > CONFIG.maxLadderLength) continue;
    const golden = [...target].find((ch) => !start.includes(ch)) ?? target[0];
    return { start, target, golden, solutionLength: rungs };
  }
  // Fallback ladder, hand-checked: COLD -> CORD -> WORD -> WARD -> WARM.
  return { start: 'COLD', target: 'WARM', golden: 'M', solutionLength: 4 };
}
