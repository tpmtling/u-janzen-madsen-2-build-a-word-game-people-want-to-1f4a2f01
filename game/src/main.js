// Rung Rush: a word-ladder race. Bootstrap: build the state, wire input,
// render, and — for screenshots — render one fixed demo state instead.
import { newGame } from './state.js';
import { render, renderLegend } from './render.js';
import { attachInput } from './input.js';
import { demoState } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const game = shot ? demoState(shot) ?? newGame() : newGame();

renderLegend();
attachInput(game, render);
render(game);
