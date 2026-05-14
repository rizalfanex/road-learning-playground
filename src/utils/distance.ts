export type DistanceUnit = 'units' | 'cm' | 'mm';

export const WORLD_UNIT_TO_CM = 10;

export function formatDistanceByUnit(distanceInWorldUnits: number, unit: DistanceUnit) {
  if (!Number.isFinite(distanceInWorldUnits)) {
    return '0';
  }

  if (unit === 'mm') {
    return Math.round(distanceInWorldUnits * WORLD_UNIT_TO_CM * 10).toLocaleString('en-US') + ' mm';
  }

  if (unit === 'cm') {
    return Math.round(distanceInWorldUnits * WORLD_UNIT_TO_CM).toLocaleString('en-US') + ' cm';
  }

  return Math.round(distanceInWorldUnits).toLocaleString('en-US') + ' units';
}

export function getDistanceScaleLabel(unit: DistanceUnit) {
  if (unit === 'mm') {
    return 'Scale: 1 world unit = 100 mm';
  }

  if (unit === 'cm') {
    return 'Scale: 1 world unit = 10 cm';
  }

  return 'Scale: raw simulation distance';
}
