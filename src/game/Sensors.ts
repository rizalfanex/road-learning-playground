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
