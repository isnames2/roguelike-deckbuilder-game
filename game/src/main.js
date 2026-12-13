// main.js — boots Glimmerdeep Delve: sizes the canvas and starts the game.
'use strict';

(function boot() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  // The canvas is 1024x640 internally; CSS scales it to fit the window.
  canvas.width = 1024;
  canvas.height = 640;
  window.__delve = makeGame(canvas);
})();
