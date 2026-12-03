// Rendering: turns the state object into the page. Every dynamic word is set
// with textContent, so nothing the game shows can run as code.
import { CONFIG } from './config.js';
import { LETTER_POINTS } from './words.js';

function el(id) {
  return document.getElementById(id);
}

function show(id, on) {
  el(id).classList.toggle('hidden', !on);
}

// One letter tile. `kind` marks the golden letter, the changed letter, or a
// tile the player selected.
function tile(letter, kind) {
  const span = document.createElement('span');
  span.className = `tile${kind ? ` tile-${kind}` : ''}`;
  span.textContent = letter;
  return span;
}

function renderWord(container, word, opts) {
  container.replaceChildren();
  const rs = opts.roundState;
  for (let i = 0; i < word.length; i++) {
    let kind = '';
    if (opts.golden && word[i] === rs.golden) kind = 'golden';
    if (opts.selected === i) kind = kind ? `${kind} selected` : 'selected';
    if (opts.changed === i) kind = kind ? `${kind} changed` : 'changed';
    const t = tile(word[i], kind);
    t.dataset.pos = String(i);
    container.appendChild(t);
  }
}

function renderHistory(rs) {
  const list = el('ladder-list');
  list.replaceChildren();
  rs.rungs.forEach((word, idx) => {
    const row = document.createElement('div');
    row.className = 'ladder-row';
    const num = document.createElement('span');
    num.className = 'ladder-num';
    num.textContent = idx === 0 ? 'START' : String(idx);
    row.appendChild(num);
    const w = document.createElement('span');
    w.className = 'ladder-word';
    w.textContent = word;
    row.appendChild(w);
    const pts = document.createElement('span');
    pts.className = 'ladder-points';
    pts.textContent = idx === 0 ? '' : `+${rs.rungPoints[idx - 1]}`;
    row.appendChild(pts);
    list.appendChild(row);
  });
  list.scrollTop = list.scrollHeight;
}

function renderRoundSummary(game) {
  const s = game.rounds[game.rounds.length - 1];
  if (!s) return;
  el('round-title').textContent = s.won
    ? `Round ${s.round} — you reached ${s.target}!`
    : `Round ${s.round} — out of time`;
  el('round-detail').textContent =
    `${s.start} → ${s.target} in ${s.rungsTaken} rungs ` +
    `(shortest: ${s.solutionLength}) · round score ${s.score} ` +
    `· best streak ${s.bestStreak} · hints ${s.hintsUsed} · misses ${s.invalidCount}`;
}

function renderGameOver(game) {
  el('final-score').textContent = String(game.score);
  const list = el('final-rounds');
  list.replaceChildren();
  for (const s of game.rounds) {
    const row = document.createElement('div');
    row.className = 'ladder-row';
    const a = document.createElement('span');
    a.className = 'ladder-num';
    a.textContent = `R${s.round}`;
    row.appendChild(a);
    const b = document.createElement('span');
    b.className = 'ladder-word';
    b.textContent = `${s.start} → ${s.target} ${s.won ? '✓' : '✗'}`;
    row.appendChild(b);
    const c = document.createElement('span');
    c.className = 'ladder-points';
    c.textContent = String(s.score);
    row.appendChild(c);
    list.appendChild(row);
  }
  const best = game.rounds.reduce((m, s) => Math.max(m, s.bestStreak), 0);
  el('final-detail').textContent =
    `${game.rounds.filter((s) => s.won).length} of ${game.rounds.length} ladders finished · ` +
    `best streak ${best} · total ${game.score} points`;
}

export function render(game) {
  const rs = game.roundState;
  el('score-value').textContent = String(game.score);
  el('round-value').textContent = rs ? `${game.round} / ${CONFIG.roundsPerGame}` : `— / ${CONFIG.roundsPerGame}`;
  const msg = el('message');
  msg.textContent = game.message;
  msg.className = `message message-${game.messageKind || 'info'}`;

  show('screen-howto', game.screen === 'howto');
  show('screen-play', game.screen === 'playing');
  show('screen-round', game.screen === 'roundEnd');
  show('screen-over', game.screen === 'gameOver');
  if (!rs) return;

  el('timer-value').textContent = `${Math.floor(rs.timeLeft / 60)}:${String(Math.floor(rs.timeLeft % 60)).padStart(2, '0')}`;
  el('timer-bar').style.width = `${(rs.timeLeft / CONFIG.roundSeconds) * 100}%`;
  el('timer-bar').classList.toggle('low', rs.timeLeft <= 15);
  el('streak-value').textContent = `×${Math.min(1 + Math.floor(rs.streak / 2), CONFIG.maxStreakMultiplier)}`;
  el('golden-value').textContent = rs.golden;
  el('round-score').textContent = String(rs.score);

  renderWord(el('start-word'), rs.start, { roundState: rs });
  renderWord(el('target-word'), rs.target, { roundState: rs, golden: true });
  const changed = rs.rungs.length > 1
    ? [...rs.current].findIndex((ch, i) => ch !== rs.rungs[rs.rungs.length - 2][i])
    : -1;
  renderWord(el('current-word'), rs.current, {
    roundState: rs, golden: true, selected: rs.selected, changed,
  });
  el('hint-cost').textContent = `−${CONFIG.hintCost}`;
  el('last-gain').textContent = rs.lastGain ? `Last rung +${rs.lastGain}` : '';
  renderHistory(rs);

  if (game.screen === 'roundEnd') renderRoundSummary(game);
  if (game.screen === 'gameOver') {
    renderRoundSummary(game);
    renderGameOver(game);
  }
}

// A small legend of what rare letters pay, shown under the board.
export function renderLegend() {
  const box = el('letter-values');
  box.replaceChildren();
  const entries = Object.entries(LETTER_POINTS).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
  for (const [letter, points] of entries) {
    const chip = document.createElement('span');
    chip.className = 'value-chip';
    chip.textContent = `${letter} · ${points}`;
    box.appendChild(chip);
  }
}
