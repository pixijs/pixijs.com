# Geometry

A [`Geometry3D`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html) holds the points a shape is built from, called vertices, and the triangles that join them. Each vertex has a position. Most also have a normal and UVs. A normal is the direction the surface faces at that vertex, and lighting needs it. UVs say which part of a texture lands there. A [`Mesh3D`](https://3d.pixijs.download/v0.2.1/docs/scene.Mesh3D.html) draws a geometry with a material, as [Meshes](https://pixijs.com/3d/guides/components/scene-objects/meshes.md) covers.

## Built-in shapes

Nine classes build common shapes, normals and UVs included. Sizes are in scene units, not pixels, and +Y points up. [Scene graph and transforms](https://pixijs.com/3d/guides/concepts/scene-graph.md#axes-units-and-facing) explains why to treat a unit as a metre.

| Geometry                    | Shape                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| [`PlaneGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.PlaneGeometry.html)       | A flat rectangle standing in the XY plane, facing +Z                                          |
| [`CubeGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.CubeGeometry.html)        | A box                                                                                         |
| [`SphereGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.SphereGeometry.html)      | A sphere built from rings, with its poles on the Y axis                                       |
| [`IcosahedronGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.IcosahedronGeometry.html) | A 20-sided solid                                                                              |
| [`CylinderGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.CylinderGeometry.html)    | A cylinder along Y; different `radiusTop` and `radiusBottom` make a cone with its tip cut off |
| [`ConeGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.ConeGeometry.html)        | A cone along Y, tip up                                                                        |
| [`CapsuleGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.CapsuleGeometry.html)     | A cylinder with rounded ends, along Y                                                         |
| [`TorusGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.TorusGeometry.html)       | A ring lying flat in the XZ plane                                                             |
| [`TorusKnotGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.TorusKnotGeometry.html)   | A tube wound into a knot around the Y axis                                                    |

A shape is built around its origin, not from its top-left corner as a 2D `Sprite` is by default. So a mesh at y = 0 sinks halfway into a floor at y = 0. Raise it by half its height to stand it on the floor. A capsule's [`height`](https://3d.pixijs.download/v0.2.1/docs/geometry.CapsuleGeometryOptions.html#height) is its full length, rounded ends included:

```ts
import { CapsuleGeometry, Material3D, Mesh3D } from '@pixi/3d';

const pill = new Mesh3D({
  geometry: new CapsuleGeometry({ radius: 0.3, height: 1.2 }),
  material: new Material3D({ baseColor: 0x6bc4b8 }),
});

pill.position.y = 0.6; // half its height, so it stands on the floor
view3d.root.addChild(pill);
```

A plane stands upright like a wall. [Scene graph and transforms](https://pixijs.com/3d/guides/concepts/scene-graph.md#axes-units-and-facing) shows how to lay one flat as a floor. Every shape but the icosahedron takes segment counts, the number of slices it's cut into. More segments make a curved shape smoother and cost more vertices. The icosahedron's [`detail`](https://3d.pixijs.download/v0.2.1/docs/geometry.IcosahedronGeometryOptions.html#detail) splits each of its triangles instead. [Built-in shapes](https://pixijs.com/3d/examples?example=geometry_shapes) builds each shape and counts its vertices and triangles as you change its options.

## Textures on the built-in shapes

UVs place a texture on a shape. The `u` coordinate runs across the image from left to right, and `v` runs down it from 0 at the image's top row. The shapes lay them out like this:

- [`PlaneGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.PlaneGeometry.html) and [`CubeGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.CubeGeometry.html) put `v = 0` at the bottom edge of the plane and of the cube's sides, so an image shows upside down. For the plane, set [`flipV`](https://3d.pixijs.download/v0.2.1/docs/geometry.PlaneGeometryOptions.html#flipv) when you build it. The cube has no such option, so flip `v` with its material's [`uvTransform`](https://3d.pixijs.download/v0.2.1/docs/materials.BaseMaterial3D.html#uvtransform), as the code below does.
- [`SphereGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.SphereGeometry.html), [`CylinderGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.CylinderGeometry.html), [`ConeGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.ConeGeometry.html) and [`CapsuleGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.CapsuleGeometry.html) put `v = 0` at the top, so an image stands upright. Today, though, it runs around them mirrored, right to left. A `uvTransform` of `new Matrix(-1, 0, 0, 1, 1, 0)` flips it back.
- [`IcosahedronGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.IcosahedronGeometry.html) squeezes the whole image into a thin strip along the seam where its `u` wraps around. Use a `SphereGeometry` for a textured ball.
- [`TorusGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.TorusGeometry.html) and [`TorusKnotGeometry`](https://3d.pixijs.download/v0.2.1/docs/geometry.TorusKnotGeometry.html) run `u` along the ring or the knot, and `v` around the tube.

```ts
import { Material3D } from '@pixi/3d';
import { Matrix } from 'pixi.js';

const crate = new Material3D({ baseColorTexture: logo, uvTransform: new Matrix(1, 0, 0, -1, 0, 1) }); // v becomes 1 - v
```

A `uvTransform` also repeats a texture across a surface, as a `TilingSprite` does in 2D, once the texture source's `addressMode` is `'repeat'`. [Tiling and moving textures](https://pixijs.com/3d/guides/components/materials/pbr.md#tiling-and-moving-textures) covers this. Setting a `uvTransform` replaces the mapping that a [sprite-sheet frame](https://pixijs.com/3d/guides/components/materials/pbr.md#sprite-sheet-frames) gives the material. So if the texture is a sprite-sheet frame, the flip above shows the whole sheet.

A [`ContainerTexture`](https://3d.pixijs.download/v0.2.1/docs/rendering.ContainerTexture.html), a texture that shows a 2D container, comes out the other way up from an image. It's upright on a cube and on a plane without `flipV`, and upside down on the sphere, cylinder, cone and capsule. [Rendering 2D into 3D](https://pixijs.com/3d/guides/components/container-texture.md) shows how to make one.

## Custom geometry

Pass arrays to [`Geometry3D`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html). [`positions`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#positions) takes three numbers per vertex, and [`indices`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#indices) takes three vertex numbers per triangle:

```ts
import { Geometry3D, Material3D, Mesh3D } from '@pixi/3d';

// A 1 by 1 floor tile: four corners, two triangles
const tile = new Geometry3D({
  positions: new Float32Array([-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5]),
  normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), // every corner faces up
  uvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), // the image's top row on the far edge
  indices: new Uint16Array([0, 1, 2, 0, 2, 3]), // counter-clockwise, seen from above
});

view3d.root.addChild(new Mesh3D({ geometry: tile, material: new Material3D({ baseColorTexture: texture }) }));
```

- **Winding.** Winding is the order of a triangle's corners. List them counter-clockwise as seen from the side that should show. Unlike a 2D mesh, a material draws only that side unless it's [`double-sided`](https://3d.pixijs.download/v0.2.1/docs/materials.BaseMaterial3DOptions.html#doublesided), so a triangle wound the other way is invisible.
- **Normals.** Without [`normals`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#normals), every vertex shades as if it faced the mesh's +Z. Faces that share a vertex share its one normal, so they shade smoothly across their edge. For a hard edge, give each face its own copy of the edge's vertices, as `CubeGeometry` does. To shade each triangle as one flat face, turn on the material's [`flatShading`](https://3d.pixijs.download/v0.2.1/docs/materials.BaseMaterial3DOptions.html#flatshading) instead. It needs no extra vertices.
- **Indices.** Without them, every three vertices in order make a triangle. A `Uint16Array` holds vertex numbers up to 65,535, so pass a `Uint32Array` for a bigger mesh.

### Lines

With [`topology`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#topology) set to `'line-list'`, each pair of vertices, or of indices, makes one line:

```ts
import { FlatMaterial, Geometry3D, Mesh3D } from '@pixi/3d';

const outline = new Geometry3D({
  positions: new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]),
  indices: new Uint16Array([0, 1, 1, 2, 2, 3, 3, 0]), // the square's four sides
  topology: 'line-list',
});

view3d.root.addChild(new Mesh3D({ geometry: outline, material: new FlatMaterial() }));
```

Lines are one pixel wide on both WebGL and WebGPU. For a wider line, use a [ribbon](#ribbons).

### Ribbons

A [`RibbonGeometry`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometry.html), from `@pixi/3d/extras`, draws a line of points as a strip that turns to face the camera. By default its [`width`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometryOptions.html#width) is in the units of its points and scales with the mesh. Set [`widthUnits`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometryOptions.html#widthunits) to `'pixels'` for a width in pixels on screen. Use it for paths, trails, cables, hair and fibres. Any material draws it, and a lit one shades it as a round cord:

```ts
import { Material3D, Mesh3D } from '@pixi/3d';
import { RibbonGeometry } from '@pixi/3d/extras';

const points: number[] = [];
for (let i = 0; i <= 64; i++) points.push(Math.cos(i * 0.3), i * 0.05, Math.sin(i * 0.3));

const ribbon = new RibbonGeometry({ points, width: 0.08 });
const spring = new Mesh3D({ geometry: ribbon, material: new Material3D({ baseColor: 0xe72264 }), parent: view3d.root });
```

The CPU builds the strip once: two vertices at each point, holding the line's direction there and the width. A shader bit in the ribbon's [`extraBits`](#moving-vertices-in-the-shader) pushes them apart across the line, square to the direction to the camera, each time the ribbon draws, so the strip never shows its edge. The shadow pass runs the same step facing the light, so a ribbon casts a shadow its own width. A pixel width means nothing to a light, whose shadow map has pixels of its own, so turn [`castShadow`](https://3d.pixijs.download/v0.2.1/docs/scene.Mesh3D.html#castshadow) off on a pixel ribbon.

- **Many lines.** [`pointsPerLine`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometryOptions.html#pointsperline) splits the points into lines, so thousands of strands draw as one mesh.
- **Per point.** `width` takes one number per point to taper the line. [`colors`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometryOptions.html#colors) takes an RGBA colour per point, and [`pointAttributes`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometryOptions.html#pointattributes) any data of your own, which a shader bit reads as a vertex attribute, as [Vertex colours and custom attributes](https://pixijs.com/3d/examples?example=geometry_vertex-data) shows. Each point's values go to both of its vertices.
- **In a shader bit.** The ribbon's UVs hold the distance along the line in `x` and run from 0 on one edge to 1 on the other in `y`. A bit's [fragment code](https://pixijs.com/3d/guides/components/materials/custom.md#adding-your-own-shader-code) can read them to draw dashes or a soft edge. The attribute `aRibbon` holds the line's direction in `xyz`, in local space and not normalised, and the width in `w`, negative on the first edge.
- **Moving points.** On a ribbon built with [`dynamic`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometryOptions.html#dynamic) set to `true`, [`setPoints`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometry.html#setpoints) moves every point and keeps the widths and colours, as often as every frame for a trail. A ribbon built without it copies its points on its first frame, so build a new one for a new shape.
- **Corners.** The width runs square to the line's average direction at each point, so a sharp turn draws narrower. Add points either side of a corner to keep it full.

[Ribbons](https://pixijs.com/3d/examples?example=geometry_ribbons) draws a ribbon of each `widthUnits` side by side: the `'world'` one thins with distance and the `'pixels'` one keeps its width on screen.

### Vertex colours

[`colors`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#colors) gives each vertex an RGBA colour. Once a material's [`vertexColors`](https://3d.pixijs.download/v0.2.1/docs/materials.BaseMaterial3D.html#vertexcolors) is on, it multiplies its base colour by them. The material reads them in linear light, the scale its lighting maths uses, not as sRGB display colours like a hex `baseColor`. So convert a colour you picked with [`srgbToLinear`](https://3d.pixijs.download/v0.2.1/docs/materials.srgbToLinear.html) first, or it comes out too light. This snippet colours a terrain by its height, with snow above y = 2 and grass below. It expects a terrain built with +Y up:

```ts
import { Geometry3D, Material3D, srgbToLinear } from '@pixi/3d';
import { Color } from 'pixi.js';

const [grass, snow] = [0x6a994e, 0xf1f5f9].map((hex) => {
  const color = new Color(hex);

  return [srgbToLinear(color.red), srgbToLinear(color.green), srgbToLinear(color.blue), 1];
});
const colors = new Float32Array(vertexCount * 4);

for (let i = 0; i < vertexCount; i++) colors.set(positions[i * 3 + 1] > 2 ? snow : grass, i * 4);

const geometry = new Geometry3D({ positions, normals, indices, colors });
const material = new Material3D({ vertexColors: true });
```

## Reading vertices back

[`geometry.normals`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html#normals) and the other getters return the data as it's stored. By default, PixiJS 3D stores normals as 16-bit integers, not the floats you passed in. A model compressed with mesh quantization, which stores vertex data as small integers, can keep its positions and UVs that way too. [`getAttributeData`](https://3d.pixijs.download/v0.2.1/docs/geometry.getAttributeData.html) reads any of them back as floats:

```ts
import { getAttributeData } from '@pixi/3d';

const normals = getAttributeData(geometry, 'aNormal', 3); // three floats per vertex
```

## Changing a geometry

PixiJS 3D draws a geometry from a copy of its vertices, kept in a buffer it shares with other geometries. It makes the copy the first frame a view renders with a mesh that uses the geometry, even if that mesh is hidden or off-screen. After that, editing the geometry's arrays changes nothing on screen. Updating its buffer, as you would for a 2D mesh, doesn't help either. Only a dynamic geometry, covered below, draws from its own buffers.

For a different shape, build a new geometry, assign it to [`mesh.geometry`](https://3d.pixijs.download/v0.2.1/docs/scene.Mesh3D.html#geometry), and [`destroy`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html#destroy) the old one once no mesh uses it. Otherwise the old one keeps its space in the shared buffer. The renderer's garbage collector never frees that space, as [Resources and cleanup](https://pixijs.com/3d/guides/concepts/resources.md#the-renderers-garbage-collector) explains.

### Unloading geometry

For an occasional edit, such as raising the ground in a terrain editor, edit the arrays and then call [`unload`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html#unload). The next frame a view renders with a [`Mesh3D`](https://3d.pixijs.download/v0.2.1/docs/scene.Mesh3D.html) that uses the geometry, PixiJS 3D copies all of it in again. If a [`BatchedMesh3D`](https://3d.pixijs.download/v0.2.1/docs/scene.BatchedMesh3D.html) slot draws the geometry, also call [`invalidate`](https://3d.pixijs.download/v0.2.1/docs/scene.BatchedMesh3D.html#invalidate) for that slot.

```ts
const positions = ground.geometry.positions; // a Float32Array, three numbers per vertex

positions[vertex * 3 + 2] += 0.25; // raise one vertex; a PlaneGeometry laid flat as a floor points its own z up
ground.geometry.unload();
```

Plan for two things when you build a geometry you'll edit this way:

- **Bounds.** Culling and picking keep testing the bounds the geometry was built with, so a mesh can vanish, or stop picking, while its edited shape is still on screen. Pass a [`bounds3D`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#bounds3d) box, in the geometry's own axes, big enough for every shape you'll edit it into.
- **Normals.** Moving a vertex changes the slope around it, so you need to rewrite the normals there too. Build the geometry with [`quantizeNormals`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#quantizenormals) set to `false`, so `geometry.normals` stays an editable `Float32Array` with three numbers per vertex.

### Dynamic geometry

For a shape that changes every frame, such as a trail or a rope, build the geometry with [`dynamic`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#dynamic) set to `true`. A dynamic geometry draws from its own buffers, so updating one uploads what you wrote. PixiJS 3D never culls it, since its vertices can go anywhere.

```ts
import { FlatMaterial, Geometry3D, Mesh3D } from '@pixi/3d';

const strip = new Geometry3D({ positions: new Float32Array(32 * 3 * 3), dynamic: true });

// The camera sees a strip from both sides, and it has no normals to light it, so draw it unlit and double-sided
const trail = new Mesh3D({ geometry: strip, material: new FlatMaterial({ doubleSided: true }), castShadow: false });

view3d.root.addChild(trail);

app.ticker.add(() => {
  writeStrip(strip.positions); // your code: the x, y and z of three corners per triangle
  strip.attributes.aPosition.buffer.update();
});
```

For a trail drawn as a wide line through points, build a [ribbon](#ribbons) with `dynamic: true` instead, and call [`setPoints`](https://3d.pixijs.download/v0.2.1/docs/extras_geometry.RibbonGeometry.html#setpoints) each frame.

## Moving vertices in the shader

Some shapes need a step in the vertex shader to look right, such as grass that sways in the wind. A [`ShaderBit`](https://3d.pixijs.download/v0.2.1/docs/rendering.ShaderBit.html) can do that step, as [Adding your own shader code](https://pixijs.com/3d/guides/components/materials/custom.md#adding-your-own-shader-code) shows. On a material it works only for meshes with that material. Pass the bit in the geometry's [`extraBits`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#extrabits) instead, and any material draws the geometry with it:

```ts
import { FlatMaterial, Geometry3D, Material3D, Mesh3D } from '@pixi/3d';
import type { ShaderBit } from '@pixi/3d';

const swayBit: ShaderBit = {
  name: 'grassSway',
  level: 'shape',
  // A vertex sways further the higher it is, so keep the blades' roots at y = 0; uTime counts seconds
  gpu: { vertex: { beforeTransform: 'position.x += sin(global.uTime + position.z) * 0.1 * position.y;' } },
  gl: { vertex: { beforeTransform: 'position.x += sin(uTime + position.z) * 0.1 * position.y;' } },
};

const grass = new Geometry3D({ positions, normals, indices, extraBits: [swayBit] });

const lit = new Mesh3D({ geometry: grass, material: new Material3D({ baseColor: 0x5a8f3c }) });
const unlit = new Mesh3D({ geometry: grass, material: new FlatMaterial({ baseColor: 0x5a8f3c }) });

unlit.position.x = 2; // in the same place, one would hide the other
view3d.root.addChild(lit, unlit); // both sway
```

A geometry bit says only where the surface is, and the material still decides its colour. So each bit has `level: 'shape'` and puts its code only in vertex slots and `header`. It declares no `material` bindings and no `textures`, since those belong to a material and a geometry is shared between materials. It reads per-vertex values from an attribute it declares instead, such as `aColor1`, which [`colors1`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#colors1) fills. It can also read a [`BatchedMesh3D`](https://3d.pixijs.download/v0.2.1/docs/scene.BatchedMesh3D.html) slot's `instance` fields, and then only a batch with those fields in its [`instanceData`](https://3d.pixijs.download/v0.2.1/docs/scene.BatchedMesh3DOptions.html#instancedata) draws the geometry. The bits are fixed once the geometry is built. The glTF loader builds a model's geometries without bits, so give a loaded model's materials the bit instead, with [`clone`](https://3d.pixijs.download/v0.2.1/docs/materials.BaseMaterial3D.html#clone).

Shadows and outlines follow the bits, as they follow any bit with `level: 'shape'`. Culling still uses the geometry's bounds, and so does the [shadow box](https://pixijs.com/3d/guides/components/scene-objects/lights/shadows.md#shadow-bounds) that a directional light fits around the casters by default. So pass a [`bounds3D`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#bounds3d) that holds every place the bit can move a vertex to.

## Querying a mesh's triangles

Games ask a mesh questions that aren't clicks, such as how high the ground is under a character, or whether a player has walked into a wall. Testing every triangle each frame is slow on a big mesh. [`geometry.bvh`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html#bvh) is a [`TriangleBvh`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html), a tree of boxes around the triangles, so a query skips the triangles far from it. The first read builds it, and [per-triangle picking](https://pixijs.com/3d/guides/components/interaction.md#hit-volumes) uses the same tree on most meshes. It's `null` unless the geometry is a triangle list with `Float32Array` positions, so lines, an [`interleaved`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3DOptions.html#interleave) geometry and a model whose positions gltfpack [quantized](https://pixijs.com/3d/guides/components/models/compression.md#mesh-quantization) to integers get none. It covers the triangles as stored, so skinning and morph targets don't move it.

Every query works in the mesh's own space, not world space. Move a world ray or point in with the inverse of [`getGlobalTransform`](https://3d.pixijs.download/v0.2.1/docs/scene.Container3D.html#getglobaltransform), and move a hit back out with the transform itself. A distance comes back in the mesh's own units too, so on a scaled mesh, turn the hit into a world point before you measure anything with it. [Local and world space](https://pixijs.com/3d/guides/concepts/scene-graph.md#local-and-world-space) explains the two.

To cast a world ray at the meshes in a view, use [`view3d.raycastAll`](https://3d.pixijs.download/v0.2.1/docs/scene.View3D.html#raycastall), which does these conversions for you. [Picking without events](https://pixijs.com/3d/guides/components/interaction.md#picking-without-events) shows it.

This keeps a character on the ground by casting a ray straight down at the terrain each frame. The terrain never moves, so the code works out its transforms once:

```ts
import { Matrix4, Ray, Vector3 } from '@pixi/3d';

const toWorld = terrain.getGlobalTransform();
const toLocal = new Matrix4().getInverse(toWorld);
const down = new Ray();
const ground = new Vector3();

app.ticker.add(() => {
  // hero sits in view3d.root, so its position is a world position
  down.origin.set(hero.position.x, hero.position.y + 2, hero.position.z); // from above the head, so a rising slope still hits
  down.direction.set(0, -1, 0);
  down.applyMatrix4(toLocal);

  const distance = terrain.geometry.bvh?.raycast(down) ?? -1;

  if (distance >= 0) hero.position.y = down.at(distance, ground).applyAffineMatrix4(toWorld).y;
});
```

[`raycast`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html#raycast) returns the distance to the closest triangle the ray hits, from either side, or `-1` for a miss. A hit also sets [`triangle`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html#triangle), plus [`u`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html#u) and [`v`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html#v), the corner weights you blend the triangle's UVs or normals with to get the value at the hit. Reading `geometry.bvh` in the loop, rather than keeping it, picks up your edits, as the end of this section explains.

[`closestPointToPoint`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html#closestpointtopoint) finds the nearest point on the triangles. With it, a sphere around a player slides along walls instead of passing through them. Here `toLocal` and `toWorld` belong to `walls`, worked out as above. [`Sphere.applyMatrix4`](https://3d.pixijs.download/v0.2.1/docs/maths.Sphere.html#applymatrix4) moves the sphere into the walls' space and scales its radius to match:

```ts
import { Sphere, Vector3 } from '@pixi/3d';

const body = new Sphere(new Vector3(), 0.4); // in world space
const local = new Sphere();
const closest = new Vector3();

app.ticker.add(() => {
  body.center.copyFrom(player.position);
  body.applyMatrix4(toLocal, local);

  const distance = walls.geometry.bvh?.closestPointToPoint(local.center, closest, local.radius) ?? -1;

  if (distance > 0) {
    // move the centre straight out from the wall until it's one radius away
    local.center.subtract(closest).setLength(local.radius).add(closest).applyAffineMatrix4(toWorld);
    player.position.copyFrom(local.center);
  }
});
```

For a yes or no, such as whether a spot is clear to drop an item, [`intersectsSphere`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html#intersectssphere) stops at the first triangle inside the sphere. A sphere wholly inside a closed mesh touches no triangle, so it counts as clear.

[`traverse`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html#traverse) covers any other query. You say which boxes to enter, and it hands you each triangle in them by number. This collects the triangles under a terrain editor's brush:

```ts
import { Box, Vector3 } from '@pixi/3d';

const brush = new Box(new Vector3(-2, -50, -2), new Vector3(2, 50, 2)); // a column, in the terrain's own space
const touched: number[] = [];

terrain.geometry.bvh?.traverse(
  (box) => box.intersectsBox(brush),
  (triangle) => {
    touched.push(triangle);
  },
);
```

Each box holds a few triangles, so some of these lie just outside the brush. To keep only the vertices inside the brush, test each triangle's corners against it; [`TriangleBvh.triangle`](https://3d.pixijs.download/v0.2.1/docs/geometry.TriangleBvh.html#triangle) says how a triangle's number leads to its corners. Return `true` from the second function to stop the walk early.

Building the tree takes about 20 to 40 ms per 100,000 triangles on a laptop. Call [`buildBvh`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html#buildbvh) while loading to keep that pause out of the first query or click. After you edit the arrays and call `unload`, as in [Unloading geometry](#unloading-geometry), the next `bvh` read refits the boxes to the moved vertices, for about a tenth of a build's cost. On a dynamic geometry, updating the position buffer does the same. A refit keeps the triangles grouped as they were, so after a large reshape the answers stay right but come slower; call `buildBvh` again then. New position or index arrays make the next read build a new tree.
