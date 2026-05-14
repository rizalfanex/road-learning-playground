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

write('src/utils/KalmanFilter.ts', `
export class OneDimensionalKalmanFilter {
  private estimate: number;
  private errorCovariance: number;
  private readonly processNoise: number;
  private readonly measurementNoise: number;

  constructor(initialEstimate: number, processNoise: number, measurementNoise: number) {
    this.estimate = initialEstimate;
    this.errorCovariance = 1;
    this.processNoise = processNoise;
    this.measurementNoise = measurementNoise;
  }

  update(measurement: number) {
    this.errorCovariance += this.processNoise;

    const kalmanGain = this.errorCovariance / (this.errorCovariance + this.measurementNoise);
    this.estimate = this.estimate + kalmanGain * (measurement - this.estimate);
    this.errorCovariance = (1 - kalmanGain) * this.errorCovariance;

    return this.estimate;
  }

  reset(value: number) {
    this.estimate = value;
    this.errorCovariance = 1;
  }
}
`);

let readme = read('README.md');

readme = readme.replace(
  `## Sensor Smoothing and Temporal Modeling

The gameplay uses a lightweight one-dimensional Kalman filter to smooth normalized raycasting distances before they are passed into the neural controller. This makes the demo more educational because users can observe that perception is not only about measuring distance, but also about stabilizing sensor input before control decisions are made.

A full LSTM-based controller is intentionally kept as a future extension rather than claimed as part of the current implementation. A proper LSTM version would require sequence buffers, hidden states, temporal training data, and a sequence-learning objective. This repository therefore uses Kalman smoothing now and leaves LSTM or GRU-based temporal prediction as a roadmap item.

## Algorithm Overview`,
  `## Sensor Smoothing

The gameplay uses a lightweight one-dimensional Kalman filter to smooth normalized raycasting distances before they are passed into the neural controller. This makes the demo more educational because users can observe that perception is not only about measuring distance, but also about stabilizing sensor input before control decisions are made.

In this version, the learning system intentionally remains simple and transparent: raycasting sensors, Kalman-filtered distance input, a compact neural network, and evolutionary training.

## Algorithm Overview`,
);

readme = readme.replace('- Add LSTM or GRU-based temporal driving prediction\n', '');

write('README.md', readme);

console.log('');
console.log('Kalman TypeScript syntax fixed and LSTM references removed.');
console.log('Next: run npm run build.');