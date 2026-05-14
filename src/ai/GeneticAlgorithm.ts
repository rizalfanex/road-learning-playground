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
