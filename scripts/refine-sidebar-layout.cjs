const fs = require('fs');
const path = require('path');

const root = process.cwd();

function read(filePath) {
  return fs.readFileSync(path.join(root, filePath), 'utf8');
}

function write(filePath, content) {
  fs.writeFileSync(path.join(root, filePath), content.trimStart(), 'utf8');
  console.log('updated ' + filePath);
}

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
    <section className="panel-card dashboard refined-panel">
      <div className="compact-panel-title">
        <div>
          <h2>Session status</h2>
          <p>Live progress from the current run.</p>
        </div>
        <span className="mode-badge">{stats.mode === 'ai' ? 'Training' : 'Manual'}</span>
      </div>

      <div className="stat-grid">
        <Metric label="Generation" value={formatNumber(stats.generation)} />
        <Metric label="Best score" value={formatNumber(stats.bestFitness)} />
        <Metric label="Cars alive" value={formatNumber(stats.alive) + ' / ' + formatNumber(stats.population)} />
        <Metric label="Distance" value={formatDistanceByUnit(stats.distance, distanceUnit)} />
        <Metric label="Checkpoints" value={formatNumber(stats.checkpoints)} />
        <Metric label="Laps" value={formatNumber(stats.laps)} />
        <Metric label="Frame rate" value={formatNumber(stats.fps) + ' FPS'} />
        <Metric label="Mode" value={stats.mode === 'ai' ? 'AI' : 'Manual'} />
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
    <section className="panel-card controls refined-panel">
      <div className="compact-panel-title">
        <div>
          <h2>Run settings</h2>
          <p>Configure the track, training behavior, display, and saved model.</p>
        </div>
      </div>

      <div className="settings-section">
        <div className="section-label">Driving</div>

        <label className="field">
          <span>Track</span>
          <select value={props.trackId} onChange={(event) => props.onTrackChange(event.target.value as TrackId)}>
            {TRACK_OPTIONS.map((track) => (
              <option key={track.id} value={track.id}>
                {track.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Mode</span>
          <select value={props.mode} onChange={(event) => props.onModeChange(event.target.value as DriverMode)}>
            <option value="ai">AI training</option>
            <option value="manual">Manual driving</option>
          </select>
        </label>
      </div>

      <div className="settings-section">
        <div className="section-label">Training</div>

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
          <span>Mutation: {(props.mutationRate * 100).toFixed(0)}%</span>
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
          <span>Speed: {props.speedMultiplier}x</span>
          <input
            type="range"
            min="1"
            max="8"
            step="1"
            value={props.speedMultiplier}
            onChange={(event) => props.onSpeedMultiplierChange(Number(event.target.value))}
          />
        </label>
      </div>

      <div className="settings-section">
        <div className="section-label">Display</div>

        <label className="field">
          <span>Distance unit</span>
          <select value={props.distanceUnit} onChange={(event) => props.onDistanceUnitChange(event.target.value as DistanceUnit)}>
            <option value="cm">Centimeter scale</option>
            <option value="mm">Millimeter scale</option>
            <option value="units">Raw world units</option>
          </select>
        </label>

        <div className="toggle-grid">
          <Toggle label="Pause" checked={props.paused} onChange={props.onPausedChange} />
          <Toggle label="Follow best" checked={props.followBest} onChange={props.onFollowBestChange} />
          <Toggle label="Sensor rays" checked={props.showSensors} onChange={props.onShowSensorsChange} />
          <Toggle label="Checkpoints" checked={props.showCheckpoints} onChange={props.onShowCheckpointsChange} />
        </div>
      </div>

      <div className="settings-section">
        <div className="section-label">Model</div>

        <div className="button-grid">
          <button type="button" onClick={props.onResetTraining}>
            Reset run
          </button>
          <button type="button" onClick={props.onSaveBest}>
            Save best
          </button>
          <button type="button" onClick={props.onLoadBest}>
            Load saved
          </button>
          <button type="button" className="danger" onClick={props.onResetBrain}>
            Clear model
          </button>
        </div>

        <p className="manual-hint">
          Manual mode: Arrow keys or WASD to drive. Space brakes.
        </p>
      </div>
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

let css = read('src/styles/global.css');

css += `

/* Refined sidebar layout */
.refined-panel {
  padding: 18px;
}

.compact-panel-title {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 16px;
}

.compact-panel-title h2 {
  margin: 0;
  color: #0f172a;
  font-size: 1.02rem;
  letter-spacing: -0.015em;
}

.compact-panel-title p {
  max-width: 310px;
  margin: 0.38rem 0 0;
  color: #64748b;
  font-size: 0.84rem;
  line-height: 1.55;
}

.mode-badge {
  flex: 0 0 auto;
  border: 1px solid #cbd5e1;
  border-radius: 999px;
  padding: 0.38rem 0.62rem;
  color: #334155;
  background: #f8fafc;
  font-size: 0.72rem;
  font-weight: 800;
}

.settings-section {
  display: grid;
  gap: 11px;
  padding-top: 15px;
  margin-top: 15px;
  border-top: 1px solid #e2e8f0;
}

.settings-section:first-of-type {
  padding-top: 0;
  margin-top: 0;
  border-top: 0;
}

.section-label {
  color: #64748b;
  font-size: 0.72rem;
  font-weight: 850;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.refined-panel .field {
  gap: 0.42rem;
}

.refined-panel .field > span {
  color: #334155;
  font-size: 0.82rem;
  font-weight: 760;
}

.refined-panel select {
  min-height: 39px;
  border-radius: 10px;
  background: #f8fafc;
}

.refined-panel .range-field {
  padding: 10px 11px;
  border-radius: 12px;
}

.refined-panel .toggle {
  min-height: 39px;
  border-radius: 10px;
  padding: 9px 10px;
}

.refined-panel button {
  min-height: 39px;
  border-radius: 10px;
  font-size: 0.86rem;
}

.refined-panel .manual-hint {
  padding: 10px 11px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f8fafc;
}
`;

write('src/styles/global.css', css);

console.log('');
console.log('Sidebar titles and settings layout refined successfully.');
console.log('Next: run npm run build.');