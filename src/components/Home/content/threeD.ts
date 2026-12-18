import { categoryLabel, categoryOf, titleOf } from '@site/src/components/Examples/names';
import examples3d from '@site/src/data/generated/examples-3d.json';

import type { ClayShapeName } from '@site/src/components/ui/Clay';
import type { StageDemoProps, StageTab } from '../StageDemo';
import type { Tile } from '../TileGrid';

/** Copy and data for `/3d` (section 8.6). Code samples are checked against `@pixi/3d` 0.1.0-beta.3 and pixi.js 8.23 */

export const HERO = {
  lede: 'PixiJS 3D batches meshes into instanced draw calls and culls them for you, on WebGPU or WebGL2. Build a scene one mesh at a time and it stays fast.',
  install: 'npm install @pixi/3d',
};

export interface ParityCard {
  title: string;
  /** The class the card is about, shown as a tag */
  api: string;
  code: string;
  text: string;
}

const CARDS: ParityCard[] = [
  {
    title: 'Same stage',
    api: 'View3D',
    code: `
const view = new View3D({ autoResize: true });
app.stage.addChild(background, view, hud);`,
    text: 'A View3D is a container, so you can put it under sprites, over a background or behind a 2D filter.',
  },
  {
    title: 'Same loader',
    api: 'Model3D',
    code: `
const robot = new Model3D(
  await Assets.load<Scene3DSource>('robot.glb'),
);
view.root.addChild(robot);`,
    text: 'Assets loads glTF and GLB, including Draco and meshopt compression.',
  },
  {
    title: 'Same events',
    api: 'eventMode',
    code: `
mesh.eventMode = 'static';
mesh.cursor = 'pointer';
mesh.on('pointertap', () => spin(mesh));`,
    text: 'Ray-picked pointer events with the names, bubbling and cursors you use in 2D.',
  },
  {
    title: '2D on 3D',
    api: 'ContainerTexture',
    code: `
const face = new ContainerTexture({ container: ui });

cube.material = new Material3D({ baseColorTexture: face });
app.ticker.add(() => face.render(app.renderer));`,
    text: 'Render any 2D container onto a mesh every frame.',
  },
];

export const PARITY = { eyebrow: 'BUILT ON PIXIJS', title: 'The same easy-to-use API.', cards: CARDS };

/**
 * The tour's code: each tab is its scene in miniature, at most 20 lines of 50 characters, which is what the code
 * card shows without scrolling. `app` is the Application you already have; the first tab makes the `view` the
 * others add to.
 */
const CODE_MESHES = `
import { Assets } from 'pixi.js';
import {
  DirectionalLight, Model3D, View3D,
} from '@pixi/3d';

const view = new View3D({ autoResize: true });
app.stage.addChild(view);

// glTF loads through Assets, like a texture
const fox = new Model3D({
  source: await Assets.load('fox.glb'),
  scale: 0.01,
});
// and its animations play by name
fox.player?.play('Survey');

const sun = new DirectionalLight({
  castShadow: true,
});
view.root.addChild(fox, sun);
`;

const CODE_TEXTURE = `
import {
  ContainerTexture, CubeGeometry,
  Material3D, Mesh3D,
} from '@pixi/3d';

// screen is any 2D container: sprites, text, UI.
// It's drawn into a texture every frame
const face = new ContainerTexture({
  container: screen,
  renderer: app.renderer,
  autoUpdate: true,
});

// and worn by a cube
const geometry = new CubeGeometry();
const material = new Material3D({
  baseColorTexture: face,
});
const cube = new Mesh3D({ geometry, material });
view.root.addChild(cube);
`;

const CODE_BILLBOARDS = `
import { Assets } from 'pixi.js';
import { Sprite3D } from '@pixi/3d';
import { OrbitCamera } from '@pixi/3d/extras';

const texture = await Assets.load('bunny.png');

// textured quads that turn to face the camera
for (let i = 0; i < 60; i++) {
  const angle = (i / 60) * Math.PI * 2;
  const bunny = new Sprite3D({
    texture,
    billboardMode: 'spherical',
    height: 0.4,
  });

  bunny.x = Math.cos(angle) * 2.5;
  bunny.z = Math.sin(angle) * 2.5;
  view.root.addChild(bunny);
}
new OrbitCamera({ view, autoRotate: true });
`;

const CODE_PICKING = `
import {
  CubeGeometry, Material3D, Mesh3D,
} from '@pixi/3d';

const geometry = new CubeGeometry();
const material = new Material3D();

for (let i = 0; i < 15; i++) {
  const cube = new Mesh3D({ geometry, material });

  cube.x = (i % 5) * 1.5 - 3;
  cube.z = Math.floor(i / 5) * 1.5 - 1.5;
  // the events you use in 2D, picked with a ray
  cube.eventMode = 'static';
  cube.cursor = 'pointer';
  cube.on('pointerover', () => (cube.y = 0.4));
  cube.on('pointerout', () => (cube.y = 0));
  cube.on('pointertap', () => cube.rotation.y++);
  view.root.addChild(cube);
}
`;

const poster = (tab: string) => ({
  dark: `/images/home/stage/tour3d-${tab}-dark.webp`,
  light: `/images/home/stage/tour3d-${tab}-light.webp`,
});

const CHIP = 'pixi.js + @pixi/3d';

const TOUR_TABS: StageTab[] = [
  {
    id: 'meshes',
    label: 'Meshes',
    chip: CHIP,
    code: CODE_MESHES,
    ariaLabel: 'A low-poly fox loaded from glTF looks around between a pink torus and a blue sphere.',
    tag: 'MODEL3D · MESH3D · DIRECTIONALLIGHT',
    pkg: '3d',
    hint: { fine: 'Click the fox to change its animation.', coarse: 'Tap the fox to change its animation.' },
    poster: poster('meshes'),
    credit: {
      label: 'Fox model, CC BY 4.0',
      to: 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox',
    },
  },
  {
    id: 'billboards',
    label: 'Billboards',
    chip: CHIP,
    code: CODE_BILLBOARDS,
    ariaLabel:
      'Sixty bunny sprites stand in a ring around four monsters, and every one turns to face the camera as it circles.',
    tag: 'SPRITE3D · ORBITCAMERA',
    pkg: '3d',
    hint: { fine: 'Drag to orbit the ring.', coarse: 'Every sprite turns to face the camera.' },
    poster: poster('billboards'),
  },
  {
    id: 'picking',
    label: 'Picking',
    chip: CHIP,
    code: CODE_PICKING,
    ariaLabel: 'A grid of fifteen clay cubes; the one under the pointer rises and turns pink, and a tap spins it.',
    tag: 'EVENTMODE · POINTERTAP · CURSOR',
    pkg: '3d',
    hint: { fine: 'Hover a cube and click to spin it.', coarse: 'Tap a cube to spin it.' },
    poster: poster('picking'),
  },
  {
    id: 'texture',
    label: '2D on 3D',
    chip: CHIP,
    code: CODE_TEXTURE,
    ariaLabel: 'A cube turns in 3D with a live 2D scene of hopping bunnies and a monster on its faces.',
    tag: 'CONTAINERTEXTURE · MATERIAL3D',
    pkg: '3d',
    hint: { fine: 'Click the cube.', coarse: 'Tap the cube.' },
    poster: poster('texture'),
  },
];

export const TOUR: StageDemoProps = {
  eyebrow: 'TAKE THE TOUR',
  title: 'See it running.',
  lede: 'Each tab runs live beside the code that draws it.',
  tabs: TOUR_TABS,
  defaultTab: 'meshes',
  scene: () => import(/* webpackChunkName: "home-tour-3d" */ '../StageDemo/scenes/tour3d'),
  links: [
    { label: 'Browse the 3D examples', to: '/3d/examples' },
    { label: 'Read the 3D guide', to: '/3d/guides/getting-started/intro' },
  ],
};

/** The wide tiles' stills are drawn by `scripts/render-home-3d.mjs` */
const TILES: Tile[] = [
  {
    title: 'glTF 2.0',
    text: 'Skins, morph targets and animations, KHR materials and lights, Draco and meshopt compression. Load with `Assets` and play animations with `model.player`.',
    still: 'gltf',
    credit: 'ToyCar by Guido Odendahl and Eric Chadwick, CC0',
  },
  {
    title: 'Batching & culling',
    text: 'Meshes that share a geometry and a material draw together in instanced calls, and culling is on by default. `BatchedMesh3D` draws 100,000 copies in a few dozen calls.',
    icon: 'layers',
  },
  {
    title: 'Lights & shadows',
    text: 'Directional, point, spot and ambient lights, up to 32 per view, with soft PCF shadows and cascades.',
    icon: 'sun',
  },
  {
    title: 'Post-processing',
    text: 'Bloom, SSAO, FXAA, tilt-shift and outlines, from `@pixi/3d/extras`.',
    icon: 'blend',
  },
  {
    title: 'PBR materials',
    text: 'Metallic-roughness with clearcoat, sheen, iridescence, transmission, specular and anisotropy, lit by environment maps or a hemisphere.',
    still: 'pbr',
  },
  {
    title: 'Particles',
    text: 'Fire, smoke, sparks and flipbooks from one options object, with `ParticleSystem3D`.',
    icon: 'sparkles',
  },
  {
    title: 'Cameras',
    text: '`OrbitCamera` and `FPSCamera`, ready to drop in.',
    icon: 'eye',
  },
  {
    title: 'Stylised',
    text: 'Toon, Phong and flat materials for when PBR is too real.',
    icon: 'wand-sparkles',
  },
  {
    title: 'Lean',
    text: 'Import `@pixi/3d` and it downloads only the backend your renderer picks.',
    icon: 'package',
  },
];

export const BENTO = { eyebrow: 'FEATURES', title: 'A full 3D engine.', tiles: TILES };

export interface GalleryItem {
  name: string;
  category: string;
  title: string;
  /** One line for the card; the examples' own descriptions run to three */
  blurb: string;
  /** Stands in for the preview until it's captured */
  shape: ClayShapeName;
}

const GALLERY_PICKS: [name: string, shape: ClayShapeName, blurb: string][] = [
  ['instancing_batched-mesh', 'cube-violet', 'Up to 100,000 clay shapes in a few dozen draw calls.'],
  ['post_tilt-shift', 'pyramid-pink', 'A clay town that reads as a miniature, sharp in one band of depth.'],
  ['materials_toon', 'torus-cyan', 'Banded shading, a rim light and ink outlines.'],
  ['game_racing', 'capsule-rose', 'A racing game with skid marks, smoke and a 2D lap timer over the track.'],
  ['particles_flipbook', 'sphere-pink', 'Flipbook fire and smoke from three particle systems.'],
  ['2d3d_container-texture', 'cube-pink', 'A live 2D scene on the screen of a swivelling clay monitor.'],
];

/** The six gallery examples that exist in `examples-3d.json`; empty in stub mode, which hides the section */
export const GALLERY = {
  eyebrow: 'BUILT WITH PIXIJS 3D',
  title: 'See it move.',
  items: GALLERY_PICKS.flatMap(([name, shape, blurb]): GalleryItem[] => {
    const example = examples3d.find((item) => item.name === name);

    if (!example) return [];

    return [{ name, category: categoryLabel(categoryOf(example)), title: titleOf(example), blurb, shape }];
  }),
};

export const CLOSING = {
  title: 'Your first 3D scene is a minute away.',
  lede: 'Install it, add a View3D to the stage and load a model.',
};
