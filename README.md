# Road Learning Playground — Self-Driving Car AI Learning Game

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

## Training Realism

Generation 1 intentionally starts from untrained random neural-network policies. This means early driving behavior may be unstable, inefficient, or short-lived. After each generation, the simulator selects the strongest controllers, applies crossover and mutation, and creates a new population. This makes the improvement process easier to observe and avoids presenting the first generation as a pretrained model.

## Sensor Smoothing

The gameplay uses a lightweight one-dimensional Kalman filter to smooth normalized raycasting distances before they are passed into the neural controller. This makes the demo more educational because users can observe that perception is not only about measuring distance, but also about stabilizing sensor input before control decisions are made.

In this version, the learning system intentionally remains simple and transparent: raycasting sensors, a compact neural network, and evolutionary training.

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
cd /d E:\self-driving-car-ai-game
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
cd /d E:\self-driving-car-ai-game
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
cd /d E:\self-driving-car-ai-game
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
