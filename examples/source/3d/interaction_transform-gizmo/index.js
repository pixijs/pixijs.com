/**
 * Move, rotate and scale a shape with the handles of a `TransformGizmo`, as in an editor
 *
 * A `TransformGizmo` from `@pixi/3d/extras` sits on its `target` and draws its handles over the scene, the same size
 * on screen at any distance unless `fixedSize` is off. `mode` picks whether the handles move, turn or stretch the
 * shape, and `space` whether they follow the world's axes or the shape's own, which differ here because the cube is
 * turned. A press on a handle belongs to the gizmo, so the `OrbitCamera` and the view's tap listener never hear it; a
 * tap anywhere else picks the shape under it, and a drag still orbits.
 *
 * Controls: drag a handle to move, turn or stretch the selected shape; tap a shape to select it and the floor to
 * clear; drag anywhere else to orbit. Escape mid-drag puts the shape back. W, E and R pick the mode. The pane sets `mode`, `space`, snapping, `fixedSize`
 * and `size`.
 * URL flags: `?theme=light|dark`, `?renderer=webgl|webgpu`.
 */

import { View3D } from '@pixi/3d';
import { OrbitCamera, TransformGizmo } from '@pixi/3d/extras';

import { Application } from 'pixi.js';

import { rendererPreference } from './getPreference';
import { fitPortrait } from './theme/fitPortrait';
import { LoadingScreen } from './theme/LoadingScreen';
import { THEMES, themeFromUrl } from './theme/palette';
import { ThemePane } from './theme/ThemePane';
import { ThemeStage } from './theme/ThemeStage';
import { createShapes } from './scene';
import { createVisuals } from './visuals';

/** The narrowest view, width over height, that shows the three shapes and the cube's handles whole */
const FIT_ASPECT = 1.3;
/** Px a press can move and still count as a tap: pixi sends `pointertap` at the end of an orbit drag too */
const TAP_SLOP = 6;
/** The steps the Snap row turns on: half a unit, 15° and a quarter of the shape's size */
const SNAP = { translation: 0.5, rotation: Math.PI / 12, scale: 0.25 };
/** The arrow's length in world units while `fixedSize` is off: the cube's height, about 100 px at the starting distance */
const WORLD_SIZE = 0.8;
/** The editor keys most tools share for the three modes */
const MODE_KEYS = { w: 'translate', e: 'rotate', r: 'scale' };

const theme = themeFromUrl();
// Up before the renderer, so the page is never blank.
const loading = new LoadingScreen({ theme, label: 'Transform gizmo' });
const app = new Application();

await app.init({
  preference: rendererPreference,
  resizeTo: window,
  background: THEMES[theme].haze,
  antialias: true,
  autoStart: false,
  resolution: Math.min(window.devicePixelRatio, 2),
  autoDensity: true,
});
loading.progress(0.2);

const view3d = new View3D({
  autoResize: true,
  width: app.screen.width,
  height: app.screen.height,
});
const stage = new ThemeStage(view3d, { theme });

app.stage.addChild(view3d);

const shapes = createShapes(view3d.root);

// The gizmo listens on the view and adds its handles to `view3d.root`. It opens on the cube, in the default
// 'translate' mode and 'world' space, 100 px from the centre to an arrow's tip.
const gizmo = new TransformGizmo({ view: view3d, target: shapes.cube });

const visuals = createVisuals({ shapes: shapes.all, parent: view3d.root });

// 'start' comes as a handle is grabbed, before the shape moves, so it's where an editor would note the pose for undo.
gizmo.on('start', () => visuals.showStart(gizmo.target));
gizmo.on('end', () => visuals.hideStart());

// A tap selects the shape under the pointer, or clears the selection on the floor. The gizmo claims a press on its
// handles, so a tap there never gets here. An orbit drag still ends in a tap, which the `TAP_SLOP` check skips.
const pressedAt = { x: 0, y: 0 };

view3d.on('pointerdown', (e) => {
  pressedAt.x = e.global.x;
  pressedAt.y = e.global.y;
});
view3d.on('pointertap', (e) => {
  if (
    Math.hypot(e.global.x - pressedAt.x, e.global.y - pressedAt.y) >= TAP_SLOP
  )
    return;
  gizmo.target = shapes.all.find((shape) => shape === e.target3D) ?? null;
});

// Raised and off to the right, so the gizmo's arrows spread apart on screen and no plane square is seen edge on.
view3d.camera.fov = 40;
view3d.camera.position.set(2.6, 3.6, 6.6);

const orbit = new OrbitCamera({
  view: view3d,
  target: { x: 0, y: 0.5, z: 0.2 },
  enableDamping: true,
});

// A portrait screen is narrower than the row of shapes, so the camera and the fog back off until it fits.
fitPortrait({ renderer: app.renderer, orbit, stage, minAspect: FIT_ASPECT });

const pane = new ThemePane({ title: 'Transform gizmo', stage });
const params = { snap: false, size: gizmo.size };

pane.addBinding(gizmo, 'mode', {
  options: { translate: 'translate', rotate: 'rotate', scale: 'scale' },
});
// 'scale' always follows the shape's own axes, since a stretch along a world axis would shear a turned shape.
pane.addBinding(gizmo, 'space', {
  options: { world: 'world', local: 'local' },
});
pane.addBinding(params, 'snap', { label: 'Snap' }).on('change', applySnap);
pane.addBinding(gizmo, 'fixedSize').on('change', applySize);
// Pixels, so the row only shows while `fixedSize` is on.
const sizeRow = pane
  .addBinding(params, 'size', { min: 60, max: 160, step: 1 })
  .on('change', applySize);

/** Each snap is a step, or `null` for none, and each mode reads its own */
function applySnap() {
  gizmo.translationSnap = params.snap ? SNAP.translation : null;
  gizmo.rotationSnap = params.snap ? SNAP.rotation : null;
  gizmo.scaleSnap = params.snap ? SNAP.scale : null;
}

/** `size` is pixels while the gizmo keeps one size on screen, and a world length while it doesn't */
function applySize() {
  gizmo.size = gizmo.fixedSize ? params.size : WORLD_SIZE;
  sizeRow.hidden = !gizmo.fixedSize;
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') gizmo.cancel();

  const mode = MODE_KEYS[e.key.toLowerCase()];
  if (!mode) return;
  gizmo.mode = mode;
  pane.refresh();
});

app.ticker.add((ticker) => {
  stage.update(Math.min(ticker.deltaMS / 1000, 1 / 15));
});

// The canvas joins with its first frame already drawn, then the loading screen dissolves onto it. The gizmo places
// itself on `Ticker.shared` after the camera does; placed here once, it's in that first frame too.
orbit.update();
gizmo.update();
app.render();
document.body.appendChild(app.canvas);
await loading.finish();
app.start();
