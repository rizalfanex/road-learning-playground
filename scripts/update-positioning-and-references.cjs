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

let app = read('src/App.tsx');

app = app.replace(
  '<p className="eyebrow">Self-Driving Car Learning Game</p>',
  '<p className="eyebrow">Autonomous Driving Education Simulator</p>',
);

app = app.replace(
  /<p className="subtitle">[\s\S]*?<\/p>\s*\n\s*<\/div>\s*\n\s*<div className="hero-summary">/,
  `<p className="subtitle">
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

        <div className="hero-summary">`,
);

app = app.replace(
  /<div className="hero-summary">[\s\S]*?<\/div>\s*\n\s*<\/section>\s*\n\s*<section className="workspace">/,
  `<div className="hero-summary">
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

      <section className="workspace">`,
);

write('src/App.tsx', app);

let css = read('src/styles/global.css');

if (!css.includes('.problem-goal-grid')) {
  css += `

.problem-goal-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 18px;
}

.problem-goal-card {
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 14px 16px;
  background: #f8fafc;
}

.problem-goal-card span {
  display: block;
  margin-bottom: 0.45rem;
  color: #334155;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.problem-goal-card p {
  margin: 0;
  color: #475569;
  line-height: 1.65;
  font-size: 0.92rem;
}

@media (max-width: 760px) {
  .problem-goal-grid {
    grid-template-columns: 1fr;
  }
}
`;
}

write('src/styles/global.css', css);

write('README.md', `# Road Learning Playground — Self-Driving Car AI Learning Game

Road Learning Playground is a browser-based autonomous driving education simulator. It demonstrates how virtual cars can sense road boundaries, make control decisions, and improve driving behavior through evolutionary training.

The project is built as a pure frontend web application using React, Vite, TypeScript, and Canvas. It has no backend dependency, so it can be hosted easily on Vercel, GitHub Pages, Netlify, or any static hosting service.

![Preview Placeholder](public/preview.svg)

## Problem Statement

Autonomous driving is difficult to teach using real vehicles because hardware sensors, vehicle platforms, safety procedures, and road-testing environments are expensive, risky, and technically complex for beginners.

Many introductory demonstrations also hide the learning process behind pretrained models or black-box APIs. As a result, students may see the final output but not understand how sensing, control, evaluation, and iterative improvement work together.

This project addresses that gap by providing a lightweight, visual, and interactive simulator that runs directly in the browser.

## Project Goal

The goal of this project is to create an educational self-driving car simulation where users can observe the complete learning loop:

1. Cars sense road boundaries using virtual raycasting sensors.
2. Sensor values are passed into a compact neural network.
3. The neural network controls steering, throttle, and braking.
4. Each car receives a fitness score based on distance, survival, lane quality, checkpoint progress, and lap completion.
5. The best-performing neural networks are selected, crossed over, mutated, and respawned into the next generation.

The simulator is designed for learning, classroom demonstrations, portfolio presentation, and open-source experimentation.

## Features

- Canvas-based self-driving car simulation
- Raycasting sensors for road-boundary perception
- Compact neural network controller
- Genetic algorithm and neuroevolution-style training loop
- Multi-car population per generation
- Fitness based on checkpoint progress, lap completion, survival, distance, and lane-following
- Multiple playable tracks
- Manual driving mode with keyboard controls
- Pause, resume, speed multiplier, camera follow, sensor visibility, and checkpoint visibility
- Best-car highlighting
- Save and load best model using browser local storage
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

This project does not claim to implement a production autonomous vehicle stack. It is an educational simulation inspired by classical neural road-following, mobile robotics, and neuroevolution research.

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

If port 5173 is already used, Vite will automatically show another local URL such as:

~~~text
http://127.0.0.1:5174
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

## Academic References

[1] D. A. Pomerleau, “ALVINN: An autonomous land vehicle in a neural network,” in *Advances in Neural Information Processing Systems*, vol. 1, D. S. Touretzky, Ed. San Mateo, CA, USA: Morgan Kaufmann, 1989, pp. 305–313.

[2] K. O. Stanley and R. Miikkulainen, “Evolving neural networks through augmenting topologies,” *Evolutionary Computation*, vol. 10, no. 2, pp. 99–127, 2002, doi: 10.1162/106365602320169811.

[3] S. Thrun *et al*., “Stanley: The robot that won the DARPA Grand Challenge,” *Journal of Field Robotics*, vol. 23, no. 9, pp. 661–692, 2006, doi: 10.1002/rob.20147.

[4] R. Siegwart, I. R. Nourbakhsh, and D. Scaramuzza, *Introduction to Autonomous Mobile Robots*, 2nd ed. Cambridge, MA, USA: MIT Press, 2011.

## Roadmap

- Add obstacle vehicles
- Add track editor mode
- Add leaderboard export
- Add replay mode for best model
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
`);

console.log('');
console.log('Positioning text, problem-goal section, and IEEE references updated successfully.');
console.log('Next: run npm run build.');