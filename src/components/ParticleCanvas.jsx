import { useEffect, useMemo, useRef } from 'react';
import { GESTURE_STATUS } from '../utils/gesture.js';
import {
  LIGHT_CONFIGS,
  createParticles,
  drawParticles,
  getQualityConfig,
  resizeCanvas,
  updateParticles,
} from '../utils/particles.js';

const FRAME_INTERVAL = 1000 / 30;
const ION_BEAM_GROUPS = 5;
const ION_BEAM_THEMES = [
  ['#FFD1F3', '#FFFFFF', '#FFB3E6'],
  ['#050505', '#FFD700', '#FFB800'],
  ['#FFFFFF', '#FFF4C2', '#F8FBFF'],
  ['#38BDF8', '#60A5FA', '#A5F3FC'],
  ['#FF8AD8', '#C084FC', '#E0B3FF'],
];

export default function ParticleCanvas({ gestureData, quality = 'medium', lightMode = 'strong' }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef(null);
  const gestureRef = useRef(gestureData);
  const config = useMemo(() => getQualityConfig(quality), [quality]);
  const light = LIGHT_CONFIGS[lightMode] ?? LIGHT_CONFIGS.strong;

  useEffect(() => {
    gestureRef.current = gestureData;
  }, [gestureData]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    let animationFrameId;
    let lastFrameTime = 0;

    const handleResize = () => {
      resizeCanvas(canvas);
      particlesRef.current = createParticles(config, canvas.width, canvas.height);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const animate = (timestamp) => {
      if (timestamp - lastFrameTime >= FRAME_INTERVAL) {
        lastFrameTime = timestamp;
        if (!particlesRef.current) {
          particlesRef.current = createParticles(config, canvas.width, canvas.height);
        }

        const currentGesture = gestureRef.current;
        updateParticles(particlesRef.current, currentGesture, canvas.width, canvas.height, timestamp);
        drawParticles(context, particlesRef.current, canvas.width, canvas.height, currentGesture, timestamp, light);
        drawGestureLightEffects(context, canvas.width, canvas.height, currentGesture, timestamp, light, particlesRef.current);
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [config, light]);

  return <canvas ref={canvasRef} className="particle-canvas" aria-hidden="true" />;
}

function drawGestureLightEffects(context, width, height, gestureData, time, light, particleState) {
  if (gestureData.status === GESTURE_STATUS.THREE) {
    drawHexagramMagicCircle(context, width, height, time, light);
  }
  if (gestureData.status === GESTURE_STATUS.OPEN_PALM) {
    drawOpenPalmBurstBeams(context, width, height, gestureData, time, light);
  }
  if (gestureData.status === GESTURE_STATUS.FIST) {
    drawFistEnergyRings(context, width, height, time, light);
  }
  if (gestureData.status === GESTURE_STATUS.OK) {
    drawOkPremiumRing(context, width, height, gestureData, time, light);
  }
  if (gestureData.status === GESTURE_STATUS.VICTORY) {
    drawVictoryBeams(context, width, height, gestureData, light);
  }
  if (gestureData.status === GESTURE_STATUS.INDEX_CONTROL) {
    drawIndexGalaxyTrail(context, width, height, gestureData, light);
  }
  if (gestureData.status === GESTURE_STATUS.THUMB_UP) {
    drawIonBeamField(context, width, height, gestureData, time, light, particleState);
    drawButterflySwarm(context, width, height, time, light, particleState);
  }
  if (gestureData.status === GESTURE_STATUS.FOUR) {
    drawHeartEffect(context, width, height, gestureData, time, light);
  }
}

function drawHexagramMagicCircle(context, width, height, time, light) {
  const center = { x: width / 2, y: height / 2 };
  const radius = Math.min(width, height) * 0.31;
  const rotation = time * 0.00034;
  const reverse = -time * 0.00022;
  const breath = 1 + Math.sin(time * 0.0024) * 0.08;

  context.save();
  context.globalCompositeOperation = 'lighter';
  drawMagicCore(context, center, radius, breath, light);
  drawMagicRings(context, center, radius, rotation, reverse, light);
  drawHexagramTriangles(context, center, radius * breath, rotation, light);
  drawCenterSpokes(context, center, radius, rotation);
  drawFlowingEdgeLights(context, center, radius, rotation, time);
  drawHexagramVertices(context, center, radius, rotation, breath, light);
  context.restore();
}

function drawMagicCore(context, center, radius, breath, light) {
  const glow = context.createRadialGradient(center.x, center.y, 0, center.x, center.y, radius * 0.86);
  glow.addColorStop(0, `rgba(255, 255, 255, ${0.78 * light.glow})`);
  glow.addColorStop(0.16, 'rgba(255, 244, 194, 0.48)');
  glow.addColorStop(0.42, 'rgba(192, 132, 252, 0.24)');
  glow.addColorStop(1, 'rgba(139, 92, 246, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(center.x, center.y, radius * 0.86 * breath, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = 'rgba(255, 244, 194, 0.72)';
  context.shadowColor = '#FFF4C2';
  context.shadowBlur = 22 * light.glow;
  context.beginPath();
  context.arc(center.x, center.y, radius * 0.055 * breath, 0, Math.PI * 2);
  context.fill();
}

function drawMagicRings(context, center, radius, rotation, reverse, light) {
  const rings = [
    { radius: radius * 0.68, color: 'rgba(255, 244, 194, 0.78)', width: 1.8, dash: [7, 9], rotation },
    { radius: radius * 0.92, color: 'rgba(192, 132, 252, 0.78)', width: 2.6, dash: [18, 7], rotation: reverse },
    { radius: radius * 1.16, color: 'rgba(255, 138, 216, 0.58)', width: 1.7, dash: [4, 11], rotation: rotation * 1.7 },
    { radius: radius * 1.38, color: 'rgba(255, 215, 0, 0.42)', width: 1.3, dash: [24, 14], rotation: reverse * 1.3 },
  ];
  rings.forEach((ring) => {
    context.save();
    context.translate(center.x, center.y);
    context.rotate(ring.rotation);
    context.strokeStyle = ring.color;
    context.shadowColor = ring.color;
    context.shadowBlur = 7 * light.glow;
    context.lineWidth = ring.width;
    context.setLineDash(ring.dash);
    context.beginPath();
    context.arc(0, 0, ring.radius, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  });
}

function drawHexagramTriangles(context, center, radius, rotation, light) {
  const gradient = context.createLinearGradient(center.x - radius, center.y - radius, center.x + radius, center.y + radius);
  gradient.addColorStop(0, '#8B5CF6');
  gradient.addColorStop(0.35, '#C084FC');
  gradient.addColorStop(0.58, '#E0B3FF');
  gradient.addColorStop(0.76, '#FFD700');
  gradient.addColorStop(1, '#FFF4C2');
  context.strokeStyle = gradient;
  context.lineWidth = 5.5;
  context.shadowColor = '#A855F7';
  context.shadowBlur = 20 * light.glow;
  drawClosedPath(context, getTrianglePoints(center, radius, rotation - Math.PI / 2));
  drawClosedPath(context, getTrianglePoints(center, radius, rotation + Math.PI / 2));
  context.strokeStyle = 'rgba(255, 215, 0, 0.55)';
  context.lineWidth = 2;
  context.shadowColor = '#FFD700';
  context.shadowBlur = 8 * light.glow;
  drawClosedPath(context, getTrianglePoints(center, radius * 0.82, -rotation + Math.PI / 6));
  drawClosedPath(context, getTrianglePoints(center, radius * 0.82, -rotation + Math.PI + Math.PI / 6));
}

function drawCenterSpokes(context, center, radius, rotation) {
  const vertices = getHexagonPoints(center, radius, rotation - Math.PI / 2);
  context.strokeStyle = 'rgba(255, 244, 194, 0.3)';
  context.lineWidth = 1;
  vertices.forEach((point) => {
    context.beginPath();
    context.moveTo(center.x, center.y);
    context.lineTo(point.x, point.y);
    context.stroke();
  });
}

function drawFlowingEdgeLights(context, center, radius, rotation, time) {
  const points = getHexagonPoints(center, radius, rotation - Math.PI / 2);
  for (let i = 0; i < 30; i += 1) {
    const edge = i % points.length;
    const start = points[edge];
    const end = points[(edge + 1) % points.length];
    const t = (time * 0.00035 + i * 0.17) % 1;
    const x = start.x + (end.x - start.x) * t;
    const y = start.y + (end.y - start.y) * t;
    context.fillStyle = i % 2 === 0 ? '#FFD700' : '#C084FC';
    context.shadowColor = context.fillStyle;
    context.shadowBlur = 12;
    context.beginPath();
    context.arc(x, y, i % 3 === 0 ? 3.4 : 2.2, 0, Math.PI * 2);
    context.fill();
  }
}

function drawHexagramVertices(context, center, radius, rotation, breath, light) {
  getHexagonPoints(center, radius, rotation - Math.PI / 2).forEach((point, index) => {
    const pulse = breath + Math.sin(rotation * 16 + index) * 0.08;
    const glow = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, 24 * pulse);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    glow.addColorStop(0.36, 'rgba(255, 215, 0, 0.78)');
    glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(point.x, point.y, 24 * pulse, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#FFD700';
    context.shadowColor = '#FFD700';
    context.shadowBlur = 18 * light.glow;
    context.beginPath();
    context.arc(point.x, point.y, 5 * pulse, 0, Math.PI * 2);
    context.fill();
  });
}

function drawVictoryBeams(context, width, height, gestureData, light) {
  const indexTip = toCanvasPoint(gestureData.indexTip, width, height);
  const middleTip = toCanvasPoint(gestureData.middleTip, width, height);
  if (!indexTip || !middleTip) return;
  context.save();
  context.globalCompositeOperation = 'lighter';
  drawBeamGlow(context, indexTip, '#FF8AD8', light);
  drawBeamGlow(context, middleTip, '#FFD1F3', light);
  drawFingerBeam(context, indexTip, { x: -0.22, y: -1 }, '#FF8AD8', width, height, light);
  drawFingerBeam(context, middleTip, { x: 0.22, y: -1 }, '#FFD1F3', width, height, light);
  context.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  context.lineWidth = 1.2;
  context.setLineDash([6, 8]);
  context.beginPath();
  context.moveTo(indexTip.x, indexTip.y);
  context.lineTo(middleTip.x, middleTip.y);
  context.stroke();
  context.restore();
}

function drawFingerBeam(context, origin, direction, color, width, height, light) {
  const length = Math.min(width, height) * 0.44;
  const norm = normalize(direction);
  const end = { x: origin.x + norm.x * length, y: origin.y + norm.y * length };
  const gradient = context.createLinearGradient(origin.x, origin.y, end.x, end.y);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
  gradient.addColorStop(0.42, colorToAlpha(color, 0.42));
  gradient.addColorStop(1, colorToAlpha(color, 0));
  context.strokeStyle = gradient;
  context.shadowColor = color;
  context.shadowBlur = 18 * light.glow;
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(origin.x, origin.y);
  context.quadraticCurveTo(
    origin.x + norm.x * length * 0.42 + norm.y * 22,
    origin.y + norm.y * length * 0.42 - norm.x * 22,
    end.x,
    end.y
  );
  context.stroke();
}

function drawIndexGalaxyTrail(context, width, height, gestureData, light) {
  const indexTip = toCanvasPoint(gestureData.indexTip, width, height);
  if (!indexTip) return;
  context.save();
  context.globalCompositeOperation = 'lighter';
  drawBeamGlow(context, indexTip, '#FFF4C2', light);
  for (let i = 0; i < 7; i += 1) {
    const angle = -Math.PI * 0.82 + i * 0.28;
    const length = 150 + i * 16;
    const start = {
      x: indexTip.x - Math.cos(angle) * 12,
      y: indexTip.y - Math.sin(angle) * 12,
    };
    const end = {
      x: indexTip.x + Math.cos(angle) * length,
      y: indexTip.y + Math.sin(angle) * length,
    };
    const control = {
      x: indexTip.x + Math.cos(angle + 0.8) * length * 0.48,
      y: indexTip.y + Math.sin(angle + 0.8) * length * 0.48,
    };
    const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
    gradient.addColorStop(0.48, 'rgba(255, 244, 194, 0.28)');
    gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
    context.strokeStyle = gradient;
    context.shadowColor = '#FFF4C2';
    context.shadowBlur = 14 * light.glow;
    context.lineWidth = i % 2 === 0 ? 2.4 : 1.4;
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.quadraticCurveTo(control.x, control.y, end.x, end.y);
    context.stroke();
  }
  context.restore();
}

function drawOpenPalmBurstBeams(context, width, height, gestureData, time, light) {
  const palm = toCanvasPoint(gestureData.palmCenter, width, height);
  if (!palm) return;
  context.save();
  context.globalCompositeOperation = 'lighter';
  const glow = context.createRadialGradient(palm.x, palm.y, 0, palm.x, palm.y, Math.min(width, height) * 0.32);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
  glow.addColorStop(0.28, 'rgba(255, 209, 243, 0.28)');
  glow.addColorStop(1, 'rgba(255, 138, 216, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(palm.x, palm.y, Math.min(width, height) * 0.32, 0, Math.PI * 2);
  context.fill();
  for (let i = 0; i < 18; i += 1) {
    const angle = i * (Math.PI * 2 / 18) + Math.sin(time * 0.001 + i) * 0.06;
    const inner = 28;
    const outer = Math.min(width, height) * (0.28 + (i % 4) * 0.035);
    const end = { x: palm.x + Math.cos(angle) * outer, y: palm.y + Math.sin(angle) * outer };
    const start = { x: palm.x + Math.cos(angle) * inner, y: palm.y + Math.sin(angle) * inner };
    const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    gradient.addColorStop(0.36, 'rgba(255, 209, 243, 0.34)');
    gradient.addColorStop(1, 'rgba(255, 138, 216, 0)');
    context.strokeStyle = gradient;
    context.shadowColor = '#FF8AD8';
    context.shadowBlur = 12 * light.glow;
    context.lineWidth = i % 3 === 0 ? 3 : 1.6;
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  }
  context.restore();
}

function drawFistEnergyRings(context, width, height, time, light) {
  const center = { x: width / 2, y: height / 2 };
  context.save();
  context.globalCompositeOperation = 'lighter';
  [0.12, 0.18, 0.25].forEach((scale, index) => {
    context.save();
    context.translate(center.x, center.y);
    context.rotate((index % 2 === 0 ? 1 : -1) * time * (0.00055 + index * 0.00012));
    context.strokeStyle = index === 1 ? 'rgba(255, 244, 194, 0.58)' : 'rgba(255, 215, 0, 0.38)';
    context.shadowColor = '#FFD700';
    context.shadowBlur = 12 * light.glow;
    context.lineWidth = 2.2 - index * 0.2;
    context.setLineDash(index === 0 ? [26, 10] : [10, 12]);
    context.beginPath();
    context.arc(0, 0, Math.min(width, height) * scale, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  });
  context.restore();
}

function drawOkPremiumRing(context, width, height, gestureData, time, light) {
  const palm = toCanvasPoint(gestureData.palmCenter, width, height);
  if (!palm) return;
  const radius = Math.min(width, height) * 0.13;
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.translate(palm.x, palm.y);
  context.rotate(time * 0.0008);
  context.strokeStyle = 'rgba(255, 215, 0, 0.86)';
  context.shadowColor = '#FFD700';
  context.shadowBlur = 18 * light.glow;
  context.lineWidth = 4;
  context.setLineDash([28, 9]);
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = 'rgba(255, 209, 243, 0.48)';
  context.lineWidth = 1.4;
  context.setLineDash([6, 10]);
  context.beginPath();
  context.arc(0, 0, radius * 1.28, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function drawIonBeamField(context, width, height, gestureData, time, light, particleState) {
  const ionBeams = particleState?.ionBeams ?? [];
  const palm = toCanvasPoint(gestureData.palmCenter, width, height) ?? { x: width / 2, y: height * 0.58 };
  const center = { x: width / 2, y: height * 0.48 };

  context.save();
  context.globalCompositeOperation = 'lighter';
  drawBlessingWash(context, width, height, light);
  drawIonCore(context, center, width, height, light);

  ionBeams.forEach((beam, index) => {
    const group = beam.group % ION_BEAM_GROUPS;
    const theme = ION_BEAM_THEMES[group];
    const color = theme[index % theme.length];
    const life = (time + beam.delay) % beam.maxLife;
    const progress = life / beam.maxLife;
    const alpha = Math.sin(progress * Math.PI) * 0.78;
    const geometry = getIonBeamGeometry(beam, index, group, width, height, palm, center, time);

    drawIonBeamPath(context, geometry, color, alpha, light, false, progress, beam.width);
    drawIonBeamPath(context, geometry, color, alpha, light, true, progress, beam.width);
  });

  context.restore();
}

function drawIonCore(context, center, width, height, light) {
  const radius = Math.min(width, height) * 0.18;
  const glow = context.createRadialGradient(center.x, center.y, 0, center.x, center.y, radius);
  glow.addColorStop(0, `rgba(255, 255, 255, ${0.56 * light.glow})`);
  glow.addColorStop(0.26, 'rgba(255, 244, 194, 0.34)');
  glow.addColorStop(0.58, 'rgba(96, 165, 250, 0.16)');
  glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(center.x, center.y, radius, 0, Math.PI * 2);
  context.fill();
}

function drawBlessingWash(context, width, height, light) {
  const glow = context.createRadialGradient(width * 0.5, height * 0.55, 0, width * 0.5, height * 0.55, Math.max(width, height) * 0.72);
  glow.addColorStop(0, `rgba(255, 255, 255, ${0.1 * light.glow})`);
  glow.addColorStop(0.38, 'rgba(255, 244, 194, 0.08)');
  glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);
}

function getIonBeamGeometry(beam, index, group, width, height, palm, center, time) {
  const slot = beam.slot;
  const wave = Math.sin(time * 0.001 + beam.phase);
  const fromBottom = slot % 4 === 0 || slot % 4 === 3;
  const fromLeft = slot % 4 === 1;
  const start = fromBottom
    ? { x: width * ((index * 0.037) % 1), y: height + 38 }
    : fromLeft
      ? { x: -46, y: height * ((0.11 + index * 0.023) % 0.92) }
      : { x: width + 46, y: height * ((0.14 + index * 0.019) % 0.88) };
  const end = {
    x: center.x + Math.cos(index * 1.7) * (34 + group * 8),
    y: center.y + Math.sin(index * 1.3) * (28 + group * 7),
  };
  const control1 = {
    x: width * (0.14 + group * 0.16) + wave * 72 * beam.curve,
    y: height * (0.78 - (slot % 9) * 0.052),
  };
  const control2 = {
    x: palm.x + Math.sin(index + time * 0.001) * (90 + group * 20),
    y: palm.y + Math.cos(index * 0.8) * 76,
  };

  return { start, control1, control2, end };
}

function drawIonBeamPath(context, geometry, color, alpha, light, movingSegment, progress = 0, beamWidth = 1.2) {
  if (!movingSegment) {
    const gradient = context.createLinearGradient(geometry.start.x, geometry.start.y, geometry.end.x, geometry.end.y);
    gradient.addColorStop(0, colorToAlpha(color, 0));
    gradient.addColorStop(0.48, colorToAlpha(color, alpha * 0.18));
    gradient.addColorStop(1, colorToAlpha(color, alpha * 0.34));
    context.strokeStyle = gradient;
    context.shadowColor = color === '#050505' ? '#FFD700' : color;
    context.shadowBlur = 8 * light.glow;
    context.lineWidth = beamWidth * 0.7;
    context.beginPath();
    context.moveTo(geometry.start.x, geometry.start.y);
    context.bezierCurveTo(
      geometry.control1.x,
      geometry.control1.y,
      geometry.control2.x,
      geometry.control2.y,
      geometry.end.x,
      geometry.end.y
    );
    context.stroke();
    return;
  }

  const startT = Math.max(0, progress - 0.18);
  const endT = Math.min(1, progress + 0.04);
  const samples = 9;
  const head = getCubicPoint(geometry, endT);
  const tail = getCubicPoint(geometry, startT);
  const gradient = context.createLinearGradient(tail.x, tail.y, head.x, head.y);
  gradient.addColorStop(0, colorToAlpha(color, 0));
  gradient.addColorStop(0.55, colorToAlpha(color, alpha * 0.48));
  gradient.addColorStop(1, colorToAlpha('#FFFFFF', alpha));

  context.strokeStyle = gradient;
  context.shadowColor = color === '#050505' ? '#FFD700' : color;
  context.shadowBlur = 15 * light.glow;
  context.lineWidth = beamWidth * 1.55;
  context.beginPath();

  for (let i = 0; i <= samples; i += 1) {
    const t = startT + (endT - startT) * (i / samples);
    const point = getCubicPoint(geometry, t);
    if (i === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }

  context.stroke();
  context.fillStyle = colorToAlpha('#FFFFFF', alpha);
  context.beginPath();
  context.arc(head.x, head.y, 2.6, 0, Math.PI * 2);
  context.fill();
}

function drawButterflySwarm(context, width, height, time, light, particleState) {
  const butterflies = particleState?.butterflies ?? [];
  const center = { x: width / 2, y: height * 0.48 };

  context.save();
  context.globalCompositeOperation = 'lighter';

  butterflies.forEach((butterfly, index) => {
    const drift = Math.sin(time * 0.0013 + butterfly.wingPhase) * 18;
    const expand = 0.72 + Math.sin(time * 0.0007 + butterfly.bloom * Math.PI * 2) * 0.22;
    const angle = butterfly.angle + time * butterfly.speed + index * 0.018;
    const radius = butterfly.radius * expand;
    const x = center.x + Math.cos(angle) * radius + Math.sin(time * 0.001 + index) * 14;
    const y = center.y + Math.sin(angle * 1.18) * radius * 0.48 + drift;

    drawButterfly(context, {
      x,
      y,
      angle: angle + Math.PI / 2,
      size: butterfly.size,
      alpha: butterfly.alpha,
      wingPhase: butterfly.wingPhase + time * 0.009,
      colors: ION_BEAM_THEMES[butterfly.colorTheme % ION_BEAM_THEMES.length],
      glow: index % 6 === 0 ? 7 * light.glow : 2,
    });
  });

  context.restore();
}

function drawButterfly(context, butterfly) {
  const wing = 0.78 + Math.sin(butterfly.wingPhase) * 0.32;
  const [primary, secondary, highlight] = butterfly.colors;

  context.save();
  context.translate(butterfly.x, butterfly.y);
  context.rotate(butterfly.angle);
  context.globalAlpha = butterfly.alpha;
  context.shadowColor = primary === '#050505' ? secondary : primary;
  context.shadowBlur = butterfly.glow;

  drawWing(context, -1, butterfly.size, wing, primary, secondary);
  drawWing(context, 1, butterfly.size, wing, primary, secondary);

  context.strokeStyle = colorToAlpha(highlight, 0.82);
  context.lineWidth = Math.max(1, butterfly.size * 0.16);
  context.beginPath();
  context.moveTo(0, -butterfly.size * 0.82);
  context.lineTo(0, butterfly.size * 0.92);
  context.stroke();

  context.fillStyle = colorToAlpha('#FFFFFF', 0.76);
  context.beginPath();
  context.arc(0, -butterfly.size * 0.92, butterfly.size * 0.16, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawWing(context, side, size, wing, primary, secondary) {
  const gradient = context.createRadialGradient(side * size * 0.35, -size * 0.22, 0, side * size * 0.48, 0, size * 1.25);
  gradient.addColorStop(0, colorToAlpha('#FFFFFF', 0.76));
  gradient.addColorStop(0.38, colorToAlpha(primary, primary === '#050505' ? 0.82 : 0.62));
  gradient.addColorStop(1, colorToAlpha(secondary, 0.18));
  context.fillStyle = gradient;

  context.beginPath();
  context.moveTo(0, -size * 0.18);
  context.bezierCurveTo(
    side * size * 0.7 * wing,
    -size * 1.18,
    side * size * 1.45 * wing,
    -size * 0.2,
    side * size * 0.26,
    size * 0.16
  );
  context.bezierCurveTo(
    side * size * 1.2 * wing,
    size * 0.8,
    side * size * 0.48 * wing,
    size * 1.22,
    0,
    size * 0.28
  );
  context.closePath();
  context.fill();
}

function drawHeartEffect(context, width, height, gestureData, time, light) {
  const center = { x: width / 2, y: height * 0.48 };
  const size = Math.min(width, height) * (0.014 + Math.sin(time * 0.003) * 0.0009);
  const alpha = 0.88 + Math.sin(time * 0.0032) * 0.08;
  const indexTip = toCanvasPoint(gestureData.indexTip, width, height);

  context.save();
  context.globalCompositeOperation = 'lighter';
  drawHeartAura(context, center, size, alpha, light);
  drawHeartBeams(context, indexTip, center, light);
  drawHeartShape(context, center, size, alpha, light);
  drawHeartOrbitParticles(context, center, size, time, light);
  context.restore();
}

function drawHeartAura(context, center, size, alpha, light) {
  const radius = size * 34;
  const glow = context.createRadialGradient(center.x, center.y, 0, center.x, center.y, radius * 2.6);
  glow.addColorStop(0, `rgba(255, 255, 255, ${0.24 * alpha * light.glow})`);
  glow.addColorStop(0.28, `rgba(255, 23, 68, ${0.34 * alpha})`);
  glow.addColorStop(0.68, `rgba(255, 128, 171, ${0.16 * alpha})`);
  glow.addColorStop(1, 'rgba(255, 23, 68, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(center.x, center.y, radius * 2.6, 0, Math.PI * 2);
  context.fill();

  for (let i = 0; i < 3; i += 1) {
    context.strokeStyle = `rgba(255, 23, 68, ${0.2 - i * 0.045})`;
    context.shadowColor = '#FF1744';
    context.shadowBlur = 16 * light.glow;
    context.lineWidth = 2 - i * 0.35;
    drawHeartPath(context, center, size * (1.08 + i * 0.18), true);
  }
}

function drawHeartShape(context, center, size, alpha, light) {
  const gradient = context.createRadialGradient(center.x - size * 5, center.y - size * 8, 0, center.x, center.y, size * 36);
  gradient.addColorStop(0, '#FFFFFF');
  gradient.addColorStop(0.14, '#FF80AB');
  gradient.addColorStop(0.5, '#FF1744');
  gradient.addColorStop(1, '#B00020');
  context.fillStyle = gradient;
  context.shadowColor = '#FF1744';
  context.shadowBlur = 26 * light.glow;
  context.globalAlpha = alpha;
  drawHeartPath(context, center, size, false);
  context.globalAlpha = 1;
  context.fillStyle = 'rgba(255, 255, 255, 0.72)';
  context.beginPath();
  context.ellipse(center.x - size * 7, center.y - size * 9, size * 4.2, size * 1.7, -0.6, 0, Math.PI * 2);
  context.fill();
}

function drawHeartBeams(context, indexTip, center, light) {
  if (!indexTip) return;
  for (let i = 0; i < 4; i += 1) {
    const offset = (i - 1.5) * 18;
    const gradient = context.createLinearGradient(indexTip.x, indexTip.y, center.x, center.y);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
    gradient.addColorStop(0.45, 'rgba(255, 128, 171, 0.34)');
    gradient.addColorStop(1, 'rgba(255, 23, 68, 0.18)');
    context.strokeStyle = gradient;
    context.shadowColor = '#FF80AB';
    context.shadowBlur = 12 * light.glow;
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(indexTip.x, indexTip.y);
    context.quadraticCurveTo((indexTip.x + center.x) / 2 + offset, (indexTip.y + center.y) / 2 - 70, center.x, center.y);
    context.stroke();
  }
}

function drawHeartOrbitParticles(context, center, size, time, light) {
  const colors = ['#FF80AB', '#FFFFFF', '#FFD700', '#FFB3E6'];
  for (let i = 0; i < 42; i += 1) {
    const angle = i * 0.62 + time * 0.0012;
    const radius = size * (32 + (i % 5) * 3.4);
    const x = center.x + Math.cos(angle) * radius;
    const y = center.y + Math.sin(angle * 1.25) * radius * 0.48;
    const color = colors[i % colors.length];
    context.fillStyle = colorToAlpha(color, 0.75);
    context.shadowColor = color;
    context.shadowBlur = i % 7 === 0 ? 10 * light.glow : 0;
    context.beginPath();
    context.arc(x, y, i % 7 === 0 ? 2.4 : 1.35, 0, Math.PI * 2);
    context.fill();
  }
}

function drawHeartPath(context, center, size, strokeOnly) {
  context.beginPath();
  for (let i = 0; i <= 160; i += 1) {
    const t = (i / 160) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const px = center.x + x * size;
    const py = center.y - y * size;
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  if (strokeOnly) context.stroke();
  else context.fill();
}

function getCubicPoint({ start, control1, control2, end }, t) {
  const mt = 1 - t;
  return {
    x: mt ** 3 * start.x + 3 * mt ** 2 * t * control1.x + 3 * mt * t ** 2 * control2.x + t ** 3 * end.x,
    y: mt ** 3 * start.y + 3 * mt ** 2 * t * control1.y + 3 * mt * t ** 2 * control2.y + t ** 3 * end.y,
  };
}

function drawBeamGlow(context, target, color, light) {
  const gradient = context.createRadialGradient(target.x, target.y, 0, target.x, target.y, 90);
  gradient.addColorStop(0, `rgba(255, 255, 255, ${0.52 * light.glow})`);
  gradient.addColorStop(0.34, colorToAlpha(color, 0.25 * light.glow));
  gradient.addColorStop(1, colorToAlpha(color, 0));
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(target.x, target.y, 90, 0, Math.PI * 2);
  context.fill();
}

function getTrianglePoints(center, radius, startAngle) {
  return Array.from({ length: 3 }, (_, index) => ({
    x: center.x + Math.cos(startAngle + index * (Math.PI * 2 / 3)) * radius,
    y: center.y + Math.sin(startAngle + index * (Math.PI * 2 / 3)) * radius,
  }));
}

function getHexagonPoints(center, radius, startAngle) {
  return Array.from({ length: 6 }, (_, index) => ({
    x: center.x + Math.cos(startAngle + index * (Math.PI / 3)) * radius,
    y: center.y + Math.sin(startAngle + index * (Math.PI / 3)) * radius,
  }));
}

function drawClosedPath(context, points) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  points.slice(1).forEach((point) => context.lineTo(point.x, point.y));
  context.closePath();
  context.stroke();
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

function normalize(vector) {
  const length = Math.max(Math.hypot(vector.x, vector.y), 0.001);
  return {
    x: vector.x / length,
    y: vector.y / length,
  };
}
