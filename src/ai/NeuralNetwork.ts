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
          neuronWeights.push(randomize ? randomRange(-0.65, 0.65) : 0);
        }

        layerWeights.push(neuronWeights);
        layerBiases.push(randomize ? randomRange(-0.45, 0.45) : 0);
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
