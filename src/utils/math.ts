export type Vec2 = Readonly<{
  x: number;
  y: number;
}>;

export type Intersection = Readonly<{
  point: Vec2;
  t: number;
  u: number;
}>;

const EPSILON = 0.000001;

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function randomRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vec2, factor: number): Vec2 {
  return { x: v.x * factor, y: v.y * factor };
}

export function dot(a: Vec2, b: Vec2) {
  return a.x * b.x + a.y * b.y;
}

export function length(v: Vec2) {
  return Math.hypot(v.x, v.y);
}

export function distance(a: Vec2, b: Vec2) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function normalize(v: Vec2): Vec2 {
  const magnitude = length(v);
  if (magnitude < EPSILON) {
    return { x: 0, y: 0 };
  }

  return { x: v.x / magnitude, y: v.y / magnitude };
}

export function perpendicular(v: Vec2): Vec2 {
  return { x: -v.y, y: v.x };
}

export function angleOf(v: Vec2) {
  return Math.atan2(v.y, v.x);
}

export function angleDelta(a: number, b: number) {
  let delta = a - b;
  while (delta > Math.PI) {
    delta -= Math.PI * 2;
  }
  while (delta < -Math.PI) {
    delta += Math.PI * 2;
  }
  return delta;
}

export function segmentIntersection(a: Vec2, b: Vec2, c: Vec2, d: Vec2): Intersection | null {
  const denominator = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);

  if (Math.abs(denominator) < EPSILON) {
    return null;
  }

  const t = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / denominator;
  const u = -((a.x - b.x) * (a.y - c.y) - (a.y - b.y) * (a.x - c.x)) / denominator;

  if (t < 0 || t > 1 || u < 0 || u > 1) {
    return null;
  }

  return {
    point: {
      x: a.x + t * (b.x - a.x),
      y: a.y + t * (b.y - a.y),
    },
    t,
    u,
  };
}

export function distanceToSegment(point: Vec2, a: Vec2, b: Vec2) {
  const ab = sub(b, a);
  const denominator = dot(ab, ab);

  if (denominator < EPSILON) {
    return distance(point, a);
  }

  const t = clamp(dot(sub(point, a), ab) / denominator, 0, 1);
  const projection = add(a, scale(ab, t));

  return distance(point, projection);
}

export function formatNumber(value: number) {
  if (!Number.isFinite(value)) {
    return '0';
  }

  return Math.round(value).toLocaleString('en-US');
}
