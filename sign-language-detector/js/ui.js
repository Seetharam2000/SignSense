// ============================================================
// ui.js — DOM rendering, gesture gallery, history, debug strip
// ============================================================

// ── Gesture gallery cards ─────────────────────────────────
/**
 * Renders the gesture gallery cards.
 * Called once on page load.
 */
function buildGestureList() {
  const gallery = document.getElementById('gestureList');
  gallery.innerHTML = GESTURES.map(g => `
    <div class="gesture-card" id="gi-${g.id}">
      <div class="gesture-card-emoji">${g.emoji}</div>
      <div class="gesture-card-name">${g.name}</div>
      <div class="gesture-card-desc">${g.desc}</div>
      <div class="gesture-card-badge" id="gb-${g.id}">ASL-${g.asl}</div>
    </div>
  `).join('');
}

// ── Main detection display ────────────────────────────────
/**
 * Updates the detection card (emoji, name, confidence bar)
 * and highlights the matching card in the gesture gallery.
 *
 * @param {Object|null} gesture - matched gesture object, or null if none
 * @param {number}      score   - smoothed confidence score 0.0–1.0
 */
function updateDisplay(gesture, score) {
  const card  = document.getElementById('detectionCard');
  const emoji = document.getElementById('gestureEmoji');
  const name  = document.getElementById('gestureName');
  const confV = document.getElementById('confValue');
  const confF = document.getElementById('confFill');

  // Update status dot
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');

  // Clear all active highlights in the gallery
  GESTURES.forEach(g => {
    document.getElementById(`gi-${g.id}`)?.classList.remove('active');
  });

  if (gesture) {
    // A gesture was detected
    card.classList.add('detected');
    emoji.textContent = gesture.emoji;
    emoji.classList.add('detected');
    name.textContent  = gesture.name;
    name.className    = 'gesture-name detected-name';
    
    // Trigger animation on name
    name.style.animation = 'none';
    setTimeout(() => {
      name.style.animation = 'detectedNameScale 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
    }, 10);

    const pct         = Math.round(score * 100);
    confV.textContent = pct + '%';
    confF.style.width = pct + '%';

    // Update status
    statusDot.classList.add('active');
    statusText.textContent = 'DETECTED: ' + gesture.name.toUpperCase();

    // Highlight matching gallery card
    document.getElementById(`gi-${gesture.id}`)?.classList.add('active');
  } else {
    // No confident detection
    card.classList.remove('detected');
    emoji.classList.remove('detected');
    emoji.textContent = '✨';
    name.textContent  = score > 0.2 ? 'Analyzing…' : 'Show your hand';
    name.className    = 'gesture-name idle';
    name.style.animation = 'none';
    confV.textContent = '0%';
    confF.style.width = '0%';

    // Update status
    statusDot.classList.remove('active');
    statusText.textContent = 'Ready';
  }
}

// ── History log ───────────────────────────────────────────
/**
 * Prepends a detected gesture to the history strip.
 * Keeps a maximum of 12 entries.
 */
function addToHistory(gesture) {
  history.unshift(gesture);
  if (history.length > 12) history.pop();

  const scroll = document.getElementById('historyScroll');
  
  // Remove placeholder text
  const placeholder = scroll.querySelector('.history-empty');
  if (placeholder) placeholder.remove();

  const tag       = document.createElement('div');
  tag.className   = 'history-tag';
  tag.innerHTML   = `
    <span>${gesture.emoji}</span>
    <span>${gesture.name}</span>
  `;
  scroll.insertBefore(tag, scroll.firstChild);
}

/**
 * Clears the history strip and resets state.
 */
function clearHistory() {
  history    = [];
  lastAdded  = null;
  document.getElementById('historyScroll').innerHTML =
    `<p class="history-empty">No detections yet</p>`;
}

// ── Debug finger-state strip ──────────────────────────────
/**
 * Shows a row of chips below the camera indicating whether
 * each finger is up (↑) or down (↓) — useful for debugging
 * gesture classifiers.
 *
 * @param {Array} lm - 21 MediaPipe landmark objects, or empty array
 */
function updateDebug(lm) {
  const strip = document.getElementById('debugStrip');
  if (!lm || lm.length === 0) {
    strip.innerHTML = '<div class="debug-chip">NO HAND DETECTED</div>';
    return;
  }

  const thumbStr  = `T:${fingerExtended(lm, 'thumb') ? 'OUT' : 'IN'}`;
  const fingers   = ['index','middle','ring','pinky']
    .map(f => `${f[0].toUpperCase()}:${fingerUp(lm, f) ? '↑' : '↓'}`);

  strip.innerHTML =
    `<div class="debug-chip">HAND ✓</div>` +
    [thumbStr, ...fingers]
      .map(s => `<div class="debug-chip">${s}</div>`)
      .join('');
}

// Build the gesture list as soon as the DOM is ready
document.addEventListener('DOMContentLoaded', buildGestureList);
