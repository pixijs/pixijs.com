/**
 * Sphere impostors in your own pipe: a pyramid of clay balls, each one a flat disc that a material shades as a sphere
 *
 * `BallPipe` implements `DrawPipe` and draws with a material's own shader, so its discs get the scene's lights,
 * shadows and fog. Its fragment `fetch` runs first at every pixel. It writes the point on the ball that shows there,
 * and the normal at that point, for the material to read. The ball on top is a real `Mesh3D` with the same material,
 * to compare. The idea to leave with: a pipe can work out what a material shades per pixel, and the material lights
 * it like a mesh.
 *
 * Controls: drag to orbit; the pane takes the fragment fetch out of the shader, which leaves the flat discs. WebGL has
 * no fragment fetch, so there the box is greyed. URL flags: `?theme=light|dark`, `?renderer=webgl|webgpu`.
 */

import { Mesh3D, View3D } from '@pixi/3d';
import { OrbitCamera } from '@pixi/3d/extras';
import { Application, RendererType } from 'pixi.js';

import { rendererPreference } from './getPreference';
import { clayMaterial } from './theme/clay';
import { fitPortrait } from './theme/fitPortrait';
import { LoadingScreen } from './theme/LoadingScreen';
import { THEMES, themeFromUrl } from './theme/palette';
import { clayGeometry } from './theme/shapes';
import { ThemePane } from './theme/ThemePane';
import { ThemeStage } from './theme/ThemeStage';
import { BallPipe } from './BallPipe';

const TITLE = 'Sphere impostors in your pipe';
/** A square pyramid: 7 balls a side on the floor, one fewer each layer up, 140 in all */
const LAYERS = 7;
const RADIUS = 0.22;
/** Centre to centre: a little over two radii, so neighbours never overlap */
const SPACING = RADIUS * 2.04;
/** How much higher each layer's centres are: its balls rest in the hollows between four of the layer below */
const LAYER_RISE = SPACING * Math.SQRT1_2;
/** The clay sphere is 0.9 across */
const CLAY_SPHERE_RADIUS = 0.45;
/** The narrowest view, width over height, that shows the whole pyramid from the landscape distance */
const FIT_ASPECT = 1.2;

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

// Every layer but the top one is the pipe's. Each ball is three numbers here and one disc on screen.
const centers = [];

for (let layer = 0; layer < LAYERS - 1; layer++) {
  const side = LAYERS - layer;

  for (let row = 0; row < side; row++) {
    for (let column = 0; column < side; column++) {
      centers.push(
        (column - (side - 1) / 2) * SPACING,
        RADIUS + layer * LAYER_RISE,
        (row - (side - 1) / 2) * SPACING,
      );
    }
  }
}

// One material for the pipe's balls and the mesh on top. The pipe compiles this material's shader around its discs.
const clay = clayMaterial('pink');
// Only WebGPU has a fragment fetch, so on WebGL the pipe starts without it.
const hasFragmentFetch = app.renderer.type === RendererType.WEBGPU;
const balls = new BallPipe({
  centers: new Float32Array(centers),
  radius: RADIUS,
  material: clay,
  fragmentFetch: hasFragmentFetch,
});

// A view's pipes are set here and stay for its life. It draws its meshes first, then each pipe in this order.
const view3d = new View3D({ autoResize: true, pipes: [balls] });
const stage = new ThemeStage(view3d, { theme });

app.stage.addChild(view3d);

// The top ball is an ordinary mesh, which the view's own mesh pipe draws. With the fetch on, it looks like the rest.
new Mesh3D({
  geometry: clayGeometry('sphere'),
  material: clay,
  position: { x: 0, y: RADIUS + (LAYERS - 1) * LAYER_RISE, z: 0 },
  scale: RADIUS / CLAY_SPHERE_RADIUS,
  parent: view3d.root,
});

// The shadow box takes in the floor the shadows fall on as well as their casters, so no shadow is cut off where it
// reaches past them. The stage measures only meshes, and the balls aren't meshes, so it takes their box too.
stage.shadowOverFloor(balls.bounds);

view3d.camera.fov = 40;
view3d.camera.position.set(3.2, 3.3, 5.6);

const orbit = new OrbitCamera({
  view: view3d,
  target: { x: 0, y: 1, z: 0 },
  enableDamping: true,
  enablePan: false,
  minDistance: 3,
  maxDistance: 20,
  maxPolarAngle: Math.PI * 0.48,
});

// A portrait screen is narrower than the pyramid, so the camera and the fog back off until it fits.
fitPortrait({ renderer: app.renderer, orbit, stage, minAspect: FIT_ASPECT });

const pane = new ThemePane({ title: TITLE, stage });

// Off, the pipe compiles its shaders without the fetch, and each ball is lit and shadowed as the flat disc it is.
pane.addBinding(balls, 'fragmentFetch', { disabled: !hasFragmentFetch });

app.ticker.add((ticker) => {
  stage.update(Math.min(ticker.deltaMS / 1000, 1 / 15));
});

// The canvas joins with its first frame already drawn, then the loading screen dissolves onto it.
orbit.update();
app.render();
document.body.appendChild(app.canvas);
await loading.finish();
app.start();
