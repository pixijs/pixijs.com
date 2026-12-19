/** The props: the ground images read back into one buffer, layer after layer, for the array texture to upload */

/**
 * Every image's RGBA bytes, one after another, the layout a 2D array texture uploads with layer 0 first
 *
 * The images must share one size. A canvas reads them, so the bytes are the colours the files store, sRGB and opaque.
 */
export function readLayerPixels(images) {
  const { width, height } = images[0];
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });

  if (!context)
    throw new Error('A 2D canvas is needed to read the ground layers');
  canvas.width = width;
  canvas.height = height;

  const layerBytes = width * height * 4;
  const pixels = new Uint8Array(layerBytes * images.length);

  images.forEach((image, layer) => {
    context.drawImage(image.source.resource, 0, 0, width, height);
    pixels.set(
      context.getImageData(0, 0, width, height).data,
      layer * layerBytes,
    );
  });

  return pixels;
}
