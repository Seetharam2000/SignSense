# SignSense — Real-Time Sign Language Detector

A browser-based sign language gesture detector using your webcam and Google's MediaPipe Hands model. No installation required — just open `index.html` in Chrome or Edge.

## How to Run

1. Open the `sign-language-detector` folder in Cursor (or any editor)
2. Open `index.html` in **Chrome** or **Edge** (right-click → Open with browser)
3. Click **START DETECTION** and allow camera access
4. Hold a gesture in front of your webcam

> **Note:** Requires an internet connection on first load to download the MediaPipe WASM model (~8 MB). Works offline after that.

---

## Project Structure

```
sign-language-detector/
├── index.html          # Main HTML — layout and script/style links
├── css/
│   └── styles.css      # All UI styles and CSS variables
└── js/
    ├── gestures.js     # Gesture definitions + fingerUp/fingerExtended helpers
    ├── detector.js     # Frame scoring, exponential smoothing, onResults()
    ├── camera.js       # getUserMedia setup + requestAnimationFrame loop
    └── ui.js           # DOM updates: display, history, debug strip
```

---

## Supported Gestures (13 total)

| Emoji | Name          | ASL Label | How to make it                          |
|-------|---------------|-----------|-----------------------------------------|
| 🤟    | I Love You    | ILY       | Thumb + index + pinky up                |
| 👋    | Hello / Hi    | WAVE      | Open palm, all fingers spread           |
| 🙌    | Bye           | BYE       | Open palm, fingers together             |
| 👍    | Thumbs Up     | GOOD      | Only thumb pointing up                  |
| ✌️    | Peace         | V         | Index + middle up                       |
| ✊    | Stop / Fist   | S         | All fingers curled in                   |
| ☝️    | Pointing      | D         | Only index finger up                    |
| 👌    | OK            | OK        | Thumb + index circle, others up         |
| 🤙    | Call Me       | Y         | Thumb + pinky out                       |
| 🤘    | Rock On       | ROCK      | Index + pinky up, thumb tucked          |
| 3️⃣   | Three         | 3         | Index + middle + ring up                |
| 4️⃣   | Four          | 4         | Four fingers up, thumb tucked           |
| 🕷️    | Spider-Man    | SPIDER    | Index + pinky + thumb out               |

---

## How It Works

### 1. Hand Landmark Detection
MediaPipe Hands detects **21 landmark points** on the hand (wrist, knuckles, fingertips) and returns their normalised x/y/z coordinates each frame.

### 2. Gesture Classification (`js/gestures.js`)
Each gesture has a `detect(lm)` function that checks which fingers are up or down using two helper functions:

```js
// A finger is "up" if its tip is higher in frame than its middle joint
function fingerUp(lm, f) {
  return lm[FINGER_TIPS[f]].y < lm[FINGER_MIDS[f]].y;
}

// The thumb is "extended" if its tip is far from its base on the x-axis
function fingerExtended(lm, f) {
  if (f === 'thumb') return Math.abs(lm[4].x - lm[2].x) > 0.06;
  return fingerUp(lm, f);
}
```

### 3. Score Smoothing (`js/detector.js`)
Raw scores jitter between frames. Exponential smoothing stabilises the output:
```js
smoothedScore = prevScore * 0.6 + rawScore * 0.4;
```

### 4. Winner Selection with Margin Check
To avoid false positives (e.g. fist vs OK), a gesture only wins if it leads the runner-up by at least 0.06, or has confidence ≥ 0.75:
```js
const margin = smoothedScores[top.id] - smoothedScores[second.id];
if (margin >= 0.06 || smoothedScores[top.id] >= 0.75) {
  best = top;
}
```

### 5. Camera Loop (`js/camera.js`)
Uses `getUserMedia` + `requestAnimationFrame` — no external camera utilities needed:
```js
async function loop() {
  if (!sending && video.readyState >= 2) {
    sending = true;
    await hands.send({ image: video });
    sending = false;
  }
  rafId = requestAnimationFrame(loop);
}
```

---

## Technologies

| Technology              | Purpose                                      |
|-------------------------|----------------------------------------------|
| HTML5 / CSS3 / JS       | App structure, styling, all logic            |
| MediaPipe Hands (Google)| Pre-trained ML model for hand landmark detection |
| MediaPipe Drawing Utils | Draws skeleton overlay on canvas             |
| getUserMedia API        | Accesses the webcam stream                   |
| requestAnimationFrame   | Drives the real-time processing loop         |
| Google Fonts            | Sora + Space Mono typography                 |
