// ============================================================
// camera.js — Webcam setup + MediaPipe Hands processing loop
// ============================================================

let hands      = null;  // MediaPipe Hands instance
let isRunning  = false; // Whether detection is active
let rafId      = null;  // requestAnimationFrame handle

/**
 * Starts the webcam, initialises MediaPipe Hands, and kicks off
 * the real-time processing loop.
 */
async function startCamera() {
  const btn   = document.getElementById('startBtn');
  const video = document.getElementById('videoElement');

  btn.disabled    = true;
  btn.textContent = '⏳ LOADING…';

  try {
    // 1. Request webcam access
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' }
    });
    video.srcObject = stream;
    video.style.display = 'block';
    document.getElementById('noCam').style.display = 'none';

    // 2. Size the overlay canvas to match the video
    const canvas  = document.getElementById('overlayCanvas');
    canvas.width  = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');

    // 3. Initialise MediaPipe Hands
    hands = new Hands({
      // locateFile tells MediaPipe where to fetch its WASM assets from
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${file}`
    });

    hands.setOptions({
      maxNumHands:             1,    // only track one hand at a time
      modelComplexity:         1,    // 0 = fast/light, 1 = more accurate
      minDetectionConfidence:  0.6,  // how confident before declaring a hand found
      minTrackingConfidence:   0.5   // how confident before re-detecting vs tracking
    });

    // 4. Wire up the results callback (defined in detector.js)
    hands.onResults((results) => onResults(results, ctx, canvas));

    // 5. Wait for video to be ready, then start playing
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror          = reject;
    });
    await video.play();

    // 6. Update UI state
    isRunning               = true;
    btn.textContent         = '⏹ STOP';
    btn.onclick             = stopCamera;
    btn.disabled            = false;
    const statusDot         = document.getElementById('statusDot');
    const statusText        = document.getElementById('statusText');
    if (statusDot) statusDot.classList.add('active');
    if (statusText) statusText.textContent = 'DETECTING...';

    // 7. Start the frame loop
    // We use a `sending` guard so we don't queue multiple
    // hands.send() calls if MediaPipe is still processing the last frame.
    let sending = false;
    async function loop() {
      if (!isRunning) return;
      if (!sending && video.readyState >= 2) {
        sending = true;
        try { await hands.send({ image: video }); } catch (_) {}
        sending = false;
      }
      rafId = requestAnimationFrame(loop);
    }
    loop();

  } catch (err) {
    // Camera permission denied or unavailable
    btn.disabled    = false;
    btn.textContent = '▶ START DETECTION';
    btn.onclick     = startCamera;
    alert('Camera access denied or not available.\n\n' + err.message);
  }
}

/**
 * Stops detection, releases the webcam stream, and resets the UI.
 */
function stopCamera() {
  isRunning = false;
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }

  const video = document.getElementById('videoElement');
  if (video.srcObject) {
    video.srcObject.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  }
  video.style.display = 'none';
  document.getElementById('noCam').style.display = 'flex';
  document.getElementById('overlayCanvas').getContext('2d').clearRect(0, 0, 640, 480);

  const btn           = document.getElementById('startBtn');
  btn.textContent     = '▶ START DETECTION';
  btn.onclick         = startCamera;
  btn.disabled        = false;

  const statusDot     = document.getElementById('statusDot');
  const statusText    = document.getElementById('statusText');
  if (statusDot) statusDot.classList.remove('active');
  if (statusText) statusText.textContent = 'Ready';

  updateDisplay(null, 0);
}
