import { useEffect, useRef } from 'react';
import { Camera } from '@mediapipe/camera_utils';
import { Hands } from '@mediapipe/hands';

const VIDEO_WIDTH = 320;
const VIDEO_HEIGHT = 240;

const HAND_CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
];

export default function HandTracker({ onResults }) {
  const videoRef = useRef(null);
  const overlayRef = useRef(null);

  useEffect(() => {
    let camera = null;
    let hands = null;
    let isMounted = true;
    let frameCount = 0;

    const startTracking = async () => {
      hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`,
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      hands.onResults((results) => {
        if (!isMounted) {
          return;
        }

        const multiHandLandmarks = results.multiHandLandmarks ?? [];
        const landmarks = multiHandLandmarks.length > 0 ? multiHandLandmarks[0] : null;
        drawHandDebug(overlayRef.current, landmarks);
        onResults(landmarks);
      });

      if (!videoRef.current) {
        return;
      }

      camera = new Camera(videoRef.current, {
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        onFrame: async () => {
          frameCount += 1;

          if (frameCount % 3 !== 0) {
            return;
          }

          if (videoRef.current && hands) {
            await hands.send({ image: videoRef.current });
          }
        },
      });

      await camera.start();
    };

    startTracking();

    return () => {
      isMounted = false;
      clearHandDebug(overlayRef.current);
      camera?.stop();
      hands?.close();
    };
  }, [onResults]);

  return (
    <div className="camera-container">
      <video
        ref={videoRef}
        className="camera-preview"
        playsInline
        muted
      />
      <canvas
        ref={overlayRef}
        className="hand-debug-canvas"
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        aria-hidden="true"
      />
    </div>
  );
}

function drawHandDebug(canvas, landmarks) {
  if (!canvas) {
    return;
  }

  const context = canvas.getContext('2d');
  clearHandDebug(canvas);

  if (!landmarks || landmarks.length === 0) {
    return;
  }

  context.save();
  context.lineWidth = 3;
  context.lineCap = 'round';
  context.strokeStyle = '#38bdf8';
  context.shadowColor = '#38bdf8';
  context.shadowBlur = 3;
  context.fillStyle = '#f8fafc';

  HAND_CONNECTIONS.forEach(([startIndex, endIndex]) => {
    const start = landmarks[startIndex];
    const end = landmarks[endIndex];

    if (!start || !end) {
      return;
    }

    context.beginPath();
    context.moveTo(start.x * canvas.width, start.y * canvas.height);
    context.lineTo(end.x * canvas.width, end.y * canvas.height);
    context.stroke();
  });

  landmarks.forEach((point, index) => {
    const x = point.x * canvas.width;
    const y = point.y * canvas.height;

    context.beginPath();
    context.arc(x, y, index === 8 ? 5 : 3.5, 0, Math.PI * 2);
    context.fillStyle = index === 8 ? '#f0abfc' : '#f8fafc';
    context.fill();
  });

  context.restore();
}

function clearHandDebug(canvas) {
  if (!canvas) {
    return;
  }

  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
}
