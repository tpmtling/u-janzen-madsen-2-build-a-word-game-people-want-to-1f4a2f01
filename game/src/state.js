// Game state: one object holds a whole game of Rung Rush, and these
// functions are the only way it changes. No DOM lives here.
import { CONFIG } from './config.js';
import { LETTER_POINTS, WORD_SET } from './words.js';
import { dealRound, mulberry32, shortestLadder } from './ladder.js';

export function newGame(seed) {
  return {
    seed: seed ?? (Date.now() % 2147483647),
    screen: 'howto', // howto | playing | roundEnd | gameOver
    round: 0,
    score: 0,
    rounds: [], // per-round summaries for the game-over screen
    roundState: null,
    message: '',
    messageKind: '',
  };
}

export function startRound(game) {
  const rng = mulberry32(game.seed + game.round * 7919);
  const deal = dealRound(rng);
  game.round += 1;
  game.roundState = {
    start: deal.start,
    target: deal.target,
    golden: deal.golden,
    solutionLength: deal.solutionLength,
    current: deal.start,
    rungs: [deal.start],
    rungPoints: [],
    selected: 0,
    streak: 0,
    bestStreak: 0,
    score: 0,
    hintsUsed: 0,
    invalidCount: 0,
    timeLeft: CONFIG.roundSeconds,
    finished: false,
    won: false,
    lastGain: 0,
    lastGolden: false,
  };
  game.screen = 'playing';
  game.message = `Climb from ${deal.start} to ${deal.target} — one letter at a time.`;
  game.messageKind = 'info';
}

// Points for changing `from` into `to` (they differ in exactly one letter),
// before the streak and golden multipliers.
export function rungBasePoints(from, to) {
  for (let i = 0; i < from.length; i++) {
    if (from[i] !== to[i]) return CONFIG.baseRungPoints + (LETTER_POINTS[to[i]] ?? 1);
  }
  return 0;
}

function streakMultiplier(streak) {
  return Math.min(1 + Math.floor(streak / 2), CONFIG.maxStreakMultiplier);
}

// Try to change the selected letter of the current word to `letter`.
// Returns 'ok' | 'same' | 'notaword' and updates the score, streak and message.
export function playLetter(game, letter) {
  const rs = game.roundState;
  if (!rs || rs.finished) return 'done';
  const pos = rs.selected;
  if (rs.current[pos] === letter) return 'same';
  const next = rs.current.slice(0, pos) + letter + rs.current.slice(pos + 1);
  if (!WORD_SET.has(next)) {
    rs.streak = 0;
    rs.invalidCount += 1;
    game.message = `${next} is not in the word list — streak lost.`;
    game.messageKind = 'bad';
    return 'notaword';
  }
  const usesGolden = next.includes(rs.golden);
  const mult = streakMultiplier(rs.streak) * (usesGolden ? CONFIG.goldenMultiplier : 1);
  const gain = rungBasePoints(rs.current, next) * mult;
  rs.streak += 1;
  rs.bestStreak = Math.max(rs.bestStreak, rs.streak);
  rs.score += gain;
  game.score += gain;
  rs.lastGain = gain;
  rs.lastGolden = usesGolden;
  rs.rungs.push(next);
  rs.rungPoints.push(gain);
  rs.current = next;
  if (next === rs.target) {
    finishRound(game, true);
    return 'ok';
  }
  game.message = usesGolden
    ? `Golden rung! ${next} uses ${rs.golden} — +${gain} points.`
    : `${next} climbs the ladder — +${gain} points.`;
  game.messageKind = usesGolden ? 'gold' : 'good';
  return 'ok';
}

// Reveal one valid next rung toward the target. Costs points, breaks nothing.
export function useHint(game) {
  const rs = game.roundState;
  if (!rs || rs.finished) return;
  const path = shortestLadder(rs.current, rs.target);
  if (!path || path.length < 2) return;
  const next = path[1];
  rs.hintsUsed += 1;
  rs.score = Math.max(0, rs.score - CONFIG.hintCost);
  game.score = Math.max(0, game.score - CONFIG.hintCost);
  game.message = `Hint: ${rs.current} → ${next} (−${CONFIG.hintCost} points). Try it yourself!`;
  game.messageKind = 'info';
  // Select the letter that changes, so the player only has to type it.
  for (let i = 0; i < rs.current.length; i++) {
    if (rs.current[i] !== next[i]) { rs.selected = i; break; }
  }
}

// Step back one rung. The points for it come off again.
export function undoRung(game) {
  const rs = game.roundState;
  if (!rs || rs.finished || rs.rungs.length <= 1) return;
  const removed = rs.rungs.pop();
  const points = rs.rungPoints.pop() ?? 0;
  rs.score = Math.max(0, rs.score - points);
  game.score = Math.max(0, game.score - points);
  rs.current = rs.rungs[rs.rungs.length - 1];
  rs.streak = 0;
  game.message = `Stepped back from ${removed} to ${rs.current}.`;
  game.messageKind = 'info';
}

export function tick(game) {
  const rs = game.roundState;
  if (!rs || rs.finished || game.screen !== 'playing') return;
  rs.timeLeft = Math.max(0, rs.timeLeft - 1);
  if (rs.timeLeft === 0) finishRound(game, false);
}

function finishRound(game, won) {
  const rs = game.roundState;
  rs.finished = true;
  rs.won = won;
  let timeBonus = 0;
  if (won) {
    timeBonus = Math.round(rs.timeLeft) * CONFIG.timeBonusPerSecond;
    rs.score += timeBonus;
    game.score += timeBonus;
  }
  const summary = {
    round: game.round,
    start: rs.start,
    target: rs.target,
    rungsTaken: rs.rungs.length - 1,
    solutionLength: rs.solutionLength,
    score: rs.score,
    timeBonus,
    hintsUsed: rs.hintsUsed,
    invalidCount: rs.invalidCount,
    bestStreak: rs.bestStreak,
    won,
  };
  game.rounds.push(summary);
  game.screen = game.round >= CONFIG.roundsPerGame ? 'gameOver' : 'roundEnd';
  game.message = won
    ? `Reached ${rs.target} in ${summary.rungsTaken} rungs — time bonus +${timeBonus}.`
    : `Time ran out on the way to ${rs.target}.`;
  game.messageKind = won ? 'good' : 'bad';
}
