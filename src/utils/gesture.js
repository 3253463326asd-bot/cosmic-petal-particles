export const GESTURE_STATUS = {
  NO_HAND: '\u672a\u68c0\u6d4b\u5230\u624b',
  OK: 'OK \u624b\u52bf',
  PINCH: '\u634f\u5408\u5438\u6536',
  VICTORY: 'V \u624b\u52bf',
  THREE: '\u4e09\u6307\u516d\u8292\u661f\u9635',
  THUMB_UP: '\u70b9\u8d5e\u91d1\u8272\u795d\u798f',
  ROCK: '\u6447\u6eda\u7d2b\u7535',
  FOUR: '\u56db\u6307\u7231\u5fc3',
  INDEX_CONTROL: '\u98df\u6307\u63a7\u5236',
  OPEN_PALM: '\u5f20\u638c\u6269\u6563',
  PALM_WAVE: '\u6325\u624b\u5207\u6362\u98ce\u5411',
  FIST: '\u63e1\u62f3\u805a\u96c6',
  HEART: '\u6bd4\u5fc3\u9884\u7559',
  UNKNOWN: '\u672a\u77e5\u624b\u52bf',
};

const LANDMARK = {
  WRIST: 0,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_TIP: 20,
};

const EXTEND_MARGIN = 0.035;
const BENT_MARGIN = 0.006;
let previousPalmCenter = null;

export function analyzeGesture(landmarks) {
  if (!landmarks || landmarks.length < 21) {
    previousPalmCenter = null;
    return createGestureData(GESTURE_STATUS.NO_HAND, landmarks, null);
  }

  const palmCenter = getPalmCenter(landmarks);
  const palmVelocity = getPalmVelocity(palmCenter);
  const palmSpeed = Math.hypot(palmVelocity.x, palmVelocity.y);
  const palmSize = getPalmSize(landmarks);
  const fingers = getFingerStates(landmarks);
  const extendedCount = [
    fingers.index.extended,
    fingers.middle.extended,
    fingers.ring.extended,
    fingers.pinky.extended,
  ].filter(Boolean).length;
  const farTipCount = getFarTipCount(landmarks, palmCenter, palmSize);
  const thumbIndexDistance = distance(landmarks[LANDMARK.THUMB_TIP], landmarks[LANDMARK.INDEX_TIP]);
  const thumbIndexClosed = thumbIndexDistance < palmSize * 0.34;
  const pinchClosed = thumbIndexDistance < palmSize * 0.25;
  const supportExtended = [
    fingers.middle.extended,
    fingers.ring.extended,
    fingers.pinky.extended,
  ].filter(Boolean).length;

  // Required order: ok / pinch / victory / three / thumbUp / rock / four / index / openPalm / fist / unknown.
  if (thumbIndexClosed && supportExtended >= 2) {
    return createGestureData(GESTURE_STATUS.OK, landmarks, palmVelocity);
  }

  if (pinchClosed && supportExtended <= 1) {
    return createGestureData(GESTURE_STATUS.PINCH, landmarks, palmVelocity);
  }

  if (fingers.index.extended && fingers.middle.extended && fingers.ring.bent && fingers.pinky.bent) {
    return createGestureData(GESTURE_STATUS.VICTORY, landmarks, palmVelocity);
  }

  if (fingers.index.extended && fingers.middle.extended && fingers.ring.extended && fingers.pinky.bent) {
    return createGestureData(GESTURE_STATUS.THREE, landmarks, palmVelocity);
  }

  if (fingers.thumb.extendedUp && fingers.index.bent && fingers.middle.bent && fingers.ring.bent && fingers.pinky.bent) {
    return createGestureData(GESTURE_STATUS.THUMB_UP, landmarks, palmVelocity);
  }

  if (fingers.index.extended && fingers.pinky.extended && fingers.middle.bent && fingers.ring.bent) {
    return createGestureData(GESTURE_STATUS.ROCK, landmarks, palmVelocity);
  }

  if (fingers.index.extended && fingers.middle.extended && fingers.ring.extended && fingers.pinky.extended) {
    return createGestureData(GESTURE_STATUS.FOUR, landmarks, palmVelocity);
  }

  if (fingers.index.extended && extendedCount <= 2) {
    return createGestureData(GESTURE_STATUS.INDEX_CONTROL, landmarks, palmVelocity);
  }

  if (extendedCount >= 3 && farTipCount >= 3) {
    return createGestureData(
      palmSpeed > 0.02 ? GESTURE_STATUS.PALM_WAVE : GESTURE_STATUS.OPEN_PALM,
      landmarks,
      palmVelocity
    );
  }

  if (
    !fingers.index.extended &&
    fingers.index.bent &&
    fingers.middle.bent &&
    fingers.ring.bent &&
    fingers.pinky.bent
  ) {
    return createGestureData(GESTURE_STATUS.FIST, landmarks, palmVelocity);
  }

  return createGestureData(GESTURE_STATUS.UNKNOWN, landmarks, palmVelocity);
}

function createGestureData(status, landmarks, palmVelocity) {
  const hasLandmarks = landmarks?.length >= 21;
  const thumbTip = hasLandmarks ? mirrorPoint(landmarks[LANDMARK.THUMB_TIP]) : null;
  const indexTip = hasLandmarks ? mirrorPoint(landmarks[LANDMARK.INDEX_TIP]) : null;
  const indexPip = hasLandmarks ? mirrorPoint(landmarks[LANDMARK.INDEX_PIP]) : null;

  return {
    status,
    indexTip,
    indexDirection: indexTip && indexPip ? normalize({ x: indexTip.x - indexPip.x, y: indexTip.y - indexPip.y }) : { x: 0, y: -1 },
    middleTip: hasLandmarks ? mirrorPoint(landmarks[LANDMARK.MIDDLE_TIP]) : null,
    ringTip: hasLandmarks ? mirrorPoint(landmarks[LANDMARK.RING_TIP]) : null,
    pinkyTip: hasLandmarks ? mirrorPoint(landmarks[LANDMARK.PINKY_TIP]) : null,
    thumbTip,
    pinchCenter: thumbTip && indexTip ? midpoint(thumbTip, indexTip) : null,
    palmCenter: hasLandmarks ? getPalmCenter(landmarks) : null,
    palmVelocity: palmVelocity ?? { x: 0, y: 0 },
    landmarksCount: landmarks?.length ?? 0,
  };
}

function getFingerStates(landmarks) {
  const thumbTip = landmarks[LANDMARK.THUMB_TIP];
  const thumbIp = landmarks[LANDMARK.THUMB_IP];
  const indexMcp = landmarks[LANDMARK.INDEX_MCP];

  return {
    index: getVerticalFingerState(landmarks, LANDMARK.INDEX_TIP, LANDMARK.INDEX_PIP),
    middle: getVerticalFingerState(landmarks, LANDMARK.MIDDLE_TIP, LANDMARK.MIDDLE_PIP),
    ring: getVerticalFingerState(landmarks, LANDMARK.RING_TIP, LANDMARK.RING_PIP),
    pinky: getVerticalFingerState(landmarks, LANDMARK.PINKY_TIP, LANDMARK.PINKY_PIP),
    thumb: {
      extendedUp: thumbTip.y < thumbIp.y - EXTEND_MARGIN && thumbTip.y < indexMcp.y - EXTEND_MARGIN,
      extendedSide: Math.abs(thumbTip.x - thumbIp.x) > 0.055 && distance(thumbTip, indexMcp) > 0.12,
    },
  };
}

function getVerticalFingerState(landmarks, tipIndex, pipIndex) {
  const tip = landmarks[tipIndex];
  const pip = landmarks[pipIndex];

  return {
    extended: tip.y < pip.y - EXTEND_MARGIN,
    bent: tip.y >= pip.y - BENT_MARGIN,
  };
}

function getPalmVelocity(palmCenter) {
  if (!previousPalmCenter) {
    previousPalmCenter = palmCenter;
    return { x: 0, y: 0 };
  }

  const velocity = {
    x: palmCenter.x - previousPalmCenter.x,
    y: palmCenter.y - previousPalmCenter.y,
  };
  previousPalmCenter = palmCenter;
  return velocity;
}

function getFarTipCount(landmarks, palmCenter, palmSize) {
  return [
    LANDMARK.INDEX_TIP,
    LANDMARK.MIDDLE_TIP,
    LANDMARK.RING_TIP,
    LANDMARK.PINKY_TIP,
  ].filter((index) => distance(mirrorPoint(landmarks[index]), palmCenter) > palmSize * 0.72).length;
}

function getPalmCenter(landmarks) {
  const palmIndexes = [LANDMARK.WRIST, LANDMARK.INDEX_MCP, LANDMARK.MIDDLE_MCP, LANDMARK.RING_MCP, LANDMARK.PINKY_MCP];
  const center = palmIndexes.reduce(
    (acc, index) => ({
      x: acc.x + landmarks[index].x / palmIndexes.length,
      y: acc.y + landmarks[index].y / palmIndexes.length,
    }),
    { x: 0, y: 0 }
  );

  return mirrorPoint(center);
}

function getPalmSize(landmarks) {
  const width = distance(landmarks[LANDMARK.INDEX_MCP], landmarks[LANDMARK.PINKY_MCP]);
  const height = distance(landmarks[LANDMARK.WRIST], landmarks[LANDMARK.MIDDLE_MCP]);
  return Math.max(width, height, 0.12);
}

function midpoint(a, b) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
}

function mirrorPoint(point) {
  if (!point) {
    return null;
  }

  return {
    x: 1 - point.x,
    y: point.y,
  };
}

function normalize(vector) {
  const length = Math.max(Math.hypot(vector.x, vector.y), 0.001);
  return {
    x: vector.x / length,
    y: vector.y / length,
  };
}

function distance(a, b) {
  if (!a || !b) {
    return 1;
  }

  return Math.hypot(a.x - b.x, a.y - b.y);
}
