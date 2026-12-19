/**
 * Lighting a room with light baked in Blender, and no lights at all
 *
 * `room.glb` and `room-light.png` come from `examples/assets/lightmap-room/bake.py`, which builds the room in Blender
 * from the theme kit's clay shapes, unwraps every surface into one shared atlas on a second UV set, and bakes the sun
 * and sky with Cycles. The loader reads that unwrap from `TEXCOORD_1`; each material gets the bake as a `Material3D`
 * `lightMap` on the second UV set (`{ texture, uvSet: 1 }`), while the floor's checks tile on the first. The view has
 * no lights and no environment, so the sun patch from the window, the wall's shadow across the back wall, the soft
 * shadows and the pink bounce under the sphere are all the bake. The bake stores every light at half strength, since
 * full sun passes 1 and a PNG can't hold it, so at intensity `2 * Math.PI` the room shows as Cycles renders it.
 *
 * Controls: drag to orbit; the pane sets the light map's intensity and can hide the base colour to show the bake alone.
 * URL flags: `?theme=light|dark`, `?renderer=webgl|webgpu`.
 */

import { Material3D, Model3D, View3D } from '@pixi/3d';
import { OrbitCamera } from '@pixi/3d/extras';
import { Application, Assets, Texture } from 'pixi.js';

import { rendererPreference } from './getPreference';
import { fitPortrait } from './theme/fitPortrait';
import { LoadingScreen } from './theme/LoadingScreen';
import { THEMES, themeFromUrl } from './theme/palette';
import { ThemePane } from './theme/ThemePane';
import { ThemeStage } from './theme/ThemeStage';

const ROOM_URL = 'https://pixijs.com/assets/3d/lightmap-room/room.glb';
const LIGHT_URL = 'https://pixijs.com/assets/3d/lightmap-room/room-light.png';
/** The narrowest view, width over height, that shows the room whole from the landscape distance */
const FIT_ASPECT = 1.45;

const theme = themeFromUrl();
// Up before the renderer, so the page is never blank.
const loading = new LoadingScreen({ theme, label: 'Light map' });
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
// No lights, and no environment either: the stage's fill would add light of its own, so the bake is all that's left.
const stage = new ThemeStage(view3d, { theme, lights: false });

view3d.environment = null;
stage.floor.visible = false;
app.stage.addChild(view3d);

const [source, light] = await loading.load(() =>
  Promise.all([Assets.load(ROOM_URL), Assets.load(LIGHT_URL)]),
);

/** What the pane sets */
const settings = {
  /** The light map's intensity: the bake holds half the light, so `2 * Math.PI` shows the room as Cycles renders it */
  intensity: 2 * Math.PI,
  /** Whether the surfaces show their base colour, or white so the bake shows alone */
  baseColour: true,
};

// The bake stores linear light, which the light map reads as is, so the PNG needs no colour handling.
// Every material shares the one atlas: the second UV set puts each surface on its own patch of it.
const lit = [];
const room = new Model3D({
  source,
  materials: (material) => {
    // Only a Material3D takes a light map; anything else, such as an unlit FlatMaterial, keeps the source's.
    if (!(material instanceof Material3D)) return material;

    const copy = material.clone({
      lightMap: {
        texture: { texture: light, uvSet: 1 },
        intensity: settings.intensity,
      },
    });

    lit.push(copy);

    return copy;
  },
});

view3d.root.addChild(room);

// Each copy's base colour and texture, kept so the pane can put them back.
const baseColours = lit.map((material) => ({
  color: material.baseColor,
  texture: material.textures.baseColor,
}));

view3d.camera.fov = 40;
view3d.camera.position.set(0, 3.8, 8.8);

const orbit = new OrbitCamera({
  view: view3d,
  target: { x: 0, y: 0.7, z: 0 },
  enableDamping: true,
  enablePan: false,
  minDistance: 6,
  maxDistance: 13,
  // The room is open at the front and has no ceiling, so the camera stays in front of the walls and above the floor.
  maxPolarAngle: Math.PI / 2 - 0.1,
  minAzimuthAngle: -0.9,
  maxAzimuthAngle: 0.9,
});

// A portrait screen is narrower than the room, so the camera and the fog back off until it fits.
fitPortrait({ renderer: app.renderer, orbit, stage, minAspect: FIT_ASPECT });

const pane = new ThemePane({ title: 'Light map', stage });

pane
  .addBinding(settings, 'intensity', {
    label: 'Intensity',
    min: 0,
    max: 4 * Math.PI,
    step: 0.01,
  })
  .on('change', () => {
    for (const material of lit)
      material.lightMap.intensity = settings.intensity;
  });
pane
  .addBinding(settings, 'baseColour', { label: 'Base colour' })
  .on('change', () => {
    // White in place of the checks and the clay colours leaves only the bake's light on screen.
    lit.forEach((material, i) => {
      material.baseColor = settings.baseColour
        ? baseColours[i].color
        : 0xffffff;
      material.textures.baseColor = settings.baseColour
        ? baseColours[i].texture
        : Texture.WHITE;
    });
  });

app.ticker.add((ticker) => {
  stage.update(Math.min(ticker.deltaMS / 1000, 1 / 15));
});

// The canvas joins with its first frame already drawn, then the loading screen dissolves onto it.
orbit.update();
app.render();
document.body.appendChild(app.canvas);
await loading.finish();
app.start();
