/**
 * The pipe this example teaches: a grid of lines on the ground, drawn beside the view's meshes
 *
 * A `DrawPipe` is a source of draws that isn't a mesh. It brings its own geometry and shader, and the view calls it
 * from inside its own passes, where the pass's colour and depth are already bound. So `draw` only binds its shader's
 * groups and draws with pixi's `renderer.encoder`.
 *
 * The shader comes from `renderer.material3d.compileViewShader`, the engine's own compiler. It adds the `global` and
 * `camera` bind groups, so the code at the bottom of this file reads the camera's matrix and declares no camera. Every `draw` call brings its
 * pass's camera, and binding that camera's group is what lets one pipe draw from any camera in the frame.
 *
 * It writes its colour as the screen shows it, with no exposure or tone curve, which keeps the pipe small. That colour
 * is right only until the view has a `'beforeToneMapping'` effect.
 */

import { DrawModeBit, RenderPassBit } from '@pixi/3d';

import { BindGroup, Color, Geometry, State, UniformGroup } from 'pixi.js';

/** Draws a square grid of lines on the plane y = 0, centred on the origin */
export class GridPipe {
  /**
   * `SHADED` is a pass that draws colour and depth, as the opaque pass does. Without `DEPTH`, no shadow map calls
   * this pipe, so the grid casts no shadow.
   */
  modes = DrawModeBit.SHADED;

  /** `false` takes the grid out of the frame; a view's pipes are fixed when it is made, so this is how one turns off */
  enabled = true;

  _geometry;

  _uniforms = new UniformGroup({
    uColor: { value: new Float32Array(3), type: 'vec3<f32>' },
  });

  /** The grid's own bind group, keyed by the name `gridBit` and `gridTemplate` give it */
  _bindGroup = new BindGroup({ grid: this._uniforms });

  _state = new State();

  /** Compiled on the first draw, for the renderer that draws it */
  _shader = null;

  constructor({ size, cells, color }) {
    this._geometry = new Geometry({
      attributes: {
        aPosition: { buffer: gridLines(size, cells), format: 'float32x3' },
      },
      topology: 'line-list',
    });

    // The depth test is what lets a mesh in front hide a line: the pass's depth buffer already holds the meshes.
    this._state.depthTest = true;
    this._state.blend = false;
    this._state.culling = false;

    this.color = color;
  }

  /** The colour of every line */
  get color() {
    return Color.shared.setValue(this._uniforms.uniforms.uColor).toNumber();
  }

  set color(value) {
    Color.shared.setValue(value).toRgbArray(this._uniforms.uniforms.uColor);
  }

  /** A pass asks this to decide whether it runs; the grid is in the opaque pass, with the solid meshes */
  hasDraws(passBit) {
    return this.enabled && passBit === RenderPassBit.OPAQUE;
  }

  /** Every shaded pass calls this, whatever `hasDraws` answered, so it checks the pass again */
  draw(options, session) {
    if (!this.enabled || options.passBit !== RenderPassBit.OPAQUE) return;

    const shader = (this._shader ??=
      session.renderer.material3d.compileViewShader([gridBit], gridTemplate));

    // The first two groups are the engine's: the view's values, then this pass's camera. The third is the grid's.
    shader.groups[0] = session.globalBindGroup;
    shader.groups[1] = options.cameraData.bindGroup;
    shader.groups[2] = this._bindGroup;

    session.renderer.encoder.draw({
      geometry: this._geometry,
      shader,
      state: this._state,
    });
  }
}

/** Two ends for each line: `cells + 1` lines along x and as many along z */
function gridLines(size, cells) {
  const half = size / 2;
  const positions = new Float32Array((cells + 1) * 12);

  for (let i = 0; i <= cells; i++) {
    const at = -half + (size * i) / cells;

    positions.set(
      [at, 0, -half, at, 0, half, -half, 0, at, half, 0, at],
      i * 12,
    );
  }

  return positions;
}

/** What the shader reads that is the grid's own: one attribute and one uniform, in a bind group named `grid` */
const gridBit = {
  name: 'grid',
  attributes: { aPosition: 'float32x3' },
  bindings: { grid: { uColor: 'vec3<f32>' } },
};

/**
 * The shader's entry points, in both languages. `{{header}}` is where the compiler writes every declaration: the
 * attribute and the `grid` group from `gridBit`, and the engine's `global` and `camera` groups, which the template
 * lists first. WGSL reads the camera as `camera.uViewProjectionMatrix`, and GLSL as `uViewProjectionMatrix`.
 */
const gridTemplate = {
  bindGroups: [{ name: 'global', ubo: true }, 'camera', 'grid'],
  gpu: /* wgsl */ `
    {{header}}

    @vertex
    fn mainVertex(input: VertexInput) -> VertexOutput {
      var output: VertexOutput;
      output.position = camera.uViewProjectionMatrix * vec4<f32>(input.aPosition, 1.0);
      return output;
    }

    @fragment
    fn mainFragment(input: FragmentInput) -> @location(0) vec4<f32> {
      return vec4<f32>(grid.uColor, 1.0);
    }`,
  gl: {
    vertex: /* glsl */ `#version 300 es
      {{header}}

      void main() {
        gl_Position = uViewProjectionMatrix * vec4(aPosition, 1.0);
      }`,
    fragment: /* glsl */ `#version 300 es
      {{header}}

      out vec4 fragColor;

      void main() {
        fragColor = vec4(uColor, 1.0);
      }`,
  },
};
