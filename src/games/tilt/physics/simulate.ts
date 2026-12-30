import { Box, Circle, Polygon, RevoluteJoint, Vec2, World, type Body } from './engine';
import { BOARD, NOTCH, type BallKind, type Hit, type PlankSpec, type Rest, type Run, type Scene, type Tilt } from './types';

/** Tuned once for all levels. Changing any of these changes every level: run `npm run levels:tilt` afterwards. */
export const PHYSICS = {
  /** Steps per second. Fixed, so the speed of the phone makes no difference. */
  rate: 120,
  gravity: 16,
  /** The heavy ball is wider than a cup, so it can only ever be a helper. */
  radius: { light: 0.42, heavy: 0.72 },
  density: { light: 1, heavy: 3 },
  friction: 0.7,
  restitution: 0.22,
  /** Slows rolling a little, as felt would, so balls come to rest on level planks. */
  rolling: 0.35,
  thickness: 0.3,
  rim: { width: 0.18, height: 0.42 },
  /** Shape of a cup: inside width, wall height and wall thickness. */
  cup: { inside: 1.3, wall: 0.95, thick: 0.18 },
  /** Turning a platform takes this long, plus a bit for every notch. Seconds. */
  turn: { start: 0.16, notch: 0.014 },
  seesaw: { density: 0.35, damping: 0.6 },
  /** Below this speed for `still` seconds, things are at rest. */
  calm: 0.06,
  still: 0.3,
  longest: 12,
} as const;

const STEP = 1 / PHYSICS.rate;
const RADIANS = Math.PI / 180;
export const angleOf = (notch: number): number => notch * NOTCH * RADIANS;
const tidy = (value: number, digits: number): number => {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
};

/** How the board stands before the first tilt. */
export const restOf = (scene: Scene): Rest => ({
  balls: scene.balls.map(({ x, y }) => ({ x, y, angle: 0, lost: false })),
  platforms: scene.platforms.map(({ at = 0 }) => at),
  seesaws: (scene.seesaws ?? []).map(({ at = 0 }) => angleOf(at)),
});

/** Whether a ball lies in a cup. */
export const inCup = ({ x, y }: { x: number; y: number }, cup: { x: number; y: number }): boolean =>
  Math.abs(x - cup.x) < PHYSICS.cup.inside / 2 && y < cup.y && y > cup.y - PHYSICS.cup.wall;

interface Part {
  readonly kind: Hit['on'];
  readonly platform?: number;
  readonly ball?: number;
}

function plankShapes(body: Body, { half, rim }: PlankSpec, part: Part, density: number): void {
  const { thickness, friction, restitution, rim: lip } = PHYSICS;
  const surface = { friction, restitution, density, userData: part };
  body.createFixture({ shape: new Box(half, thickness / 2), ...surface });
  for (const side of [-1, 1]) {
    if (rim !== 'both' && rim !== (side < 0 ? 'left' : 'right')) continue;
    body.createFixture({ shape: new Box(lip.width / 2, lip.height / 2, new Vec2(side * (half - lip.width / 2), -thickness / 2 - lip.height / 2)), ...surface, density: 0 });
  }
}

/**
 * Turns one platform and lets gravity do the rest, until everything lies still.
 *
 * Every run builds its world anew from a board at rest, always in the same order. So the same board and
 * the same tilt give the same result, on any device, however often it is played, undone and played again.
 */
export function simulate(scene: Scene, start: Rest, tilt: Tilt | null, record = false): Run {
  const { friction, restitution, radius, density, cup, turn, calm, still, longest, rolling, seesaw } = PHYSICS;
  const world = new World({ gravity: new Vec2(0, PHYSICS.gravity), allowSleep: false });
  const ground = world.createBody();
  const solid = (part: Part) => ({ friction, restitution, userData: part });

  for (const [x1, y1, x2, y2] of scene.bars ?? []) {
    const long = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    // The direction of a bar, from its ends, without going through an angle.
    const [ux, uy] = [(x2 - x1) / long, (y2 - y1) / long];
    const t = PHYSICS.thickness / 2;
    const corner = (along: number, across: number) => new Vec2(x1 + ux * along - uy * across, y1 + uy * along + ux * across);
    ground.createFixture({ shape: new Polygon([corner(0, -t), corner(long, -t), corner(long, t), corner(0, t)]), ...solid({ kind: 'wall' }) });
    // Round ends, so a ball rolls off without catching.
    for (const [x, y] of [[x1, y1], [x2, y2]] as const) ground.createFixture({ shape: new Circle(new Vec2(x, y), t), ...solid({ kind: 'wall' }) });
  }
  for (const [x, y, r] of scene.pegs ?? []) ground.createFixture({ shape: new Circle(new Vec2(x, y), r), ...solid({ kind: 'peg' }) });
  for (const { x, y } of scene.cups) {
    const part = { ...solid({ kind: 'cup' }), restitution: 0 };
    const side = cup.inside / 2 + cup.thick / 2;
    ground.createFixture({ shape: new Box(side + cup.thick / 2, cup.thick / 2, new Vec2(x, y + cup.thick / 2)), ...part });
    for (const s of [-1, 1]) ground.createFixture({ shape: new Box(cup.thick / 2, cup.wall / 2, new Vec2(x + s * side, y - cup.wall / 2)), ...part });
  }

  const platforms = scene.platforms.map((spec, platform) => {
    const body = world.createBody({ type: 'kinematic', position: new Vec2(spec.x, spec.y), angle: angleOf(start.platforms[platform]!) });
    plankShapes(body, spec, { kind: 'plank', platform }, 0);
    return body;
  });
  const seesaws = (scene.seesaws ?? []).map((spec, i) => {
    const body = world.createBody({ type: 'dynamic', position: new Vec2(spec.x, spec.y), angle: start.seesaws[i]!, angularDamping: seesaw.damping });
    plankShapes(body, spec, { kind: 'plank' }, seesaw.density);
    const limit = angleOf(spec.max ?? 8);
    const joint = new RevoluteJoint({ enableLimit: true, lowerAngle: -limit, upperAngle: limit }, ground, body, new Vec2(spec.x, spec.y));
    // The joint measures from the board, not from where the plank happens to stand.
    (joint as unknown as { m_referenceAngle: number }).m_referenceAngle = 0;
    world.createJoint(joint);
    return body;
  });
  const balls = start.balls.map((state, ball) => {
    if (state.lost) return null;
    const kind = scene.balls[ball]!.kind ?? 'light';
    const body = world.createBody({ type: 'dynamic', position: new Vec2(state.x, state.y), angle: state.angle, bullet: true, angularDamping: rolling });
    body.createFixture({ shape: new Circle(radius[kind]), density: density[kind], friction, restitution, userData: { kind: 'plank', ball } satisfies Part });
    return body;
  });

  const hits: Hit[] = [];
  const touched = new Set<number>();
  let time = 0;
  world.on('post-solve', (contact, impulse) => {
    const parts = [contact.getFixtureA().getUserData() as Part, contact.getFixtureB().getUserData() as Part];
    const ball = parts.find((part) => part.ball !== undefined);
    if (!ball) return;
    const other = parts.find((part) => part !== ball)!;
    if (other.platform !== undefined) touched.add(other.platform);
    if (!record) return;
    const kind: BallKind = scene.balls[ball.ball!]!.kind ?? 'light';
    const mass = density[kind] * Math.PI * radius[kind] ** 2;
    const speed = impulse.normalImpulses[0]! / mass;
    if (speed > 1.1) hits.push({ at: time, force: Math.min(1, speed / 11), kind, on: other.kind });
  });

  const from = tilt ? start.platforms[tilt.platform]! : 0;
  const turning = tilt ? turn.start + Math.abs(tilt.to - from) * turn.notch : 0;
  const frames: Float32Array[] = [];
  const photograph = (): void => {
    if (!record) return;
    const frame = new Float32Array(balls.length * 3 + platforms.length + seesaws.length);
    balls.forEach((body, i) => {
      const at = body?.getPosition() ?? { x: NaN, y: NaN };
      frame.set([at.x, at.y, body?.getAngle() ?? 0], i * 3);
    });
    [...platforms, ...seesaws].forEach((body, i) => (frame[balls.length * 3 + i] = body.getAngle()));
    frames.push(frame);
  };
  photograph();

  let quiet = 0;
  let fallen = false;
  for (let step = 1; step <= longest * PHYSICS.rate; step++) {
    if (tilt) {
      // Starts and stops gently, so the plank carries a ball instead of throwing it.
      const body = platforms[tilt.platform]!;
      const part = Math.min(1, (step * STEP) / turning);
      const angle = angleOf(from) + (angleOf(tilt.to) - angleOf(from)) * part * part * (3 - 2 * part);
      body.setAngularVelocity((angle - body.getAngle()) / STEP);
    }
    world.step(STEP, 8, 4);
    time = step * STEP;

    let moving = time < turning;
    balls.forEach((body, i) => {
      if (!body) return;
      const { x, y } = body.getPosition();
      if (y > BOARD.height + 1.5 || x < -2 || x > BOARD.width + 2) {
        world.destroyBody(body);
        balls[i] = null;
        fallen ||= scene.balls[i]!.kind !== 'heavy';
        return;
      }
      const v = body.getLinearVelocity();
      if (v.x * v.x + v.y * v.y > calm * calm) moving = true;
    });
    // Nobody is watching, and a board that has lost a ball cannot be solved any more.
    if (fallen && !record) break;
    if (seesaws.some((body) => Math.abs(body.getAngularVelocity()) > calm)) moving = true;
    if (step % 2 === 0) photograph();
    quiet = moving ? 0 : quiet + STEP;
    if (quiet >= still) break;
  }

  const rest: Rest = {
    balls: balls.map((body, i) => {
      if (!body) return { ...start.balls[i]!, lost: true };
      const { x, y } = body.getPosition();
      return { x: tidy(x, 4), y: tidy(y, 4), angle: tidy(body.getAngle(), 4), lost: false };
    }),
    platforms: start.platforms.map((notch, i) => (tilt?.platform === i ? tilt.to : notch)),
    seesaws: seesaws.map((body) => tidy(body.getAngle(), 5)),
  };
  const lost = rest.balls.some((ball, i) => ball.lost && scene.balls[i]!.kind !== 'heavy');
  return { rest, lost, solved: !lost && scene.cups.every((goal) => rest.balls.some((ball) => inCup(ball, goal))), time: tidy(time, 4), frames, hits, touched };
}

