const fs = require('fs');
const path = require('path');

const root = process.cwd();

function write(filePath, content) {
  fs.writeFileSync(path.join(root, filePath), content.trimStart(), 'utf8');
  console.log('updated ' + filePath);
}

write('src/game/Simulation.ts', `
import { createNextGeneration, type ScoredBrain } from '../ai/GeneticAlgorithm';
import { NeuralNetwork } from '../ai/NeuralNetwork';
import { createTrack, type TrackId } from '../tracks/trackFactory';
import type { DriverControl, DriverMode, SimulationStats, Track } from './types';
import { Car } from './Car';
import { SensorSystem } from './Sensors';

const NETWORK_LAYERS = [12, 14, 10, 3];
const STORAGE_KEY = 'neurodrive-lab-best-brain-v1';
const MAX_GENERATION_TIME = 42;

export interface SimulationOptions {
  trackId: TrackId;
  mode: DriverMode;
  populationSize: number;
  mutationRate: number;
  kalmanEnabled: boolean;
}

export class Simulation {
  public track: Track;
  public cars: Car[] = [];
  public generation = 1;
  public bestEverFitness = 0;
  public bestEverBrain: NeuralNetwork | null = null;
  public elapsed = 0;
  public options: SimulationOptions;
  private readonly sensorSystem = new SensorSystem();

  constructor(options: SimulationOptions) {
    this.options = { ...options };
    this.track = createTrack(options.trackId);
    this.spawnPopulation(this.bestEverBrain);
  }

  setOptions(nextOptions: SimulationOptions) {
    const mapChanged = this.options.trackId !== nextOptions.trackId;
    const modeChanged = this.options.mode !== nextOptions.mode;
    const populationChanged = this.options.populationSize !== nextOptions.populationSize;

    this.options = { ...nextOptions };

    if (mapChanged) {
      this.track = createTrack(nextOptions.trackId);
    }

    if (mapChanged || modeChanged || populationChanged) {
      this.generation = 1;
      this.elapsed = 0;
      this.spawnPopulation(this.bestEverBrain);
    }
  }

  step(dt: number, manualControl: DriverControl) {
    const safeDt = Math.min(dt, 0.05);
    this.elapsed += safeDt;

    for (const car of this.cars) {
      car.update(safeDt, this.track, manualControl, this.sensorSystem, this.options.kalmanEnabled);

      if (car.brain && car.fitness > this.bestEverFitness) {
        this.bestEverFitness = car.fitness;
        this.bestEverBrain = car.brain.clone();
      }
    }

    if (this.options.mode === 'manual') {
      const manualCar = this.cars[0];
      if (manualCar && !manualCar.alive && manualCar.crashAge > 1.2) {
        this.spawnPopulation(null);
      }
      return;
    }

    const alive = this.cars.filter((car) => car.alive).length;
    const shouldEvolve = alive === 0 || this.elapsed >= MAX_GENERATION_TIME;

    if (shouldEvolve) {
      this.evolve();
    }
  }

  resetTraining() {
    this.generation = 1;
    this.elapsed = 0;
    this.spawnPopulation(this.bestEverBrain);
  }

  resetBrain() {
    this.bestEverBrain = null;
    this.bestEverFitness = 0;
    this.generation = 1;
    this.elapsed = 0;
    window.localStorage.removeItem(STORAGE_KEY);
    this.spawnPopulation(null);
  }

  saveBest() {
    const activeBest = this.getBestCar();
    const brain = this.bestEverBrain ?? activeBest?.brain;

    if (!brain) {
      return false;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(brain.toSnapshot()));
    return true;
  }

  loadBest() {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return false;
    }

    try {
      this.bestEverBrain = NeuralNetwork.fromSnapshot(JSON.parse(raw));
      this.bestEverFitness = Math.max(this.bestEverFitness, 1);
      this.generation = 1;
      this.elapsed = 0;
      this.spawnPopulation(this.bestEverBrain);
      return true;
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
      return false;
    }
  }

  getBestCar() {
    return this.cars.reduce<Car | null>((best, car) => {
      if (!best || car.fitness > best.fitness) {
        return car;
      }

      return best;
    }, null);
  }

  getStats(fps: number): SimulationStats {
    const best = this.getBestCar();

    return {
      generation: this.generation,
      bestFitness: Math.max(this.bestEverFitness, best?.fitness ?? 0),
      alive: this.cars.filter((car) => car.alive).length,
      population: this.cars.length,
      distance: best?.distanceTraveled ?? 0,
      laps: best?.laps ?? 0,
      checkpoints: best?.passedCheckpoints ?? 0,
      fps,
      status: this.options.mode === 'ai' ? 'Training generation ' + this.generation : 'Manual driving mode',
      mode: this.options.mode,
    };
  }

  private evolve() {
    const scoredBrains: ScoredBrain[] = this.cars
      .filter((car) => car.brain)
      .map((car) => ({
        brain: car.brain!,
        fitness: car.fitness,
      }));

    if (scoredBrains.length === 0) {
      this.spawnPopulation(null);
      return;
    }

    const nextGeneration = createNextGeneration(
      scoredBrains,
      this.options.populationSize,
      this.options.mutationRate,
      Math.max(4, Math.floor(this.options.populationSize * 0.08)),
    );

    this.bestEverFitness = Math.max(this.bestEverFitness, nextGeneration.championFitness);
    this.generation += 1;
    this.elapsed = 0;
    this.spawnFromBrains(nextGeneration.brains);
  }

  private spawnPopulation(seedBrain: NeuralNetwork | null) {
    this.elapsed = 0;

    if (this.options.mode === 'manual') {
      this.cars = [new Car(0, this.track, null, '#ffffff')];
      return;
    }

    const brains: NeuralNetwork[] = [];

    for (let index = 0; index < this.options.populationSize; index += 1) {
      if (seedBrain) {
        const child = seedBrain.clone();

        if (index > 0) {
          child.mutate(this.options.mutationRate, 0.75);
        }

        brains.push(child);
      } else {
        brains.push(new NeuralNetwork(NETWORK_LAYERS));
      }
    }

    this.spawnFromBrains(brains);
  }

  private spawnFromBrains(brains: NeuralNetwork[]) {
    this.cars = brains.map((brain, index) => new Car(index, this.track, brain, this.colorFor(index)));
  }

  private colorFor(index: number) {
    const hue = (index * 47) % 360;
    return 'hsl(' + hue + ' 92% 62%)';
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

  update(
    dt: number,
    track: Track,
    manualControl: DriverControl,
    sensorSystem: SensorSystem,
    kalmanEnabled: boolean,
  ) {
    if (!this.alive) {
      this.crashAge += dt;
      return;
    }

    this.previousPosition = this.position;
    this.age += dt;

    const rawSensors = sensorSystem.sense(this, track);

    this.sensors = rawSensors.map((sensor, index) => {
      const filteredDistance = this.sensorFilters[index]?.update(sensor.normalizedDistance) ?? sensor.normalizedDistance;

      return {
        ...sensor,
        normalizedDistance: kalmanEnabled ? filteredDistance : sensor.normalizedDistance,
      };
    });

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

write('src/game/Renderer.ts', `
import type { Car } from './Car';
import type { Simulation } from './Simulation';
import type { Track, VisualOptions } from './types';
import type { DistanceUnit } from '../utils/distance';
import { formatDistanceByUnit } from '../utils/distance';

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  render(simulation: Simulation, visuals: VisualOptions, distanceUnit: DistanceUnit) {
    const canvas = this.ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    const bestCar = simulation.getBestCar();

    this.ctx.clearRect(0, 0, width, height);
    this.drawBackground(width, height);

    this.ctx.save();
    this.applyCamera(width, height, bestCar, visuals.followBest);
    this.drawTrack(simulation.track, visuals.showCheckpoints);
    this.drawCars(simulation.cars, bestCar);

    if (visuals.showSensors && bestCar && bestCar.alive) {
      this.drawSensors(bestCar, distanceUnit);
    }

    this.ctx.restore();
    this.drawOverlay(width, height);
  }

  private applyCamera(width: number, height: number, bestCar: Car | null, followBest: boolean) {
    const scale = followBest && bestCar ? Math.min(width / 900, height / 560) : Math.min(width / 1260, height / 820);
    const cameraX = followBest && bestCar ? bestCar.position.x : 600;
    const cameraY = followBest && bestCar ? bestCar.position.y : 370;

    this.ctx.translate(width / 2, height / 2);
    this.ctx.scale(scale, scale);
    this.ctx.translate(-cameraX, -cameraY);
  }

  private drawBackground(width: number, height: number) {
    const gradient = this.ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#f8fafc');
    gradient.addColorStop(1, '#e2e8f0');

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);

    this.ctx.save();
    this.ctx.globalAlpha = 0.08;
    this.ctx.strokeStyle = '#64748b';
    this.ctx.lineWidth = 1;

    const spacing = 56;
    for (let x = 0; x < width; x += spacing) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
      this.ctx.stroke();
    }

    for (let y = 0; y < height; y += spacing) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  private drawTrack(track: Track, showCheckpoints: boolean) {
    const centerline = track.centerline;
    if (centerline.length === 0) {
      return;
    }

    this.ctx.save();
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this.ctx.strokeStyle = '#334155';
    this.ctx.lineWidth = track.width + 18;
    this.ctx.beginPath();
    this.ctx.moveTo(centerline[0]!.x, centerline[0]!.y);
    for (const point of centerline.slice(1)) {
      this.ctx.lineTo(point.x, point.y);
    }
    this.ctx.closePath();
    this.ctx.stroke();

    this.ctx.strokeStyle = '#4b5563';
    this.ctx.lineWidth = track.width;
    this.ctx.beginPath();
    this.ctx.moveTo(centerline[0]!.x, centerline[0]!.y);
    for (const point of centerline.slice(1)) {
      this.ctx.lineTo(point.x, point.y);
    }
    this.ctx.closePath();
    this.ctx.stroke();

    this.ctx.strokeStyle = '#94a3b8';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.moveTo(track.leftBoundary[0]!.x, track.leftBoundary[0]!.y);
    for (const point of track.leftBoundary.slice(1)) {
      this.ctx.lineTo(point.x, point.y);
    }
    this.ctx.closePath();
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(track.rightBoundary[0]!.x, track.rightBoundary[0]!.y);
    for (const point of track.rightBoundary.slice(1)) {
      this.ctx.lineTo(point.x, point.y);
    }
    this.ctx.closePath();
    this.ctx.stroke();

    this.ctx.setLineDash([18, 16]);
    this.ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(centerline[0]!.x, centerline[0]!.y);
    for (const point of centerline.slice(1)) {
      this.ctx.lineTo(point.x, point.y);
    }
    this.ctx.closePath();
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    if (showCheckpoints) {
      this.ctx.save();
      for (const checkpoint of track.checkpoints) {
        this.ctx.globalAlpha = checkpoint.index === 0 ? 0.75 : 0.2;
        this.ctx.strokeStyle = checkpoint.index === 0 ? '#0f172a' : '#cbd5e1';
        this.ctx.lineWidth = checkpoint.index === 0 ? 4 : 2;
        this.ctx.beginPath();
        this.ctx.moveTo(checkpoint.a.x, checkpoint.a.y);
        this.ctx.lineTo(checkpoint.b.x, checkpoint.b.y);
        this.ctx.stroke();
      }
      this.ctx.restore();
    }

    this.ctx.restore();
  }

  private drawCars(cars: Car[], bestCar: Car | null) {
    for (const car of cars) {
      if (car === bestCar) {
        continue;
      }
      this.drawCar(car, false);
    }

    if (bestCar) {
      this.drawCar(bestCar, true);
    }
  }

  private drawCar(car: Car, isBest: boolean) {
    if (!car.alive && car.crashAge > 1.2) {
      return;
    }

    this.ctx.save();
    this.ctx.translate(car.position.x, car.position.y);
    this.ctx.rotate(car.angle);

    if (!car.alive) {
      this.drawCrashEffect(car);
    }

    this.ctx.globalAlpha = car.alive ? (isBest ? 1 : 0.68) : 0.38;

    if (isBest) {
      this.ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
      this.ctx.shadowBlur = 12;
    }

    this.ctx.fillStyle = isBest ? '#ffffff' : car.tint;
    this.roundRect(-car.height / 2, -car.width / 2, car.height, car.width, 6);
    this.ctx.fill();

    this.ctx.fillStyle = '#1e293b';
    this.roundRect(-car.height / 8, -car.width / 2 + 3, car.height / 3.1, car.width - 6, 4);
    this.ctx.fill();

    this.ctx.fillStyle = isBest ? '#0f172a' : '#f8fafc';
    this.ctx.beginPath();
    this.ctx.moveTo(car.height / 2 + 6, 0);
    this.ctx.lineTo(car.height / 2 - 2, -car.width / 2);
    this.ctx.lineTo(car.height / 2 - 2, car.width / 2);
    this.ctx.closePath();
    this.ctx.fill();

    if (isBest) {
      this.ctx.strokeStyle = '#0f172a';
      this.ctx.lineWidth = 2;
      this.roundRect(-car.height / 2, -car.width / 2, car.height, car.width, 6);
      this.ctx.stroke();
    }

    this.ctx.restore();
  }

  private drawCrashEffect(car: Car) {
    const radius = 18 + car.crashAge * 40;
    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0, 1 - car.crashAge);
    this.ctx.strokeStyle = '#ef4444';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.restore();
  }

  private drawSensors(car: Car, distanceUnit: DistanceUnit) {
    this.ctx.save();

    for (const sensor of car.sensors) {
      const end = sensor.hit ?? sensor.end;
      const measuredDistance = sensor.normalizedDistance * 190;
      const label = formatDistanceByUnit(measuredDistance, distanceUnit);
      const labelX = sensor.start.x + (end.x - sensor.start.x) * 0.62;
      const labelY = sensor.start.y + (end.y - sensor.start.y) * 0.62;

      this.ctx.strokeStyle = sensor.hit ? '#0f172a' : 'rgba(100,116,139,0.25)';
      this.ctx.lineWidth = sensor.hit ? 2 : 1.2;
      this.ctx.globalAlpha = sensor.hit ? 0.82 : 0.35;

      this.ctx.beginPath();
      this.ctx.moveTo(sensor.start.x, sensor.start.y);
      this.ctx.lineTo(end.x, end.y);
      this.ctx.stroke();

      if (sensor.hit) {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.strokeStyle = '#0f172a';
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.arc(sensor.hit.x, sensor.hit.y, 3, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.stroke();
      }

      this.ctx.globalAlpha = 0.92;
      this.ctx.font = '700 10px Inter, system-ui, sans-serif';
      this.ctx.textBaseline = 'middle';
      const textWidth = this.ctx.measureText(label).width;
      const boxWidth = textWidth + 10;
      const boxHeight = 17;

      this.ctx.fillStyle = 'rgba(255,255,255,0.88)';
      this.roundRect(labelX - boxWidth / 2, labelY - boxHeight / 2, boxWidth, boxHeight, 6);
      this.ctx.fill();

      this.ctx.strokeStyle = 'rgba(15,23,42,0.16)';
      this.ctx.lineWidth = 1;
      this.roundRect(labelX - boxWidth / 2, labelY - boxHeight / 2, boxWidth, boxHeight, 6);
      this.ctx.stroke();

      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillText(label, labelX - textWidth / 2, labelY);
    }

    this.ctx.restore();
  }

  private drawOverlay(width: number, height: number) {
    const gradient = this.ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.2,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.75,
    );

    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(15,23,42,0.10)');

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);
  }

  private roundRect(x: number, y: number, width: number, height: number, radius: number) {
    this.ctx.beginPath();
    this.ctx.moveTo(x + radius, y);
    this.ctx.lineTo(x + width - radius, y);
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    this.ctx.lineTo(x + width, y + height - radius);
    this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    this.ctx.lineTo(x + radius, y + height);
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    this.ctx.lineTo(x, y + radius);
    this.ctx.quadraticCurveTo(x, y, x + radius, y);
    this.ctx.closePath();
  }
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
          <Toggle label="Kalman filter" checked={props.kalmanEnabled} onChange={props.onKalmanEnabledChange} />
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
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>('mm');
  const [kalmanEnabled, setKalmanEnabled] = useState(true);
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
console.log('Sensor ray distance labels and Kalman ON/OFF control added.');
console.log('Next: run npm run build.');