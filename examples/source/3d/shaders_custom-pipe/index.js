/**
 * A draw pipe of your own: a grid of lines that the view draws beside its meshes
 *
 * `GridPipe` implements `DrawPipe` and goes in the view's `pipes` option. The view then calls it from inside its
 * opaque pass, after its meshes, with the same camera and the same depth buffer. So the cube, a `Mesh3D`, hides the
 * lines behind it, though the grid is no mesh and has its own shader. The idea to leave with: a pipe adds draws to the
 * view's passes, and it says which passes through `modes` and `hasDraws`.
 *
 * Controls: drag to orbit, and the cube keeps hiding the lines behind it; the pane turns the pipe off and sets its
 * colour. URL flags: `?theme=light|dark`, `?renderer=webgl|webgpu`.
 */

import { Mesh3D, View3D } from '@pixi/3d';
import { OrbitCamera } from '@pixi/3d/extras';
import { Application } from 'pixi.js';

import { rendererPreference } from './getPreference';
import { clayMaterial } from './theme/clay';
import { fitPortrait } from './theme/fitPortrait';
import { LoadingScreen } from './theme/LoadingScreen';
import { BRAND, THEMES, themeFromUrl } from './theme/palette';
import { clayGeometry } from './theme/shapes';
import { ThemePane } from './theme/ThemePane';
import { ThemeStage } from './theme/ThemeStage';
import { GridPipe } from './GridPipe';

const TITLE = 'Your own draw pipe';
/** Side of the grid and its cell count: one-unit cells, wide enough to run past the cube on every side */
const GRID = { size: 8, cells: 8 };
/** The clay cube is 0.8 across, so at this scale its centre sits this high when it stands on the grid */
const CUBE = { scale: 2, y: 0.8 };
/** How fast the cube turns, in radians a second: slow enough to watch a line pass behind an edge */
const TURN_RATE = 0.25;
/** The narrowest view, width over height, that shows the whole grid from the landscape distance */
const FIT_ASPECT = 1.5;

const theme = themeFromUrl();
// Up before the renderer, so the page is never blank.
const loading = new LoadingScreen({ theme, label: TITLE });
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

// The pipe: its own geometry and shader, and no mesh. Purple reads on both themes.
const grid = new GridPipe({ ...GRID, color: BRAND.purple });

// A view's pipes are set here and stay for its life. It draws its meshes first, then each pipe in this order.
const view3d = new View3D({ autoResize: true, pipes: [grid] });
const stage = new ThemeStage(view3d, { theme });

// The grid is the ground here, so the kit's checker floor steps aside.
stage.floor.visible = false;

app.stage.addChild(view3d);

// An ordinary mesh, which the view's own mesh pipe draws. The grid's lines pass behind it.
const cube = new Mesh3D({
  geometry: clayGeometry('cube'),
  material: clayMaterial('pink'),
  position: { x: 0, y: CUBE.y, z: 0 },
  scale: CUBE.scale,
  parent: view3d.root,
});

view3d.camera.fov = 40;
view3d.camera.position.set(5.5, 6.5, 11.5);

const orbit = new OrbitCamera({
  view: view3d,
  target: { x: 0, y: 0.3, z: 0 },
  enableDamping: true,
  enablePan: false,
  minDistance: 6,
  maxDistance: 24,
  maxPolarAngle: Math.PI * 0.48,
});

// A portrait screen is narrower than the grid, so the camera and the fog back off until it fits.
fitPortrait({ renderer: app.renderer, orbit, stage, minAspect: FIT_ASPECT });

const pane = new ThemePane({ title: TITLE, stage });

// The pipe stays in the view either way. Off, its `hasDraws` answers no and its `draw` returns at once.
pane.addBinding(grid, 'enabled');
pane.addBinding(grid, 'color', { view: 'color' });

app.ticker.add((ticker) => {
  const dt = Math.min(ticker.deltaMS / 1000, 1 / 15);

  stage.update(dt);
  cube.rotation.y += TURN_RATE * dt;
});

// The canvas joins with its first frame already drawn, then the loading screen dissolves onto it.
orbit.update();
app.render();
document.body.appendChild(app.canvas);
await loading.finish();
app.start();
