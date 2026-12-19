/** The terrain's two shader bits: the height bit raises the plane, and the layers bit paints it from the array */

/** The terrain's side in world units, which the plane's width and height match */
export const TERRAIN_SIZE = 8;

/** UV distance to the height samples the slope is taken from: 2 texels of the 256 wide heightmap, so 8-bit steps don't band the light */
const NORMAL_STEP = 2 / 256;
/** World distance between the two samples on each axis */
const NORMAL_RUN = 2 * NORMAL_STEP * TERRAIN_SIZE;
/**
 * How many times each ground layer repeats across the terrain. At 6, a 256 px tile is at most about 150 px wide in the
 * 1280 × 720 opening view, so the ground stays sharp.
 */
const LAYER_REPEAT = 6;
/**
 * The height, 0 to 1 of the heightmap, where grass starts giving way through dirt to rock. Nearly three quarters of the
 * heightmap lies below it, so most of the ground stays grass.
 */
const HEIGHT_ALL_GRASS = 0.3;
/** The height where rock has replaced grass and dirt. Only the peaks, the top 5% of the heightmap, rise past it. */
const HEIGHT_ALL_ROCK = 0.55;
/**
 * Half the width of the snow line and the rock slope's edges, so a layer fades into the next. At the opening values a
 * fade spans about 0.18 world units of height or 5 degrees of slope.
 */
const LAYER_EDGE = 0.04;

/** The `material` fields the bits declare, which `material.data` holds once the bits are in `extraBits` */

/** A number as a float literal, `6` as `6.0`, since GLSL won't mix an int with a float; `String` keeps every digit */
const floatLiteral = (value) =>
  Number.isInteger(value) ? value.toFixed(1) : String(value);
const STEP = floatLiteral(NORMAL_STEP);
const RUN = floatLiteral(NORMAL_RUN);
const REPEAT = floatLiteral(LAYER_REPEAT);
const ALL_GRASS = floatLiteral(HEIGHT_ALL_GRASS);
const ALL_ROCK = floatLiteral(HEIGHT_ALL_ROCK);
const EDGE = floatLiteral(LAYER_EDGE);

/**
 * Raises each vertex of the flat plane by the heightmap, and turns its normal to the slope there
 *
 * `sampleHeight` works only in the fragment stage, so a vertex reads the heightmap with `sampleHeightDirect`, at mip 0.
 * The plane lies in its own XY plane, so the height goes on `position.z`, and the normal comes from the height's change
 * along u and v. Its `level: 'shape'` keeps it in the shadow pass, so the hills cast the shadow of their raised shape.
 * It hands the height to the layers bit through `vTerrainHeight`.
 */
export const heightBit = {
  name: 'terrainHeight',
  level: 'shape',
  textures: ['height'],
  interStage: { vTerrainHeight: 'f32' },
  bindings: { material: { terrainHeight: 'f32' } },
  gpu: {
    vertex: {
      beforeTransform: /* wgsl */ `
let terrainHere = sampleHeightDirect(uv).r;
let terrainAlongU = sampleHeightDirect(uv + vec2<f32>(${STEP}, 0.0)).r - sampleHeightDirect(uv - vec2<f32>(${STEP}, 0.0)).r;
let terrainAlongV = sampleHeightDirect(uv + vec2<f32>(0.0, ${STEP})).r - sampleHeightDirect(uv - vec2<f32>(0.0, ${STEP})).r;
let terrainRise = material.terrainHeight / ${RUN};
position.z += terrainHere * material.terrainHeight;
normal = normalize(vec3<f32>(-terrainAlongU * terrainRise, -terrainAlongV * terrainRise, 1.0));
output.vTerrainHeight = terrainHere;
`,
    },
  },
  gl: {
    vertex: {
      beforeTransform: /* glsl */ `
float terrainHere = sampleHeightDirect(uv).r;
float terrainAlongU = sampleHeightDirect(uv + vec2(${STEP}, 0.0)).r - sampleHeightDirect(uv - vec2(${STEP}, 0.0)).r;
float terrainAlongV = sampleHeightDirect(uv + vec2(0.0, ${STEP})).r - sampleHeightDirect(uv - vec2(0.0, ${STEP})).r;
float terrainRise = material.terrainHeight / ${RUN};
position.z += terrainHere * material.terrainHeight;
normal = normalize(vec3(-terrainAlongU * terrainRise, -terrainAlongV * terrainRise, 1.0));
vTerrainHeight = terrainHere;
`,
    },
  },
};

/**
 * Paints each pixel from the `layers` array: grass, dirt, rock and snow, in that order
 *
 * Declaring the slot as a `texture_2d_array<f32>` gives `sampleLayers(uv, layer)` its layer argument. The bit turns
 * height and slope into a layer number between 0 and 3. Height alone gives grass, then dirt, then rock, and snow
 * replaces all three above `snowLine`. Slopes steeper than `rockSlope` are rock at any height, even above `snowLine`.
 * With `snowLine` below `HEIGHT_ALL_ROCK`, the number passes through the layers between as snow fades in, so a thin rim
 * of dirt or rock shows at the snow's edge. The bit reads the two layers either side of the number and blends them, so
 * every pixel costs two samples from one texture, however many layers the array holds.
 */
export const layersBit = {
  name: 'terrainLayers',
  textures: [{ name: 'layers', type: 'texture_2d_array<f32>' }],
  bindings: { material: { snowLine: 'f32', rockSlope: 'f32' } },
  gpu: {
    fragment: {
      material: /* wgsl */ `
let terrainSteep = smoothstep(material.rockSlope - ${EDGE}, material.rockSlope + ${EDGE}, 1.0 - normal.y);
let terrainSnow = smoothstep(material.snowLine - ${EDGE}, material.snowLine + ${EDGE}, input.vTerrainHeight);
let terrainByHeight = mix(2.0 * smoothstep(${ALL_GRASS}, ${ALL_ROCK}, input.vTerrainHeight), 3.0, terrainSnow);
let terrainLayer = mix(terrainByHeight, 2.0, terrainSteep);
let terrainBelow = i32(floor(terrainLayer));
let terrainUV = layersUV * ${REPEAT};
let terrainColor = mix(
  sampleLayers(terrainUV, terrainBelow),
  sampleLayers(terrainUV, min(terrainBelow + 1, 3)),
  fract(terrainLayer)
);
albedo *= decodeColor(terrainColor.rgb);
`,
    },
  },
  gl: {
    fragment: {
      material: /* glsl */ `
float terrainSteep = smoothstep(material.rockSlope - ${EDGE}, material.rockSlope + ${EDGE}, 1.0 - normal.y);
float terrainSnow = smoothstep(material.snowLine - ${EDGE}, material.snowLine + ${EDGE}, vTerrainHeight);
float terrainByHeight = mix(2.0 * smoothstep(${ALL_GRASS}, ${ALL_ROCK}, vTerrainHeight), 3.0, terrainSnow);
float terrainLayer = mix(terrainByHeight, 2.0, terrainSteep);
int terrainBelow = int(floor(terrainLayer));
vec2 terrainUV = layersUV * ${REPEAT};
vec4 terrainColor = mix(
  sampleLayers(terrainUV, terrainBelow),
  sampleLayers(terrainUV, min(terrainBelow + 1, 3)),
  fract(terrainLayer)
);
albedo *= decodeColor(terrainColor.rgb);
`,
    },
  },
};
