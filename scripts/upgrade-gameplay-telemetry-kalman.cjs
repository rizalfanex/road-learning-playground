const fs = require('fs');
const path = require('path');

const root = process.cwd();

function read(filePath) {
  return fs.readFileSync(path.join(root, filePath), 'utf8');
}

function write(filePath, content) {
  fs.mkdirSync(path.dirname(path.join(root, filePath)), { recursive: true });
  fs.writeFileSync(path.join(root, filePath), content.trimStart(), 'utf8');
  console.log('updated ' + filePath);
}

let indexHtml = read('index.html');
indexHtml = indexHtml.replace(
  '<title>NeuroDrive Lab | Self-Driving Car AI Game</title>',
  '<title>Road Learning Playground | Self-Driving Car Learning Simulator</title>',
);
write('index.html', indexHtml);

write('src/utils/KalmanFilter.ts', `
export class OneDimensionalKalmanFilter {
  private estimate: number;
  private errorCovariance: number;

  constructor(
    initialEstimate: number,
    private readonly processNoise: number,
    private readonly measurementNoise: number,
  ) {
    this.estimate = initialEstimate;
    this.errorCovariance = 1;
  }

  update(measurement: number) {
    this.errorCovariance += this.processNoise;

    const kalmanGain = this.errorCovariance / (this.errorCovariance + this.measurementNoise);
    this.estimate = this.estimate + kalmanGain * (measurement - this.estimate);
    this.errorCovariance = (1 - kalmanGain) * this.errorCovariance;

    return this.estimate;
  }

  reset(value: number) {
    this.estimate = value;
    this.errorCovariance = 1;
  }
}
`);

write('src/game/Car.ts', `
import type { NeuralNetwork } from '../ai/NeuralNetwork';
import { OneDimensionalKalmanFilter } from '../utils/KalmanFilter';
import {
  angleDelta,
  clamp,
  distanceToSegment,
  segmentIntersection,
  sub,
  type Vec2,
} from '../utils/math';
import type { DriverControl, SensorReading, Track } from './types';
import type { SensorSystem } from './Sensors';

const MAX_SPEED = 240;
const MAX_REVERSE_SPEED = 50;
const ACCELERATION = 185;
const BRAKE_FORCE = 260;
const FRICTION_PER_FRAME = 0.982;
const STEER_RATE = 3.05;
const SENSOR_COUNT = 9;

export class Car {
  public readonly id: number;
  public readonly tint: string;
  public brain: NeuralNetwork | null;
  public position: Vec2;
  public previousPosition: Vec2;
  public angle: number;
  public speed = 0;
  public alive = true;
  public age = 0;
  public fitness = 0;
  public distanceTraveled = 0;
  public nextCheckpointIndex = 1;
  public passedCheckpoints = 0;
  public laps = 0;
  public sensors: SensorReading[] = [];
  public crashAge = 0;
  public readonly width = 18;
  public readonly height = 32;
  public readonly radius = 15;

  private stallTime = 0;
  private readonly sensorFilters = Array.from(
    { length: SENSOR_COUNT },
    () => new OneDimensionalKalmanFilter(1, 0.015, 0.08),
  );

  constructor(id: number, track: Track, brain: NeuralNetwork | null, tint: string) {
    this.id = id;
    this.tint = tint;
    this.brain = brain;
    this.position = {
      x: track.startPosition.x,
      y: track.startPosition.y,
    };
    this.previousPosition = this.position;
    this.angle = track.startAngle;
  }

  update(dt: number, track: Track, manualControl: DriverControl, sensorSystem: SensorSystem) {
    if (!this.alive) {
      this.crashAge += dt;
      return;
    }

    this.previousPosition = this.position;
    this.age += dt;

    const rawSensors = sensorSystem.sense(this, track);
    this.sensors = rawSensors.map((sensor, index) => ({
      ...sensor,
      normalizedDistance: this.sensorFilters[index]?.update(sensor.normalizedDistance) ?? sensor.normalizedDistance,
    }));

    const control = this.brain ? this.think(track) : manualControl;
    this.applyPhysics(dt, control);
    this.updateCheckpoints(track);
    this.updateFitness(track);

    const trackInfo = this.getTrackInfo(track);
    const roadLimit = track.width / 2 - this.radius;

    if (trackInfo.distance > roadLimit) {
      this.crash();
      this.updateFitness(track);
      return;
    }

    if (Math.abs(this.speed) < 3 && this.age > 4) {
      this.stallTime += dt;
    } else {
      this.stallTime = 0;
    }

    if (this.stallTime > 5) {
      this.crash();
      this.updateFitness(track);
    }
  }

  private think(track: Track): DriverControl {
    if (!this.brain) {
      return { steer: 0, throttle: 0, brake: 0 };
    }

    const trackInfo = this.getTrackInfo(track);
    const alignment = Math.cos(angleDelta(this.angle, trackInfo.tangentAngle));
    const laneScore = 1 - clamp(trackInfo.distance / (track.width / 2), 0, 1);
    const inputs = [
      ...this.sensors.map((sensor) => sensor.normalizedDistance),
      clamp(this.speed / MAX_SPEED, -1, 1),
      clamp(alignment, -1, 1),
      clamp(laneScore, 0, 1),
    ];

    const outputs = this.brain.feedForward(inputs);
    const steer = clamp(outputs[0] ?? 0, -1, 1);
    const throttle = clamp(((outputs[1] ?? 0) + 1) / 2, 0, 1);
    const brake = clamp(((outputs[2] ?? 0) + 1) / 2, 0, 1);

    return {
      steer,
      throttle,
      brake,
    };
  }

  private applyPhysics(dt: number, control: DriverControl) {
    const throttle = clamp(control.throttle, 0, 1);
    const brake = clamp(control.brake, 0, 1);
    const steer = clamp(control.steer, -1, 1);
    const acceleration = throttle * ACCELERATION - brake * BRAKE_FORCE;

    this.speed += acceleration * dt;
    this.speed *= Math.pow(FRICTION_PER_FRAME, dt * 60);
    this.speed = clamp(this.speed, -MAX_REVERSE_SPEED, MAX_SPEED);

    if (Math.abs(this.speed) > 1) {
      const speedFactor = 0.35 + Math.abs(this.speed) / MAX_SPEED;
      const directionFactor = this.speed >= 0 ? 1 : -1;
      this.angle += steer * STEER_RATE * speedFactor * directionFactor * dt;
    }

    const movement = {
      x: Math.cos(this.angle) * this.speed * dt,
      y: Math.sin(this.angle) * this.speed * dt,
    };

    this.position = {
      x: this.position.x + movement.x,
      y: this.position.y + movement.y,
    };

    this.distanceTraveled += Math.max(0, this.speed * dt);
  }

  private updateCheckpoints(track: Track) {
    const checkpoint = track.checkpoints[this.nextCheckpointIndex];

    if (!checkpoint) {
      return;
    }

    const crossed = segmentIntersection(
      this.previousPosition,
      this.position,
      checkpoint.a,
      checkpoint.b,
    );

    if (!crossed) {
      return;
    }

    this.passedCheckpoints += 1;
    this.nextCheckpointIndex = (this.nextCheckpointIndex + 1) % track.checkpoints.length;

    if (this.nextCheckpointIndex === 0) {
      this.laps += 1;
    }
  }

  private updateFitness(track: Track) {
    const trackInfo = this.getTrackInfo(track);
    const laneScore = 1 - clamp(trackInfo.distance / (track.width / 2), 0, 1);
    const checkpointScore = this.passedCheckpoints * 1300;
    const lapScore = this.laps * 20000;
    const distanceScore = this.distanceTraveled * 0.35;
    const survivalScore = this.age * 7;
    const laneBonus = laneScore * 250;
    const crashPenalty = this.alive ? 0 : 850;

    this.fitness = checkpointScore + lapScore + distanceScore + survivalScore + laneBonus - crashPenalty;
  }

  private getTrackInfo(track: Track) {
    let bestDistance = Number.POSITIVE_INFINITY;
    let tangentAngle = track.startAngle;

    for (let index = 0; index < track.centerline.length; index += 1) {
      const a = track.centerline[index]!;
      const b = track.centerline[(index + 1) % track.centerline.length]!;
      const candidateDistance = distanceToSegment(this.position, a, b);

      if (candidateDistance < bestDistance) {
        bestDistance = candidateDistance;
        const tangent = sub(b, a);
        tangentAngle = Math.atan2(tangent.y, tangent.x);
      }
    }

    return {
      distance: bestDistance,
      tangentAngle,
    };
  }

  private crash() {
    if (!this.alive) {
      return;
    }

    this.alive = false;
    this.speed = 0;
    this.crashAge = 0;
  }
}
`);

let renderer = read('src/game/Renderer.ts');

if (!renderer.includes("from '../utils/distance'")) {
  renderer = renderer.replace(
    "import type { Track, VisualOptions } from './types';",
    "import type { Track, VisualOptions } from './types';\nimport type { DistanceUnit } from '../utils/distance';\nimport { formatDistanceByUnit } from '../utils/distance';",
  );
}

renderer = renderer.replace(
  'render(simulation: Simulation, visuals: VisualOptions) {',
  'render(simulation: Simulation, visuals: VisualOptions, distanceUnit: DistanceUnit) {',
);

renderer = renderer.replace(
  'this.drawOverlay(width, height);',
  'this.drawGameplayTelemetry(simulation, distanceUnit, width);\n    this.drawOverlay(width, height);',
);

if (!renderer.includes('private drawGameplayTelemetry')) {
  renderer = renderer.replace(
    '  private drawOverlay(width: number, height: number) {',
    `  private drawGameplayTelemetry(simulation: Simulation, distanceUnit: DistanceUnit, width: number) {
    const bestCar = simulation.getBestCar();

    if (!bestCar) {
      return;
    }

    const distance = formatDistanceByUnit(bestCar.distanceTraveled, distanceUnit);
    const sensorRange = formatDistanceByUnit(190, distanceUnit);

    this.ctx.save();
    this.ctx.font = '600 13px Inter, system-ui, sans-serif';
    this.ctx.textBaseline = 'top';

    const lines = [
      'Distance: ' + distance,
      'Sensor range: ' + sensorRange,
      'Kalman filter: ON',
    ];

    const panelWidth = Math.min(280, width - 32);
    const panelHeight = 86;
    const x = 16;
    const y = 16;

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    this.roundRect(x, y, panelWidth, panelHeight, 12);
    this.ctx.fill();

    this.ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
    this.ctx.lineWidth = 1;
    this.roundRect(x, y, panelWidth, panelHeight, 12);
    this.ctx.stroke();

    lines.forEach((line, index) => {
      this.ctx.fillStyle = index === 0 ? '#0f172a' : '#475569';
      this.ctx.fillText(line, x + 14, y + 13 + index * 22);
    });

    this.ctx.restore();
  }

  private drawOverlay(width: number, height: number) {`,
  );
}

write('src/game/Renderer.ts', renderer);

let gameCanvas = read('src/components/GameCanvas.tsx');

if (!gameCanvas.includes("from '../utils/distance'")) {
  gameCanvas = gameCanvas.replace(
    "import type { DriverControl, SimulationStats, VisualOptions } from '../game/types';",
    "import type { DriverControl, SimulationStats, VisualOptions } from '../game/types';\nimport type { DistanceUnit } from '../utils/distance';",
  );
}

gameCanvas = gameCanvas.replace(
  `  speedMultiplier: number;
  onStats: (stats: SimulationStats) => void;`,
  `  speedMultiplier: number;
  distanceUnit: DistanceUnit;
  onStats: (stats: SimulationStats) => void;`,
);

gameCanvas = gameCanvas.replace(
  `  { options, visuals, paused, speedMultiplier, onStats },`,
  `  { options, visuals, paused, speedMultiplier, distanceUnit, onStats },`,
);

if (!gameCanvas.includes('const distanceUnitRef')) {
  gameCanvas = gameCanvas.replace(
    '  const speedRef = useRef(speedMultiplier);',
    '  const speedRef = useRef(speedMultiplier);\n  const distanceUnitRef = useRef(distanceUnit);',
  );

  gameCanvas = gameCanvas.replace(
    `  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);`,
    `  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    distanceUnitRef.current = distanceUnit;
  }, [distanceUnit]);`,
  );
}

gameCanvas = gameCanvas.replace(
  'activeRenderer.render(activeSimulation, visualsRef.current);',
  'activeRenderer.render(activeSimulation, visualsRef.current, distanceUnitRef.current);',
);

write('src/components/GameCanvas.tsx', gameCanvas);

let app = read('src/App.tsx');

app = app.replace(
  `            speedMultiplier={speedMultiplier}
            onStats={setStats}`,
  `            speedMultiplier={speedMultiplier}
            distanceUnit={distanceUnit}
            onStats={setStats}`,
);

write('src/App.tsx', app);

let css = read('src/styles/global.css');

css += `

/* Stable gameplay viewport: prevents the canvas area from growing awkwardly during resize. */
.canvas-shell {
  height: clamp(520px, 62vh, 680px) !important;
  min-height: 0 !important;
}

.game-canvas {
  height: 100% !important;
  min-height: 0 !important;
}

@media (max-width: 760px) {
  .canvas-shell {
    height: clamp(440px, 58vh, 560px) !important;
  }
}
`;

write('src/styles/global.css', css);

let readme = read('README.md');

if (!readme.includes('## Sensor Smoothing and Temporal Modeling')) {
  readme = readme.replace(
    '## Algorithm Overview',
    `## Sensor Smoothing and Temporal Modeling

The gameplay uses a lightweight one-dimensional Kalman filter to smooth normalized raycasting distances before they are passed into the neural controller. This makes the demo more educational because users can observe that perception is not only about measuring distance, but also about stabilizing sensor input before control decisions are made.

A full LSTM-based controller is intentionally kept as a future extension rather than claimed as part of the current implementation. A proper LSTM version would require sequence buffers, hidden states, temporal training data, and a sequence-learning objective. This repository therefore uses Kalman smoothing now and leaves LSTM or GRU-based temporal prediction as a roadmap item.

## Algorithm Overview`,
  );

  readme = readme.replace(
    '- Add visual neural-network inspector',
    '- Add visual neural-network inspector\n- Add LSTM or GRU-based temporal driving prediction',
  );
}

write('README.md', readme);

console.log('');
console.log('Gameplay telemetry, Kalman smoothing, title branding, and stable canvas sizing updated.');
console.log('Next: run npm run build.');