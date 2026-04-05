// ============================================================
// gestures.js — All gesture definitions + landmark helpers
// ============================================================

// ── Landmark index constants ──────────────────────────────
const FINGER_TIPS = { index: 8, middle: 12, ring: 16, pinky: 20 };
const FINGER_MIDS = { index: 6, middle: 10, ring: 14, pinky: 18 };

/**
 * Returns true if the given finger's tip is higher than its middle joint
 * (i.e. the finger is extended / pointing upward).
 * @param {Array} lm - 21 MediaPipe landmark objects {x, y, z}
 * @param {string} f - finger name: 'index' | 'middle' | 'ring' | 'pinky'
 */
function fingerUp(lm, f) {
  return lm[FINGER_TIPS[f]].y < lm[FINGER_MIDS[f]].y;
}

/**
 * Returns true if the thumb or a given finger is extended outward.
 * For the thumb we use horizontal distance (x-axis) instead of vertical.
 */
function fingerExtended(lm, f) {
  if (f === 'thumb') {
    // Thumb is extended when tip (4) is far from the CMC joint (2) on x-axis
    return Math.abs(lm[4].x - lm[2].x) > 0.06;
  }
  return fingerUp(lm, f);
}

/**
 * Returns true if index and pinky are spread wide apart (open palm).
 */
function fingersSpread(lm) {
  const dx = Math.abs(lm[8].x - lm[20].x);
  return dx > 0.18;
}

// ── Gesture list ──────────────────────────────────────────
// Each gesture has:
//   id       - unique string key
//   name     - display name
//   emoji    - display emoji
//   asl      - short ASL label shown in the badge
//   desc     - short description of the hand shape
//   color    - accent hex (currently unused in UI but available)
//   detect() - receives lm (21 landmarks) and returns a confidence
//              score 0.0–1.0; returns 0 if the gesture is not matched
const GESTURES = [
  {
    id: 'iloveyou',
    name: 'I Love You',
    emoji: '🤟',
    asl: 'ILY',
    desc: 'Thumb + index + pinky extended',
    color: '#ff4d6d',
    detect: (lm) => {
      const thumbOut   = fingerExtended(lm, 'thumb');
      const indexUp    = fingerUp(lm, 'index');
      const middleDown = !fingerUp(lm, 'middle');
      const ringDown   = !fingerUp(lm, 'ring');
      const pinkyUp    = fingerUp(lm, 'pinky');
      const score = [thumbOut, indexUp, middleDown, ringDown, pinkyUp].filter(Boolean).length;
      return score >= 4 ? score / 5 : 0;
    }
  },
  {
    id: 'hello',
    name: 'Hello / Hi',
    emoji: '👋',
    asl: 'WAVE',
    desc: 'Open palm, all fingers up',
    color: '#00e5ff',
    detect: (lm) => {
      const all    = ['index','middle','ring','pinky'].every(f => fingerUp(lm, f));
      const thumb  = fingerExtended(lm, 'thumb');
      const spread = fingersSpread(lm);
      const score  = [all, thumb, spread].filter(Boolean).length;
      return score >= 2 ? 0.75 + (score === 3 ? 0.25 : 0) : 0;
    }
  },
  {
    id: 'bye',
    name: 'Bye',
    emoji: '🙌',
    asl: 'BYE',
    desc: 'Open palm waving, fingers together',
    color: '#b8ff57',
    detect: (lm) => {
      const all = ['index','middle','ring','pinky'].every(f => fingerUp(lm, f));
      if (!all) return 0;
      const wrist    = lm[0];
      const midBase  = lm[9];
      const tilt     = Math.abs(wrist.x - midBase.x);
      const notSpread = !fingersSpread(lm);
      const score = [all, notSpread, tilt > 0.02].filter(Boolean).length;
      return score >= 2 ? 0.72 : 0;
    }
  },
  {
    id: 'thumbsup',
    name: 'Thumbs Up',
    emoji: '👍',
    asl: 'GOOD',
    desc: 'Only thumb extended upward',
    color: '#ffb347',
    detect: (lm) => {
      const thumbUp   = lm[4].y < lm[3].y && lm[3].y < lm[2].y;
      const indexDown = !fingerUp(lm, 'index');
      const midDown   = !fingerUp(lm, 'middle');
      const ringDown  = !fingerUp(lm, 'ring');
      const pinkyDown = !fingerUp(lm, 'pinky');
      const score = [thumbUp, indexDown, midDown, ringDown, pinkyDown].filter(Boolean).length;
      return score >= 4 ? score / 5 : 0;
    }
  },
  {
    id: 'peace',
    name: 'Peace / Victory',
    emoji: '✌️',
    asl: 'V',
    desc: 'Index + middle up, others folded',
    color: '#c084fc',
    detect: (lm) => {
      const indexUp   = fingerUp(lm, 'index');
      const middleUp  = fingerUp(lm, 'middle');
      const ringDown  = !fingerUp(lm, 'ring');
      const pinkyDown = !fingerUp(lm, 'pinky');
      const score = [indexUp, middleUp, ringDown, pinkyDown].filter(Boolean).length;
      return score >= 3 ? score / 4 : 0;
    }
  },
  {
    id: 'fist',
    name: 'Stop / Fist',
    emoji: '✊',
    asl: 'S',
    desc: 'All fingers curled tightly in',
    color: '#f97316',
    detect: (lm) => {
      const allDown = ['index','middle','ring','pinky'].every(f => !fingerUp(lm, f));
      if (!allDown) return 0;

      // Key disambiguation vs OK: thumb tip must NOT be close to index tip
      const dx = lm[4].x - lm[8].x;
      const dy = lm[4].y - lm[8].y;
      const thumbIndexDist = Math.sqrt(dx * dx + dy * dy);
      const notOK = thumbIndexDist > 0.09;

      // Fingertips should sit close to the palm (below the knuckles)
      const indexCurled  = lm[8].y  > lm[5].y  - 0.01;
      const middleCurled = lm[12].y > lm[9].y  - 0.01;
      const ringCurled   = lm[16].y > lm[13].y - 0.01;
      const pinkyCurled  = lm[20].y > lm[17].y - 0.01;
      const curledCount = [indexCurled, middleCurled, ringCurled, pinkyCurled].filter(Boolean).length;

      const score = [notOK, curledCount >= 3].filter(Boolean).length;
      return score >= 2 ? 0.88 : 0;
    }
  },
  {
    id: 'point',
    name: 'Pointing',
    emoji: '☝️',
    asl: 'D',
    desc: 'Only index finger extended',
    color: '#06b6d4',
    detect: (lm) => {
      const indexUp    = fingerUp(lm, 'index');
      const middleDown = !fingerUp(lm, 'middle');
      const ringDown   = !fingerUp(lm, 'ring');
      const pinkyDown  = !fingerUp(lm, 'pinky');
      const score = [indexUp, middleDown, ringDown, pinkyDown].filter(Boolean).length;
      return score >= 3 ? score / 4 : 0;
    }
  },
  {
    id: 'ok',
    name: 'OK',
    emoji: '👌',
    asl: 'OK',
    desc: 'Thumb + index circle, others up',
    color: '#34d399',
    detect: (lm) => {
      const dx = lm[4].x - lm[8].x;
      const dy = lm[4].y - lm[8].y;
      const dist    = Math.sqrt(dx * dx + dy * dy);
      const circled = dist < 0.07;
      // Middle, ring, pinky must be UP — distinguishes this from fist
      const middleUp = fingerUp(lm, 'middle');
      const ringUp   = fingerUp(lm, 'ring');
      const pinkyUp  = fingerUp(lm, 'pinky');
      const othersUp = [middleUp, ringUp, pinkyUp].filter(Boolean).length;
      if (!circled || othersUp < 2) return 0;
      return 0.5 + (othersUp / 3) * 0.45;
    }
  },
  {
    id: 'call',
    name: 'Call Me',
    emoji: '🤙',
    asl: 'Y',
    desc: 'Thumb + pinky out, others folded',
    color: '#f472b6',
    detect: (lm) => {
      const thumbOut  = fingerExtended(lm, 'thumb');
      const pinkyUp   = fingerUp(lm, 'pinky');
      const indexDown = !fingerUp(lm, 'index');
      const midDown   = !fingerUp(lm, 'middle');
      const ringDown  = !fingerUp(lm, 'ring');
      const score = [thumbOut, pinkyUp, indexDown, midDown, ringDown].filter(Boolean).length;
      return score >= 4 ? score / 5 : 0;
    }
  },
  {
    id: 'rock',
    name: 'Rock On',
    emoji: '🤘',
    asl: 'ROCK',
    desc: 'Index + pinky up, thumb tucked',
    color: '#a855f7',
    detect: (lm) => {
      const indexUp = fingerUp(lm, 'index');
      const pinkyUp = fingerUp(lm, 'pinky');
      const midDown = !fingerUp(lm, 'middle');
      const ringDown = !fingerUp(lm, 'ring');
      // Thumb tucked in — distinguishes from ILY where thumb is also out
      const thumbIn = !fingerExtended(lm, 'thumb');
      const score = [indexUp, pinkyUp, midDown, ringDown, thumbIn].filter(Boolean).length;
      return score >= 4 ? score / 5 : 0;
    }
  },
  {
    id: 'three',
    name: 'Three',
    emoji: '3️⃣',
    asl: '3',
    desc: 'Index + middle + ring up',
    color: '#facc15',
    detect: (lm) => {
      const indexUp   = fingerUp(lm, 'index');
      const middleUp  = fingerUp(lm, 'middle');
      const ringUp    = fingerUp(lm, 'ring');
      const pinkyDown = !fingerUp(lm, 'pinky');
      const score = [indexUp, middleUp, ringUp, pinkyDown].filter(Boolean).length;
      return score >= 3 ? score / 4 : 0;
    }
  },
  {
    id: 'four',
    name: 'Four',
    emoji: '4️⃣',
    asl: '4',
    desc: 'Four fingers up, thumb tucked',
    color: '#fb923c',
    detect: (lm) => {
      const indexUp  = fingerUp(lm, 'index');
      const middleUp = fingerUp(lm, 'middle');
      const ringUp   = fingerUp(lm, 'ring');
      const pinkyUp  = fingerUp(lm, 'pinky');
      const thumbIn  = !fingerExtended(lm, 'thumb');
      const score = [indexUp, middleUp, ringUp, pinkyUp, thumbIn].filter(Boolean).length;
      return score >= 4 ? score / 5 : 0;
    }
  },
  {
    id: 'spiderman',
    name: 'Spider-Man',
    emoji: '🕷️',
    asl: 'SPIDER',
    desc: 'Index + pinky + thumb out, mid + ring down',
    color: '#ef4444',
    detect: (lm) => {
      const indexUp  = fingerUp(lm, 'index');
      const pinkyUp  = fingerUp(lm, 'pinky');
      const thumbOut = fingerExtended(lm, 'thumb');
      const midDown  = !fingerUp(lm, 'middle');
      const ringDown = !fingerUp(lm, 'ring');
      // Index and pinky should be spread apart (not just slightly up)
      const spread = Math.abs(lm[8].x - lm[20].x) > 0.12;
      const score = [indexUp, pinkyUp, thumbOut, midDown, ringDown, spread].filter(Boolean).length;
      return score >= 5 ? score / 6 : 0;
    }
  },
  {
    id: 'love',
    name: 'Love / Heart',
    emoji: '❤️',
    asl: 'LOVE',
    desc: 'Both hands forming a heart shape',
    color: '#ff1744',
    detect: (lm) => {
      // Simplified for single hand: Thumb and index forming circle
      const dx = lm[4].x - lm[8].x;
      const dy = lm[4].y - lm[8].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const circled = dist < 0.08;
      const middleUp = fingerUp(lm, 'middle');
      return circled && middleUp ? 0.7 : 0;
    }
  },
  {
    id: 'thumbsdown',
    name: 'Thumbs Down',
    emoji: '👎',
    asl: 'BAD',
    desc: 'Thumb pointing downward',
    color: '#ff5722',
    detect: (lm) => {
      const thumbDown = lm[4].y > lm[3].y && lm[3].y > lm[2].y;
      const indexDown = !fingerUp(lm, 'index');
      const midDown   = !fingerUp(lm, 'middle');
      const ringDown  = !fingerUp(lm, 'ring');
      const pinkyDown = !fingerUp(lm, 'pinky');
      const score = [thumbDown, indexDown, midDown, ringDown, pinkyDown].filter(Boolean).length;
      return score >= 4 ? score / 5 : 0;
    }
  },
  {
    id: 'handshake',
    name: 'Thanks / Please',
    emoji: '🙏',
    asl: 'THANK',
    desc: 'Both hands pressed together',
    color: '#4285f4',
    detect: (lm) => {
      const allUp = ['index','middle','ring','pinky'].every(f => fingerUp(lm, f));
      const spread = !fingersSpread(lm);
      if (!allUp) return 0;
      const wrist = lm[0];
      const midBase = lm[9];
      return (allUp && spread) ? 0.75 : 0;
    }
  },
  {
    id: 'clap',
    name: 'Clap / Together',
    emoji: '👏',
    asl: 'CLAP',
    desc: 'Two hands clapping motion',
    color: '#ff9800',
    detect: (lm) => {
      const allUp = ['index','middle','ring','pinky'].every(f => fingerUp(lm, f));
      const thumbUp = fingerExtended(lm, 'thumb');
      return (allUp && thumbUp) ? 0.8 : 0;
    }
  },
  {
    id: 'writing',
    name: 'Writing / Learning',
    emoji: '✍️',
    asl: 'WRITE',
    desc: 'Index and middle fingers extended like holding a pen',
    color: '#9c27b0',
    detect: (lm) => {
      const indexUp = fingerUp(lm, 'index');
      const middleUp = fingerUp(lm, 'middle');
      const ringDown = !fingerUp(lm, 'ring');
      const pinkyDown = !fingerUp(lm, 'pinky');
      const thumbOut = fingerExtended(lm, 'thumb');
      const score = [indexUp, middleUp, ringDown, pinkyDown, thumbOut].filter(Boolean).length;
      return score >= 4 ? score / 5 : 0;
    }
  },
  {
    id: 'stop',
    name: 'Stop Hand',
    emoji: '🛑',
    asl: 'STOP',
    desc: 'Open hand facing forward',
    color: '#e53935',
    detect: (lm) => {
      const all = ['index','middle','ring','pinky'].every(f => fingerUp(lm, f));
      const thumbOut = fingerExtended(lm, 'thumb');
      const spread = fingersSpread(lm);
      const score = [all, spread, thumbOut].filter(Boolean).length;
      return score >= 3 ? 0.9 : (score === 2 ? 0.6 : 0);
    }
  },
  {
    id: 'victory',
    name: 'Victory / Success',
    emoji: '✨',
    asl: 'WIN',
    desc: 'All fingers spread and up in celebration',
    color: '#fdd835',
    detect: (lm) => {
      const all = ['index','middle','ring','pinky'].every(f => fingerUp(lm, f));
      const thumbUp = fingerExtended(lm, 'thumb');
      const spread = fingersSpread(lm);
      return (all && thumbUp && spread) ? 0.85 : 0;
    }
  }
];
