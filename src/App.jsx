import { useCallback, useState } from 'react';
import FallingPetals from './components/FallingPetals.jsx';
import HandTracker from './components/HandTracker.jsx';
import ParticleCanvas from './components/ParticleCanvas.jsx';
import { analyzeGesture, GESTURE_STATUS } from './utils/gesture.js';

const TITLE = '\u5b87\u5b99\u82b1\u74e3\u9b54\u6cd5\u7c92\u5b50\u4ea4\u4e92\u7cfb\u7edf';
const QUALITY_OPTIONS = [
  { key: 'low', label: '\u4f4e' },
  { key: 'medium', label: '\u4e2d' },
  { key: 'high', label: '\u9ad8' },
  { key: 'ultra', label: '\u6781\u81f4' },
];
const LIGHT_OPTIONS = [
  { key: 'normal', label: '\u666e\u901a' },
  { key: 'strong', label: '\u5f3a' },
  { key: 'extreme', label: '\u6781\u5f3a' },
];
const HINT = 'OK\uff1a\u91d1\u8272\u5706\u73af\u3000\u634f\u5408\uff1a\u5438\u5165\u5149\u70b9\u3000V\uff1a\u53cc\u6307\u5149\u675f\u3000\u4e09\u6307\uff1a\u7d2b\u91d1\u516d\u8292\u661f\u9635\u3000\u70b9\u8d5e\uff1a\u79bb\u5b50\u675f\u8774\u8776\u7fa4\u3000\u6447\u6eda\uff1a\u7d2b\u7535\u3000\u56db\u6307\uff1a\u7ea2\u8272\u7231\u5fc3';

export default function App() {
  const [isCameraStarted, setIsCameraStarted] = useState(false);
  const [quality, setQuality] = useState('high');
  const [lightMode, setLightMode] = useState('strong');
  const [gestureData, setGestureData] = useState({
    status: GESTURE_STATUS.NO_HAND,
    indexTip: null,
    middleTip: null,
    ringTip: null,
    pinkyTip: null,
    thumbTip: null,
    pinchCenter: null,
    palmCenter: null,
    palmVelocity: { x: 0, y: 0 },
    indexDirection: { x: 0, y: -1 },
    landmarksCount: 0,
  });

  const handleHandResults = useCallback((landmarks) => {
    setGestureData(analyzeGesture(landmarks));
  }, []);

  const handleQualityChange = (nextQuality) => {
    if (nextQuality === 'ultra' && shouldDowngradeUltra()) {
      setQuality('high');
      return;
    }

    setQuality(nextQuality);
  };

  return (
    <main className="app">
      <section className="visual-stage">
        <ParticleCanvas gestureData={gestureData} quality={quality} lightMode={lightMode} />
        <FallingPetals quality={quality} gestureStatus={gestureData.status} />

        <div className="top-panel">
          <div className="hero-copy">
            <p className="eyebrow">Cosmic Petal Magic Particles</p>
            <h1>{TITLE}</h1>
          </div>

          <div className="status-card">
            <span className="status-label">{'\u5f53\u524d\u624b\u52bf'}</span>
            <strong>{gestureData.status}</strong>
            <span className="landmarks-count">{'\u5173\u952e\u70b9\u6570\u91cf'}: {gestureData.landmarksCount}</span>
            <span className="landmarks-count">{'\u5f53\u524d\u753b\u8d28'}: {getQualityLabel(quality)}</span>
          </div>
        </div>

        <div className="control-panel glass-panel">
          <button
            type="button"
            className="start-button"
            onClick={() => setIsCameraStarted(true)}
            disabled={isCameraStarted}
          >
            {isCameraStarted ? '\u6444\u50cf\u5934\u5df2\u542f\u52a8' : '\u542f\u52a8\u6444\u50cf\u5934'}
          </button>

          <div className="control-group">
            <span>{'\u753b\u8d28'}</span>
            <div className="segmented-control">
              {QUALITY_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={quality === option.key ? 'active' : ''}
                  onClick={() => handleQualityChange(option.key)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <span>{'\u5149\u5f71\u5f3a\u5ea6'}</span>
            <div className="segmented-control">
              {LIGHT_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={lightMode === option.key ? 'active' : ''}
                  onClick={() => setLightMode(option.key)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <p className="instruction-title">{'\u64cd\u4f5c\u8bf4\u660e'}</p>
          <p>{HINT}</p>
        </div>
      </section>

      {isCameraStarted && <HandTracker onResults={handleHandResults} />}
    </main>
  );
}

function getQualityLabel(quality) {
  return QUALITY_OPTIONS.find((option) => option.key === quality)?.label ?? '\u4e2d';
}

function shouldDowngradeUltra() {
  const memory = navigator.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  return memory <= 4 || cores <= 4;
}
