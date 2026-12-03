// Input: mouse and keyboard for Rung Rush.
// Click a tile (or use ← →) to pick the letter to change, then type a letter.
// Backspace steps back one rung, H asks for a hint, Enter starts the next round.
import { CONFIG } from './config.js';
import { playLetter, startRound, tick, undoRung, useHint } from './state.js';

export function attachInput(game, render) {
  document.getElementById('current-word').addEventListener('click', (ev) => {
    const pos = ev.target.dataset?.pos;
    if (pos === undefined || !game.roundState) return;
    game.roundState.selected = Number(pos);
    render(game);
  });

  document.getElementById('hint-button').addEventListener('click', () => {
    if (game.screen !== 'playing') return;
    useHint(game);
    render(game);
  });
  document.getElementById('undo-button').addEventListener('click', () => {
    if (game.screen !== 'playing') return;
    undoRung(game);
    render(game);
  });
  document.getElementById('start-button').addEventListener('click', () => {
    startRound(game);
    render(game);
  });
  const nextRound = () => {
    if (game.screen === 'roundEnd') {
      startRound(game);
      render(game);
    } else if (game.screen === 'gameOver') {
      game.seed += 1;
      game.screen = 'howto';
      game.round = 0;
      game.score = 0;
      game.rounds = [];
      game.roundState = null;
      game.message = '';
      game.messageKind = '';
      render(game);
    }
  };
  document.getElementById('next-button').addEventListener('click', nextRound);
  document.getElementById('again-button').addEventListener('click', nextRound);

  document.addEventListener('keydown', (ev) => {
    const rs = game.roundState;
    if (game.screen === 'howto' && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      startRound(game);
      render(game);
      return;
    }
    if (game.screen === 'roundEnd' && ev.key === 'Enter') {
      startRound(game);
      render(game);
      return;
    }
    if (game.screen !== 'playing' || !rs || rs.finished) return;
    if (/^[a-zA-Z]$/.test(ev.key)) {
      playLetter(game, ev.key.toUpperCase());
      render(game);
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      rs.selected = (rs.selected + (ev.key === 'ArrowRight' ? 1 : CONFIG.wordLength - 1)) % CONFIG.wordLength;
      render(game);
    } else if (ev.key === 'Backspace') {
      ev.preventDefault();
      undoRung(game);
      render(game);
    } else if (ev.key === 'h' || ev.key === 'H') {
      useHint(game);
      render(game);
    }
  });

  setInterval(() => {
    if (game.screen === 'playing') {
      tick(game);
      render(game);
    }
  }, 1000);
}
