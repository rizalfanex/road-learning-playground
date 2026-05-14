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
