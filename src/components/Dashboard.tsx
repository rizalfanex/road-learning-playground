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
