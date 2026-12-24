# Draw pipes

A [`DrawPipe`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html) is one source of draws in a [`View3D`](https://3d.pixijs.download/v0.2.1/docs/scene.View3D.html). The view draws its meshes through a pipe of the engine's own, and you add yours with the [`pipes`](https://3d.pixijs.download/v0.2.1/docs/scene.View3DOptions.html#pipes) option. A pipe draws in the view's own passes, into the targets they bind, so it shares the depth buffer, the shadow maps and the post effects with the meshes. [`GrassPipe`](https://3d.pixijs.download/v0.2.1/docs/extras_grass.GrassPipe.html) is one: a field of grass blades with no mesh for any of them.

```ts
import { Material3D, View3D } from '@pixi/3d';
import { GrassPipe } from '@pixi/3d/extras';

const grass = new GrassPipe({ material: new Material3D({ baseColor: 0x7fb24a, doubleSided: true }) });
const view3d = new View3D({ pipes: [grass] });
```

A view takes its pipes only when you make it.

## Three ways to write the shader

A pipe brings its own geometry and its own shader, and draws with pixi's `renderer.encoder`. How much of that shader the engine writes for you is your choice, one of three ways:

| Way             | What you call              | What the engine adds                                                                                                                     | Use it for                                                                                                      |
| --------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Raw             | Nothing: any pixi `Shader` | Nothing. Your shader declares everything it reads, the camera included                                                                   | A shader you already have                                                                                       |
| View shader     | `compileViewShader`        | The view's `global` and `camera` bind groups, which your code reads without declaring                                                    | Unlit drawing in the scene, such as a ground grid or helper lines                                               |
| Material shader | `compilePassShader`        | A material's whole shader around vertices your code fetches: its colour, lighting, shadows, fog and tone mapping, and each pass's output | Anything that should look part of the scene. The view's meshes compile through the same code, and grass uses it |

Both calls are on `renderer.material3d`, on WebGPU and on WebGL, and their reference pages have a full example each.

### Raw

Bind the pass's camera rather than copying its matrix into uniforms of your own. On WebGPU a frame's draws all run after its last uniform write, so a matrix you copy holds only the last camera written, and every pass draws from that camera.

```ts
class MyPipe implements DrawPipe {
  public readonly modes = DrawModeBit.SHADED;

  public hasDraws(passBit: number): boolean {
    return passBit === RenderPassBit.OPAQUE;
  }

  public draw(options: PipeDrawOptions, session: RenderSession): void {
    if (options.passBit !== RenderPassBit.OPAQUE) return;

    myShader.groups[0] = options.cameraData.bindGroup;
    session.renderer.encoder.draw({ geometry: myGeometry, shader: myShader, state: myState });
  }
}
```

### View shader

The shader belongs to one renderer and doesn't cache, so compile it once and keep it. Groups 0 and 1 are the view's, and the rest are yours.

```ts
import type { Shader } from 'pixi.js';

let gridShader: Shader | null = null;

function drawGrid(options: PipeDrawOptions, session: RenderSession): void {
  gridShader ??= session.renderer.material3d.compileViewShader([gridBit], gridTemplate);
  gridShader.groups[0] = session.globalBindGroup;
  gridShader.groups[1] = options.cameraData.bindGroup;
  gridShader.groups[2] = gridBindGroup;
  session.renderer.encoder.draw({ geometry: gridGeometry, shader: gridShader, state: gridState });
}
```

### Material shader

Your bit's `vertex.fetch` code sets where each vertex is, and [`MaterialShaderInputs`](https://3d.pixijs.download/v0.2.1/docs/rendering.MaterialShaderInputs.html) names the attributes your geometry carries; the engine's vertex stage does the rest. Calls that compile the same bits get the same shader, and each call works those bits out again, so keep the shader per pass. Drop it in your pipe's [`onShaderSettingsChanged`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#onshadersettingschanged), which the view calls when its fog, lights or shadows change. Drop it too when the material's shader changes; the material tells you through [`MaterialUser`](https://3d.pixijs.download/v0.2.1/docs/materials.MaterialUser.html). Materials of one kind share a shader, so before each draw `bindMaterial` binds yours and you set the other groups again.

```ts
import type { Shader } from 'pixi.js';

const groundInputs: MaterialShaderInputs = { uv: 'float32x2' };
let groundShader: Shader | null = null;

function onShaderSettingsChanged(): void {
  groundShader = null;
}

function drawGround(options: PipeDrawOptions, session: RenderSession): void {
  const materialSystem = session.renderer.material3d;
  const view3d = session.view3d;
  const pass = view3d.passByBit[options.passBit];

  groundShader ??= materialSystem.compilePassShader(groundMaterial, pass, view3d, groundBits, {
    inputs: groundInputs,
  }).shader;
  materialSystem.bindMaterial(groundShader, groundMaterial);

  groundShader.groups[0] = session.globalBindGroup;
  groundShader.groups[1] = options.cameraData.bindGroup;
  groundShader.groups[2] = groundBindGroup;
  session.renderer.encoder.draw({ geometry: groundGeometry, shader: groundShader, state: groundMaterial.state });
}
```

The compile gives the material a row in the renderer's material store when it has none. Give it one earlier, with `renderer.material3d.materialStoreBuffer.register` in your pipe's [`init`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#init), as [`GrassPipe`](https://3d.pixijs.download/v0.2.1/docs/extras_grass.GrassPipe.html) does, so the row is there before the frame uploads the store.

The shader reads the material's own row, so each draw draws one material. To draw many materials that share textures in one draw, compile with `{ form: 'merged' }`, register each material with `renderer.material3d.materialStoreBuffer.register` in your `update`, and set `vMaterialIndex = row;` in your fetch from each one's [`materialIndex`](https://3d.pixijs.download/v0.2.1/docs/materials.BaseMaterial3D.html#materialindex); see [`MaterialShaderForm`](https://3d.pixijs.download/v0.2.1/docs/rendering.MaterialShaderForm.html).

On WebGPU a pipe's bit can also have a `fragment.fetch`, which runs first in the fragment stage and can write `input.vPosition`, `input.vNormal`, `input.vUV` or any other varying. The material's bits then read them as they read a mesh's. A varying the fetch leaves alone keeps what the vertex stage wrote.

Here a pipe draws balls, each as one flat disc that faces the camera. Its vertex fetch writes each vertex's offset from the disc's centre, in radii, to a varying its bit declares in [`interStage`](https://3d.pixijs.download/v0.2.1/docs/rendering.ShaderBit.html#interstage), and the fragment stage reads it at each pixel. The pipe keeps the radius in its `pipe` group. The fragment fetch follows the pixel's view ray to the sphere's near side, and writes the point there and the sphere's normal:

```ts
const ballFetchBit: ShaderBit = {
  name: 'ballFetch',
  gpu: {
    fragment: {
      fetch: /* wgsl */ `{
        let radius = pipe.uBallRadius;
        let fromCenter = input.vBallAcross * radius;
        let fromCamera = input.vPosition - camera.uCameraPosition;
        let ray = normalize(mix(fromCamera, -input.vNormal, camera.uProjectionMatrix[3][3]));
        let closest = fromCenter - ray * dot(fromCenter, ray);
        let surface = closest - ray * sqrt(max(radius * radius - dot(closest, closest), 0.0));

        input.vPosition += surface - fromCenter;
        input.vNormal = surface / radius;
      }`,
    },
  },
};
```

List it with your pipe's other bits. WebGL has no fragment fetch, so there the balls draw as flat discs.

The material tells each [`MaterialUser`](https://3d.pixijs.download/v0.2.1/docs/materials.MaterialUser.html) in its [`users`](https://3d.pixijs.download/v0.2.1/docs/materials.BaseMaterial3D.html#users) when it changes. Add your pipe with `material.users.add(this)` when it starts drawing the material and remove it with `material.users.delete(this)` when it stops, as [`GrassPipe`](https://3d.pixijs.download/v0.2.1/docs/extras_grass.GrassPipe.html) does in its `init` and `unload`. A pipe that draws several materials joins each one, and each call passes the material it comes from:

- [`onMaterialShaderChanged`](https://3d.pixijs.download/v0.2.1/docs/materials.MaterialUser.html#onmaterialshaderchanged) runs when what the material's shader is made of changes, such as its `alphaMode`. Drop the shaders you compiled for that material.
- [`onMaterialPassesChanged`](https://3d.pixijs.download/v0.2.1/docs/materials.MaterialUser.html#onmaterialpasseschanged) runs when [`disablePass`](https://3d.pixijs.download/v0.2.1/docs/materials.BaseMaterial3D.html#disablepass) takes the material out of a pass. A pipe that picks its own passes, as grass does, leaves it empty, and the material's `enablePass` and `disablePass` don't change where that pipe draws.

```ts
const groundUser: MaterialUser = {
  onMaterialShaderChanged: () => onShaderSettingsChanged(),
  onMaterialPassesChanged: () => {},
};

groundMaterial.users.add(groundUser);
```

A geometry tells each [`GeometryUser`](https://3d.pixijs.download/v0.2.1/docs/geometry.GeometryUser.html) in its [`users`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html#users) the same way, with `geometry.users.add(this)` and `geometry.users.delete(this)`: [`onGeometryChanged`](https://3d.pixijs.download/v0.2.1/docs/geometry.GeometryUser.html#ongeometrychanged) runs when [`unload`](https://3d.pixijs.download/v0.2.1/docs/geometry.Geometry3D.html#unload) frees a packed or dynamic geometry's GPU data, so drop what you kept from its buffers.

## Every pipe picks its passes

The view treats its own mesh pipe and yours alike. Each pipe says where it draws:

- [`modes`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#modes) picks the kinds of pass that call it: [`DrawModeBit.SHADED`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawModeBit.html#shaded) for the colour passes and [`DrawModeBit.DEPTH`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawModeBit.html#depth) for shadow maps.
- [`hasDraws`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#hasdraws) says whether the pipe has anything in a pass. A pass that no pipe has anything in doesn't run, so this is how a pipe brings a pass into the frame. The mesh pipe answers from the passes its meshes are in.
- [`draw`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#draw) runs in every pass of the pipe's modes, whatever `hasDraws` answered, so return early in a pass the pipe doesn't draw in.

A pipe that casts shadows also answers [`renderableCount`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#renderablecount) and [`renderableBounds`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#renderablebounds), which a directional light reads to fit its shadow around what casts.

In a shadow map, draw with the shadow pass's state rather than your material's. The pass is at [`view3d.passByBit`](https://3d.pixijs.download/v0.2.1/docs/scene.View3D.html#passbybit), and it keeps the state on its [`descriptor`](https://3d.pixijs.download/v0.2.1/docs/rendering.RenderPass.html#descriptor). That state culls the faces the light can't see, and its winding differs between WebGPU and WebGL. With your material's state, a caster on WebGL loses the faces the light sees, so a flat one casts no shadow. The view's colour passes keep no state of their own, so one line picks the right state in every pass:

```ts
import type { State } from 'pixi.js';

function groundState(options: PipeDrawOptions, session: RenderSession): State {
  const pass = session.view3d.passByBit[options.passBit];

  return pass.descriptor?.state ?? groundMaterial.state;
}
```

A caster seen from both sides, as a grass blade is, needs culling off in the shadow map too, so [`GrassPipe`](https://3d.pixijs.download/v0.2.1/docs/extras_grass.GrassPipe.html) draws its shadow with a state of its own.

## Passes of your own

A pipe that needs a pass the view doesn't have, such as one that samples scene outputs or draws into a target of its own, lists it in [`passes`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#passes). The view reads the list once, when it is made, and adds each [`Pass3D`](https://3d.pixijs.download/v0.2.1/docs/rendering.Pass3D.html) to its graph before its own [`passes`](https://3d.pixijs.download/v0.2.1/docs/scene.View3D.html#passes), once even if two pipes share it. They stay out of `view.passes`, so replacing that list keeps them, and the graph builds them as it builds the view's own. A [`ShadedRenderPass`](https://3d.pixijs.download/v0.2.1/docs/rendering.ShadedRenderPass.html) with a name of its own draws the pipes whose `hasDraws` returns true for its bit, and every mesh whose material joins that name.

```ts
class LightingPass extends Pass3D {
  public readonly stage = 'afterOpaque';

  constructor(private readonly _pipe: LightPipe) {
    super();
  }

  public build(graph: RenderGraph, ctx: PassContext): void {
    const pass = new ShadedRenderPass({ renderer: ctx.renderer, name: 'lights', sort: 'key' });

    this._pipe.lightsBit = pass.bit;
    graph.addPass(pass);
  }
}

class LightPipe implements DrawPipe {
  public readonly modes = DrawModeBit.SHADED;
  public readonly passes = [new LightingPass(this)];
  public lightsBit = -1;

  public hasDraws(passBit: number): boolean {
    return passBit === this.lightsBit;
  }

  public draw(options: PipeDrawOptions, session: RenderSession): void {
    if (options.passBit !== this.lightsBit) return;
    // draw the lights
  }
}

const view = new View3D({ pipes: [new LightPipe()] });
```

## Scene nodes of your own

A pipe can take nodes from the view's scene, as the view's mesh pipe takes its meshes. Give the pipe an [`id`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#id), and give each node that [`renderPipeId`](https://3d.pixijs.download/v0.2.1/docs/scene.Container3D.html#renderpipeid) as an option when you make it. The view hands each such node to the pipe's [`attach`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#attach) when the node joins the scene, at any depth, and to [`detach`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#detach) when it leaves.

```ts
import type { Container3D } from '@pixi/3d';

class MarkerPipe implements DrawPipe {
  public readonly id = 'markers';
  public readonly modes = DrawModeBit.SHADED;
  private readonly _markers: Container3D[] = [];

  public attach(node: Container3D): void {
    this._markers.push(node);
  }

  public detach(node: Container3D): void {
    this._markers.splice(this._markers.indexOf(node), 1);
  }

  public hasDraws(passBit: number): boolean {
    return passBit === RenderPassBit.OPAQUE && this._markers.length > 0;
  }

  public draw(options: PipeDrawOptions, session: RenderSession): void {
    // one instanced draw of every marker, at its worldTransform
  }
}

const view3d = new View3D({ pipes: [new MarkerPipe()] });

view3d.root.addChild(new Mesh3D({ geometry, material, renderPipeId: 'markers' }));
```

The mesh pipe's id is `'mesh'`, which every `Mesh3D` and `BatchedMesh3D` has unless you name another. A node keeps the id it was made with. A node whose id names no pipe of its view stays in the scene and draws nothing, and the view warns once.

## A compute pass of your own

On WebGPU a pipe can run its own compute pass each frame, on the device pixi already holds, `renderer.gpu.device`. Grass culls its patches this way.

- Work done once a frame, such as moving particles, goes in [`update`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#update), which runs before any pass.
- Work that depends on the camera, such as culling, goes in [`prepare`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#prepare), which runs before each pass binds its target. It runs once per shaded pass and once per shadow cascade, each with its own [`passUid`](https://3d.pixijs.download/v0.2.1/docs/rendering.PipeDrawOptions.html#passuid), so keep what you work out per pass by that id.
- Encode the pass on a command encoder of your own and submit it straight away. Pixi records the frame's draws on one encoder and submits it at the end of the frame. WebGPU runs submitted work in order, so your compute pass finishes before every draw of the frame, even draws pixi recorded before it.
- Give each pass buffers of its own to write. If two passes share one output buffer, every draw reads the last pass's result.
- Free a pass's buffers in [`releasePass`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#releasepass), which a pass calls with its `passUid` when it goes: when the view rebuilds its graph or unloads, or when a light that casts shadows leaves the view or asks for fewer cascades.
- Call a changed pixi `Buffer`'s `update()` before you submit. It uploads at once if the buffer has a GPU copy, so the pass reads the new data. `renderer.buffer.getGPUBuffer` makes that copy, which is also how your bind group gets the buffer.
- A `Buffer` made with a `size` and no `data` keeps its contents only on the GPU. Fill it with `renderer.buffer.write`, not `update()`. The garbage collector never frees it, so destroy it yourself: in [`releasePass`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#releasepass) if it belongs to one pass, and otherwise in [`unload`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#unload), then make it again in [`init`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#init).
- [The renderer's garbage collector](https://pixijs.com/3d/guides/concepts/resources.md#the-renderers-garbage-collector) frees the GPU copy of a `Buffer` made with `data` once nothing has used it for a minute, such as while the view is hidden. `getGPUBuffer` then makes a new copy from `data`, which loses what your pass wrote, unless you set the buffer's `autoGarbageCollect` to `false`. A bind group you made once would bind the freed copy, so get each buffer from `getGPUBuffer` every frame and make the bind group again when one differs, as [`GrassPipe`](https://3d.pixijs.download/v0.2.1/docs/extras_grass.GrassPipe.html) does.
- What you make straight from the device, such as a compute pipeline, its bind group layout and its bind groups, belongs to that device. When the browser loses the device, as after a GPU reset or a laptop waking from sleep, pixi makes a new one. Every view then calls [`unload`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#unload) on its pipes. Free those objects there and make them again on their next use, as [`GrassPipe`](https://3d.pixijs.download/v0.2.1/docs/extras_grass.GrassPipe.html) does, or the pipe stops drawing.

```ts
import { RendererType } from 'pixi.js';
import type { WebGPURenderer } from 'pixi.js';

let movePipeline: GPUComputePipeline | null = null;
let moveBindGroup: GPUBindGroup | null = null;
let boundParams: GPUBuffer | null = null;
let boundParticles: GPUBuffer | null = null;

function moveSwarm(session: RenderSession): void {
  if (session.renderer.type !== RendererType.WEBGPU) return;

  const renderer = session.renderer as WebGPURenderer;
  const device = renderer.gpu.device;
  const params = renderer.buffer.getGPUBuffer(swarmParams);
  const particles = renderer.buffer.getGPUBuffer(swarmParticles);

  movePipeline ??= device.createComputePipeline({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: moveSource }), entryPoint: 'main' },
  });

  if (!moveBindGroup || params !== boundParams || particles !== boundParticles) {
    boundParams = params;
    boundParticles = particles;
    moveBindGroup = device.createBindGroup({
      layout: movePipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: params } },
        { binding: 1, resource: { buffer: particles } },
      ],
    });
  }

  swarmParams.update();

  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();

  pass.setPipeline(movePipeline);
  pass.setBindGroup(0, moveBindGroup);
  pass.dispatchWorkgroups(Math.ceil(PARTICLE_COUNT / 64));
  pass.end();
  device.queue.submit([encoder.finish()]);
}

// call this from the pipe's unload
function unloadSwarm(): void {
  movePipeline = null;
  moveBindGroup = null;
}
```

WebGL has no compute. Do the work on the CPU there, as grass does its culling, or leave the feature out.

## A render bundle of your own

On WebGPU a pipe can record its draws once as a render bundle and replay it every frame, which saves the CPU from encoding each draw again. It pays for a pipe with many draws, and the view's mesh pipe draws its batches this way. Pixi's `renderer.encoder` records between `beginBundle` and `endBundle`, and `executeBundle` replays.

- Record in [`draw`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#draw), once the pass has bound its target, and keep one bundle per [`passUid`](https://3d.pixijs.download/v0.2.1/docs/rendering.PipeDrawOptions.html#passuid). A bundle holds one pass's draws from one camera, and each shadow cascade has a camera of its own.
- A bundle keeps every bind group as it was when you recorded. New values in a group's buffers reach the replay, so the camera can move. Another texture or buffer in a group doesn't reach it, so record again.
- A replay uploads no uniforms, where a draw uploads the shader's. The view uploads its `global` uniforms and each pass's camera. After you change a uniform group of your own, call `renderer.ubo.updateUniformGroup` with it.
- Before each replay, ask `encoder.isBundleValid`, which says no when the bundle no longer fits the target the pass bound. Check too that the camera's [`bindGroup`](https://3d.pixijs.download/v0.2.1/docs/rendering.CameraData.html#bindgroup) is the one you recorded with, since replacing [`view3d.camera`](https://3d.pixijs.download/v0.2.1/docs/scene.View3D.html#camera) gives the pass another.
- [`cacheable`](https://3d.pixijs.download/v0.2.1/docs/rendering.PipeDrawOptions.html#cacheable) says whether the pass draws the same things most frames, which is when a bundle pays. The transparent pass draws back to front and says no.

The engine's own bind groups change too, and two hooks tell you when to record again:

- [`invalidateBundleCaches`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#invalidatebundlecaches) runs when the view binds another texture, such as a cube map [`environment`](https://3d.pixijs.download/v0.2.1/docs/scene.View3D.html#environment) that is set, replaced or removed, or a new shadow map. When only one pass samples a new texture, such as the copy of the scene that glass refracts, the call brings that pass's bit, and the other passes' bundles are still good.
- [`invalidateDrawCaches`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#invalidatedrawcaches) runs when the renderer makes its material store, and again when the store grows. The view's `global` group binds that store, and so does a material's own group.

```ts
import { RendererType } from 'pixi.js';
import type { BindGroup, RenderBundle, WebGPURenderer } from 'pixi.js';

const gridBundles = new Map<number, { bundle: RenderBundle; cameraBindGroup: BindGroup }>();

function drawGridBundled(options: PipeDrawOptions, session: RenderSession): void {
  if (options.passBit !== RenderPassBit.OPAQUE) return;

  if (session.renderer.type !== RendererType.WEBGPU || !options.cacheable) {
    drawGrid(options, session);

    return;
  }

  const encoder = (session.renderer as WebGPURenderer).encoder;
  const cameraBindGroup = options.cameraData.bindGroup;
  let recorded = gridBundles.get(options.passUid);

  if (!recorded || recorded.cameraBindGroup !== cameraBindGroup || !encoder.isBundleValid(recorded.bundle)) {
    encoder.beginBundle('grid');
    drawGrid(options, session);
    recorded = { bundle: encoder.endBundle(), cameraBindGroup };
    gridBundles.set(options.passUid, recorded);
  }

  encoder.executeBundle(recorded.bundle);
}

const gridPipe: DrawPipe = {
  modes: DrawModeBit.SHADED,
  hasDraws: (passBit) => passBit === RenderPassBit.OPAQUE,
  draw: drawGridBundled,
  invalidateBundleCaches: () => gridBundles.clear(),
  invalidateDrawCaches: () => gridBundles.clear(),
  releasePass: (passUid) => gridBundles.delete(passUid),
};
```

[`releasePass`](https://3d.pixijs.download/v0.2.1/docs/rendering.DrawPipe.html#releasepass) drops the bundle of a pass that went. WebGL has no render bundles, so the pipe draws each frame there.

## Next steps

- [How a frame renders](https://pixijs.com/3d/guides/concepts/rendering.md): the passes a pipe draws in, and their order.
- [Grass](https://pixijs.com/3d/examples?example=instancing_grass): a `GrassPipe` field under a floating logo, casting blade-shaped shadows.
- [A compute pass in your pipe](https://pixijs.com/3d/examples?example=shaders_compute-pipe): a swarm of dots that a compute pass moves each frame, with the CPU doing it on WebGL.
- [Sphere impostors in your pipe](https://pixijs.com/3d/examples?example=shaders_impostor-pipe): flat discs that a material shades as spheres through a fragment `fetch`, which only WebGPU has.
