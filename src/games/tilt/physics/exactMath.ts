/**
 * Browsers may round Math.sin, Math.cos and Math.atan2 differently in the last digit. In a physics
 * simulation such a digit grows, until a ball that reaches its cup on one phone misses it on another.
 * These versions use only + - * /, which every browser computes alike, bit for bit.
 */
const HALF_PI_HIGH = 1.5707963267341256;
const HALF_PI_LOW = 6.077100506506192e-11;

/** Calls made so far, to prove that the physics engine uses these functions. */
export const used = { count: 0 };

const sine = (x: number): number => {
  const z = x * x;
  return x + x * z * (-0.16666666666666632 + z * (0.00833333333332249 + z * (-0.0001984126982985795 + z * (2.7557313707070068e-6 + z * (-2.5050760253406863e-8 + z * 1.58969099521155e-10)))));
};
const cosine = (x: number): number => {
  const z = x * x;
  return 1 - 0.5 * z + z * z * (0.0416666666666666 + z * (-0.001388888888887411 + z * (2.480158728947673e-5 + z * (-2.7557314351390663e-7 + z * (2.087572321298175e-9 - z * 1.1359647557788195e-11)))));
};

/** Splits an angle into quarter turns and a rest of at most an eighth of a turn. */
function reduce(x: number): { quarter: number; rest: number } {
  const turns = Math.round(x / (HALF_PI_HIGH + HALF_PI_LOW));
  return { quarter: ((turns % 4) + 4) % 4, rest: x - turns * HALF_PI_HIGH - turns * HALF_PI_LOW };
}

export function sin(x: number): number {
  used.count++;
  const { quarter, rest } = reduce(x);
  const value = quarter % 2 === 0 ? sine(rest) : cosine(rest);
  return quarter >= 2 ? -value : value;
}

export function cos(x: number): number {
  used.count++;
  const { quarter, rest } = reduce(x);
  const value = quarter % 2 === 0 ? cosine(rest) : sine(rest);
  return quarter === 1 || quarter === 2 ? -value : value;
}

export function atan2(y: number, x: number): number {
  used.count++;
  if (x === 0 && y === 0) return 0;
  const [ax, ay] = [Math.abs(x), Math.abs(y)];
  // Halving the angle twice leaves a small one, where a short series is exact enough.
  let r = Math.min(ax, ay) / Math.max(ax, ay);
  r = r / (1 + Math.sqrt(1 + r * r));
  r = r / (1 + Math.sqrt(1 + r * r));
  const z = r * r;
  let sum = 0;
  for (let k = 15; k >= 0; k--) sum = (k % 2 === 0 ? 1 : -1) / (2 * k + 1) + z * sum;
  let angle = 4 * r * sum;
  if (ay > ax) angle = Math.PI / 2 - angle;
  if (x < 0) angle = Math.PI - angle;
  return y < 0 ? -angle : angle;
}

const native = { sin: Math.sin, cos: Math.cos, atan2: Math.atan2 };

/** The engine picks up its functions while it loads, so it has to load between `lend` and `takeBack`. */
export const lend = (): void => void Object.assign(Math, { sin, cos, atan2 });
export const takeBack = (): void => void Object.assign(Math, native);

lend();
