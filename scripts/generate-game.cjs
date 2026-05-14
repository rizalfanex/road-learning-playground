const fs = require('fs');
const path = require('path');

const root = process.cwd();

function write(filePath, content) {
  const fullPath = path.join(root, filePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.trimStart(), 'utf8');
  console.log('wrote ' + filePath);
}

fs.rmSync(path.join(root, 'src'), { recursive: true, force: true });

const files = {
  'package.json': `
{
  "name": "self-driving-car-ai-game",
  "private": false,
  "version": "1.0.0",
  "type": "module",
  "description": "A polished browser-based self-driving car AI learning game using React, TypeScript, Canvas, raycasting sensors, neural networks, and neuroevolution.",
  "keywords": [
    "self-driving-car",
    "neuroevolution",
    "genetic-algorithm",
    "neural-network",
    "canvas",
    "react",
    "typescript",
    "vite",
    "ai-game",
    "simulation"
  ],
  "license": "MIT",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview --host 127.0.0.1"
  },
  "dependencies": {
    "react": "^19.2.6",
    "react-dom": "^19.2.6"
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@types/node": "^24.12.3",
    "@types/react": "^19.2.14",
    "@types/react-dom": "^19.2.3",
    "@vitejs/plugin-react": "^6.0.1",
    "eslint": "^10.3.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-react-refresh": "^0.5.2",
    "globals": "^17.6.0",
    "typescript": "~6.0.2",
    "typescript-eslint": "^8.59.2",
    "vite": "^8.0.12"
  }
}
`,

  'index.html': `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta
      name="description"
      content="A browser-based self-driving car AI learning game using neural networks, raycasting sensors, and neuroevolution."
    />
    <meta name="theme-color" content="#050816" />
    <title>NeuroDrive Lab | Self-Driving Car AI Game</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,

  'vite.config.ts': `
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
});
`,

  'src/vite-env.d.ts': `
/// <reference types="vite/client" />
`,

  'src/main.tsx': `
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,

  'src/App.tsx': `
import { useMemo, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { Dashboard } from './components/Dashboard';
import { GameCanvas, type GameCanvasHandle } from './components/GameCanvas';
import type { SimulationOptions } from './game/Simulation';
import type { DriverMode, SimulationStats, VisualOptions } from './game/types';
import type { TrackId } from './tracks/trackFactory';

const initialStats: SimulationStats = {
  generation: 1,
  bestFitness: 0,
  alive: 0,
  population: 0,
  distance: 0,
  laps: 0,
  checkpoints: 0,
  fps: 0,
  status: 'Initializing simulation',
  mode: 'ai',
};

export default function App() {
  const canvasRef = useRef<GameCanvasHandle>(null);
  const [trackId, setTrackId] = useState<TrackId>('neonLoop');
  const [mode, setMode] = useState<DriverMode>('ai');
  const [populationSize, setPopulationSize] = useState(90);
  const [mutationRate, setMutationRate] = useState(0.12);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [paused, setPaused] = useState(false);
  const [followBest, setFollowBest] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [showCheckpoints, setShowCheckpoints] = useState(true);
  const [stats, setStats] = useState<SimulationStats>(initialStats);
  const [notice, setNotice] = useState('AI lab ready. Start training and watch the best car evolve.');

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

  function resetTraining() {
    canvasRef.current?.resetTraining();
    setNotice('Training reset. A new population has been spawned.');
  }

  function resetBrain() {
    canvasRef.current?.resetBrain();
    setNotice('Saved brain cleared. The AI is learning from scratch again.');
  }

  function saveBest() {
    const ok = canvasRef.current?.saveBest() ?? false;
    setNotice(ok ? 'Best brain saved to browser local storage.' : 'No trained AI brain is available yet.');
  }

  function loadBest() {
    const ok = canvasRef.current?.loadBest() ?? false;
    setNotice(ok ? 'Saved brain loaded and used as the seed population.' : 'No saved brain was found in this browser.');
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Open-source AI simulation game</p>
          <h1>NeuroDrive Lab</h1>
          <p className="subtitle">
            A self-driving car learning playground with raycasting sensors, neural networks,
            genetic algorithms, checkpoints, live training metrics, and Canvas-based visuals.
          </p>
        </div>
        <div className="hero-badge">
          <span>React</span>
          <span>TypeScript</span>
          <span>Canvas</span>
          <span>Neuroevolution</span>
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
          <Dashboard stats={stats} />
          <ControlPanel
            trackId={trackId}
            mode={mode}
            populationSize={populationSize}
            mutationRate={mutationRate}
            speedMultiplier={speedMultiplier}
            paused={paused}
            followBest={followBest}
            showSensors={showSensors}
            showCheckpoints={showCheckpoints}
            onTrackChange={setTrackId}
            onModeChange={setMode}
            onPopulationSizeChange={setPopulationSize}
            onMutationRateChange={setMutationRate}
            onSpeedMultiplierChange={setSpeedMultiplier}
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
          <h2>How the AI learns</h2>
          <p>
            Each car receives normalized sensor distances, speed, road alignment, and lane
            centering information. A compact neural network converts those inputs into steering,
            throttle, and braking. When a generation ends, the strongest brains are selected,
            crossed over, mutated, and respawned into the next generation.
          </p>
        </article>
        <article>
          <h2>Demo controls</h2>
          <p>
            AI mode trains automatically. Manual mode uses Arrow keys or WASD to drive. Space
            applies braking. You can switch tracks, increase simulation speed, follow the best car,
            hide sensors, save the best model, or reset the brain at any time.
          </p>
        </article>
      </section>
    </main>
  );
}
`,

  'src/utils/math.ts': `
export type Vec2 = Readonly<{
  x: number;
  y: number;
}>;

export type Intersection = Readonly<{
  point: Vec2;
  t: number;
  u: number;
}>;

const EPSILON = 0.000001;

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function randomRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vec2, factor: number): Vec2 {
  return { x: v.x * factor, y: v.y * factor };
}

export function dot(a: Vec2, b: Vec2) {
  return a.x * b.x + a.y * b.y;
}

export function length(v: Vec2) {
  return Math.hypot(v.x, v.y);
}

export function distance(a: Vec2, b: Vec2) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function normalize(v: Vec2): Vec2 {
  const magnitude = length(v);
  if (magnitude < EPSILON) {
    return { x: 0, y: 0 };
  }

  return { x: v.x / magnitude, y: v.y / magnitude };
}

export function perpendicular(v: Vec2): Vec2 {
  return { x: -v.y, y: v.x };
}

export function angleOf(v: Vec2) {
  return Math.atan2(v.y, v.x);
}

export function angleDelta(a: number, b: number) {
  let delta = a - b;
  while (delta > Math.PI) {
    delta -= Math.PI * 2;
  }
  while (delta < -Math.PI) {
    delta += Math.PI * 2;
  }
  return delta;
}

export function segmentIntersection(a: Vec2, b: Vec2, c: Vec2, d: Vec2): Intersection | null {
  const denominator = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);

  if (Math.abs(denominator) < EPSILON) {
    return null;
  }

  const t = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / denominator;
  const u = -((a.x - b.x) * (a.y - c.y) - (a.y - b.y) * (a.x - c.x)) / denominator;

  if (t < 0 || t > 1 || u < 0 || u > 1) {
    return null;
  }

  return {
    point: {
      x: a.x + t * (b.x - a.x),
      y: a.y + t * (b.y - a.y),
    },
    t,
    u,
  };
}

export function distanceToSegment(point: Vec2, a: Vec2, b: Vec2) {
  const ab = sub(b, a);
  const denominator = dot(ab, ab);

  if (denominator < EPSILON) {
    return distance(point, a);
  }

  const t = clamp(dot(sub(point, a), ab) / denominator, 0, 1);
  const projection = add(a, scale(ab, t));

  return distance(point, projection);
}

export function formatNumber(value: number) {
  if (!Number.isFinite(value)) {
    return '0';
  }

  return Math.round(value).toLocaleString('en-US');
}
`,

  'src/game/types.ts': `
import type { Vec2 } from '../utils/math';

export type DriverMode = 'ai' | 'manual';

export interface Segment {
  a: Vec2;
  b: Vec2;
}

export interface Checkpoint extends Segment {
  index: number;
}

export interface Track {
  id: string;
  name: string;
  width: number;
  accent: string;
  centerline: Vec2[];
  leftBoundary: Vec2[];
  rightBoundary: Vec2[];
  boundaries: Segment[];
  checkpoints: Checkpoint[];
  segmentLengths: number[];
  totalLength: number;
  startPosition: Vec2;
  startAngle: number;
}

export interface SensorReading {
  start: Vec2;
  end: Vec2;
  normalizedDistance: number;
  angle: number;
  hit?: Vec2;
}

export interface DriverControl {
  steer: number;
  throttle: number;
  brake: number;
}

export interface SimulationStats {
  generation: number;
  bestFitness: number;
  alive: number;
  population: number;
  distance: number;
  laps: number;
  checkpoints: number;
  fps: number;
  status: string;
  mode: DriverMode;
}

export interface VisualOptions {
  followBest: boolean;
  showSensors: boolean;
  showCheckpoints: boolean;
}
`,

  'src/tracks/trackFactory.ts': `
import type { Checkpoint, Segment, Track } from '../game/types';
import {
  add,
  angleOf,
  distance,
  normalize,
  perpendicular,
  scale,
  sub,
  type Vec2,
} from '../utils/math';

export type TrackId = 'neonLoop' | 'islandRush' | 'technicalSprint';

export const TRACK_OPTIONS: Array<{ id: TrackId; name: string }> = [
  { id: 'neonLoop', name: 'Neon Loop' },
  { id: 'islandRush', name: 'Island Rush' },
  { id: 'technicalSprint', name: 'Technical Sprint' },
];

type TrackDefinition = {
  id: TrackId;
  name: string;
  width: number;
  accent: string;
  points: Vec2[];
};

const definitions: Record<TrackId, TrackDefinition> = {
  neonLoop: {
    id: 'neonLoop',
    name: 'Neon Loop',
    width: 116,
    accent: '#42e8f4',
    points: [
      { x: 220, y: 360 },
      { x: 255, y: 210 },
      { x: 410, y: 120 },
      { x: 650, y: 110 },
      { x: 890, y: 190 },
      { x: 1010, y: 350 },
      { x: 960, y: 530 },
      { x: 760, y: 630 },
      { x: 500, y: 620 },
      { x: 285, y: 530 },
    ],
  },
  islandRush: {
    id: 'islandRush',
    name: 'Island Rush',
    width: 108,
    accent: '#7cf56d',
    points: [
      { x: 180, y: 370 },
      { x: 245, y: 190 },
      { x: 450, y: 120 },
      { x: 585, y: 260 },
      { x: 725, y: 120 },
      { x: 960, y: 180 },
      { x: 1030, y: 375 },
      { x: 905, y: 560 },
      { x: 670, y: 610 },
      { x: 545, y: 475 },
      { x: 390, y: 620 },
      { x: 215, y: 535 },
    ],
  },
  technicalSprint: {
    id: 'technicalSprint',
    name: 'Technical Sprint',
    width: 100,
    accent: '#ffcf5c',
    points: [
      { x: 170, y: 385 },
      { x: 265, y: 220 },
      { x: 420, y: 205 },
      { x: 480, y: 335 },
      { x: 620, y: 175 },
      { x: 830, y: 175 },
      { x: 980, y: 310 },
      { x: 890, y: 450 },
      { x: 990, y: 585 },
      { x: 760, y: 620 },
      { x: 610, y: 505 },
      { x: 455, y: 625 },
      { x: 250, y: 560 },
    ],
  },
};

export function createTrack(id: TrackId): Track {
  const definition = definitions[id];
  return buildTrack(definition);
}

function buildTrack(definition: TrackDefinition): Track {
  const centerline = definition.points;
  const leftBoundary: Vec2[] = [];
  const rightBoundary: Vec2[] = [];
  const boundaries: Segment[] = [];
  const checkpoints: Checkpoint[] = [];
  const segmentLengths: number[] = [];
  let totalLength = 0;

  for (let index = 0; index < centerline.length; index += 1) {
    const previous = centerline[(index - 1 + centerline.length) % centerline.length]!;
    const current = centerline[index]!;
    const next = centerline[(index + 1) % centerline.length]!;
    const tangent = normalize(sub(next, previous));
    const normal = perpendicular(tangent);

    leftBoundary.push(add(current, scale(normal, definition.width / 2)));
    rightBoundary.push(add(current, scale(normal, -definition.width / 2)));
  }

  for (let index = 0; index < centerline.length; index += 1) {
    const nextIndex = (index + 1) % centerline.length;
    const centerA = centerline[index]!;
    const centerB = centerline[nextIndex]!;
    const leftA = leftBoundary[index]!;
    const leftB = leftBoundary[nextIndex]!;
    const rightA = rightBoundary[index]!;
    const rightB = rightBoundary[nextIndex]!;

    boundaries.push({ a: leftA, b: leftB });
    boundaries.push({ a: rightA, b: rightB });
    checkpoints.push({ a: leftA, b: rightA, index });

    const segmentLength = distance(centerA, centerB);
    segmentLengths.push(segmentLength);
    totalLength += segmentLength;
  }

  const startPosition = centerline[0]!;
  const startAngle = angleOf(sub(centerline[1]!, centerline[0]!));

  return {
    id: definition.id,
    name: definition.name,
    width: definition.width,
    accent: definition.accent,
    centerline,
    leftBoundary,
    rightBoundary,
    boundaries,
    checkpoints,
    segmentLengths,
    totalLength,
    startPosition,
    startAngle,
  };
}
`,

  'src/ai/NeuralNetwork.ts': `
import { randomRange } from '../utils/math';

export interface NetworkSnapshot {
  layers: number[];
  weights: number[][][];
  biases: number[][];
}

export class NeuralNetwork {
  public readonly layers: number[];
  public readonly weights: number[][][];
  public readonly biases: number[][];

  constructor(layers: number[], randomize = true) {
    if (layers.length < 2) {
      throw new Error('NeuralNetwork requires at least input and output layers.');
    }

    this.layers = [...layers];
    this.weights = [];
    this.biases = [];

    for (let layerIndex = 1; layerIndex < this.layers.length; layerIndex += 1) {
      const rows = this.layers[layerIndex]!;
      const columns = this.layers[layerIndex - 1]!;
      const layerWeights: number[][] = [];
      const layerBiases: number[] = [];

      for (let row = 0; row < rows; row += 1) {
        const neuronWeights: number[] = [];

        for (let column = 0; column < columns; column += 1) {
          neuronWeights.push(randomize ? randomRange(-1, 1) : 0);
        }

        layerWeights.push(neuronWeights);
        layerBiases.push(randomize ? randomRange(-1, 1) : 0);
      }

      this.weights.push(layerWeights);
      this.biases.push(layerBiases);
    }
  }

  static fromSnapshot(snapshot: NetworkSnapshot) {
    const network = new NeuralNetwork(snapshot.layers, false);

    for (let layer = 0; layer < network.weights.length; layer += 1) {
      for (let row = 0; row < network.weights[layer]!.length; row += 1) {
        for (let column = 0; column < network.weights[layer]![row]!.length; column += 1) {
          network.weights[layer]![row]![column] = snapshot.weights[layer]?.[row]?.[column] ?? 0;
        }

        network.biases[layer]![row] = snapshot.biases[layer]?.[row] ?? 0;
      }
    }

    return network;
  }

  feedForward(inputs: number[]) {
    if (inputs.length !== this.layers[0]) {
      throw new Error('Expected ' + this.layers[0] + ' neural inputs but received ' + inputs.length + '.');
    }

    let activations = [...inputs];

    for (let layer = 0; layer < this.weights.length; layer += 1) {
      const nextActivations: number[] = [];
      const isOutputLayer = layer === this.weights.length - 1;
      const layerWeights = this.weights[layer]!;
      const layerBiases = this.biases[layer]!;

      for (let row = 0; row < layerWeights.length; row += 1) {
        const weights = layerWeights[row]!;
        let sum = layerBiases[row] ?? 0;

        for (let column = 0; column < weights.length; column += 1) {
          sum += (weights[column] ?? 0) * (activations[column] ?? 0);
        }

        nextActivations.push(isOutputLayer ? Math.tanh(sum) : Math.tanh(sum));
      }

      activations = nextActivations;
    }

    return activations;
  }

  clone() {
    return NeuralNetwork.fromSnapshot(this.toSnapshot());
  }

  crossover(partner: NeuralNetwork) {
    const child = new NeuralNetwork(this.layers, false);

    for (let layer = 0; layer < this.weights.length; layer += 1) {
      for (let row = 0; row < this.weights[layer]!.length; row += 1) {
        for (let column = 0; column < this.weights[layer]![row]!.length; column += 1) {
          const fromA = Math.random() < 0.5;
          child.weights[layer]![row]![column] = fromA
            ? this.weights[layer]![row]![column]!
            : partner.weights[layer]?.[row]?.[column] ?? this.weights[layer]![row]![column]!;
        }

        child.biases[layer]![row] =
          Math.random() < 0.5
            ? this.biases[layer]![row]!
            : partner.biases[layer]?.[row] ?? this.biases[layer]![row]!;
      }
    }

    return child;
  }

  mutate(rate: number, strength: number) {
    for (let layer = 0; layer < this.weights.length; layer += 1) {
      for (let row = 0; row < this.weights[layer]!.length; row += 1) {
        for (let column = 0; column < this.weights[layer]![row]!.length; column += 1) {
          if (Math.random() < rate) {
            this.weights[layer]![row]![column] += gaussianNoise() * strength;
          }
        }

        if (Math.random() < rate) {
          this.biases[layer]![row] += gaussianNoise() * strength;
        }
      }
    }

    return this;
  }

  toSnapshot(): NetworkSnapshot {
    return {
      layers: [...this.layers],
      weights: this.weights.map((layer) => layer.map((row) => [...row])),
      biases: this.biases.map((layer) => [...layer]),
    };
  }
}

function gaussianNoise() {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
`,

  'src/ai/GeneticAlgorithm.ts': `
import { NeuralNetwork } from './NeuralNetwork';

export interface ScoredBrain {
  brain: NeuralNetwork;
  fitness: number;
}

export interface NextGenerationResult {
  brains: NeuralNetwork[];
  championFitness: number;
}

export function createNextGeneration(
  scoredBrains: ScoredBrain[],
  populationSize: number,
  mutationRate: number,
  eliteCount: number,
): NextGenerationResult {
  const sorted = [...scoredBrains].sort((a, b) => b.fitness - a.fitness);
  const safeEliteCount = Math.max(1, Math.min(eliteCount, sorted.length));
  const nextBrains: NeuralNetwork[] = sorted.slice(0, safeEliteCount).map((entry) => entry.brain.clone());

  while (nextBrains.length < populationSize) {
    const parentA = tournamentSelect(sorted).brain;
    const parentB = tournamentSelect(sorted).brain;
    const child = parentA.crossover(parentB).mutate(mutationRate, 0.55);
    nextBrains.push(child);
  }

  return {
    brains: nextBrains,
    championFitness: sorted[0]?.fitness ?? 0,
  };
}

function tournamentSelect(sorted: ScoredBrain[]) {
  const tournamentSize = Math.min(5, sorted.length);
  let best = sorted[Math.floor(Math.random() * sorted.length)]!;

  for (let index = 1; index < tournamentSize; index += 1) {
    const candidate = sorted[Math.floor(Math.random() * sorted.length)]!;
    if (candidate.fitness > best.fitness) {
      best = candidate;
    }
  }

  return best;
}
`,

  'src/game/Sensors.ts': `
import type { SensorReading, Track } from './types';
import { add, distance, scale, segmentIntersection, type Vec2 } from '../utils/math';

interface SensorCarrier {
  position: Vec2;
  angle: number;
}

const RAY_ANGLES_DEGREES = [-78, -55, -35, -18, 0, 18, 35, 55, 78];

export class SensorSystem {
  public readonly rayLength = 190;
  public readonly rayAngles = RAY_ANGLES_DEGREES.map((degrees) => (degrees * Math.PI) / 180);

  sense(vehicle: SensorCarrier, track: Track): SensorReading[] {
    return this.rayAngles.map((relativeAngle) => this.castRay(vehicle, track, relativeAngle));
  }

  private castRay(vehicle: SensorCarrier, track: Track, relativeAngle: number): SensorReading {
    const worldAngle = vehicle.angle + relativeAngle;
    const direction = { x: Math.cos(worldAngle), y: Math.sin(worldAngle) };
    const start = vehicle.position;
    const end = add(start, scale(direction, this.rayLength));
    let nearestPoint: Vec2 | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (const boundary of track.boundaries) {
      const hit = segmentIntersection(start, end, boundary.a, boundary.b);

      if (!hit) {
        continue;
      }

      const hitDistance = distance(start, hit.point);

      if (hitDistance < nearestDistance) {
        nearestDistance = hitDistance;
        nearestPoint = hit.point;
      }
    }

    if (nearestPoint) {
      return {
        start,
        end,
        hit: nearestPoint,
        angle: worldAngle,
        normalizedDistance: nearestDistance / this.rayLength,
      };
    }

    return {
      start,
      end,
      angle: worldAngle,
      normalizedDistance: 1,
    };
  }
}
`,

  'src/game/Car.ts': `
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
`,

  'src/game/Simulation.ts': `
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
      car.update(safeDt, this.track, manualControl, this.sensorSystem);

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
`,

  'src/game/Renderer.ts': `
import type { Car } from './Car';
import type { Simulation } from './Simulation';
import type { Track, VisualOptions } from './types';

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  render(simulation: Simulation, visuals: VisualOptions) {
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
      this.drawSensors(bestCar, simulation.track.accent);
    }

    this.ctx.restore();
    this.drawCanvasVignette(width, height);
  }

  private applyCamera(width: number, height: number, bestCar: Car | null, followBest: boolean) {
    const scale = followBest && bestCar ? Math.min(width / 830, height / 520) : Math.min(width / 1220, height / 780);
    const cameraX = followBest && bestCar ? bestCar.position.x : 600;
    const cameraY = followBest && bestCar ? bestCar.position.y : 370;

    this.ctx.translate(width / 2, height / 2);
    this.ctx.scale(scale, scale);
    this.ctx.translate(-cameraX, -cameraY);
  }

  private drawBackground(width: number, height: number) {
    const gradient = this.ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#050816');
    gradient.addColorStop(0.55, '#0a1024');
    gradient.addColorStop(1, '#111832');

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);

    this.ctx.save();
    this.ctx.globalAlpha = 0.16;
    this.ctx.strokeStyle = '#7dd3fc';
    this.ctx.lineWidth = 1;

    const spacing = 48;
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
    const firstLeft = track.leftBoundary[0];

    if (!firstLeft) {
      return;
    }

    this.ctx.save();
    this.ctx.shadowColor = track.accent;
    this.ctx.shadowBlur = 20;
    this.ctx.fillStyle = '#151b2f';
    this.ctx.strokeStyle = track.accent;
    this.ctx.lineWidth = 3;

    this.ctx.beginPath();
    this.ctx.moveTo(firstLeft.x, firstLeft.y);

    for (const point of track.leftBoundary.slice(1)) {
      this.ctx.lineTo(point.x, point.y);
    }

    for (const point of [...track.rightBoundary].reverse()) {
      this.ctx.lineTo(point.x, point.y);
    }

    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.restore();

    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([18, 18]);
    this.ctx.beginPath();
    this.ctx.moveTo(track.centerline[0]!.x, track.centerline[0]!.y);

    for (const point of track.centerline.slice(1)) {
      this.ctx.lineTo(point.x, point.y);
    }

    this.ctx.closePath();
    this.ctx.stroke();
    this.ctx.restore();

    if (showCheckpoints) {
      this.ctx.save();
      for (const checkpoint of track.checkpoints) {
        this.ctx.globalAlpha = checkpoint.index % 2 === 0 ? 0.18 : 0.08;
        this.ctx.strokeStyle = checkpoint.index === 0 ? '#ffffff' : track.accent;
        this.ctx.lineWidth = checkpoint.index === 0 ? 4 : 2;
        this.ctx.beginPath();
        this.ctx.moveTo(checkpoint.a.x, checkpoint.a.y);
        this.ctx.lineTo(checkpoint.b.x, checkpoint.b.y);
        this.ctx.stroke();
      }
      this.ctx.restore();
    }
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

    this.ctx.globalAlpha = car.alive ? (isBest ? 1 : 0.62) : 0.36;
    this.ctx.shadowColor = isBest ? '#ffffff' : car.tint;
    this.ctx.shadowBlur = isBest ? 22 : 8;

    this.ctx.fillStyle = isBest ? '#ffffff' : car.tint;
    this.ctx.fillRect(-car.height / 2, -car.width / 2, car.height, car.width);

    this.ctx.fillStyle = '#0b1020';
    this.ctx.fillRect(-car.height / 7, -car.width / 2 + 3, car.height / 3, car.width - 6);

    this.ctx.fillStyle = isBest ? '#67e8f9' : '#e0f2fe';
    this.ctx.beginPath();
    this.ctx.moveTo(car.height / 2 + 7, 0);
    this.ctx.lineTo(car.height / 2 - 2, -car.width / 2);
    this.ctx.lineTo(car.height / 2 - 2, car.width / 2);
    this.ctx.closePath();
    this.ctx.fill();

    this.ctx.restore();
  }

  private drawCrashEffect(car: Car) {
    const radius = 18 + car.crashAge * 42;
    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0, 1 - car.crashAge);
    this.ctx.strokeStyle = '#fb7185';
    this.ctx.lineWidth = 4;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.restore();
  }

  private drawSensors(car: Car, accent: string) {
    this.ctx.save();

    for (const sensor of car.sensors) {
      const end = sensor.hit ?? sensor.end;
      this.ctx.strokeStyle = sensor.hit ? accent : 'rgba(148, 163, 184, 0.28)';
      this.ctx.lineWidth = sensor.hit ? 2.2 : 1.2;
      this.ctx.globalAlpha = sensor.hit ? 0.95 : 0.42;
      this.ctx.beginPath();
      this.ctx.moveTo(sensor.start.x, sensor.start.y);
      this.ctx.lineTo(end.x, end.y);
      this.ctx.stroke();

      if (sensor.hit) {
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.arc(sensor.hit.x, sensor.hit.y, 3.5, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    this.ctx.restore();
  }

  private drawCanvasVignette(width: number, height: number) {
    const gradient = this.ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.2,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.68,
    );

    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.45)');

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, width, height);
  }
}
`,

  'src/components/GameCanvas.tsx': `
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Renderer } from '../game/Renderer';
import { Simulation, type SimulationOptions } from '../game/Simulation';
import type { DriverControl, SimulationStats, VisualOptions } from '../game/types';

export interface GameCanvasHandle {
  resetTraining: () => void;
  resetBrain: () => void;
  saveBest: () => boolean;
  loadBest: () => boolean;
}

interface GameCanvasProps {
  options: SimulationOptions;
  visuals: VisualOptions;
  paused: boolean;
  speedMultiplier: number;
  onStats: (stats: SimulationStats) => void;
}

type KeyState = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
};

const emptyKeys: KeyState = {
  up: false,
  down: false,
  left: false,
  right: false,
  brake: false,
};

export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(function GameCanvas(
  { options, visuals, paused, speedMultiplier, onStats },
  ref,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simulationRef = useRef<Simulation | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const optionsRef = useRef(options);
  const visualsRef = useRef(visuals);
  const pausedRef = useRef(paused);
  const speedRef = useRef(speedMultiplier);
  const onStatsRef = useRef(onStats);
  const keysRef = useRef<KeyState>({ ...emptyKeys });

  useImperativeHandle(ref, () => ({
    resetTraining() {
      simulationRef.current?.resetTraining();
    },
    resetBrain() {
      simulationRef.current?.resetBrain();
    },
    saveBest() {
      return simulationRef.current?.saveBest() ?? false;
    },
    loadBest() {
      return simulationRef.current?.loadBest() ?? false;
    },
  }));

  useEffect(() => {
    optionsRef.current = options;
    simulationRef.current?.setOptions(options);
  }, [options]);

  useEffect(() => {
    visualsRef.current = visuals;
  }, [visuals]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    speedRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    onStatsRef.current = onStats;
  }, [onStats]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return;
    }

    const simulation = new Simulation(optionsRef.current);
    const renderer = new Renderer(ctx);
    simulationRef.current = simulation;
    rendererRef.current = renderer;

    function resizeCanvas() {
      const currentCanvas = canvasRef.current;

      if (!currentCanvas) {
        return;
      }

      const rect = currentCanvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      currentCanvas.width = Math.max(900, Math.floor(rect.width * pixelRatio));
      currentCanvas.height = Math.max(560, Math.floor(rect.height * pixelRatio));
    }

    resizeCanvas();

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
    window.addEventListener('resize', resizeCanvas);

    let animationFrame = 0;
    let previousTime = performance.now();
    let previousStatsTime = 0;

    function loop(time: number) {
      const delta = Math.min(0.04, Math.max(0.001, (time - previousTime) / 1000));
      previousTime = time;

      const activeSimulation = simulationRef.current;
      const activeRenderer = rendererRef.current;

      if (activeSimulation && activeRenderer) {
        if (!pausedRef.current) {
          const iterations = Math.max(1, Math.round(speedRef.current));
          const manualControl = getManualControl(keysRef.current);

          for (let index = 0; index < iterations; index += 1) {
            activeSimulation.step(delta, manualControl);
          }
        }

        activeRenderer.render(activeSimulation, visualsRef.current);

        if (time - previousStatsTime > 120) {
          const fps = 1 / delta;
          onStatsRef.current(activeSimulation.getStats(fps));
          previousStatsTime = time;
        }
      }

      animationFrame = window.requestAnimationFrame(loop);
    }

    animationFrame = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  useEffect(() => {
    function updateKey(event: KeyboardEvent, pressed: boolean) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) {
        event.preventDefault();
      }

      if (event.code === 'ArrowUp' || event.code === 'KeyW') {
        keysRef.current.up = pressed;
      }
      if (event.code === 'ArrowDown' || event.code === 'KeyS') {
        keysRef.current.down = pressed;
      }
      if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
        keysRef.current.left = pressed;
      }
      if (event.code === 'ArrowRight' || event.code === 'KeyD') {
        keysRef.current.right = pressed;
      }
      if (event.code === 'Space') {
        keysRef.current.brake = pressed;
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      updateKey(event, true);
    }

    function onKeyUp(event: KeyboardEvent) {
      updateKey(event, false);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return (
    <div className="canvas-shell">
      <canvas ref={canvasRef} className="game-canvas" aria-label="Self-driving car AI simulation canvas" />
    </div>
  );
});

function getManualControl(keys: KeyState): DriverControl {
  const steer = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
  const throttle = keys.up ? 1 : 0;
  const brake = keys.brake || keys.down ? 1 : 0;

  return {
    steer,
    throttle,
    brake,
  };
}
`,

  'src/components/Dashboard.tsx': `
import type { SimulationStats } from '../game/types';
import { formatNumber } from '../utils/math';

interface DashboardProps {
  stats: SimulationStats;
}

export function Dashboard({ stats }: DashboardProps) {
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
        <Metric label="Distance" value={formatNumber(stats.distance)} />
        <Metric label="Checkpoints" value={formatNumber(stats.checkpoints)} />
        <Metric label="Laps" value={formatNumber(stats.laps)} />
        <Metric label="FPS" value={formatNumber(stats.fps)} />
        <Metric label="Mode" value={stats.mode.toUpperCase()} />
      </div>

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
`,

  'src/components/ControlPanel.tsx': `
import type { DriverMode } from '../game/types';
import { TRACK_OPTIONS, type TrackId } from '../tracks/trackFactory';

interface ControlPanelProps {
  trackId: TrackId;
  mode: DriverMode;
  populationSize: number;
  mutationRate: number;
  speedMultiplier: number;
  paused: boolean;
  followBest: boolean;
  showSensors: boolean;
  showCheckpoints: boolean;
  onTrackChange: (value: TrackId) => void;
  onModeChange: (value: DriverMode) => void;
  onPopulationSizeChange: (value: number) => void;
  onMutationRateChange: (value: number) => void;
  onSpeedMultiplierChange: (value: number) => void;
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
        <h2>AI Lab Console</h2>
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
`,

  'src/styles/global.css': `
:root {
  color-scheme: dark;
  font-family:
    Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: #e5f0ff;
  background: #050816;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}

* {
  box-sizing: border-box;
}

body {
  min-width: 320px;
  min-height: 100vh;
  margin: 0;
  background:
    radial-gradient(circle at top left, rgba(66, 232, 244, 0.18), transparent 34rem),
    radial-gradient(circle at bottom right, rgba(124, 245, 109, 0.1), transparent 30rem),
    #050816;
}

button,
select,
input {
  font: inherit;
}

button,
select {
  border: 1px solid rgba(148, 163, 184, 0.26);
  color: #f8fafc;
  background: rgba(15, 23, 42, 0.86);
}

button {
  min-height: 42px;
  border-radius: 14px;
  cursor: pointer;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    background 0.16s ease;
}

button:hover {
  transform: translateY(-1px);
  border-color: rgba(103, 232, 249, 0.72);
  background: rgba(14, 116, 144, 0.34);
}

button.danger:hover {
  border-color: rgba(251, 113, 133, 0.78);
  background: rgba(127, 29, 29, 0.46);
}

select {
  width: 100%;
  min-height: 42px;
  border-radius: 14px;
  padding: 0 0.8rem;
}

input[type='range'] {
  width: 100%;
  accent-color: #67e8f9;
}

.app-shell {
  width: min(1720px, calc(100vw - 32px));
  margin: 0 auto;
  padding: 28px 0 40px;
}

.hero-panel,
.explain-panel,
.workspace,
.panel-card,
.simulation-card {
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: rgba(8, 13, 30, 0.74);
  box-shadow: 0 24px 90px rgba(0, 0, 0, 0.34);
  backdrop-filter: blur(18px);
}

.hero-panel {
  display: flex;
  justify-content: space-between;
  gap: 1.5rem;
  align-items: center;
  border-radius: 30px;
  padding: 28px;
  margin-bottom: 20px;
}

.eyebrow {
  margin: 0 0 0.45rem;
  color: #67e8f9;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

h1,
h2 {
  margin: 0;
  line-height: 1;
}

h1 {
  font-size: clamp(2.4rem, 5vw, 5rem);
  letter-spacing: -0.07em;
}

h2 {
  font-size: 1.1rem;
}

.subtitle {
  max-width: 980px;
  margin: 1rem 0 0;
  color: #a8b7d4;
  font-size: 1.04rem;
  line-height: 1.7;
}

.hero-badge {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.7rem;
  max-width: 420px;
}

.hero-badge span,
.status-pill {
  border: 1px solid rgba(103, 232, 249, 0.28);
  border-radius: 999px;
  padding: 0.55rem 0.8rem;
  color: #cffafe;
  background: rgba(8, 47, 73, 0.34);
  font-size: 0.82rem;
  font-weight: 800;
}

.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 390px;
  gap: 20px;
  border-radius: 30px;
  padding: 18px;
}

.simulation-card {
  overflow: hidden;
  border-radius: 24px;
}

.canvas-shell {
  position: relative;
  width: 100%;
  min-height: 680px;
  background: #050816;
}

.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 680px;
}

.notice-bar {
  border-top: 1px solid rgba(148, 163, 184, 0.15);
  padding: 13px 18px;
  color: #cbd5e1;
  background: rgba(15, 23, 42, 0.88);
  font-size: 0.92rem;
}

.side-panel {
  display: grid;
  gap: 18px;
  align-content: start;
}

.panel-card {
  border-radius: 24px;
  padding: 18px;
}

.panel-header {
  margin-bottom: 16px;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.metric-card {
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 18px;
  padding: 13px;
  background: rgba(15, 23, 42, 0.62);
}

.metric-card span {
  display: block;
  margin-bottom: 0.3rem;
  color: #94a3b8;
  font-size: 0.76rem;
}

.metric-card strong {
  color: #f8fafc;
  font-size: 1.08rem;
}

.status-pill {
  margin-top: 14px;
  text-align: center;
}

.controls {
  display: grid;
  gap: 14px;
}

.field {
  display: grid;
  gap: 0.45rem;
  color: #cbd5e1;
  font-size: 0.9rem;
  font-weight: 800;
}

.range-field {
  padding: 12px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 18px;
  background: rgba(15, 23, 42, 0.46);
}

.toggle-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.toggle {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
  padding: 10px;
  color: #dbeafe;
  background: rgba(15, 23, 42, 0.5);
  font-size: 0.86rem;
  font-weight: 800;
}

.toggle input {
  accent-color: #67e8f9;
}

.button-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.manual-hint {
  margin: 0;
  color: #94a3b8;
  font-size: 0.86rem;
  line-height: 1.6;
}

.explain-panel {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-top: 20px;
  border-radius: 30px;
  padding: 24px;
}

.explain-panel p {
  color: #a8b7d4;
  line-height: 1.75;
}

@media (max-width: 1120px) {
  .workspace {
    grid-template-columns: 1fr;
  }

  .side-panel {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .canvas-shell,
  .game-canvas {
    min-height: 560px;
  }
}

@media (max-width: 760px) {
  .app-shell {
    width: min(100vw - 18px, 1720px);
    padding-top: 12px;
  }

  .hero-panel,
  .explain-panel,
  .side-panel {
    grid-template-columns: 1fr;
  }

  .hero-panel {
    display: grid;
  }

  .hero-badge {
    justify-content: flex-start;
  }

  .workspace {
    padding: 10px;
  }

  .canvas-shell,
  .game-canvas {
    min-height: 480px;
  }
}
`,

  'README.md': `
# NeuroDrive Lab — Self-Driving Car AI Learning Game

NeuroDrive Lab is a polished browser-based AI simulation game where a population of cars learns to drive around neon race tracks using virtual raycasting sensors, a small neural network, and neuroevolution.

The project is built as a pure frontend app using React, Vite, TypeScript, and Canvas. It has no backend dependency, so it can be hosted easily on Vercel, GitHub Pages, Netlify, or any static hosting service.

![Preview Placeholder](public/preview.svg)

## Features

- Canvas-based self-driving car simulation
- Raycasting sensors for road-boundary perception
- Compact neural network controller
- Genetic algorithm and neuroevolution training loop
- Multi-car population per generation
- Fitness based on checkpoint progress, lap completion, survival, distance, and lane-following
- Multiple playable tracks
- Manual driving mode with keyboard controls
- Pause, resume, speed multiplier, camera follow, sensor visibility, and checkpoint visibility
- Best-car highlighting
- Save and load best AI brain using browser local storage
- Production-oriented TypeScript structure
- Static deployment ready

## Algorithm Overview

Each AI car receives the following input vector:

1. Nine normalized raycasting sensor distances
2. Current normalized speed
3. Heading alignment with the nearest track segment
4. Lane-centering score

The neural network outputs:

1. Steering
2. Throttle
3. Brake

At the end of each generation, the simulation sorts all cars by fitness. The best neural networks survive as elites. The next population is created using tournament selection, crossover, and mutation. Over time, stronger driving behavior emerges.

## Project Architecture

~~~text
src/
  ai/
    GeneticAlgorithm.ts
    NeuralNetwork.ts
  components/
    ControlPanel.tsx
    Dashboard.tsx
    GameCanvas.tsx
  game/
    Car.ts
    Renderer.ts
    Sensors.ts
    Simulation.ts
    types.ts
  styles/
    global.css
  tracks/
    trackFactory.ts
  utils/
    math.ts
~~~

## Installation

~~~cmd
E:
cd /d E:\\self-driving-car-ai-game
npm install
npm run dev
~~~

Then open:

~~~text
http://127.0.0.1:5173
~~~

## Build

~~~cmd
E:
cd /d E:\\self-driving-car-ai-game
npm run build
npm run preview
~~~

## Usage

AI training mode runs automatically. Use the control panel to adjust the population, mutation rate, simulation speed, map, and visual overlays.

Manual mode controls:

- Arrow Up or W: accelerate
- Arrow Left or A: steer left
- Arrow Right or D: steer right
- Arrow Down, S, or Space: brake

## Deployment to Vercel

~~~cmd
E:
cd /d E:\\self-driving-car-ai-game
npm run build
~~~

Import the repository into Vercel. Use these settings:

- Framework Preset: Vite
- Build Command: npm run build
- Output Directory: dist

## Deployment to GitHub Pages

This project includes a GitHub Actions workflow in .github/workflows/deploy.yml.

Push the project to GitHub, then enable GitHub Pages:

1. Open repository Settings
2. Open Pages
3. Select GitHub Actions as the deployment source

## Roadmap

- Add obstacle vehicles
- Add track editor mode
- Add leaderboard export
- Add replay mode for best brain
- Add visual neural-network inspector
- Add more maps and weather modes
- Add mobile control overlay

## Contributing

Contributions are welcome. Recommended contribution areas:

- New tracks
- Better fitness functions
- Better neural network visualization
- UI polish
- Performance optimization
- Educational explanations

## License

MIT License.
`,

  'LICENSE': `
MIT License

Copyright (c) 2026 NeuroDrive Lab

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files to deal in the Software
without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and sell copies of the
Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED AS IS, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`,

  'vercel.json': `
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite"
}
`,

  '.github/workflows/deploy.yml': `
name: Deploy to GitHub Pages

on:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - name: Install dependencies
        run: npm ci
      - name: Build
        run: npm run build
      - name: Configure Pages
        uses: actions/configure-pages@v5
      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    environment:
      name: github-pages
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy
        uses: actions/deploy-pages@v4
`,

  '.gitignore': `
node_modules
dist
dist-ssr
*.local
.env
.env.local
.env.production
.vscode
.DS_Store
`,

  'public/preview.svg': `
<svg width="1280" height="720" viewBox="0 0 1280 720" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1280" height="720" fill="#050816"/>
  <circle cx="230" cy="140" r="260" fill="#42e8f4" opacity="0.16"/>
  <circle cx="1010" cy="620" r="300" fill="#7cf56d" opacity="0.10"/>
  <path d="M215 372C240 160 445 87 634 114C829 142 1034 222 1014 382C992 556 789 636 572 603C345 568 190 553 215 372Z" fill="#151B2F" stroke="#42E8F4" stroke-width="10"/>
  <path d="M331 374C352 250 478 202 626 219C773 237 900 282 895 378C889 493 747 529 586 509C421 488 310 497 331 374Z" fill="#050816" stroke="#1E293B" stroke-width="6"/>
  <g filter="url(#glow)">
    <line x1="272" y1="339" x2="448" y2="289" stroke="#42E8F4" stroke-width="3" opacity="0.8"/>
    <line x1="272" y1="339" x2="467" y2="339" stroke="#42E8F4" stroke-width="3" opacity="0.8"/>
    <line x1="272" y1="339" x2="441" y2="407" stroke="#42E8F4" stroke-width="3" opacity="0.8"/>
    <rect x="246" y="322" width="52" height="28" rx="6" fill="#FFFFFF"/>
    <path d="M299 336L318 322V350L299 336Z" fill="#67E8F9"/>
  </g>
  <text x="78" y="105" fill="#F8FAFC" font-family="Arial, sans-serif" font-size="66" font-weight="800">NeuroDrive Lab</text>
  <text x="82" y="157" fill="#A8B7D4" font-family="Arial, sans-serif" font-size="28">Self-driving car AI game with raycasting, neural networks, and neuroevolution.</text>
  <rect x="82" y="570" width="1116" height="78" rx="22" fill="#0F172A" opacity="0.78" stroke="#334155"/>
  <text x="116" y="620" fill="#67E8F9" font-family="Arial, sans-serif" font-size="28" font-weight="700">React + TypeScript + Canvas + Genetic Algorithm</text>
  <defs>
    <filter id="glow" x="150" y="210" width="360" height="260" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
</svg>
`,
};

for (const [filePath, content] of Object.entries(files)) {
  write(filePath, content);
}

console.log('');
console.log('NeuroDrive Lab source code generated successfully.');
console.log('Next: run npm install, then npm run build.');