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

function removeFile(filePath) {
  const fullPath = path.join(root, filePath);
  if (fs.existsSync(fullPath)) {
    fs.rmSync(fullPath, { force: true });
    console.log('removed ' + filePath);
  }
}

removeFile('src/utils/KalmanFilter.ts');

write('src/game/Car.ts', `
import type { NeuralNetwork } from '../ai/NeuralNetwork';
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
    this.sensors = sensorSystem.sense(this, track);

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
    const rawSteer = outputs[0] ?? 0;
    const rawThrottle = outputs[1] ?? 0;
    const rawBrake = outputs[2] ?? 0;

    const steer = clamp(rawSteer, -1, 1);
    const throttle = rawThrottle > 0.08 ? clamp(rawThrottle, 0, 1) : 0;
    const brake = rawBrake > 0.35 ? clamp(rawBrake, 0, 1) : 0;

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

let simulation = read('src/game/Simulation.ts');

simulation = simulation.replace(/\\n  kalmanEnabled: boolean;/g, '');
simulation = simulation.replace(
  'car.update(safeDt, this.track, manualControl, this.sensorSystem, this.options.kalmanEnabled);',
  'car.update(safeDt, this.track, manualControl, this.sensorSystem);',
);
simulation = simulation.replace("const STORAGE_KEY = 'neurodrive-lab-best-brain-v1';", "const STORAGE_KEY = 'road-learning-playground-best-brain-v1';");

write('src/game/Simulation.ts', simulation);

let controlPanel = read('src/components/ControlPanel.tsx');

controlPanel = controlPanel.replace(/\\n  kalmanEnabled: boolean;/g, '');
controlPanel = controlPanel.replace(/\\n  onKalmanEnabledChange: \\(value: boolean\\) => void;/g, '');
controlPanel = controlPanel.replace(
  `          <Toggle label="Kalman filter" checked={props.kalmanEnabled} onChange={props.onKalmanEnabledChange} />
`,
  '',
);

write('src/components/ControlPanel.tsx', controlPanel);

let app = read('src/App.tsx');

app = app.replace(/\\n  const \\[kalmanEnabled, setKalmanEnabled\\] = useState\\(true\\);/g, '');
app = app.replace(/\\n      kalmanEnabled,/g, '');
app = app.replace(
  '[trackId, mode, populationSize, mutationRate, kalmanEnabled]',
  '[trackId, mode, populationSize, mutationRate]',
);
app = app.replace(/\\n  function handleKalmanEnabledChange\\(nextValue: boolean\\) \\{[\\s\\S]*?\\n  \\}/, '');
app = app.replace(/\\n            kalmanEnabled=\\{kalmanEnabled\\}/g, '');
app = app.replace(/\\n            onKalmanEnabledChange=\\{handleKalmanEnabledChange\\}/g, '');

write('src/App.tsx', app);

let renderer = read('src/game/Renderer.ts');
renderer = renderer.replace(
  `'Kalman filter: ON',\n`,
  '',
);
renderer = renderer.replace(
  `    const sensorRange = formatDistanceByUnit(190, distanceUnit);

    this.ctx.save();`,
  `    const sensorRange = formatDistanceByUnit(190, distanceUnit);

    this.ctx.save();`,
);
write('src/game/Renderer.ts', renderer);

let readme = read('README.md');

readme = readme.replace(
  /## Sensor Smoothing\\n\\n[\\s\\S]*?\\n\\n## Algorithm Overview/,
  '## Algorithm Overview',
);

readme = readme.replace(/Kalman-filtered distance input, /g, '');
readme = readme.replace(/Kalman filter[^\\n]*\\n/g, '');

write('README.md', readme);

console.log('');
console.log('Kalman filter removed. Sensor distance labels remain available.');
console.log('Next: run npm run build.');