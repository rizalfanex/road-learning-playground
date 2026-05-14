const fs = require('fs');
const path = require('path');

const root = process.cwd();

function write(filePath, content) {
  fs.writeFileSync(path.join(root, filePath), content.trimStart(), 'utf8');
  console.log('updated ' + filePath);
}

write('src/App.tsx', `
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityLog, type ActivityLogEntry } from './components/ActivityLog';
import { ControlPanel } from './components/ControlPanel';
import { Dashboard } from './components/Dashboard';
import { GameCanvas, type GameCanvasHandle } from './components/GameCanvas';
import type { SimulationOptions } from './game/Simulation';
import type { DriverMode, SimulationStats, VisualOptions } from './game/types';
import type { TrackId } from './tracks/trackFactory';
import type { DistanceUnit } from './utils/distance';
import { formatDistanceByUnit } from './utils/distance';

const initialStats: SimulationStats = {
  generation: 1,
  bestFitness: 0,
  alive: 0,
  population: 0,
  distance: 0,
  laps: 0,
  checkpoints: 0,
  fps: 0,
  status: 'Preparing simulation',
  mode: 'ai',
};

const initialLogs: ActivityLogEntry[] = [
  {
    id: 1,
    time: '--:--:--',
    tone: 'info',
    text: 'Simulation initialized. Generation 1 starts as random exploration, not a trained model.',
  },
];

export default function App() {
  const canvasRef = useRef<GameCanvasHandle>(null);
  const logIdRef = useRef(1);
  const previousStatsRef = useRef<SimulationStats>(initialStats);

  const [trackId, setTrackId] = useState<TrackId>('neonLoop');
  const [mode, setMode] = useState<DriverMode>('ai');
  const [populationSize, setPopulationSize] = useState(90);
  const [mutationRate, setMutationRate] = useState(0.12);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('mm');
  const [kalmanEnabled, setKalmanEnabled] = useState(true);
  const [paused, setPaused] = useState(false);
  const [followBest, setFollowBest] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [showCheckpoints, setShowCheckpoints] = useState(true);
  const [stats, setStats] = useState<SimulationStats>(initialStats);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>(initialLogs);
  const [notice, setNotice] = useState('Ready. Generation 1 begins as random exploration; later generations evolve from stronger controllers.');

  const simulationOptions = useMemo<SimulationOptions>(
    () => ({
      trackId,
      mode,
      populationSize,
      mutationRate,
      kalmanEnabled,
    }),
    [trackId, mode, populationSize, mutationRate, kalmanEnabled],
  );

  const visualOptions = useMemo<VisualOptions>(
    () => ({
      followBest,
      showSensors,
      showCheckpoints,
    }),
    [followBest, showSensors, showCheckpoints],
  );

  useEffect(() => {
    const previous = previousStatsRef.current;
    const bestDistance = formatDistanceByUnit(stats.distance, distanceUnit);

    if (stats.mode !== previous.mode) {
      pushLog(
        stats.mode === 'ai'
          ? 'AI training mode enabled. The population is now controlled by neural networks.'
          : 'Manual driving mode enabled. Keyboard control is now active.',
        'info',
      );
    }

    if (stats.generation > previous.generation) {
      const message =
        stats.generation === 1
          ? 'Generation 1 started as random exploration.'
          : 'Generation ' + stats.generation + ' started. The best previous models were selected and mutated.';

      pushLog(message, 'success');
    }

    if (stats.bestFitness > previous.bestFitness + 250) {
      pushLog(
        'Best fitness improved to ' +
          Math.round(stats.bestFitness).toLocaleString('en-US') +
          '. Distance: ' +
          bestDistance +
          '.',
        'success',
      );
    }

    if (stats.checkpoints > previous.checkpoints) {
      pushLog(
        'Best car passed checkpoint ' +
          stats.checkpoints +
          '. The controller is receiving positive progress feedback.',
        'info',
      );
    }

    if (stats.laps > previous.laps) {
      pushLog('A full lap was completed. The model received a major lap-completion reward.', 'success');
    }

    if (previous.alive > 0 && stats.alive === 0 && stats.mode === 'ai') {
      pushLog('All cars failed or stopped. The next generation will be evolved from the strongest brains.', 'warning');
    }

    previousStatsRef.current = stats;
  }, [stats, distanceUnit]);

  function pushLog(text: string, tone: ActivityLogEntry['tone']) {
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour12: false });
    logIdRef.current += 1;

    setActivityLogs((current) => [
      ...current.slice(-59),
      {
        id: logIdRef.current,
        time,
        text,
        tone,
      },
    ]);
  }

  function resetTraining() {
    canvasRef.current?.resetTraining();
    pushLog('Training was reset. A fresh population has been created.', 'warning');
    setNotice('Training has been reset. Generation 1 starts again as random exploration.');
  }

  function resetBrain() {
    canvasRef.current?.resetBrain();
    pushLog('Saved model was cleared. The population will learn again from random neural networks.', 'warning');
    setNotice('The saved model has been cleared. Training starts again from scratch.');
  }

  function saveBest() {
    const ok = canvasRef.current?.saveBest() ?? false;
    pushLog(
      ok ? 'Best model saved to browser storage.' : 'Save requested, but no trained model is available yet.',
      ok ? 'success' : 'warning',
    );
    setNotice(ok ? 'The best model has been saved in your browser.' : 'No trained model is available yet.');
  }

  function loadBest() {
    const ok = canvasRef.current?.loadBest() ?? false;
    pushLog(
      ok ? 'Saved model loaded. New cars are seeded from the stored best model.' : 'Load requested, but no saved model was found.',
      ok ? 'success' : 'warning',
    );
    setNotice(ok ? 'The saved model has been loaded successfully.' : 'No saved model was found in this browser.');
  }

  function handleTrackChange(nextTrackId: TrackId) {
    setTrackId(nextTrackId);
    pushLog('Track changed. The population will be evaluated on a new road layout.', 'info');
  }

  function handleDistanceUnitChange(nextUnit: DistanceUnit) {
    setDistanceUnit(nextUnit);
    pushLog('Distance display changed to ' + nextUnit + '. Sensor labels and telemetry now use the selected scale.', 'info');
  }

  function handleKalmanEnabledChange(nextValue: boolean) {
    setKalmanEnabled(nextValue);
    pushLog(
      nextValue
        ? 'Kalman filter enabled. Sensor distance inputs are smoothed before the neural controller reads them.'
        : 'Kalman filter disabled. The controller now receives raw raycasting distance values.',
      'info',
    );
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Autonomous Driving Education Simulator</p>
          <h1>Road Learning Playground</h1>
          <p className="subtitle">
            A browser-based simulation for understanding how virtual vehicles sense road
            boundaries, make driving decisions, and improve behavior through evolutionary
            training.
          </p>

          <div className="problem-goal-grid">
            <div className="problem-goal-card">
              <span>Problem</span>
              <p>
                Autonomous driving is difficult to teach because real vehicles, sensors,
                and road-testing environments are expensive, risky, and complex for beginners.
              </p>
            </div>

            <div className="problem-goal-card">
              <span>Goal</span>
              <p>
                This project provides a lightweight learning simulator where users can observe
                sensing, control, fitness evaluation, and generation-by-generation improvement
                directly in the browser.
              </p>
            </div>
          </div>
        </div>

        <div className="hero-summary">
          <div className="summary-item">
            <strong>Learning focus</strong>
            <span>Perception, steering control, checkpoints, and collision feedback</span>
          </div>
          <div className="summary-item">
            <strong>Training method</strong>
            <span>Selection, crossover, mutation, and population-based improvement</span>
          </div>
          <div className="summary-item">
            <strong>Academic basis</strong>
            <span>Inspired by neural road-following, mobile robotics, and neuroevolution literature</span>
          </div>
        </div>
      </section>

      <section className="workspace">
        <div className="simulation-card">
          <GameCanvas
            ref={canvasRef}
            options={simulationOptions}
            visuals={visualOptions}
            paused={paused}
            speedMultiplier={speedMultiplier}
            distanceUnit={distanceUnit}
            onStats={setStats}
          />
          <div className="notice-bar">{notice}</div>
          <ActivityLog logs={activityLogs} />
        </div>

        <aside className="side-panel">
          <Dashboard stats={stats} distanceUnit={distanceUnit} />
          <ControlPanel
            trackId={trackId}
            mode={mode}
            populationSize={populationSize}
            mutationRate={mutationRate}
            speedMultiplier={speedMultiplier}
            distanceUnit={distanceUnit}
            kalmanEnabled={kalmanEnabled}
            paused={paused}
            followBest={followBest}
            showSensors={showSensors}
            showCheckpoints={showCheckpoints}
            onTrackChange={handleTrackChange}
            onModeChange={setMode}
            onPopulationSizeChange={setPopulationSize}
            onMutationRateChange={setMutationRate}
            onSpeedMultiplierChange={setSpeedMultiplier}
            onDistanceUnitChange={handleDistanceUnitChange}
            onKalmanEnabledChange={handleKalmanEnabledChange}
            onPausedChange={setPaused}
            onFollowBestChange={setFollowBest}
            onShowSensorsChange={setShowSensors}
            onShowCheckpointsChange={setShowCheckpoints}
            onResetTraining={resetTraining}
            onResetBrain={resetBrain}
            onSaveBest={saveBest}
            onLoadBest={loadBest}
          />
        </aside>
      </section>

      <section className="explain-panel">
        <article>
          <h2>How it works</h2>
          <p>
            Each car reads the road using virtual sensor rays. Those sensor values, together with
            speed and lane information, become inputs for a compact neural network. The outputs
            control steering, throttle, and braking.
          </p>
        </article>

        <article>
          <h2>How it improves</h2>
          <p>
            At the end of a generation, the strongest cars are selected based on distance,
            checkpoint progress, survival, lane quality, and lap completion. Their neural
            networks are reused, combined, and mutated to create the next generation.
          </p>
        </article>
      </section>
    </main>
  );
}
`);

console.log('');
console.log('App.tsx syntax fixed.');
console.log('Next: run npm run build.');