import { extensions, loadASTC, detectCompressed, resolveCompressedTextureUrl } from 'pixi.js';

extensions.add(loadASTC, detectCompressed, resolveCompressedTextureUrl);
