import { createNextGeneration, type ScoredBrain } from '../ai/GeneticAlgorithm';
import { NeuralNetwork } from '../ai/NeuralNetwork';
import { createTrack, type TrackId } from '../tracks/trackFactory';
import type { DriverControl, DriverMode, SimulationStats, Track } from './types';
import { Car } from './Car';
import { SensorSystem } from './Sensors';

const NETWORK_LAYERS = [12, 14, 10, 3];
const STORAGE_KEY = 'road-learning-playground-best-brain-v1';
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
      status:
        this.options.mode === 'ai'
          ? this.generation === 1
            ? 'Generation 1: random exploration'
            : 'Generation ' + this.generation + ': evolved population'
          : 'Manual driving mode',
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
        const randomBrain = new NeuralNetwork(NETWORK_LAYERS);

        if (this.generation === 1) {
          randomBrain.mutate(0.18, 0.2);
        }

        brains.push(randomBrain);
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
