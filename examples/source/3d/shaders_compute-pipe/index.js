/**
 * A compute pass in your own pipe: a swarm of dots that the GPU moves each frame, around a mesh that hides them
 *
 * `SwarmPipe` implements `DrawPipe` and goes in the view's `pipes` option. Its `update`, which the view calls once a
 * frame before any pass, moves every dot in a compute pass on pixi's own device. Its `draw` then draws one round dot
 * per position, in the opaque pass, with the view's camera and depth buffer, so the clay cube hides the dots behind it.
 * The idea to leave with: a pipe can run its own GPU work with the device pixi already holds, as long as it submits
 * that work before the frame's draws.
 *
 * Controls: drag to orbit; the pane pauses the swarm and says which side moves it, the GPU on WebGPU or the CPU on
 * WebGL. URL flags: `?theme=light|dark`, `?renderer=webgl|webgpu`.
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
import { SwarmPipe } from './SwarmPipe';

const TITLE = 'A compute pass in your pipe';
/** 2048 dots, a multiple of the compute pass's 64-wide workgroups, in orbits up to 3.2 units out */
const SWARM = { count: 2048, radius: 3.2, size: 0.07 };
/** The clay cube is 0.8 across, so at this scale its centre sits this high when it stands on the floor */
const CUBE = { scale: 1.6, y: 0.64 };
/** The narrowest view, width over height, that shows the whole swarm from the landscape distance */
const FIT_ASPECT = 1.3;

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

// The pipe: a buffer of dot positions that its compute pass writes and its draw reads. Purple reads on both themes.
const swarm = new SwarmPipe({ ...SWARM, color: BRAND.purple });

// A view's pipes are set here and stay for its life. It draws its meshes first, then each pipe in this order.
const view3d = new View3D({ autoResize: true, pipes: [swarm] });
const stage = new ThemeStage(view3d, { theme });

app.stage.addChild(view3d);

// An ordinary mesh, which the view's own mesh pipe draws. The dots pass behind it and in front of it.
new Mesh3D({
  geometry: clayGeometry('cube'),
  material: clayMaterial('pink'),
  position: { x: 0, y: CUBE.y, z: 0 },
  scale: CUBE.scale,
  parent: view3d.root,
});

view3d.camera.fov = 40;
view3d.camera.position.set(5, 5, 10);

const orbit = new OrbitCamera({
  view: view3d,
  target: { x: 0, y: 1, z: 0 },
  enableDamping: true,
  enablePan: false,
  minDistance: 5,
  maxDistance: 22,
  maxPolarAngle: Math.PI * 0.48,
});

// A portrait screen is narrower than the swarm, so the camera and the fog back off until it fits.
fitPortrait({ renderer: app.renderer, orbit, stage, minAspect: FIT_ASPECT });

const pane = new ThemePane({ title: TITLE, stage });
const motion = { paused: false };

// Paused, the pipe still runs its compute pass each frame, with the same time, so the dots hold still.
pane.addBinding(motion, 'paused');
pane.addBinding(swarm, 'movedBy', { label: 'moved by', readonly: true });

app.ticker.add((ticker) => {
  const dt = Math.min(ticker.deltaMS / 1000, 1 / 15);

  stage.update(dt);
  if (!motion.paused) swarm.time += dt;
});

// The canvas joins with its first frame already drawn, then the loading screen dissolves onto it.
orbit.update();
app.render();
document.body.appendChild(app.canvas);
await loading.finish();
app.start();
