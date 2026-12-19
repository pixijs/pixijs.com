/**
 * A terrain painted from a 2D array texture: four ground layers in one texture slot, picked per pixel
 *
 * A heightmap raises a flat plane in the vertex stage, and a bit that declares its slot as
 * `{ name: 'layers', type: 'texture_2d_array<f32>' }` paints it. Grass, dirt, rock and snow sit in one texture with
 * one sampler. Each pixel's height and slope give a layer number, and the bit reads the two layers either side of it
 * with `sampleLayers(uv, layer)` and blends them.
 *
 * Controls: drag to orbit; the pane sets the peaks' height, the snow line and the slope where the ground turns to
 * rock. URL flags: `?theme=light|dark`, `?renderer=webgl|webgpu`.
 */

import { Material3D, Mesh3D, PlaneGeometry, View3D } from '@pixi/3d';

import { OrbitCamera } from '@pixi/3d/extras';
import { Application, Assets, BufferImageSource, Texture } from 'pixi.js';

import { rendererPreference } from './getPreference';
import { fitPortrait } from './theme/fitPortrait';
import { LoadingScreen } from './theme/LoadingScreen';
import { THEMES, themeFromUrl } from './theme/palette';
import { ThemePane } from './theme/ThemePane';
import { ThemeStage } from './theme/ThemeStage';
import { readLayerPixels } from './scene';
import { heightBit, layersBit, TERRAIN_SIZE } from './terrainBits';

const TITLE = 'Terrain layers';
const HEIGHT_URL = 'https://pixijs.com/assets/3d/terrain/height.png';
/** Low ground to high, the order `layersBit` numbers them in */
const LAYER_URLS = ['grass', 'dirt', 'rock', 'snow'].map(
  (name) => `https://pixijs.com/assets/3d/terrain/${name}.jpg`,
);
/** Quads along each side of the plane, about one for every heightmap texel and a half */
const SEGMENTS = 160;
/** Tall enough for the ridge to reach above the snow line and its sides to turn to rock */
const START_HEIGHT = 2.2;
/** Low enough that snow caps the ridges' gentler tops */
const START_SNOW_LINE = 0.5;
/** Rock on faces steeper than 60 degrees, where a normal's up component falls below 0.5 */
const START_ROCK_SLOPE = 0.5;
/** The narrowest view, width over height, that shows the terrain whole from the landscape distance */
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

const view3d = new View3D({ autoResize: true });
const stage = new ThemeStage(view3d, { theme });

app.stage.addChild(view3d);

const [height, ...layerImages] = await loading.load(() =>
  Promise.all([HEIGHT_URL, ...LAYER_URLS].map((url) => Assets.load(url))),
);

// One texture holding all four layers: `arrayLayerCount` makes the source a 2D array, and its bytes hold each layer
// in turn. A slot declared as an array takes only an array, so the four images can't simply be assigned one by one.
const layers = new Texture({
  source: new BufferImageSource({
    resource: readLayerPixels(layerImages),
    // Canvas bytes run red, green, blue, alpha; a `Uint8Array` would be read as blue first without it.
    format: 'rgba8unorm',
    width: layerImages[0].width,
    height: layerImages[0].height,
    arrayLayerCount: layerImages.length,
    // Each layer gets its own mips, so the ground far off doesn't shimmer.
    autoGenerateMipmaps: true,
    // `layersBit` tiles the layers across the terrain.
    addressMode: 'repeat',
    // The ground is seen at a low angle, where plain mipmapping blurs it.
    maxAnisotropy: 8,
  }),
});

// Both bits join the lit material's shader. Their `textures` declare the `height` and `layers` slots, which the
// `textures` option fills.
const material = new Material3D({
  roughness: 0.9,
  extraBits: [heightBit, layersBit],
  textures: { height, layers },
});
// `Material3DData` lists the material's own fields; the bits add theirs to the same struct, hence the cast.
const data = material.data;

data.terrainHeight = START_HEIGHT;
data.snowLine = START_SNOW_LINE;
data.rockSlope = START_ROCK_SLOPE;

// The plane lies in its XY plane, so it's turned to face up. The heightmap's edges are black, so it sits a hair
// above the floor, where the two would otherwise fight over the same depth.
const terrain = new Mesh3D({
  geometry: new PlaneGeometry({
    width: TERRAIN_SIZE,
    height: TERRAIN_SIZE,
    widthSegments: SEGMENTS,
    heightSegments: SEGMENTS,
  }),
  material,
  position: { x: 0, y: 0.02, z: 0 },
  rotation: { x: -Math.PI / 2, y: 0, z: 0 },
});

view3d.root.addChild(terrain);

view3d.camera.fov = 40;
view3d.camera.position.set(0, 7, 9.6);

const orbit = new OrbitCamera({
  view: view3d,
  target: { x: 0, y: 0.6, z: 0 },
  enableDamping: true,
  enablePan: false,
  minDistance: 7,
  maxDistance: 20,
  // Stays above the floor.
  maxPolarAngle: Math.PI * 0.45,
});

// A portrait screen is narrower than the terrain, so the camera and the fog back off until it fits.
fitPortrait({ renderer: app.renderer, orbit, stage, minAspect: FIT_ASPECT });

// Each row binds `material.data` itself: the slider writes the field the shader reads.
const pane = new ThemePane({ title: TITLE, stage });

pane.addBinding(data, 'terrainHeight', { min: 0.5, max: 3, step: 0.05 });
pane.addBinding(data, 'snowLine', { min: 0.3, max: 1, step: 0.01 });
pane.addBinding(data, 'rockSlope', { min: 0.05, max: 0.8, step: 0.01 });

app.ticker.add((ticker) => {
  stage.update(Math.min(ticker.deltaMS / 1000, 1 / 15));
});

// The canvas joins with its first frame already drawn, then the loading screen dissolves onto it.
orbit.update();
app.render();
document.body.appendChild(app.canvas);
await loading.finish();
app.start();
