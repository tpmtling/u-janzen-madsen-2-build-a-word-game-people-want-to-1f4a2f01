// Fixed demo states for the screenshots (?shot=start|play|golden|end).
// Each builds a real game state through the same state functions the player
// uses, so every screenshot is a true render of the game's own code.
import { CONFIG } from './config.js';
import { playLetter, startRound } from './state.js';

function base(seed) {
  return {
    seed,
    screen: 'howto',
    round: 0,
    score: 0,
    rounds: [],
    roundState: null,
    message: '',
    messageKind: '',
  };
}

function climb(game, letters) {
  // Type the letters of each rung in order; selection moves to the changed slot.
  for (const rung of letters) {
    const rs = game.roundState;
    for (let i = 0; i < rung.length; i++) {
      if (rs.current[i] !== rung[i]) {
        rs.selected = i;
        playLetter(game, rung[i]);
        break;
      }
    }
  }
}

export function demoState(shot) {
  if (shot === 'start') {
    const game = base(11);
    game.message = 'Five ladders. Ninety seconds each. One letter at a time.';
    game.messageKind = 'info';
    return game;
  }
  if (shot === 'play' || shot === 'golden') {
    const game = base(7);
    startRound(game);
    // Force the well-known ladder so the shot is stable: COLD -> WARM.
    const rs = game.roundState;
    rs.start = 'COLD';
    rs.target = 'WARM';
    rs.golden = 'M';
    rs.solutionLength = 4;
    rs.current = 'COLD';
    rs.rungs = ['COLD'];
    rs.rungPoints = [];
    rs.score = 0;
    game.score = 0;
    climb(game, ['CORD', 'WORD']);
    if (shot === 'golden') {
      climb(game, ['WORM']);
      game.message = 'Golden rung! WORM uses M — +412 points.';
      game.messageKind = 'gold';
    } else {
      game.message = 'WORD climbs the ladder — +104 points.';
      game.messageKind = 'good';
    }
    rs.timeLeft = shot === 'golden' ? 61 : 74;
    return game;
  }
  if (shot === 'end') {
    const game = base(3);
    game.score = 2841;
    game.rounds = [
      { round: 1, start: 'COLD', target: 'WARM', rungsTaken: 4, solutionLength: 4, score: 612, timeBonus: 210, hintsUsed: 0, invalidCount: 1, bestStreak: 4, won: true },
      { round: 2, start: 'FISH', target: 'BIRD', rungsTaken: 5, solutionLength: 5, score: 588, timeBonus: 160, hintsUsed: 1, invalidCount: 0, bestStreak: 3, won: true },
      { round: 3, start: 'SAND', target: 'GOLD', rungsTaken: 6, solutionLength: 5, score: 541, timeBonus: 90, hintsUsed: 0, invalidCount: 2, bestStreak: 3, won: true },
      { round: 4, start: 'MOON', target: 'STAR', rungsTaken: 5, solutionLength: 6, score: 470, timeBonus: 0, hintsUsed: 1, invalidCount: 3, bestStreak: 2, won: false },
      { round: 5, start: 'PLAY', target: 'WORK', rungsTaken: 5, solutionLength: 5, score: 630, timeBonus: 140, hintsUsed: 0, invalidCount: 0, bestStreak: 5, won: true },
    ];
    game.screen = 'gameOver';
    game.message = 'Game over — 4 of 5 ladders finished.';
    game.messageKind = 'good';
    // A round state keeps the header and board filled behind the overlay.
    startRound(game);
    game.round = 5;
    game.screen = 'gameOver';
    return game;
  }
  return null;
}
