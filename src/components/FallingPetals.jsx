import { useMemo } from 'react';
import { GESTURE_STATUS } from '../utils/gesture.js';
import { getQualityConfig } from '../utils/particles.js';

const PETAL_COLORS = [
  ['#FFF4FA', '#FFD1F3', '#FFB3E6'],
  ['#FFFFFF', '#FFD1F3', '#FFB3E6'],
  ['#FFF4C2', '#FFF4FA', '#FFD1F3'],
  ['#FFD1F3', '#FFB3E6', '#FFF4FA'],
];

const DEPTHS = ['far', 'mid', 'near'];

export default function FallingPetals({ quality = 'high', gestureStatus }) {
  const count = Math.min(getQualityConfig(quality).petals, 68);
  const petals = useMemo(
    () => Array.from({ length: count }, (_, index) => createPetal(index)),
    [count]
  );
  const className = [
    'petal-layer',
    gestureStatus === GESTURE_STATUS.OPEN_PALM ? 'petal-layer--burst' : '',
    gestureStatus === GESTURE_STATUS.THREE ? 'petal-layer--orbit' : '',
    gestureStatus === GESTURE_STATUS.FIST || gestureStatus === GESTURE_STATUS.PINCH ? 'petal-layer--drawn' : '',
    gestureStatus === GESTURE_STATUS.THUMB_UP ? 'petal-layer--blessing' : '',
    gestureStatus === GESTURE_STATUS.PALM_WAVE ? 'petal-layer--wind' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={className} aria-hidden="true">
      {petals.map((petal) => (
        <span
          key={petal.id}
          className={`petal petal--${petal.depth}`}
          style={{
            '--x': `${petal.x}vw`,
            '--size': `${petal.size}px`,
            '--fall': `${petal.fall}s`,
            '--delay': `${petal.delay}s`,
            '--sway': `${petal.sway}px`,
            '--spin': `${petal.spin}deg`,
            '--scale': petal.scale,
            '--opacity': petal.opacity,
            '--c1': petal.colors[0],
            '--c2': petal.colors[1],
            '--c3': petal.colors[2],
          }}
        />
      ))}
    </div>
  );
}

function createPetal(index) {
  const depth = DEPTHS[index % DEPTHS.length];
  const depthConfig = {
    far: { size: [6, 9], fall: [16, 24], opacity: [0.24, 0.42], scale: 0.78 },
    mid: { size: [10, 15], fall: [12, 19], opacity: [0.38, 0.62], scale: 1 },
    near: { size: [16, 24], fall: [9, 15], opacity: [0.48, 0.74], scale: 1.18 },
  }[depth];

  return {
    id: index,
    depth,
    x: Math.random() * 100,
    size: randomBetween(depthConfig.size),
    fall: randomBetween(depthConfig.fall),
    delay: -Math.random() * 22,
    sway: 22 + Math.random() * 82,
    spin: 220 + Math.random() * 860,
    scale: depthConfig.scale + (Math.random() - 0.5) * 0.18,
    opacity: randomBetween(depthConfig.opacity),
    colors: PETAL_COLORS[index % PETAL_COLORS.length],
  };
}

function randomBetween([min, max]) {
  return min + Math.random() * (max - min);
}
