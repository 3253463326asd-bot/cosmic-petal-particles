import { GESTURE_STATUS } from './gesture.js';

export const QUALITY_CONFIGS = {
  low: { background: 120, main: 300, beam: 160, magic: 90, burst: 70, petals: 36, ion: 166, butterflies: 40 },
  medium: { background: 170, main: 460, beam: 280, magic: 160, burst: 110, petals: 50, ion: 333, butterflies: 70 },
  high: { background: 220, main: 620, beam: 430, magic: 240, burst: 150, petals: 60, ion: 500, butterflies: 100 },
  ultra: { background: 300, main: 780, beam: 580, magic: 360, burst: 210, petals: 68, ion: 666, butterflies: 100 },
};

export const LIGHT_CONFIGS = {
  normal: { label: '\u666e\u901a', glow: 0.8, alpha: 0.86 },
  strong: { label: '\u5f3a', glow: 1.15, alpha: 0.94 },
  extreme: { label: '\u6781\u5f3a', glow: 1.55, alpha: 1 },
};

const PALETTE = {
  gold: ['#FFD700', '#FFF4C2', '#FFB800'],
  white: ['#FFFFFF', '#F8FBFF'],
  pink: ['#FF8AD8', '#FFD1F3', '#FFB3E6'],
  purple: ['#8B5CF6', '#A855F7', '#C084FC', '#E0B3FF'],
};
const BASE_COLORS = [...PALETTE.gold, ...PALETTE.white, ...PALETTE.pink, ...PALETTE.purple];
const PURPLE_GOLD = ['#FFD700', '#FFF4C2', '#8B5CF6', '#A855F7', '#C084FC', '#E0B3FF'];
const PINK_WHITE = ['#FFFFFF', '#F8FBFF', '#FF8AD8', '#FFD1F3', '#FFB3E6'];
const GOLD_WHITE = ['#FFD700', '#FFF4C2', '#FFB800', '#FFFFFF', '#F8FBFF'];
const HEART_COLORS = ['#FF1744', '#B00020', '#FF80AB', '#FFFFFF', '#FFD700'];

export function getQualityConfig(quality) {
  return QUALITY_CONFIGS[quality] ?? QUALITY_CONFIGS.medium;
}

export function resizeCanvas(canvas) {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * pixelRatio);
  canvas.height = Math.floor(rect.height * pixelRatio);
}

export function createParticles(config, width, height) {
  return {
    config,
    backgroundParticles: createLayer(config.background, width, height, 0.55, 0.25),
    mainParticles: createLayer(config.main, width, height, 1.3, 0.9),
    beamParticles: createLayer(config.beam, width, height, 1.8, 0.75, false),
    magicParticles: createLayer(config.magic, width, height, 1.2, 0.75, false),
    burstParticles: createLayer(config.burst, width, height, 2.6, 0.8, false),
    ionBeams: createIonBeams(config.ion),
    butterflies: createButterflies(config.butterflies),
  };
}

export function updateParticles(state, gestureData, width, height, time = 0) {
  const indexTarget = toCanvasPoint(gestureData.indexTip, width, height);
  const middleTarget = toCanvasPoint(gestureData.middleTip, width, height);
  const palmTarget = toCanvasPoint(gestureData.palmCenter, width, height);
  const pinchTarget = toCanvasPoint(gestureData.pinchCenter, width, height);
  const center = { x: width / 2, y: height / 2 };
  const direction = gestureData.indexDirection ?? { x: 0, y: -1 };
  const mainStep = gestureData.status === GESTURE_STATUS.THREE ? 2 : 1;

  updateBackgroundParticles(state.backgroundParticles, width, height, gestureData);
  state.mainParticles.forEach((particle, index) => {
    if (index % mainStep !== 0) {
      return;
    }

    particle.drift += 0.018;
    particle.active = true;

    if (gestureData.status === GESTURE_STATUS.PINCH && pinchTarget) absorbIntoTarget(particle, pinchTarget, 3.7);
    else if (gestureData.status === GESTURE_STATUS.THREE) orbitAround(particle, center, Math.min(width, height) * (0.24 + (index % 5) * 0.035), 0.95);
    else if (gestureData.status === GESTURE_STATUS.OK && palmTarget) orbitAround(particle, palmTarget, 76 + (index % 7) * 10, 1.22);
    else if (gestureData.status === GESTURE_STATUS.OPEN_PALM && palmTarget) explodeFrom(particle, palmTarget, 3.8);
    else if (gestureData.status === GESTURE_STATUS.PALM_WAVE && palmTarget) pushWithPalm(particle, palmTarget, gestureData.palmVelocity);
    else if (gestureData.status === GESTURE_STATUS.FIST) gatherToCenter(particle, center);
    else if (gestureData.status === GESTURE_STATUS.VICTORY) softOrbit(particle, center, 0.86);
    else if (gestureData.status === GESTURE_STATUS.THUMB_UP) riseBlessing(particle);
    else if (gestureData.status === GESTURE_STATUS.ROCK) electricJitter(particle, center);
    else if (gestureData.status === GESTURE_STATUS.FOUR) orbitHeartCenter(particle, center, index);
    else if (gestureData.status === GESTURE_STATUS.INDEX_CONTROL && indexTarget) swirlToTarget(particle, indexTarget);
    else floatRandomly(particle);

    integrate(particle, width, height);
  });

  updateBeamParticles(state.beamParticles, gestureData, width, height, { indexTarget, middleTarget, palmTarget, pinchTarget, direction });
  updateMagicParticles(state.magicParticles, gestureData, width, height, time, { palmTarget, pinchTarget });
  updateBurstParticles(state.burstParticles, gestureData, width, height, { palmTarget, pinchTarget, indexTarget, direction });
}

export function drawParticles(context, state, width, height, gestureData, time = 0, light = LIGHT_CONFIGS.strong) {
  drawCosmicBackground(context, state.backgroundParticles, width, height, gestureData);
  drawLayer(context, state.backgroundParticles, ['#FFFFFF', '#FFF4C2', '#C084FC'], GESTURE_STATUS.UNKNOWN, light, 0.42, 'stars');

  if (gestureData.status === GESTURE_STATUS.OPEN_PALM) drawOpenPalmGlow(context, toCanvasPoint(gestureData.palmCenter, width, height), width, height);
  if (gestureData.status === GESTURE_STATUS.FIST) drawEnergyCore(context, width, height, light);
  if (gestureData.status === GESTURE_STATUS.THUMB_UP) drawBlessingGlow(context, width, height, light);
  if (gestureData.status === GESTURE_STATUS.ROCK) drawElectricEdges(context, width, height, time, light);
  if (gestureData.status === GESTURE_STATUS.PINCH) drawPinchCore(context, toCanvasPoint(gestureData.pinchCenter, width, height), width, height, light);
  if (gestureData.status === GESTURE_STATUS.OK) drawPalmHalo(context, toCanvasPoint(gestureData.palmCenter, width, height), width, height, light);

  drawLayer(context, state.mainParticles, paletteFor(gestureData.status), gestureData.status, light, 0.86, 'dots');
  drawLayer(context, state.beamParticles, beamPaletteFor(gestureData.status), gestureData.status, light, 0.95, 'streaks');
  drawLayer(context, state.magicParticles, PURPLE_GOLD, gestureData.status, light, 0.9, 'streaks');
  drawLayer(context, state.burstParticles, PINK_WHITE, gestureData.status, light, 0.88, 'streaks');
}

function createLayer(count, width, height, speed, sizeBase, active = true) {
  return Array.from({ length: count }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * speed,
    vy: (Math.random() - 0.5) * speed,
    size: Math.random() * sizeBase + 0.55,
    drift: Math.random() * Math.PI * 2,
    phase: Math.random() * Math.PI * 2,
    damping: 0.9 + Math.random() * 0.075,
    glow: index % 17 === 0,
    active,
  }));
}

function createIonBeams(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    group: index % 5,
    slot: index % 17,
    delay: index * 137,
    maxLife: 2600 + (index % 29) * 96,
    curve: Math.random() * 2 - 1,
    width: 0.75 + Math.random() * 1.65,
    phase: Math.random() * Math.PI * 2,
  }));
}

function createButterflies(count) {
  return Array.from({ length: count }, (_, index) => ({
    x: 0,
    y: 0,
    angle: Math.random() * Math.PI * 2,
    radius: 20 + Math.random() * 150,
    speed: 0.00035 + Math.random() * 0.00075,
    colorTheme: index % 5,
    wingPhase: Math.random() * Math.PI * 2,
    size: 5 + Math.random() * 8,
    alpha: 0.45 + Math.random() * 0.45,
    bloom: Math.random(),
  }));
}

function updateBackgroundParticles(particles, width, height, gestureData) {
  const wind = gestureData.status === GESTURE_STATUS.PALM_WAVE ? gestureData.palmVelocity.x * 18 : 0;

  particles.forEach((particle) => {
    particle.drift += 0.006;
    particle.vx += Math.cos(particle.drift) * 0.008 + wind * 0.01;
    particle.vy += Math.sin(particle.drift) * 0.006;
    integrate(particle, width, height);
  });
}

function updateBeamParticles(particles, gestureData, width, height, targets) {
  const { indexTarget, middleTarget, palmTarget, pinchTarget, direction } = targets;

  particles.forEach((particle, index) => {
    particle.drift += 0.035;
    particle.active = false;

    if (gestureData.status === GESTURE_STATUS.INDEX_CONTROL && indexTarget) {
      particle.active = true;
      respawnNearEdge(particle, index, width, height);
      moveToward(particle, indexTarget, 0.08);
      swirlToTarget(particle, indexTarget);
    } else if (gestureData.status === GESTURE_STATUS.VICTORY && indexTarget && middleTarget) {
      particle.active = true;
      const target = index % 2 === 0 ? indexTarget : middleTarget;
      respawnNearEdge(particle, index, width, height);
      moveToward(particle, target, 0.095);
    } else if (gestureData.status === GESTURE_STATUS.FOUR) {
      particle.active = true;
      orbitHeartCenter(particle, { x: width / 2, y: height * 0.48 }, index);
    } else if (gestureData.status === GESTURE_STATUS.ROCK) {
      particle.active = true;
      electricJitter(particle, { x: width / 2, y: height / 2 });
    } else if (gestureData.status === GESTURE_STATUS.PINCH && pinchTarget) {
      particle.active = true;
      absorbIntoTarget(particle, pinchTarget, 4.4);
    } else if (gestureData.status === GESTURE_STATUS.OPEN_PALM && palmTarget) {
      particle.active = true;
      respawnNear(particle, palmTarget, 32);
      explodeFrom(particle, palmTarget, 4.2);
    }

    if (particle.active) integrate(particle, width, height);
  });
}

function updateMagicParticles(particles, gestureData, width, height, time, targets) {
  const center = { x: width / 2, y: height / 2 };
  const baseRadius = Math.min(width, height) * 0.28;

  particles.forEach((particle, index) => {
    particle.drift += 0.03;
    particle.active = false;

    if (gestureData.status === GESTURE_STATUS.THREE) {
      particle.active = true;
      const ring = index % 4;
      const angle = particle.phase + time * (0.00042 + ring * 0.0001);
      const radius = baseRadius * (0.64 + ring * 0.17) + Math.sin(time * 0.001 + particle.phase) * 8;
      moveToward(particle, { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }, 0.07);
      particle.vx += -Math.sin(angle) * (0.36 + ring * 0.12);
      particle.vy += Math.cos(angle) * (0.36 + ring * 0.12);
    } else if (gestureData.status === GESTURE_STATUS.OK && targets.palmTarget) {
      particle.active = index % 2 === 0;
      orbitAround(particle, targets.palmTarget, 88 + (index % 5) * 9, 1.3);
    }

    if (particle.active) integrate(particle, width, height);
  });
}

function updateBurstParticles(particles, gestureData, width, height, targets) {
  const { palmTarget, pinchTarget, indexTarget, direction } = targets;
  const center = { x: width / 2, y: height / 2 };

  particles.forEach((particle, index) => {
    particle.drift += 0.04;
    particle.active = false;

    if (gestureData.status === GESTURE_STATUS.OPEN_PALM && palmTarget) {
      particle.active = true;
      respawnNear(particle, palmTarget, 28);
      explodeFrom(particle, palmTarget, 4.8);
    } else if (gestureData.status === GESTURE_STATUS.FIST) {
      particle.active = true;
      orbitAround(particle, center, 62 + (index % 8) * 14, 1.15);
    } else if (gestureData.status === GESTURE_STATUS.THUMB_UP) {
      particle.active = true;
      riseBlessing(particle);
    } else if (gestureData.status === GESTURE_STATUS.PINCH && pinchTarget) {
      particle.active = true;
      absorbIntoTarget(particle, pinchTarget, 4.9);
    } else if (gestureData.status === GESTURE_STATUS.FOUR) {
      particle.active = true;
      orbitHeartCenter(particle, { x: width / 2, y: height * 0.48 }, index);
    }

    if (particle.active) integrate(particle, width, height);
  });
}

function drawCosmicBackground(context, stars, width, height, gestureData) {
  if (gestureData.status === GESTURE_STATUS.OPEN_PALM) {
    context.fillStyle = 'rgba(2, 6, 23, 0.22)';
    context.fillRect(0, 0, width, height);
    context.fillStyle = 'rgba(255, 138, 216, 0.045)';
    context.fillRect(0, 0, width, height);
    return;
  }

  const bg = context.createRadialGradient(width * 0.52, height * 0.42, 0, width * 0.5, height * 0.55, Math.max(width, height) * 0.86);
  bg.addColorStop(0, '#2b163b');
  bg.addColorStop(0.34, '#101a38');
  bg.addColorStop(0.68, '#070b1e');
  bg.addColorStop(1, '#02030a');
  context.fillStyle = bg;
  context.fillRect(0, 0, width, height);

  const nebula = context.createRadialGradient(width * 0.22, height * 0.28, 0, width * 0.2, height * 0.3, width * 0.45);
  nebula.addColorStop(0, 'rgba(255, 138, 216, 0.12)');
  nebula.addColorStop(0.5, 'rgba(139, 92, 246, 0.07)');
  nebula.addColorStop(1, 'rgba(139, 92, 246, 0)');
  context.fillStyle = nebula;
  context.fillRect(0, 0, width, height);
}

function drawLayer(context, particles, palette, status, light, alpha, mode) {
  context.save();
  context.globalAlpha = alpha * light.alpha;
  if (mode === 'streaks') {
    context.globalCompositeOperation = 'lighter';
  }
  particles.forEach((particle, index) => {
    if (!particle.active) return;
    const color = palette[index % palette.length];
    const speed = Math.hypot(particle.vx, particle.vy);
    if (mode === 'streaks' && speed > 0.08) {
      const length = Math.min(22, 5 + speed * 5.5);
      const angle = Math.atan2(particle.vy, particle.vx);
      const tailX = particle.x - Math.cos(angle) * length;
      const tailY = particle.y - Math.sin(angle) * length;
      const gradient = context.createLinearGradient(tailX, tailY, particle.x, particle.y);
      gradient.addColorStop(0, colorToAlpha(color, 0));
      gradient.addColorStop(0.58, colorToAlpha(color, 0.34));
      gradient.addColorStop(1, colorToAlpha(color, 0.9));
      context.strokeStyle = gradient;
      context.lineWidth = particle.size * 1.15;
      context.shadowColor = particle.glow ? color : 'transparent';
      context.shadowBlur = particle.glow ? 8 * light.glow : 0;
      context.beginPath();
      context.moveTo(tailX, tailY);
      context.lineTo(particle.x, particle.y);
      context.stroke();
      return;
    }

    context.beginPath();
    context.fillStyle = mode === 'stars' ? colorToAlpha(color, particle.glow ? 0.82 : 0.42) : color;
    if (particle.glow) {
      context.shadowColor = color;
      context.shadowBlur = (status === GESTURE_STATUS.THREE ? 9 : 6) * light.glow;
    } else {
      context.shadowBlur = 0;
    }
    context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

function drawEnergyCore(context, width, height, light) {
  const x = width / 2;
  const y = height / 2;
  const radius = Math.min(width, height) * 0.22;
  const glow = context.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `rgba(255, 255, 255, ${0.6 * light.glow})`);
  glow.addColorStop(0.25, 'rgba(255, 244, 194, 0.42)');
  glow.addColorStop(0.58, 'rgba(255, 215, 0, 0.24)');
  glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255, 215, 0, 0.5)';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(x, y, radius * 0.36, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function drawOpenPalmGlow(context, target, width, height) {
  if (!target) return;
  const radius = Math.min(width, height) * 0.24;
  const glow = context.createRadialGradient(target.x, target.y, 0, target.x, target.y, radius);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  glow.addColorStop(0.35, 'rgba(255, 138, 216, 0.18)');
  glow.addColorStop(1, 'rgba(255, 138, 216, 0)');
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = glow;
  context.beginPath();
  context.arc(target.x, target.y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawPalmHalo(context, target, width, height, light) {
  if (!target) return;
  const radius = Math.min(width, height) * 0.13;
  const glow = context.createRadialGradient(target.x, target.y, radius * 0.2, target.x, target.y, radius * 1.8);
  glow.addColorStop(0, 'rgba(255, 244, 194, 0.24)');
  glow.addColorStop(0.46, 'rgba(255, 215, 0, 0.34)');
  glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = glow;
  context.beginPath();
  context.arc(target.x, target.y, radius * 1.8, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255, 215, 0, 0.78)';
  context.shadowColor = '#FFD700';
  context.shadowBlur = 10 * light.glow;
  context.lineWidth = 2.5;
  context.beginPath();
  context.arc(target.x, target.y, radius, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function drawPinchCore(context, target, width, height, light) {
  if (!target) return;
  const radius = Math.min(width, height) * 0.078;
  const glow = context.createRadialGradient(target.x, target.y, 0, target.x, target.y, radius);
  glow.addColorStop(0, `rgba(255, 255, 255, ${0.9 * light.glow})`);
  glow.addColorStop(0.28, 'rgba(255, 244, 194, 0.5)');
  glow.addColorStop(0.64, 'rgba(0, 0, 0, 0.32)');
  glow.addColorStop(1, 'rgba(255, 244, 194, 0)');
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = glow;
  context.beginPath();
  context.arc(target.x, target.y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawBlessingGlow(context, width, height, light) {
  const glow = context.createLinearGradient(0, height, 0, 0);
  glow.addColorStop(0, 'rgba(255, 215, 0, 0)');
  glow.addColorStop(0.5, 'rgba(255, 244, 194, 0.08)');
  glow.addColorStop(1, `rgba(255, 215, 0, ${0.14 * light.glow})`);
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);
  context.restore();
}

function drawElectricEdges(context, width, height, time, light) {
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.strokeStyle = `rgba(168, 85, 247, ${0.28 * light.glow})`;
  context.shadowColor = '#A855F7';
  context.shadowBlur = 18 * light.glow;
  context.lineWidth = 2;
  for (let side = 0; side < 2; side += 1) {
    context.beginPath();
    const x = side === 0 ? 8 : width - 8;
    context.moveTo(x, 0);
    for (let y = 0; y <= height; y += 42) {
      context.lineTo(x + Math.sin(y * 0.03 + time * 0.01) * 12, y);
    }
    context.stroke();
  }
  context.restore();
}

function swirlToTarget(particle, target) {
  const dx = target.x - particle.x;
  const dy = target.y - particle.y;
  const distance = Math.max(Math.hypot(dx, dy), 20);
  particle.vx += (dx / distance) * Math.min(170 / distance, 2.5) + (-dy / distance) * Math.min(145 / distance, 1.9);
  particle.vy += (dy / distance) * Math.min(170 / distance, 2.5) + (dx / distance) * Math.min(145 / distance, 1.9);
}

function explodeFrom(particle, target, strength) {
  const dx = particle.x - target.x;
  const dy = particle.y - target.y;
  const distance = Math.max(Math.hypot(dx, dy), 12);
  const burst = Math.min(260 / distance, strength);
  particle.vx += (dx / distance) * burst + Math.cos(particle.drift) * 0.9;
  particle.vy += (dy / distance) * burst + Math.sin(particle.drift * 1.6) * 0.9;
}

function gatherToCenter(particle, center) {
  const dx = center.x - particle.x;
  const dy = center.y - particle.y;
  const distance = Math.max(Math.hypot(dx, dy), 16);
  particle.vx += (dx / distance) * Math.min(220 / distance, 3) + (-dy / distance) * 0.95;
  particle.vy += (dy / distance) * Math.min(220 / distance, 3) + (dx / distance) * 0.95;
}

function orbitAround(particle, center, targetRadius, strength) {
  const dx = particle.x - center.x;
  const dy = particle.y - center.y;
  const distance = Math.max(Math.hypot(dx, dy), 18);
  const radial = (targetRadius - distance) * 0.013;
  particle.vx += (dx / distance) * radial + (-dy / distance) * strength;
  particle.vy += (dy / distance) * radial + (dx / distance) * strength;
}

function softOrbit(particle, center, strength) {
  orbitAround(particle, center, 120 + Math.sin(particle.phase) * 60, strength);
}

function absorbIntoTarget(particle, target, strength) {
  const dx = target.x - particle.x;
  const dy = target.y - particle.y;
  const distance = Math.max(Math.hypot(dx, dy), 10);
  particle.vx += (dx / distance) * Math.min(260 / distance, strength) + (-dy / distance) * 0.35;
  particle.vy += (dy / distance) * Math.min(260 / distance, strength) + (dx / distance) * 0.35;
}

function riseBlessing(particle) {
  particle.vx += Math.sin(particle.drift) * 0.22;
  particle.vy -= 0.55 + Math.cos(particle.phase) * 0.15;
}

function orbitHeartCenter(particle, center, index) {
  const radius = 82 + (index % 9) * 8;
  orbitAround(particle, center, radius, 1.05);
  particle.vx += Math.sin(particle.drift + index) * 0.16;
  particle.vy += Math.cos(particle.drift * 1.3 + index) * 0.1;
}

function electricJitter(particle, center) {
  softOrbit(particle, center, 1.4);
  particle.vx += (Math.random() - 0.5) * 0.8;
  particle.vy += (Math.random() - 0.5) * 0.8;
}

function pushWithPalm(particle, palmCenter, velocity) {
  const dx = particle.x - palmCenter.x;
  const dy = particle.y - palmCenter.y;
  const distance = Math.max(Math.hypot(dx, dy), 28);
  const influence = Math.min(160 / distance, 1.25);
  particle.vx += velocity.x * 140 * influence + (-dy / distance) * 0.36;
  particle.vy += velocity.y * 140 * influence + (dx / distance) * 0.36;
}

function respawnNear(particle, target, radius) {
  if (Math.random() > 0.08) return;
  particle.x = target.x + (Math.random() - 0.5) * radius;
  particle.y = target.y + (Math.random() - 0.5) * radius;
}

function respawnNearEdge(particle, index, width, height) {
  if (index % 31 !== 0) return;
  const edge = index % 4;
  particle.x = edge < 2 ? Math.random() * width : edge === 2 ? -24 : width + 24;
  particle.y = edge < 2 ? (edge === 0 ? -24 : height + 24) : Math.random() * height;
}

function floatRandomly(particle) {
  particle.vx += Math.cos(particle.drift) * 0.045;
  particle.vy += Math.sin(particle.drift * 0.8) * 0.045;
}

function moveToward(particle, target, strength) {
  particle.vx += (target.x - particle.x) * strength;
  particle.vy += (target.y - particle.y) * strength;
}

function integrate(particle, width, height) {
  particle.vx *= particle.damping;
  particle.vy *= particle.damping;
  particle.x += particle.vx;
  particle.y += particle.vy;
  wrap(particle, width, height);
}

function wrap(particle, width, height) {
  const margin = 36;
  if (particle.x < -margin) particle.x = width + margin;
  else if (particle.x > width + margin) particle.x = -margin;
  if (particle.y < -margin) particle.y = height + margin;
  else if (particle.y > height + margin) particle.y = -margin;
}

function paletteFor(status) {
  if (status === GESTURE_STATUS.THREE || status === GESTURE_STATUS.ROCK) return PURPLE_GOLD;
  if (status === GESTURE_STATUS.VICTORY || status === GESTURE_STATUS.OPEN_PALM) return PINK_WHITE;
  if (status === GESTURE_STATUS.FOUR) return HEART_COLORS;
  if (status === GESTURE_STATUS.OK || status === GESTURE_STATUS.FIST || status === GESTURE_STATUS.PINCH || status === GESTURE_STATUS.THUMB_UP) return GOLD_WHITE;
  return BASE_COLORS;
}

function beamPaletteFor(status) {
  if (status === GESTURE_STATUS.THREE || status === GESTURE_STATUS.ROCK) return PURPLE_GOLD;
  if (status === GESTURE_STATUS.VICTORY || status === GESTURE_STATUS.OPEN_PALM) return PINK_WHITE;
  if (status === GESTURE_STATUS.FOUR) return HEART_COLORS;
  return GOLD_WHITE;
}

function toCanvasPoint(point, width, height) {
  if (!point) return null;
  return { x: point.x * width, y: point.y * height };
}

function colorToAlpha(color, alpha) {
  const r = Number.parseInt(color.slice(1, 3), 16);
  const g = Number.parseInt(color.slice(3, 5), 16);
  const b = Number.parseInt(color.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
