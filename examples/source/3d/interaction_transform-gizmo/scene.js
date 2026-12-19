/**
 * The props the gizmo edits: three clay shapes standing on the floor, the cube in the middle turned a little
 *
 * Nothing here knows about the gizmo; `index.ts` selects a shape and hands it over.
 */

import { Mesh3D } from '@pixi/3d';

import { clayMaterial } from './theme/clay';

import { clayGeometry } from './theme/shapes';

/** A shape, its colour, where it stands on the floor and how far it's turned about y, in degrees */

/**
 * A shape standing on the floor and taking pointer events so a tap can pick it
 *
 * Picked by its triangles, so a tap through the torus's hole reaches the floor.
 */
function createShape({ shape, color, x, z, turn }, parent) {
  const geometry = clayGeometry(shape);

  return new Mesh3D({
    geometry,
    material: clayMaterial(color),
    position: { x, y: -geometry.bounds3D.min.y, z },
    angle: { x: 0, y: turn, z: 0 },
    eventMode: 'static',
    cursor: 'pointer',
    hitVolume: 'geometry',
    parent,
  });
}

/**
 * The cube is turned 30°, so its own axes differ from the world's, and the `space` row shows the difference. It's
 * orange, so the gizmo's red, green and blue all stand out on it.
 */
export function createShapes(parent) {
  const pyramid = createShape(
    { shape: 'pyramid', color: 'sky', x: -2.3, z: 0.3, turn: 0 },
    parent,
  );
  const cube = createShape(
    { shape: 'cube', color: 'orange', x: 0, z: 0, turn: 30 },
    parent,
  );
  const torus = createShape(
    { shape: 'torus', color: 'lilac', x: 2.3, z: 0.3, turn: 0 },
    parent,
  );

  return { cube, all: [pyramid, cube, torus] };
}
