// ============================================================
// detector.js — Frame processing, scoring, and smoothing
// ============================================================

// ── State ─────────────────────────────────────────────────
let history       = [];   // detection history log
let lastAdded     = null; // last gesture id added to history (for cooldown)
let frameCount    = 0;    // total frames processed

// Smoothed confidence scores for every gesture (keyed by gesture id).
// Initialised lazily after GESTURES is defined (see bottom of file).
let smoothedScores = {};

// MediaPipe hand skeleton connections (pairs of landmark indices)
const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],       // thumb
  [0,5],[5,6],[6,7],[7,8],       // index
  [5,9],[9,10],[10,11],[11,12],  // middle
  [9,13],[13,14],[14,15],[15,16],// ring
  [13,17],[17,18],[18,19],[19,20],// pinky
  [0,17]                         // palm base
];

// ── Initialise smoothed scores ────────────────────────────
function initScores() {
  GESTURES.forEach(g => { smoothedScores[g.id] = 0; });
}

// ── MediaPipe results callback ────────────────────────────
/**
 * Called every frame by MediaPipe with the detected hand landmarks.
 * @param {Object} results - MediaPipe Hands result object
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLCanvasElement} canvas
 */
function onResults(results, ctx, canvas) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  frameCount++;

  // No hand detected — decay all scores and clear display
  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    GESTURES.forEach(g => { smoothedScores[g.id] *= 0.85; });
    updateDisplay(null, 0);
    updateDebug([]);
    return;
  }

  // Normalised landmarks (0–1 range) from MediaPipe
  const lm = results.multiHandLandmarks[0];

  // Pixel-space landmarks for drawing on canvas
  const lmPx = lm.map(p => ({
    x: p.x * canvas.width,
    y: p.y * canvas.height,
    z: p.z
  }));

  // Draw skeleton overlay
  drawConnectors(ctx, lmPx, HAND_CONNECTIONS, {
    color: 'rgba(0,229,255,0.35)',
    lineWidth: 2
  });
  drawLandmarks(ctx, lmPx, {
    color: '#00e5ff',
    fillColor: 'rgba(0,229,255,0.15)',
    lineWidth: 1,
    radius: 4
  });

  // ── Score every gesture ──────────────────────────────────
  GESTURES.forEach(g => {
    const raw = g.detect(lm);
    // Exponential smoothing: blends previous score with current raw score.
    // Weight 0.6 / 0.4 gives ~3-frame lag which prevents flicker without
    // feeling too sluggish.
    smoothedScores[g.id] = smoothedScores[g.id] * 0.6 + raw * 0.4;
  });

  // ── Pick the best gesture ────────────────────────────────
  // Sort gestures by their smoothed score, highest first.
  const sorted = [...GESTURES].sort(
    (a, b) => smoothedScores[b.id] - smoothedScores[a.id]
  );

  let best = null, bestScore = 0;

  if (sorted.length >= 2) {
    const top    = sorted[0];
    const second = sorted[1];
    const margin = smoothedScores[top.id] - smoothedScores[second.id];

    // Only declare a winner if:
    //   - it leads the runner-up by at least 0.06, OR
    //   - it has very high confidence on its own (≥ 0.75)
    // This prevents gestures that partially overlap (e.g. fist vs ok)
    // from constantly fighting each other.
    if (margin >= 0.06 || smoothedScores[top.id] >= 0.75) {
      best      = top;
      bestScore = smoothedScores[top.id];
    }
  } else if (sorted.length === 1) {
    best      = sorted[0];
    bestScore = smoothedScores[sorted[0].id];
  }

  const THRESHOLD = 0.45; // minimum score before we show a result

  if (best && bestScore >= THRESHOLD) {
    updateDisplay(best, bestScore);

    // Add to history, but only once per gesture (with cooldown every 90 frames
    // so a held gesture doesn't spam the log)
    if (best.id !== lastAdded || frameCount % 90 === 0) {
      if (bestScore >= 0.6) {
        addToHistory(best);
        lastAdded = best.id;
      }
    }
  } else {
    updateDisplay(null, bestScore);
  }

  updateDebug(lm);
}

// Initialise as soon as the script loads
initScores();
