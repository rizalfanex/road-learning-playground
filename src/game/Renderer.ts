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
