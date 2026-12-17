import { PageMetadata } from '@docusaurus/theme-common';
import Layout from '@theme/Layout';
import ThreeDHome from '@site/src/components/Home/ThreeD';

export default function Pixi3D() {
  return (
    <Layout
      title="PixiJS 3D"
      description="PixiJS 3D is the fastest 3D engine for the web. It batches and culls meshes for you, and draws glTF models, PBR materials, lights and shadows on WebGPU or WebGL2. Now in open beta."
    >
      <PageMetadata image="/images/og/pixi-3d.jpg" />
      <ThreeDHome />
    </Layout>
  );
}
