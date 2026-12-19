/**
 * Grass: a field of blades the GPU places, culls and sways, drawn by a pipe beside the view's meshes
 *
 * `GrassPipe` from `@pixi/3d/extras` is a `DrawPipe`: the view draws it in its own passes, after its meshes, from the
 * `pipes` option. It lays the field out in square patches about 4 metres across and culls a whole patch against each
 * camera's frustum and `drawDistance`; on WebGPU a compute pass does the cull and the blades draw with one indirect
 * draw, and on WebGL the CPU culls and the blades draw instanced. The blades wear an ordinary `Material3D`, so they're
 * lit and shadowed like any mesh, and a `'mask'` material cuts each blade's shape, and its shadow, from a texture.
 *
 * Controls: drag to orbit; the pane sets the wind's `strength` and direction, stops the sway, and sets the
 * `drawDistance`, with the field's blade count beside it. URL flags: `?theme=light|dark`, `?renderer=webgl|webgpu`.
 */

import { Material3D, View3D } from '@pixi/3d';
import { GrassPipe, OrbitCamera } from '@pixi/3d/extras';
import { Application } from 'pixi.js';

import { rendererPreference } from './getPreference';
import { fitPortrait } from './theme/fitPortrait';
import { LoadingScreen } from './theme/LoadingScreen';
import { loadPixiLogo } from './theme/logo';
import { THEMES, themeFromUrl } from './theme/palette';
import { ThemePane } from './theme/ThemePane';
import { ThemeStage } from './theme/ThemeStage';
import { createBladeTexture } from './scene';

/** The narrowest view, width over height, that shows the field's near edge and the logo whole */
const FIT_ASPECT = 1.3;
/** Wide enough to fill the view to the fog from the landscape camera, and a whole number of 4-metre patches */
const FIELD_SIZE = 20;
/** Blades per square metre: a thick lawn at the camera's distance, 20,000 blades over the field */
const DENSITY = 50;
/** Where the wind blows from at the start, in degrees round from +x towards +z: across the view, a little away */
const WIND_ANGLE = 20;

const theme = themeFromUrl();
// Up before the renderer, so the page is never blank.
const loading = new LoadingScreen({ theme, label: 'Grass' });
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

// 'mask' cuts each blade's outline from the texture's alpha, in the colour pass and in the shadow map alike, so the
// shadows are blade-shaped too. A blade is a flat strip, so doubleSided lights and draws its back as well as its
// front. A material set to 'blend' would throw: the blades aren't sorted back to front, which blending needs.
const bladeMaterial = new Material3D({
  baseColorTexture: createBladeTexture(),
  alphaMode: 'mask',
  doubleSided: true,
  roughness: 0.8,
});

// The field is a square centred on the origin. castShadow is fixed at construction, since the view reads which passes
// a pipe draws in only once. Every shadow cascade draws the whole field again. The grass also takes the shadows of the
// meshes over it, as its material does.
const grass = new GrassPipe({
  material: bladeMaterial,
  size: FIELD_SIZE,
  density: DENSITY,
  bladeHeight: 0.5,
  bladeWidth: 0.08,
  wind: { direction: [1, 0, 0], strength: 0.3 },
  drawDistance: 30,
  castShadow: true,
});

// A pipe joins the view at construction. It draws in the view's passes after the meshes: the opaque pass and each
// cascade of the key light's shadow map, and never the transparent pass.
const view3d = new View3D({ autoResize: true, pipes: [grass] });
const stage = new ThemeStage(view3d, { theme });
const logo = await loading.load(() =>
  loadPixiLogo({ width: 3.4, castShadow: true }),
);

app.stage.addChild(view3d);
logo.root.position.set(0, 2, 0);
view3d.root.addChild(logo.root);

const wind = { angle: WIND_ANGLE, sway: true };

/** Points the wind at `wind.angle`; the pipe reads `direction` every frame, so no rebuild */
function aimWind() {
  const radians = (wind.angle * Math.PI) / 180;

  grass.wind.direction[0] = Math.cos(radians);
  grass.wind.direction[2] = Math.sin(radians);
}

aimWind();

view3d.camera.fov = 40;
view3d.camera.position.set(0, 3.4, 10);

const orbit = new OrbitCamera({
  view: view3d,
  target: { x: 0, y: 1.2, z: 0 },
  enableDamping: true,
  enablePan: false,
  minDistance: 4,
  maxDistance: 16,
  // Stays above the blades' tips, where the field reads as a field.
  maxPolarAngle: Math.PI * 0.46,
});

// A portrait screen is narrower than the logo, so the camera and the fog back off until it fits.
fitPortrait({ renderer: app.renderer, orbit, stage, minAspect: FIT_ASPECT });

const pane = new ThemePane({ title: 'Grass', stage });
const windFolder = pane.addFolder({ title: 'wind' });

// strength is how far the wind bends a tip, in metres per metre of blade; gusts roll across the field on top of it.
windFolder.addBinding(grass.wind, 'strength', { min: 0, max: 1, step: 0.05 });
windFolder
  .addBinding(wind, 'angle', { label: 'Direction', min: 0, max: 360, step: 5 })
  .on('change', aimWind);
windFolder.addBinding(wind, 'sway', { label: 'Sway' });
// Lower it to watch whole patches of the far field go: the cull keeps or drops a patch, never a blade.
pane.addBinding(grass, 'drawDistance', { min: 0, max: 30, step: 1 });
pane.addBinding(grass, 'bladeCount', {
  label: 'Blades',
  readonly: true,
  format: (count) => count.toFixed(0),
});

app.ticker.add((ticker) => {
  const dt = Math.min(ticker.deltaMS / 1000, 1 / 15);

  // The blades sway with grass.time, which only the app moves: they stand still while it stays put.
  if (wind.sway) grass.time += dt;
  stage.update(dt);
});

// The canvas joins with its first frame already drawn, then the loading screen dissolves onto it.
orbit.update();
app.render();
document.body.appendChild(app.canvas);
await loading.finish();
app.start();
