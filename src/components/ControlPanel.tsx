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
  kalmanEnabled: boolean;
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
  onKalmanEnabledChange: (value: boolean) => void;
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
