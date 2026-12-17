/** What a package in the Ecosystem section does for a game or app */
export interface EcosystemEntry {
  text: string;
  install: string;
  /** Features the package across the grid's corner with a still drawn for it, as `Still` names one */
  still?: string;
}

/**
 * Keyed by the package's token in `src/data/packages.ts`. The cards follow this order: the one with a still, then the
 * order a project is made in.
 */
export const ECOSYSTEM: Record<string, EcosystemEntry> = {
  filters: {
    text: 'Give hits, power-ups and whole screens an effect with nearly 40 ready-made filters: glow, shockwave, glitch, CRT and more.',
    install: 'npm i pixi-filters',
    still: 'pixi-filters',
  },
  cli: { text: 'Start your project from a template, with a bundler set up.', install: 'npm create pixi.js@latest' },
  assetpack: {
    text: 'Pack your art into spritesheets, compress textures and write manifests at build time.',
    install: 'npm i -D @assetpack/core',
  },
  spine: {
    text: 'Animate your characters with the official Spine runtime.',
    install: 'npm i @esotericsoftware/spine-pixi-v8',
  },
  layout: { text: 'Arrange your menus and HUD with flexbox.', install: 'npm i @pixi/layout' },
  ui: { text: 'Buttons, sliders, lists and scroll boxes for in-game UI.', install: 'npm i @pixi/ui' },
  sound: { text: 'Play music and sound effects, with sound sprites and audio filters.', install: 'npm i @pixi/sound' },
  react: { text: 'Write your scenes as React components.', install: 'npm i @pixi/react' },
  devtools: {
    text: 'Inspect your scene graph and textures from Chrome DevTools.',
    install: 'npm i -D @pixi/devtools',
  },
};
