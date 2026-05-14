const fs = require('fs');
const path = require('path');

const root = process.cwd();

function read(filePath) {
  return fs.readFileSync(path.join(root, filePath), 'utf8');
}

function write(filePath, content) {
  fs.writeFileSync(path.join(root, filePath), content, 'utf8');
  console.log('updated ' + filePath);
}

let neural = read('src/ai/NeuralNetwork.ts');

neural = neural.replace(
  'neuronWeights.push(randomize ? randomRange(-1, 1) : 0);',
  'neuronWeights.push(randomize ? randomRange(-0.65, 0.65) : 0);',
);

neural = neural.replace(
  'layerBiases.push(randomize ? randomRange(-1, 1) : 0);',
  'layerBiases.push(randomize ? randomRange(-0.45, 0.45) : 0);',
);

write('src/ai/NeuralNetwork.ts', neural);

let car = read('src/game/Car.ts');

car = car.replace(
  `    const steer = clamp(outputs[0] ?? 0, -1, 1);
    const throttle = clamp(((outputs[1] ?? 0) + 1) / 2, 0, 1);
    const brake = clamp(((outputs[2] ?? 0) + 1) / 2, 0, 1);`,
  `    const rawSteer = outputs[0] ?? 0;
    const rawThrottle = outputs[1] ?? 0;
    const rawBrake = outputs[2] ?? 0;

    const steer = clamp(rawSteer, -1, 1);
    const throttle = rawThrottle > 0.08 ? clamp(rawThrottle, 0, 1) : 0;
    const brake = rawBrake > 0.35 ? clamp(rawBrake, 0, 1) : 0;`,
);

write('src/game/Car.ts', car);

let simulation = read('src/game/Simulation.ts');

simulation = simulation.replace(
  `      status: this.options.mode === 'ai' ? 'Training generation ' + this.generation : 'Manual driving mode',`,
  `      status:
        this.options.mode === 'ai'
          ? this.generation === 1
            ? 'Generation 1: random exploration'
            : 'Generation ' + this.generation + ': evolved population'
          : 'Manual driving mode',`,
);

simulation = simulation.replace(
  `      } else {
        brains.push(new NeuralNetwork(NETWORK_LAYERS));
      }`,
  `      } else {
        const randomBrain = new NeuralNetwork(NETWORK_LAYERS);

        if (this.generation === 1) {
          randomBrain.mutate(0.18, 0.2);
        }

        brains.push(randomBrain);
      }`,
);

write('src/game/Simulation.ts', simulation);

let app = read('src/App.tsx');

app = app.replace(
  `text: 'Simulation initialized. Waiting for the first population to start learning.',`,
  `text: 'Simulation initialized. Generation 1 starts as random exploration, not a trained model.',`,
);

app = app.replace(
  `'Generation ' + stats.generation + ' started. The best previous models were selected and mutated.',`,
  `stats.generation === 1
          ? 'Generation 1 started as random exploration.'
          : 'Generation ' + stats.generation + ' started. The best previous models were selected and mutated.'`,
);

app = app.replace(
  `'Kalman filter disabled. The controller now receives raw raycasting distance values.',`,
  `'Kalman filter disabled. The controller now receives raw raycasting distance values.'`,
);

write('src/App.tsx', app);

let readme = read('README.md');

if (!readme.includes('## Training Realism')) {
  readme = readme.replace(
    '## Sensor Smoothing',
    `## Training Realism

Generation 1 intentionally starts from untrained random neural-network policies. This means early driving behavior may be unstable, inefficient, or short-lived. After each generation, the simulator selects the strongest controllers, applies crossover and mutation, and creates a new population. This makes the improvement process easier to observe and avoids presenting the first generation as a pretrained model.

## Sensor Smoothing`,
  );
}

write('README.md', readme);

console.log('');
console.log('Training realism patch applied: weaker random Gen 1, more conservative throttle/brake, clearer status text.');
console.log('Next: run npm run build.');