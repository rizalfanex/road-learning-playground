import type { Checkpoint, Segment, Track } from '../game/types';
import {
  add,
  angleOf,
  distance,
  normalize,
  perpendicular,
  scale,
  sub,
  type Vec2,
} from '../utils/math';

export type TrackId = 'neonLoop' | 'islandRush' | 'technicalSprint';

export const TRACK_OPTIONS: Array<{ id: TrackId; name: string }> = [
  { id: 'neonLoop', name: 'Practice Loop' },
  { id: 'islandRush', name: 'Island Rush' },
  { id: 'technicalSprint', name: 'Technical Sprint' },
];

type TrackDefinition = {
  id: TrackId;
  name: string;
  width: number;
  accent: string;
  points: Vec2[];
};

const definitions: Record<TrackId, TrackDefinition> = {
  neonLoop: {
    id: 'neonLoop',
    name: 'Practice Loop',
    width: 116,
    accent: '#42e8f4',
    points: [
      { x: 220, y: 360 },
      { x: 255, y: 210 },
      { x: 410, y: 120 },
      { x: 650, y: 110 },
      { x: 890, y: 190 },
      { x: 1010, y: 350 },
      { x: 960, y: 530 },
      { x: 760, y: 630 },
      { x: 500, y: 620 },
      { x: 285, y: 530 },
    ],
  },
  islandRush: {
    id: 'islandRush',
    name: 'Island Rush',
    width: 108,
    accent: '#7cf56d',
    points: [
      { x: 180, y: 370 },
      { x: 245, y: 190 },
      { x: 450, y: 120 },
      { x: 585, y: 260 },
      { x: 725, y: 120 },
      { x: 960, y: 180 },
      { x: 1030, y: 375 },
      { x: 905, y: 560 },
      { x: 670, y: 610 },
      { x: 545, y: 475 },
      { x: 390, y: 620 },
      { x: 215, y: 535 },
    ],
  },
  technicalSprint: {
    id: 'technicalSprint',
    name: 'Technical Sprint',
    width: 100,
    accent: '#ffcf5c',
    points: [
      { x: 170, y: 385 },
      { x: 265, y: 220 },
      { x: 420, y: 205 },
      { x: 480, y: 335 },
      { x: 620, y: 175 },
      { x: 830, y: 175 },
      { x: 980, y: 310 },
      { x: 890, y: 450 },
      { x: 990, y: 585 },
      { x: 760, y: 620 },
      { x: 610, y: 505 },
      { x: 455, y: 625 },
      { x: 250, y: 560 },
    ],
  },
};

export function createTrack(id: TrackId): Track {
  const definition = definitions[id];
  return buildTrack(definition);
}

function buildTrack(definition: TrackDefinition): Track {
  const centerline = definition.points;
  const leftBoundary: Vec2[] = [];
  const rightBoundary: Vec2[] = [];
  const boundaries: Segment[] = [];
  const checkpoints: Checkpoint[] = [];
  const segmentLengths: number[] = [];
  let totalLength = 0;

  for (let index = 0; index < centerline.length; index += 1) {
    const previous = centerline[(index - 1 + centerline.length) % centerline.length]!;
    const current = centerline[index]!;
    const next = centerline[(index + 1) % centerline.length]!;
    const tangent = normalize(sub(next, previous));
    const normal = perpendicular(tangent);

    leftBoundary.push(add(current, scale(normal, definition.width / 2)));
    rightBoundary.push(add(current, scale(normal, -definition.width / 2)));
  }

  for (let index = 0; index < centerline.length; index += 1) {
    const nextIndex = (index + 1) % centerline.length;
    const centerA = centerline[index]!;
    const centerB = centerline[nextIndex]!;
    const leftA = leftBoundary[index]!;
    const leftB = leftBoundary[nextIndex]!;
    const rightA = rightBoundary[index]!;
    const rightB = rightBoundary[nextIndex]!;

    boundaries.push({ a: leftA, b: leftB });
    boundaries.push({ a: rightA, b: rightB });
    checkpoints.push({ a: leftA, b: rightA, index });

    const segmentLength = distance(centerA, centerB);
    segmentLengths.push(segmentLength);
    totalLength += segmentLength;
  }

  const startPosition = centerline[0]!;
  const startAngle = angleOf(sub(centerline[1]!, centerline[0]!));

  return {
    id: definition.id,
    name: definition.name,
    width: definition.width,
    accent: definition.accent,
    centerline,
    leftBoundary,
    rightBoundary,
    boundaries,
    checkpoints,
    segmentLengths,
    totalLength,
    startPosition,
    startAngle,
  };
}
