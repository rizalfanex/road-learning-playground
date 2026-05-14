const fs = require('fs');
const path = require('path');

const root = process.cwd();

function write(filePath, content) {
  const fullPath = path.join(root, filePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.trimStart(), 'utf8');
  console.log('updated ' + filePath);
}

write('src/utils/distance.ts', `
export type DistanceUnit = 'units' | 'cm' | 'mm';

export const WORLD_UNIT_TO_CM = 10;

export function formatDistanceByUnit(distanceInWorldUnits: number, unit: DistanceUnit) {
  if (!Number.isFinite(distanceInWorldUnits)) {
    return '0';
  }

  if (unit === 'mm') {
    return Math.round(distanceInWorldUnits * WORLD_UNIT_TO_CM * 10).toLocaleString('en-US') + ' mm';
  }

  if (unit === 'cm') {
    return Math.round(distanceInWorldUnits * WORLD_UNIT_TO_CM).toLocaleString('en-US') + ' cm';
  }

  return Math.round(distanceInWorldUnits).toLocaleString('en-US') + ' units';
}

export function getDistanceScaleLabel(unit: DistanceUnit) {
  if (unit === 'mm') {
    return 'Scale: 1 world unit = 100 mm';
  }

  if (unit === 'cm') {
    return 'Scale: 1 world unit = 10 cm';
  }

  return 'Scale: raw simulation distance';
}
`);

write('src/components/ActivityLog.tsx', `
export interface ActivityLogEntry {
  id: number;
  time: string;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface ActivityLogProps {
  logs: ActivityLogEntry[];
}

export function ActivityLog({ logs }: ActivityLogProps) {
  return (
    <section className="panel-card activity-panel">
      <div className="panel-header">
        <p className="eyebrow">Real-time learning log</p>
        <h2>What the AI is doing</h2>
      </div>

      <div className="activity-list">
        {logs.map((log) => (
          <div className={'activity-log-item ' + log.tone} key={log.id}>
            <span className="log-dot" />
            <div>
              <time>{log.time}</time>
              <p>{log.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
`);

write('src/components/Dashboard.tsx', `
import type { SimulationStats } from '../game/types';
import type { DistanceUnit } from '../utils/distance';
import { formatDistanceByUnit, getDistanceScaleLabel } from '../utils/distance';
import { formatNumber } from '../utils/math';

interface DashboardProps {
  stats: SimulationStats;
  distanceUnit: DistanceUnit;
}

export function Dashboard({ stats, distanceUnit }: DashboardProps) {
  return (
    <section className="panel-card dashboard">
      <div className="panel-header">
        <p className="eyebrow">Live telemetry</p>
        <h2>Training Dashboard</h2>
      </div>

      <div className="stat-grid">
        <Metric label="Generation" value={formatNumber(stats.generation)} />
        <Metric label="Best fitness" value={formatNumber(stats.bestFitness)} />
        <Metric label="Alive cars" value={formatNumber(stats.alive) + ' / ' + formatNumber(stats.population)} />
        <Metric label="Distance" value={formatDistanceByUnit(stats.distance, distanceUnit)} />
        <Metric label="Checkpoints" value={formatNumber(stats.checkpoints)} />
        <Metric label="Laps" value={formatNumber(stats.laps)} />
        <Metric label="FPS" value={formatNumber(stats.fps)} />
        <Metric label="Mode" value={stats.mode.toUpperCase()} />
      </div>

      <div className="scale-note">{getDistanceScaleLabel(distanceUnit)}</div>
      <div className="status-pill">{stats.status}</div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
`);

write('src/components/ControlPanel.tsx', `
import type { DriverMode } from '../game/types';
import type { DistanceUnit } from '../utils/distance';
import { TRACK_OPTIONS, type TrackId } from '../tracks/trackFactory';

interface ControlPanelProps {
  trackId: TrackId;
  mode: DriverMode;
  populationSize: number;
  mutationRate: number;
  speedMultiplier: number;
  distanceUnit: DistanceUnit;
  paused: boolean;
  followBest: boolean;
  showSensors: boolean;
  showCheckpoints: boolean;
  onTrackChange: (value: TrackId) => void;
  onModeChange: (value: DriverMode) => void;
  onPopulationSizeChange: (value: number) => void;
  onMutationRateChange: (value: number) => void;
  onSpeedMultiplierChange: (value: number) => void;
  onDistanceUnitChange: (value: DistanceUnit) => void;
  onPausedChange: (value: boolean) => void;
  onFollowBestChange: (value: boolean) => void;
  onShowSensorsChange: (value: boolean) => void;
  onShowCheckpointsChange: (value: boolean) => void;
  onResetTraining: () => void;
  onResetBrain: () => void;
  onSaveBest: () => void;
  onLoadBest: () => void;
}

export function ControlPanel(props: ControlPanelProps) {
  return (
    <section className="panel-card controls">
      <div className="panel-header">
        <p className="eyebrow">Simulation controls</p>
        <h2>Control Panel</h2>
      </div>

      <label className="field">
        <span>Track map</span>
        <select value={props.trackId} onChange={(event) => props.onTrackChange(event.target.value as TrackId)}>
          {TRACK_OPTIONS.map((track) => (
            <option key={track.id} value={track.id}>
              {track.name}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Driving mode</span>
        <select value={props.mode} onChange={(event) => props.onModeChange(event.target.value as DriverMode)}>
          <option value="ai">AI training</option>
          <option value="manual">Manual driving</option>
        </select>
      </label>

      <label className="field">
        <span>Distance display</span>
        <select value={props.distanceUnit} onChange={(event) => props.onDistanceUnitChange(event.target.value as DistanceUnit)}>
          <option value="cm">Centimeter scale</option>
          <option value="mm">Millimeter scale</option>
          <option value="units">Raw world units</option>
        </select>
      </label>

      <label className="field range-field">
        <span>Population: {props.populationSize}</span>
        <input
          type="range"
          min="20"
          max="180"
          step="10"
          value={props.populationSize}
          disabled={props.mode === 'manual'}
          onChange={(event) => props.onPopulationSizeChange(Number(event.target.value))}
        />
      </label>

      <label className="field range-field">
        <span>Mutation rate: {(props.mutationRate * 100).toFixed(0)}%</span>
        <input
          type="range"
          min="0.02"
          max="0.35"
          step="0.01"
          value={props.mutationRate}
          disabled={props.mode === 'manual'}
          onChange={(event) => props.onMutationRateChange(Number(event.target.value))}
        />
      </label>

      <label className="field range-field">
        <span>Training speed: {props.speedMultiplier}x</span>
        <input
          type="range"
          min="1"
          max="8"
          step="1"
          value={props.speedMultiplier}
          onChange={(event) => props.onSpeedMultiplierChange(Number(event.target.value))}
        />
      </label>

      <div className="toggle-grid">
        <Toggle label="Pause" checked={props.paused} onChange={props.onPausedChange} />
        <Toggle label="Follow best" checked={props.followBest} onChange={props.onFollowBestChange} />
        <Toggle label="Sensor rays" checked={props.showSensors} onChange={props.onShowSensorsChange} />
        <Toggle label="Checkpoints" checked={props.showCheckpoints} onChange={props.onShowCheckpointsChange} />
      </div>

      <div className="button-grid">
        <button type="button" onClick={props.onResetTraining}>
          Reset training
        </button>
        <button type="button" onClick={props.onSaveBest}>
          Save best
        </button>
        <button type="button" onClick={props.onLoadBest}>
          Load best
        </button>
        <button type="button" className="danger" onClick={props.onResetBrain}>
          Reset brain
        </button>
      </div>

      <p className="manual-hint">
        Manual mode: Arrow keys or WASD to drive. Space brakes. AI mode evolves automatically.
      </p>
    </section>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
`);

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
    text: 'Simulation initialized. Waiting for the first population to start learning.',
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
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('cm');
  const [paused, setPaused] = useState(false);
  const [followBest, setFollowBest] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [showCheckpoints, setShowCheckpoints] = useState(true);
  const [stats, setStats] = useState<SimulationStats>(initialStats);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>(initialLogs);
  const [notice, setNotice] = useState('Ready. Start training and observe how each generation improves over time.');

  const simulationOptions = useMemo<SimulationOptions>(
    () => ({
      trackId,
      mode,
      populationSize,
      mutationRate,
    }),
    [trackId, mode, populationSize, mutationRate],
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
      pushLog(
        'Generation ' + stats.generation + ' started. The best previous models were selected and mutated.',
        'success',
      );
    }

    if (stats.bestFitness > previous.bestFitness + 250) {
      pushLog(
        'Best fitness improved to ' + Math.round(stats.bestFitness).toLocaleString('en-US') + '. Distance: ' + bestDistance + '.',
        'success',
      );
    }

    if (stats.checkpoints > previous.checkpoints) {
      pushLog(
        'Best car passed checkpoint ' + stats.checkpoints + '. The controller is receiving positive progress feedback.',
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
      {
        id: logIdRef.current,
        time,
        text,
        tone,
      },
      ...current,
    ].slice(0, 12));
  }

  function resetTraining() {
    canvasRef.current?.resetTraining();
    pushLog('Training was reset. A fresh population has been created.', 'warning');
    setNotice('Training has been reset and a new generation has been created.');
  }

  function resetBrain() {
    canvasRef.current?.resetBrain();
    pushLog('Saved model was cleared. The population will learn again from random neural networks.', 'warning');
    setNotice('The saved model has been cleared. Training starts again from scratch.');
  }

  function saveBest() {
    const ok = canvasRef.current?.saveBest() ?? false;
    pushLog(ok ? 'Best model saved to browser storage.' : 'Save requested, but no trained model is available yet.', ok ? 'success' : 'warning');
    setNotice(ok ? 'The best model has been saved in your browser.' : 'No trained model is available yet.');
  }

  function loadBest() {
    const ok = canvasRef.current?.loadBest() ?? false;
    pushLog(ok ? 'Saved model loaded. New cars are seeded from the stored best model.' : 'Load requested, but no saved model was found.', ok ? 'success' : 'warning');
    setNotice(ok ? 'The saved model has been loaded successfully.' : 'No saved model was found in this browser.');
  }

  function handleTrackChange(nextTrackId: TrackId) {
    setTrackId(nextTrackId);
    pushLog('Track changed. The population will be evaluated on a new road layout.', 'info');
  }

  function handleDistanceUnitChange(nextUnit: DistanceUnit) {
    setDistanceUnit(nextUnit);
    pushLog('Distance display changed to ' + nextUnit + '. Telemetry values are now shown using the selected scale.', 'info');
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
            onStats={setStats}
          />
          <div className="notice-bar">{notice}</div>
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
            onPausedChange={setPaused}
            onFollowBestChange={setFollowBest}
            onShowSensorsChange={setShowSensors}
            onShowCheckpointsChange={setShowCheckpoints}
            onResetTraining={resetTraining}
            onResetBrain={resetBrain}
            onSaveBest={saveBest}
            onLoadBest={loadBest}
          />
          <ActivityLog logs={activityLogs} />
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

const cssPath = path.join(root, 'src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

if (!css.includes('.activity-panel')) {
  css += `

.scale-note {
  margin-top: 10px;
  color: #64748b;
  font-size: 0.78rem;
  line-height: 1.5;
  text-align: center;
}

.activity-panel {
  max-height: 430px;
  overflow: hidden;
}

.activity-list {
  display: grid;
  gap: 10px;
  max-height: 340px;
  overflow: auto;
  padding-right: 4px;
}

.activity-log-item {
  display: grid;
  grid-template-columns: 10px 1fr;
  gap: 10px;
  align-items: start;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 10px;
  background: #f8fafc;
}

.activity-log-item time {
  display: block;
  margin-bottom: 0.25rem;
  color: #64748b;
  font-size: 0.72rem;
  font-weight: 700;
}

.activity-log-item p {
  margin: 0;
  color: #334155;
  font-size: 0.82rem;
  line-height: 1.5;
}

.log-dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 999px;
  background: #64748b;
}

.activity-log-item.success .log-dot {
  background: #16a34a;
}

.activity-log-item.warning .log-dot {
  background: #f97316;
}

.activity-log-item.info .log-dot {
  background: #2563eb;
}
`;
}

write('src/styles/global.css', css);

console.log('');
console.log('Real-time learning log and distance unit selector added successfully.');
console.log('Next: run npm run build.');