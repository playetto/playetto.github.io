// The order matters: exactMath lends its functions to Math, planck picks them up, and they are taken back.
import { takeBack, used } from './exactMath';
import { Box, Circle, Polygon, RevoluteJoint, Rot, Vec2, World, type Body } from 'planck';

takeBack();

const before = used.count;
new Rot(0.5);
if (used.count === before) throw new Error('The physics engine was loaded before its exact functions');

export { Box, Circle, Polygon, RevoluteJoint, Vec2, World, type Body };
