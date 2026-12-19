/**
 * The pipe this example teaches: balls drawn as flat discs, which a material shades as spheres
 *
 * Each ball is one disc turned to face the camera. The pipe draws the discs with a material's own shader, from
 * `renderer.material3d.compilePassShader`, and its bits add two pieces of code to that shader. The vertex `fetch`
 * builds the disc. The fragment `fetch` runs first at every pixel. It writes the point on the ball that shows there
 * into `input.vPosition`, and the normal at that point into `input.vNormal`. The material then reads both, lights the
 * pixel and looks up its shadow as it does for a mesh.
 *
 * Only WebGPU has a fragment `fetch`, so on WebGL the discs stay flat. The fetch writes no depth: a pixel keeps the
 * disc's depth, so two balls that overlapped would meet along a straight line. Balls that only touch draw right.
 */

import { Box, DrawModeBit, RenderPassBit } from '@pixi/3d';

import { BindGroup, Geometry, UniformGroup } from 'pixi.js';

/** Sides of the disc. At 32 its straight edges stay within half a percent of the radius from a circle */
const DISC_SIDES = 32;

/** Balls that one material shades, each drawn as a single disc */
export class BallPipe {
  /** `SHADED` is the opaque pass's mode and `DEPTH` is a shadow map's, so the balls cast shadows too */
  modes = DrawModeBit.SHADED | DrawModeBit.DEPTH;

  /** The box around every ball, which a directional light fits its shadow map to */
  bounds = new Box();

  _material;
  _geometry;
  _bindGroup;
  _fragmentFetch;

  /** One shader per pass, compiled on that pass's first draw */
  _shaders = {};

  constructor({ centers, radius, material, fragmentFetch }) {
    this._material = material;
    this._fragmentFetch = fragmentFetch;

    // A fan of triangles round the disc's centre: the centre first, then the rim, in units of the radius.
    const disc = new Float32Array((DISC_SIDES + 1) * 2);
    const indices = [];

    for (let i = 0; i < DISC_SIDES; i++) {
      const angle = (i / DISC_SIDES) * Math.PI * 2;

      disc[(i + 1) * 2] = Math.cos(angle);
      disc[(i + 1) * 2 + 1] = Math.sin(angle);
      indices.push(0, i + 1, ((i + 1) % DISC_SIDES) + 1);
    }

    this._geometry = new Geometry({
      attributes: {
        aDisc: { buffer: disc, format: 'float32x2' },
        aBall: { buffer: centers, format: 'float32x3', instance: true },
      },
      indexBuffer: indices,
      instanceCount: centers.length / 3,
    });
    // The pipe's own values go in the group named `pipe`, the third of a material shader's groups.
    this._bindGroup = new BindGroup({
      pipe: new UniformGroup({ uBallRadius: { value: radius, type: 'f32' } }),
    });

    for (let i = 0; i < centers.length; i += 3) {
      this.bounds.expandByPoint({
        x: centers[i] - radius,
        y: centers[i + 1] - radius,
        z: centers[i + 2] - radius,
      });
      this.bounds.expandByPoint({
        x: centers[i] + radius,
        y: centers[i + 1] + radius,
        z: centers[i + 2] + radius,
      });
    }
  }

  /** Whether the shaders have the fragment fetch. Without it the same discs draw flat */
  get fragmentFetch() {
    return this._fragmentFetch;
  }

  set fragmentFetch(value) {
    this._fragmentFetch = value;
    // The fetch is a bit of the shader, so the next draw of each pass compiles again with it or without it.
    this._shaders = {};
  }

  /** Joins the material's users, and gives the material its row in the renderer's store before the first frame */
  init(renderer) {
    this._material.users.add(this);
    renderer.material3d.materialStoreBuffer.register(this._material);
  }

  /** The balls are with the solid meshes, in the opaque pass, and in every shadow map */
  hasDraws(passBit) {
    return passBit === RenderPassBit.OPAQUE || passBit === RenderPassBit.SHADOW;
  }

  /** Every shaded and depth pass calls this, whatever `hasDraws` answered, so it checks the pass again */
  draw(options, session) {
    if (!this.hasDraws(options.passBit)) return;

    const materialSystem = session.renderer.material3d;
    const view3d = session.view3d;
    const pass = view3d.passByBit[options.passBit];
    // The pass picks the material's bits: all of them in the opaque pass, only those a depth needs in a shadow map.
    // The pipe's bits are in the shader either way.
    const shader = (this._shaders[options.passBit] ??=
      materialSystem.compilePassShader(
        this._material,
        pass,
        view3d,
        this._fragmentFetch ? [ballBit, ballFetchBit] : [ballBit],
      ).shader);

    // Materials of one kind share a shader, so each draw binds its own material again.
    materialSystem.bindMaterial(shader, this._material);
    shader.groups[0] = session.globalBindGroup;
    shader.groups[1] = options.cameraData.bindGroup;
    shader.groups[2] = this._bindGroup;

    // A shadow map draws with its own state. The opaque pass has none, so the material's applies there.
    session.renderer.encoder.draw({
      geometry: this._geometry,
      shader,
      state: pass.descriptor?.state ?? this._material.state,
    });
  }

  /** One caster for the view's shadow fit, since `renderableBounds` adds all the balls as one box */
  renderableCount(passBit) {
    return passBit === RenderPassBit.SHADOW ? 1 : 0;
  }

  /** Adds the balls to the box a directional light's shadow map covers */
  renderableBounds(passBit, out) {
    if (passBit === RenderPassBit.SHADOW) out.union(this.bounds);
  }

  /** The view calls this when its fog, lights or shadows change, which changes the shader a material compiles to */
  onShaderSettingsChanged() {
    this._shaders = {};
  }

  /** The material calls this when its own shader changes, such as when it gains a texture */
  onMaterialShaderChanged() {
    this._shaders = {};
  }

  /** Empty: `hasDraws` picks the pipe's passes, whatever passes the material is in */
  onMaterialPassesChanged() {}

  /** Leaves the material when the view unloads; the next `init` joins it again */
  unload() {
    this._material.users.delete(this);
    this._shaders = {};
  }
}

/**
 * The disc, in both languages. The vertex `fetch` sets `position` and `normal`, two of the locals that the rest of the
 * engine's vertex stage reads. It passes the fragment stage `vBallAcross`: how far across the disc the pixel is, in
 * radii and in world axes. A perspective camera sees each ball from its own direction, so the disc turns to face the
 * camera's position. An orthographic camera, such as a directional light's shadow map, sees every ball from the same
 * direction, so every disc faces along the camera's backward axis. `uProjectionMatrix[3][3]` is 0 for a perspective
 * camera and 1 for an orthographic one. The second and third rows of the view matrix are the camera's up and backward
 * axes in the world. The braces give the fetch's names a scope of their own, since every bit's vertex code shares one
 * function.
 */
const ballBit = {
  name: 'ball',
  attributes: { aDisc: 'float32x2', aBall: 'float32x3' },
  interStage: { vBallAcross: 'vec3<f32>' },
  bindings: { pipe: { uBallRadius: 'f32' } },
  gpu: {
    vertex: {
      fetch: /* wgsl */ `{
        let view = camera.uViewMatrix;
        let cameraUp = vec3<f32>(view[0].y, view[1].y, view[2].y);
        let backward = vec3<f32>(view[0].z, view[1].z, view[2].z);
        let toCamera = camera.uCameraPosition - input.aBall;
        let facing = normalize(mix(toCamera, backward, camera.uProjectionMatrix[3][3]));
        let right = normalize(cross(cameraUp, facing));
        let up = cross(facing, right);
        let across = right * input.aDisc.x + up * input.aDisc.y;

        position = vec4<f32>(input.aBall + across * pipe.uBallRadius, 1.0);
        normal = facing;
        output.vBallAcross = across;
      }`,
    },
  },
  gl: {
    vertex: {
      fetch: /* glsl */ `{
        vec3 cameraUp = vec3(uViewMatrix[0].y, uViewMatrix[1].y, uViewMatrix[2].y);
        vec3 backward = vec3(uViewMatrix[0].z, uViewMatrix[1].z, uViewMatrix[2].z);
        vec3 toCamera = uCameraPosition - aBall;
        vec3 facing = normalize(mix(toCamera, backward, uProjectionMatrix[3][3]));
        vec3 right = normalize(cross(cameraUp, facing));
        vec3 up = cross(facing, right);
        vec3 across = right * aDisc.x + up * aDisc.y;

        position = vec4(aBall + across * uBallRadius, 1.0);
        normal = facing;
        vBallAcross = across;
      }`,
    },
  },
};

/**
 * The sphere, on WebGPU only. A fragment `fetch` runs before any of the material's code and writes `input`, the
 * varyings that code reads. They arrive as the flat disc's: `vPosition` is the pixel's point on the disc and `vNormal`
 * points at the camera. The fetch finds where the pixel's view ray passes closest to the ball's centre, then steps
 * back along the ray to the sphere's near side. It writes that point and the sphere's normal there. View rays start at
 * the camera's position on a perspective camera and run opposite to `vNormal` on an orthographic one.
 */
const ballFetchBit = {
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
