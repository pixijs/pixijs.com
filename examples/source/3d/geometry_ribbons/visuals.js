/**
 * What the frame draws to explain ribbons: a tag naming each ribbon's width units, and, when the pane asks, a dot at
 * every point the pink ribbon runs through
 *
 * It reads the scene each frame and never changes it, so `index.ts` runs the same without it.
 */

import { Vector3 } from '@pixi/3d';

import { LabelLayer } from './theme/LabelLayer';
import { PointsHelper } from './theme/PointsHelper';

import { FIRST_TURN_LEFT, FIRST_TURN_RIGHT } from './scene';

/** A dot's radius: a quarter of the pink ribbon's starting width, so it sits on the strip without hiding it */
const POINT_RADIUS = 0.035;
/** How far from its point each tag sits, in px, clear of the strip at its widest */
const TAG_GAP = 20;

/** The frame's update, and the pane's switch for the dots */

export function createVisuals({
  app,
  view3d,
  stage,
  worldPoints,
  pixelPoints,
}) {
  const labels = new LabelLayer({ view3d, stage });
  // Each tag sits on the outer side of its ribbon's nearest turn, where the two widths still match best, clear of
  // the turns behind it.
  labels.add({
    text: "widthUnits: 'world'",
    at: new Vector3().fromArray(worldPoints, FIRST_TURN_LEFT * 3),
    anchor: { x: 1, y: 0.5 },
    offset: { x: -TAG_GAP, y: 0 },
  });
  labels.add({
    text: "widthUnits: 'pixels'",
    at: new Vector3().fromArray(pixelPoints, FIRST_TURN_RIGHT * 3),
    anchor: { x: 0, y: 0.5 },
    offset: { x: TAG_GAP, y: 0 },
  });

  const dots = new PointsHelper({
    positions: worldPoints,
    radius: POINT_RADIUS,
    color: 'ink',
    parent: view3d.root,
  });

  app.stage.addChild(labels);

  const visuals = {
    showPoints: false,
    update() {
      dots.visible = visuals.showPoints;
      labels.update();
    },
  };

  return visuals;
}
