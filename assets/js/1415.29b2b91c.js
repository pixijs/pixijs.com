"use strict";(self.webpackChunkpixi_docusaurus=self.webpackChunkpixi_docusaurus||[]).push([["1415"],{16634(e,t,r){r.r(t),r.d(t,{buildWgslBindingMap:()=>ec,wgslOverridesPlugin:()=>eS,wgslStageSlotsPlugin:()=>eC,materialTextureAccessPlugin:()=>eP,CullResults:()=>N,MeshAdaptorGpu:()=>H,skinningBitGpu:()=>D,EMPTY_BUFFER_RESOURCE:()=>g,getGlobalGpuData:()=>ej,meshPipePluginsGpu:()=>$,createTexturesPluginGpu:()=>eE,generateWgslStructAccessor:()=>v,morphTargetBitGpu:()=>S,wgslAttributesPlugin:()=>en,prefixSlotName:()=>eg,GPU_VISIBILITY_MIN:()=>L,meshShaderBitsGpu:()=>M,ShadowRenderPassGpu:()=>ts,morphTargetNormalBitGpu:()=>B,wgslFragmentOutputsPlugin:()=>em,instanceAccessPlugin:()=>y,produceCpuCompaction:()=>E,shadowBitsGpu:()=>ei,createMeshPipeBindGroupGpu:()=>G,wgslHeadersPlugin:()=>ev,MaterialSystemGpu:()=>te,globalBitGpu:()=>eV,emitBindingsWgsl:()=>ep,Mesh3DBatcherGpu:()=>R,MeshSystemGpu:()=>K,collectBindings:()=>ed,compileWgslSource:()=>e$,wgslInterStagePlugin:()=>e_,View3DPipeGpu:()=>th,ComputeSystemGpu:()=>u,CullResult:()=>U,MipChainSystemGpu:()=>X,produceVisibilityCompaction:()=>k,wgslBindingsPlugin:()=>ef,meshPipeVertexBitGpu:()=>_});var a=r(54537),i=r(12385);let s=`
struct DrawArgs {
  indexCount: u32,
  instanceCount: atomic<u32>,
  firstIndex: u32,
  baseVertex: u32,
  firstInstance: u32,
};
`,n=`
${s}
@group(0) @binding(0) var<storage, read_write> drawCalls: array<DrawArgs>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let k = gid.x;
  if (k >= arrayLength(&drawCalls)) { return; }
  atomicStore(&drawCalls[k].instanceCount, 0u);
}
`,o=`
${s}
struct Frustum { planes: array<vec4<f32>, 6> };

@group(0) @binding(0) var<storage, read>       srcInstances: array<u32>;
@group(0) @binding(1) var<storage, read_write> dstInstances: array<u32>;
@group(0) @binding(2) var<storage, read_write> drawCalls:    array<DrawArgs>;
@group(0) @binding(3) var<storage, read>       store:        array<u32>;
@group(0) @binding(4) var<storage, read>       geomBounds:   array<vec4<f32>>;
@group(0) @binding(5) var<uniform>             frustum:      Frustum;

const STRIDE: u32 = 24u;
const GEOM_LANE: u32 = 18u;
const VIS_LANE: u32 = 19u;
const NO_BOUNDS: u32 = 0xffffffffu;

fn loadMatrix(base: u32) -> mat4x4<f32> {
  return mat4x4<f32>(
    bitcast<f32>(store[base + 0u]),  bitcast<f32>(store[base + 1u]),  bitcast<f32>(store[base + 2u]),  bitcast<f32>(store[base + 3u]),
    bitcast<f32>(store[base + 4u]),  bitcast<f32>(store[base + 5u]),  bitcast<f32>(store[base + 6u]),  bitcast<f32>(store[base + 7u]),
    bitcast<f32>(store[base + 8u]),  bitcast<f32>(store[base + 9u]),  bitcast<f32>(store[base + 10u]), bitcast<f32>(store[base + 11u]),
    bitcast<f32>(store[base + 12u]), bitcast<f32>(store[base + 13u]), bitcast<f32>(store[base + 14u]), bitcast<f32>(store[base + 15u]),
  );
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let instanceCount = arrayLength(&srcInstances);
  if (i >= instanceCount) { return; }

  let id = srcInstances[i];
  if (store[id * STRIDE + VIS_LANE] == 0u) { return; }

  var lo = 0u;
  var hi = arrayLength(&drawCalls) - 1u;
  while (lo < hi) {
    let mid = (lo + hi + 1u) >> 1u;
    if (drawCalls[mid].firstInstance <= i) { lo = mid; } else { hi = mid - 1u; }
  }

  let boundsSlot = store[id * STRIDE + GEOM_LANE];
  if (boundsSlot != NO_BOUNDS) {
    let sphere = geomBounds[boundsSlot * 2u];
    if (sphere.w >= 0.0) {
      let local = loadMatrix(id * STRIDE);
      let center = local * vec4<f32>(sphere.xyz, 1.0);
      let sx = dot(local[0].xyz, local[0].xyz);
      let sy = dot(local[1].xyz, local[1].xyz);
      let sz = dot(local[2].xyz, local[2].xyz);
      let radius = sphere.w * sqrt(max(sx, max(sy, sz)));
      for (var p = 0u; p < 6u; p = p + 1u) {
        let plane = frustum.planes[p];
        if (dot(plane.xyz, center.xyz) + plane.w < -radius) { return; }
      }
    }
  }

  let slot = atomicAdd(&drawCalls[lo].instanceCount, 1u);
  dstInstances[drawCalls[lo].firstInstance + slot] = id;
}
`;var u=class{static extension={type:[a.AgS.WebGPUSystem],name:"compute3d"};_renderer;_zeroPipeline=null;_compactPipeline=null;_zeroBinds=new WeakMap;_compactBinds=new WeakMap;_jobs=[];_jobCount=0;_destroyed=!1;constructor(e){this._renderer=e}contextChange(){this._zeroPipeline=null,this._compactPipeline=null,this._zeroBinds=new WeakMap,this._compactBinds=new WeakMap}renderStart(){this._jobCount=0}dispatch(e,t,r,s,n,o,u,l){if(0===u||0===l)return;let d=this._jobs[this._jobCount];if(!d){let e=new Float32Array(24);d=this._jobs[this._jobCount]={drawCalls:null,src:null,dst:null,store:null,bounds:null,params:new i.c({data:e,usage:a.Sdw.UNIFORM|a.Sdw.COPY_DST,label:"mesh3d_cull_frustum",shrinkToFit:!1}),paramsF32:e,commandCount:0,instanceCount:0}}d.drawCalls=e,d.src=t,d.dst=r,d.store=s,d.bounds=n,d.paramsF32.set(o),d.params.update(),d.commandCount=u,d.instanceCount=l,this._jobCount++}renderEnd(){let e=this._jobCount;if(this._jobCount=0,0===e)return;let t=this._renderer.gpu.device,r=this._renderer.buffer,a=this._zeroPipeline||this._buildPipeline(t,n,"_zeroPipeline"),i=this._compactPipeline||this._buildPipeline(t,o,"_compactPipeline"),s=t.createCommandEncoder(),u=this._jobs,l=s.beginComputePass();l.setPipeline(a);for(let i=0;i<e;i++){let e=u[i],s=r.getGPUBuffer(e.drawCalls);l.setBindGroup(0,this._zeroBindGroup(t,a,s,e.commandCount)),l.dispatchWorkgroups(Math.ceil(e.commandCount/64))}l.end();let d=s.beginComputePass();d.setPipeline(i);for(let a=0;a<e;a++){let e=u[a];d.setBindGroup(0,this._compactBindGroup(t,i,e,r)),d.dispatchWorkgroups(Math.ceil(e.instanceCount/64))}d.end(),t.queue.submit([s.finish()]);for(let t=0;t<e;t++)u[t].drawCalls=null,u[t].src=null,u[t].dst=null,u[t].store=null,u[t].bounds=null}_zeroBindGroup(e,t,r,a){let i=this._zeroBinds.get(r);if(i&&i.commandCount===a)return i.bindGroup;let s=e.createBindGroup({layout:t.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:r,offset:0,size:20*a}}]});return this._zeroBinds.set(r,{bindGroup:s,commandCount:a}),s}_compactBindGroup(e,t,r,a){let i=a.getGPUBuffer(r.src),s=a.getGPUBuffer(r.dst),n=a.getGPUBuffer(r.drawCalls),o=a.getGPUBuffer(r.store),u=a.getGPUBuffer(r.bounds),l=a.getGPUBuffer(r.params),d=this._compactBinds.get(n);if(d&&d.src===i&&d.dst===s&&d.drawCalls===n&&d.store===o&&d.bounds===u&&d.params===l&&d.commandCount===r.commandCount&&d.instanceCount===r.instanceCount)return d.bindGroup;let c=e.createBindGroup({layout:t.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:i,offset:0,size:4*r.instanceCount}},{binding:1,resource:{buffer:s,offset:0,size:4*r.instanceCount}},{binding:2,resource:{buffer:n,offset:0,size:20*r.commandCount}},{binding:3,resource:{buffer:o}},{binding:4,resource:{buffer:u}},{binding:5,resource:{buffer:l}}]});return this._compactBinds.set(n,{bindGroup:c,src:i,dst:s,drawCalls:n,store:o,bounds:u,params:l,commandCount:r.commandCount,instanceCount:r.instanceCount}),c}_buildPipeline(e,t,r){let a=e.createShaderModule({code:t}),i=e.createComputePipeline({layout:"auto",compute:{module:a,entryPoint:"main"}});return this[r]=i,i}destroy(){if(!this._destroyed){for(let e of(this._destroyed=!0,this._jobs))e.params?.destroy();this._jobs=null,this._zeroPipeline=null,this._compactPipeline=null,this._zeroBinds=new WeakMap,this._compactBinds=new WeakMap,this._jobCount=0}}},l=r(89620),d=r(35240),c=r(1260),p=r(92588),f=r(44254),h=r(89983),m=r(74342);let g=new a.dZd({buffer:new i.c({data:new Int32Array(1),usage:a.Sdw.STORAGE|a.Sdw.COPY_DST|a.Sdw.COPY_SRC,label:"EmptyBufferResource",shrinkToFit:!1})});var b=r(23101);function v(e){let t=[];for(let[r,a]of(t.push(`fn ${e.name}(index: u32) -> ${e.struct} {`),t.push(`  let base = ${e.base};`),t.push(`  var m: ${e.struct};`),(0,b.h)(e.fields,e.read)))for(let i of(t.push(`  let t${r} = ${e.load(`base + ${r}`)};`),a))t.push(`  m.${i.name} = ${function(e,t){if("mat2x2<f32>"===e.type)return`mat2x2<f32>(bitcast<vec2<f32>>(${t}.xy), bitcast<vec2<f32>>(${t}.zw))`;let r=`${t}${e.swizzle}`;return"u32"===e.scalar?r:`bitcast<${e.type}>(${r})`}(i,`t${r}`)};`);return t.push("  return m;"),t.push("}"),t.join("\n")}var x=r(92741);let y={collectData(e){if(!(0,x.D3)(e.bits))return;let t=(0,x.sU)(e.bits,"gpu",e.inputs.instanceLayout,e.template);e.bits=[...e.bits,function(e){let{layout:t,loaded:r,varyings:a}=e,i={},s=["let instance = getInstance(inst.id);"],n=["var instance: Instance;"];for(let e of a){let r=t.struct[e],a=(0,x.Jg)(e),o="vec4<u32>"===r?`instance.${e}`:`bitcast<vec4<u32>>(instance.${e})`,u="vec4<u32>"===r?`input.${a}`:`bitcast<${r}>(input.${a})`;i[a]="vec4<u32>",s.push(`output.${a} = ${o};`),n.push(`instance.${e} = ${u};`)}return{name:`instanceAccess:${t.key}`,interStage:i,bindings:{pipe:{uInstanceStorage:{type:"storage<vec4<u32>>",visibility:"vertex"}}},gpu:{vertex:{header:v({name:"getInstance",struct:"Instance",fields:t.struct,read:r,base:`index * ${t.stride/4}u`,load:e=>`uInstanceStorage[${e}]`}),storeAccess:s.join("\n  ")},fragment:a.length?{storeAccess:n.join("\n  ")}:void 0}}}(t)]}},_={name:"meshPipeVertex",gpu:{vertex:{fetch:`let inst = uRenderableInstanceStorage[instanceIndex];
  let renderable = uRenderableStorage[inst.id];
  vMaterialIndex = renderable.materialIndex;
  modelMatrix = uRenderableStorage[0].transform * renderable.transform;`}}};function w(e){let t=e?8:4;return{name:e?"morphTargetNormal":"morphTarget",requires:[_],structs:{GeometryData:m.IN},bindings:{pipe:{uMorphStorage:"storage<f32>",uGeometryStorage:"storage<GeometryData>"}},gpu:{vertex:{deform:`
        if (renderable.morphWeightIndex != 0u) {
          let geometryData = uGeometryStorage[renderable.geometryDataIndex];
          let vidLocal = vertexIndex - geometryData.baseVertex;
          let morphDeltaBase = geometryData.morphDeltaBase + vidLocal * geometryData.morphTargetCount * ${t}u;
          var morphedPosition = position.xyz;${e?"\n          var morphedNormal = normal;":""}
          for (var morphIndex = 0u; morphIndex < geometryData.morphTargetCount; morphIndex = morphIndex + 1u) {
            let weight = uMorphStorage[renderable.morphWeightIndex + morphIndex];
            if (weight != 0.0) {
              let deltaOffset = morphDeltaBase + morphIndex * ${t}u;
              morphedPosition += vec3<f32>(
                uMorphStorage[deltaOffset],
                uMorphStorage[deltaOffset + 1u],
                uMorphStorage[deltaOffset + 2u],
              ) * weight;${e?`
              morphedNormal += vec3<f32>(
                uMorphStorage[deltaOffset + 4u],
                uMorphStorage[deltaOffset + 5u],
                uMorphStorage[deltaOffset + 6u],
              ) * weight;`:""}
            }
          }
          position = vec4<f32>(morphedPosition, position.w);${e?"\n          normal = normalize(morphedNormal);":""}
        }
      `}}}}let S=w(!1),B=w(!0),D={name:"skinning",requires:[_],attributes:{aJoints:"uint8x4",aWeights:"float32x4"},structs:{BoneMatrix:m.Rx},bindings:{pipe:{uBonePitStorage:"storage<BoneMatrix>"}},gpu:{vertex:{header:`
        fn getBoneRows(idx: u32, bonePitIndex: u32) -> mat3x4<f32> {
            return uBonePitStorage[(bonePitIndex) + idx].rows;
        }
      `,deform:`
        var skinRows =
            getBoneRows(input.aJoints.x, renderable.bonePitIndex) * input.aWeights.x +
            getBoneRows(input.aJoints.y, renderable.bonePitIndex) * input.aWeights.y +
            getBoneRows(input.aJoints.z, renderable.bonePitIndex) * input.aWeights.z +
            getBoneRows(input.aJoints.w, renderable.bonePitIndex) * input.aWeights.w;

        position = vec4<f32>(dot(skinRows[0], position), dot(skinRows[1], position), dot(skinRows[2], position), position.w);
        normal = vec3<f32>(dot(skinRows[0].xyz, normal), dot(skinRows[1].xyz, normal), dot(skinRows[2].xyz, normal));
        tangent = vec3<f32>(dot(skinRows[0].xyz, tangent), dot(skinRows[1].xyz, tangent), dot(skinRows[2].xyz, tangent));
      `}}},C=[],I={name:"meshPipe",structs:{Renderable:m.G8,RenderableInstance:m.p9,BoneMatrix:m.Rx,GeometryData:m.IN},bindings:{pipe:{uRenderableStorage:{type:"storage<Renderable>",visibility:"vertex"},uRenderableInstanceStorage:{type:"storage<RenderableInstance>",visibility:"vertex"},uBonePitStorage:{type:"storage<BoneMatrix>",visibility:"vertex"},uMorphStorage:{type:"storage<f32>",visibility:"vertex"},uGeometryStorage:{type:"storage<GeometryData>",visibility:"vertex"}}}};function M(e){let t=e.geometry;return C.length=0,C.push(I,_,(0,h.z)(t.attributes.aPosition.format)),e._morph&&C.push(t.hasMorphNormals?B:S),e.skeleton&&C.push(D),C}let $=[y];function G(e){return new a.TX4({uRenderableStorage:g,uRenderableInstanceStorage:g,uBonePitStorage:e.bonePit.bufferResource,uMorphStorage:g,uGeometryStorage:g,uInstanceStorage:g})}let P={atlas:null,indexCount:void 0,firstIndex:void 0,baseVertex:void 0};var R=class{_materialSystem;constructor(e){this._materialSystem=e}build(e){let{renderables:t,globalBindGroup:r,commandList:a,drawData:i,passBit:s,batch:n,view3d:o}=e,u=t.count;if(0===u)return;a.clear();let l=t.indices,d=t.items,c=d[l[0]],h=c._passCache[s],m=c.geometry._geometryAtlasAllocation||P,g=h.batchKey,b=m.atlas?m.atlas.geometry:c.geometry,v=h.shader,x=(0,p.Q)(g,h.state),y=h.topology,_=c.material,w=h.bindsMaterial,S=0,B=0,D=0,C=_,I=!1;w&&a.captureMaterialTextures(_);for(let e=1;e<u;e++){let t=(h=(c=d[l[e]])._passCache[s]).batchKey,u=c.material,G=t!==g;if(!G&&(!w||u===_))continue;let R=!G&&_._textureSetId===u._textureSetId;if(R){if(I){_=u;continue}if(a.count-D+2>16){a.count=D,S=B,I=!0;let e=d[l[B]];v=e._passCache[s].mergedShader??=this._materialSystem.compilePassShader(e.material,o.passByBit[s],o,M(e),{inputs:(0,f.i)(e),form:"merged",bind:!1,plugins:$,instanceLayout:n.instanceStoreBuffer?.layout}).shader,_=u;continue}}let T=a.next();T.geometry=b,T.shader=v,T.globalBindGroup=r,T.batchBindGroup=w?I?C._getMergedBindGroup():_._getBindGroup():void 0,T.state=x,T.topology=y,T.batchKey=g,T.textureSetId=w?C._textureSetId:0,T.merged=w&&I,a.captureGeometry(b);let O=(a.count-1)*5,V=i.ensureCapacity(a.count);V[O]=m.indexCount??(b.indexCount||b.indexBuffer.data.length),V[O+1]=e-S,V[O+2]=m.firstIndex||0,V[O+3]=m.baseVertex||0,V[O+4]=S,S=e;let j=u!==_;_=u,R||(G&&(m=c.geometry._geometryAtlasAllocation||P,g=t,b=m.atlas?m.atlas.geometry:c.geometry,x=(0,p.Q)(t,h.state),y=h.topology,w=h.bindsMaterial),v=h.shader,B=e,D=a.count,C=u,I=!1),w&&(j||G)&&(R?a.refreshMaterialBindings(u):a.captureMaterialTextures(u))}{let e=a.next();e.geometry=b,e.shader=v,e.globalBindGroup=r,e.batchBindGroup=w?I?C._getMergedBindGroup():_._getBindGroup():void 0,e.state=x,e.topology=y,e.batchKey=g,e.textureSetId=w?C._textureSetId:0,e.merged=w&&I,a.captureGeometry(b);let t=(a.count-1)*5,s=i.ensureCapacity(a.count);s[t]=m.indexCount??(b.indexCount||b.indexBuffer.data.length),s[t+1]=u-S,s[t+2]=m.firstIndex||0,s[t+3]=m.baseVertex||0,s[t+4]=S}a.endBuild()}},T=r(83984),O=r(82246),V=r(45142);let j=new Float32Array(24),L=4e3;function k(e,t,r,a,i){if(i.lastVisibilityDirtyId!==r._visibilityDirtyId){if(i.lastVisibilityDirtyId=r._visibilityDirtyId,i.direct||t.view.count<4e3)return void E(t,r,null,i);e.dispatch(i.indirectDrawData.drawCallsBuffer,t.gpuData.instanceBuffer.buffer,i.survivors.buffer,r.storeBuffer.buffer,a,j,t.commandList.count,t.view.count)}}function E(e,t,r,a){let i=e.gpuData.instanceBuffer.data,s=a.survivors,n=a.indirectDrawData,o=s.data,u=n.drawCalls,l=e.commandList.count,d=e.view.count,c=t.storeBuffer.visible;null!==r&&t._ensureSpheres();let p=t.storeBuffer.boundingSpheres,f=null!==r,h=f?(0,O.YM)(r,t.storeBuffer.data):j,m=h[0],g=h[1],b=h[2],v=h[3],x=h[4],y=h[5],_=h[6],w=h[7],S=h[8],B=h[9],D=h[10],C=h[11],I=h[12],M=h[13],$=h[14],G=h[15],P=h[16],R=h[17],T=h[18],V=h[19],L=h[20],k=h[21],E=h[22],A=h[23],z=!1;for(let e=0;e<l;e++){let t=u[5*e+4],r=e+1<l?u[(e+1)*5+4]:d,a=t;for(let e=t;e<r;e++){let t=i[e];if(0!==c[t]){if(f){let e=4*t,r=p[e+3];if(r>=0){let t=p[e],a=p[e+1],i=p[e+2];if(m*t+g*a+b*i+v<-r||x*t+y*a+_*i+w<-r||S*t+B*a+D*i+C<-r||I*t+M*a+$*i+G<-r||P*t+R*a+T*i+V<-r||L*t+k*a+E*i+A<-r)continue}}o[a++]=t}}let s=a-t;u[5*e+1]!==s&&(u[5*e+1]=s,z=!0)}z&&a.countsDirtyId++,s.upload(d),a.direct||n.upload(l)}var A=r(82662),z=class extends A.e{drawCallsBuffer;constructor(e="DrawCalls",t=128){super(t),this.drawCallsBuffer=new i.c({data:this.drawCalls,usage:a.Sdw.INDIRECT|a.Sdw.STORAGE|a.Sdw.COPY_DST|a.Sdw.COPY_SRC,label:e,shrinkToFit:!1})}ensureCapacity(e){let t=this.drawCalls,r=super.ensureCapacity(e);return r!==t&&(this.drawCallsBuffer.data=r),r}upload(e){this.drawCallsBuffer.update(5*e*4)}copyCommandsFrom(e,t){this.ensureCapacity(t).set(e.drawCalls.subarray(0,5*t)),this.upload(t)}unload(){this.drawCallsBuffer?.unload()}destroy(){this.drawCallsBuffer&&(this.drawCallsBuffer.destroy(),this.drawCallsBuffer=null,super.destroy())}},F=r(56636),U=class{survivors=new F.k("survivors");indirectDrawData=new z("survivorDrawCalls");bundle=null;direct=!1;countsDirtyId=0;lastBundleCountsDirtyId=-1;lastCommandListDirtyId=-1;lastRangesDirtyId=-1;lastBundleDirtyId=-1;lastCameraBindGroup=null;lastVisibilityDirtyId=-1;sync(e,t){this.direct!==t&&(this.direct=t,this.bundle=null,this.lastVisibilityDirtyId=-1);let r=e.commandList.dirtyId,a=e.rangesDirtyId;if(this.lastCommandListDirtyId===r&&this.lastRangesDirtyId===a)return!1;let i=this.lastCommandListDirtyId===r,s=this.indirectDrawData.drawCalls,n=this.survivors.data;return this.indirectDrawData.copyCommandsFrom(e.drawData,e.commandList.count),this.survivors.ensureSize(e.view.count),(!i||this.direct||s!==this.indirectDrawData.drawCalls||n!==this.survivors.data)&&(this.bundle=null),this.lastCommandListDirtyId=r,this.lastRangesDirtyId=a,this.lastVisibilityDirtyId=-1,!0}isBundleStale(e,t){return this.lastBundleDirtyId!==e.gpuData.bundleDirtyId||this.lastCameraBindGroup!==t||this.direct&&this.lastBundleCountsDirtyId!==this.countsDirtyId}claimBundleRecorded(e,t){this.lastBundleDirtyId=e.gpuData.bundleDirtyId,this.lastCameraBindGroup=t,this.lastBundleCountsDirtyId=this.countsDirtyId}unload(){this.bundle=null,this.lastCommandListDirtyId=-1,this.lastRangesDirtyId=-1,this.lastBundleDirtyId=-1,this.lastCameraBindGroup=null,this.lastBundleCountsDirtyId=-1,this.lastVisibilityDirtyId=-1,this.survivors.unload(),this.indirectDrawData.unload()}reset(){this.unload()}destroy(){this.bundle=null,this.survivors.destroy(),this.indirectDrawData.destroy()}},N=class{_byBatch=Object.create(null);ensure(e){return this._byBatch[e.uid]??=a.ZxI.get(U)}get(e){return this._byBatch[e.uid]}removeDetached(e){for(let t in this._byBatch){let r=+t,i=!1;for(let t=0;t<e.length;t++)if(e[t].uid===r){i=!0;break}i||(a.ZxI.return(this._byBatch[r]),delete this._byBatch[r])}}release(){for(let e in this._byBatch)a.ZxI.return(this._byBatch[e]),delete this._byBatch[e]}};let W=new a.Tz_({});var H=class{bindGroup;_meshPipe;_view3d;_renderer;_indirectFirstInstance;_lastAtlasBufferVersion=-1;_lastMorphStoreBufferVersion=-1;_lastGeometryStoreBufferVersion=-1;_lastBatchesDirtyId=-1;_culls=Object.create(null);constructor(e,t){this._meshPipe=e,this._view3d=e.view3d,this._renderer=t,this._indirectFirstInstance=t.gpu.device.features.has("indirect-first-instance"),this.bindGroup=G(e)}computeBatchKey(e,t){let r=e._passCache[t];return this._renderer.pipeline.getPipelineKey(e.geometry,r.shader.gpuProgram,r.state,r.topology,r.shader._overrides??W)}compilePassShader(e,t,r){return this._renderer.material3d.compilePassShader(e.material,r,this._view3d,M(e),{inputs:(0,f.i)(e),bind:!1,plugins:$,instanceLayout:t.instanceStoreBuffer?.layout})}update(){let{atlasPool:e,geometryDataStoreBuffer:t,morphStoreBuffer:r}=this._renderer.mesh3d;t.update(),e.update(),(this._lastAtlasBufferVersion!==e.bufferVersion||this._lastMorphStoreBufferVersion!==r.bufferVersion||this._lastGeometryStoreBufferVersion!==t.bufferVersion)&&(this._lastAtlasBufferVersion=e.bufferVersion,this._lastMorphStoreBufferVersion=r.bufferVersion,this._lastGeometryStoreBufferVersion=t.bufferVersion,this._meshPipe.invalidateDrawCaches());let a=this.bindGroup;a.setResource(this._meshPipe.bonePit.bufferResource,"uBonePitStorage"),a.setResource(r.bufferResource,"uMorphStorage"),a.setResource(t.bufferResource,"uGeometryStorage");let i=this._meshPipe.batchesDirtyId;if(this._lastBatchesDirtyId!==i){this._lastBatchesDirtyId=i;let e=this._meshPipe.batches,t=this._culls;for(let r in t)t[r].removeDetached(e)}}cullResultFor(e,t){return this._culls[e]?.get(t)}releasePass(e){this._culls[e]?.release(),delete this._culls[e]}prepare(e,t){if(!e.cacheable)return;let r=this._view3d,a=this._renderer,i=this._renderer.mesh3d.batcher,s=e.passBit,n=this._culls[e.passUid]??=new N,o=(0,O._G)(e.mode===T.l.DEPTH?"shadow":"shaded"),u=this._renderer.mesh3d.geometryDataStoreBuffer.buffer,l=e.cullFrustum.planesData;for(let e of this._meshPipe.batches){if(!e.renderData._worldVisible)continue;let d=e.drawLists[s];if(!d)continue;let c=d.view;if(0===c.count)continue;if(d.nextBuild(r._updateTick)){let a=d.gpuData;a.instanceBuffer.populateIds(c),i.build({renderables:c,globalBindGroup:t.globalBindGroup,commandList:d.commandList,drawData:d.drawData,passBit:s,batch:e,view3d:r}),a.instanceBuffer.upload(c.count)}d.claimDrawBuilt();let p=c.count<=o;this._checkIndirect(p);let f=n.ensure(e);f.sync(d,p);let h=(0,O.b3)(e,!p);if("off"===h){k(a.compute3d,d,e,u,f);continue}if("cpu"===h){E(d,e,l,f);continue}let m=(0,O.YM)(l,e.storeBuffer.data);a.compute3d.dispatch(f.indirectDrawData.drawCallsBuffer,d.gpuData.instanceBuffer.buffer,f.survivors.buffer,e.storeBuffer.buffer,u,m,d.commandList.count,c.count)}}draw(e,t){let r=this._view3d,a=this._renderer,i=a.encoder,s=this._renderer.mesh3d.batcher,n=a.gc.now,{passBit:o,cameraData:u,cacheable:l}=e,d=this._culls[e.passUid]??=new N,c="distance"===e.sort,p=e.cullFrustum.planesData,f=this._renderer.mesh3d.geometryDataStoreBuffer.buffer,h=(0,O._G)(e.mode===T.l.DEPTH?"shadow":"shaded"),m=this.bindGroup,g=0;for(let b of this._meshPipe.batches){if(!b.renderData._worldVisible)continue;let v=b.drawLists[o];if(!v)continue;let x=v.view;if(0===x.count){if(v.claimDrawEmpty(),l){let e=d.get(b);e&&(e.bundle=null,e.claimBundleRecorded(v,u.bindGroup))}continue}let y=d.ensure(b);if(l){let t=y.bundle;(!t||y.isBundleStale(v,u.bindGroup)||!i.isBundleValid(t))&&(q(m,b,y),i.beginBundle(e.mode===T.l.DEPTH?`shadow cascade batch ${b.uid}`:`view3d pass ${o} batch ${b.uid}`),y.direct?v.commandList.replayDirect(i,y.indirectDrawData,u,m):v.commandList.replay(i,a.buffer,y.indirectDrawData,u,m,0,v.commandList.bodyCount),y.bundle=i.endBundle(),y.claimBundleRecorded(v,u.bindGroup))}else{let e=!0;c?((0,V.N)(x,b.storeBuffer.data,u.position),e=v.isDrawStale()||v.isOrderStale()):v.nextBuild(r._updateTick,!0);let i=v.gpuData;e&&(i.instanceBuffer.populateIds(x),s.build({renderables:x,globalBindGroup:t.globalBindGroup,commandList:v.commandList,drawData:v.drawData,passBit:o,batch:b,view3d:r}),i.instanceBuffer.upload(x.count));let n=x.count<=h;this._checkIndirect(n),y.sync(v,n),q(m,b,y);let l=(0,O.b3)(b,!c&&!n);if("gpu"===l){let e=(0,O.YM)(p,b.storeBuffer.data);a.compute3d.dispatch(y.indirectDrawData.drawCallsBuffer,i.instanceBuffer.buffer,y.survivors.buffer,b.storeBuffer.buffer,f,e,v.commandList.count,v.view.count)}else E(v,b,"cpu"===l?p:null,y)}if(v.claimDrawBuilt(),l){let e=v.commandList;e.touch(n),Y[g++]=y.bundle,!y.direct&&e.count>e.bodyCount&&(q(m,b,y),e.replay(i,a.buffer,y.indirectDrawData,u,m,e.bodyCount))}else y.direct?v.commandList.replayDirect(i,y.indirectDrawData,u,m):v.commandList.replay(i,a.buffer,y.indirectDrawData,u,m)}g>0&&(i.executeBundle(Y),Y.length=0)}destroy(){for(let e in this.bindGroup.destroy(),this._culls)this._culls[e].release();this._culls=null}_checkIndirect(e){if(!e&&!this._indirectFirstInstance)throw Error("@pixi/3d draws meshes with the WebGPU 'indirect-first-instance' feature, which this device doesn't have.")}};function q(e,t,r){e.setResource(t.storeBuffer.bufferResource,"uRenderableStorage"),e.setResource(r.survivors.bufferResource,"uRenderableInstanceStorage"),e.setResource(t.instanceStoreBuffer?.bufferResource??g,"uInstanceStorage")}let Y=[];a.L3G.register({clear:()=>{Y.length=0}});var K=class{static extension={type:[a.AgS.WebGPUSystem],name:"mesh3d"};_morphStoreBuffer=null;_geometryDataStoreBuffer=null;_atlasPool=null;_batcher=null;_renderer;constructor(e){this._renderer=e}createMeshAdaptor(e){return new H(e,this._renderer)}get morphStoreBuffer(){return this._morphStoreBuffer??=new c.E}get geometryDataStoreBuffer(){return this._geometryDataStoreBuffer??=new d.W}get atlasPool(){return this._atlasPool??=l.e.from({rebaseIndices:!1})}get batcher(){return this._batcher??=new R(this._renderer.material3d)}destroy(){this._morphStoreBuffer?.destroy(),this._morphStoreBuffer=null,this._geometryDataStoreBuffer?.destroy(),this._geometryDataStoreBuffer=null,this._atlasPool=null,this._batcher=null}},Z=r(27203);let J=`
  var<private> pos: array<vec2<f32>, 3> = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(-1.0, 3.0), vec2<f32>(3.0, -1.0));

  struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) texCoord: vec2<f32>,
  };

  @vertex
  fn vertexMain(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
    var output: VertexOutput;
    output.texCoord = pos[vertexIndex] * vec2<f32>(0.5, -0.5) + vec2<f32>(0.5);
    output.position = vec4<f32>(pos[vertexIndex], 0.0, 1.0);
    return output;
  }

  @group(0) @binding(0) var imgSampler: sampler;
  @group(0) @binding(1) var img: texture_2d<f32>;

  @fragment
  fn fragmentMain(@location(0) texCoord: vec2<f32>) -> @location(0) vec4<f32> {
    return textureSample(img, imgSampler, texCoord);
  }
`;var X=class{static extension={type:[a.AgS.WebGPUSystem],name:"mipChain3d"};_renderer;_shaderModule=null;_sampler=null;_pipelines=Object.create(null);_cache=Object.create(null);constructor(e){this._renderer=e}contextChange(){this.destroy()}generate(e){if(e.mipLevelCount<=1)return;let t=this._renderer.gpu.device,r=this._renderer.encoder.commandEncoder,a=this._pipeline(t,e.format),{bindGroups:i,dstViews:s}=this._cache[e.uid]||this._buildCacheEntry(e);for(let e=0;e<s.length;e++){let t=r.beginRenderPass({colorAttachments:[{view:s[e],loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:0}}]});t.setPipeline(a),t.setBindGroup(0,i[e]),t.draw(3),t.end()}}_buildCacheEntry(e){let t=this._renderer.gpu.device,r=this._pipeline(t,e.format),a=this._renderer.texture.getGpuSource(e),i=[],s=[],n=r.getBindGroupLayout(0);for(let r=1;r<e.mipLevelCount;r++)s.push(a.createView({baseMipLevel:r,mipLevelCount:1,dimension:"2d"})),i.push(t.createBindGroup({layout:n,entries:[{binding:0,resource:this._sampler},{binding:1,resource:a.createView({baseMipLevel:r-1,mipLevelCount:1,dimension:"2d"})}]}));let o={bindGroups:i,dstViews:s};return this._cache[e.uid]=o,o}_pipeline(e,t){let r=this._pipelines[t];if(r)return r;this._shaderModule||=e.createShaderModule({code:J}),this._sampler||=e.createSampler({minFilter:"linear"});let a=e.createRenderPipeline({layout:"auto",vertex:{module:this._shaderModule,entryPoint:"vertexMain"},fragment:{module:this._shaderModule,entryPoint:"fragmentMain",targets:[{format:t}]}});return this._pipelines[t]=a,a}destroy(){this._shaderModule=null,this._sampler=null,this._pipelines=Object.create(null),this._cache=Object.create(null)}},Q=r(18356),ee=r(55464),et=r(84897);function er(e){return Number.isInteger(e)?`${e}.0`:`${e}`}function ea(e){var t,r;let a,i;return{name:`shadow:${e}`,bindings:{global:{uShadowMap:"texture_depth_2d_array",uShadowSampler:"sampler_comparison",uShadowData:`array<vec4<f32>, ${6*ee.Ou}>`}},gpu:{header:`
    fn sampleShadowAtIndex(
      idx: i32,
      worldPos: vec3<f32>,
      normal: vec3<f32>,
      NdotL: f32,
    ) -> f32 {
      let slot = idx * 6;
      let lightSpaceMatrix = mat4x4<f32>(
        global.uShadowData[slot],
        global.uShadowData[slot + 1],
        global.uShadowData[slot + 2],
        global.uShadowData[slot + 3],
      );
      let sp = global.uShadowData[slot + 4];

      let biasedPos = worldPos + normal * (sp.y * (1.0 - NdotL));
      let lsp = lightSpaceMatrix * vec4<f32>(biasedPos, 1.0);
      let proj = lsp.xyz / lsp.w;

      let uv = proj.xy * vec2<f32>(0.5, -0.5) + vec2<f32>(0.5);

      if (any(uv < vec2<f32>(0.0)) || any(uv > vec2<f32>(1.0)) || proj.z < 0.0 || proj.z > 1.0) {
        return 1.0;
      }

      let d = proj.z - sp.x / lsp.w;

${a=(t=et.u[e]).some(([e,t])=>0!==e||0!==t),i=[],a&&i.push("      let texel = 1.0 / sp.z;"),t.forEach(([e,t],r)=>{let a=0===e&&0===t?"uv":`uv + vec2<f32>(${er(e)}, ${er(t)}) * texel`;i.push(`      ${0===r?"var s = ":"s += "}textureSampleCompareLevel(uShadowMap, uShadowSampler, ${a}, idx, d);`)}),i.push(1===t.length?"      return s;":`      return s / ${er(t.length)};`),i.join("\n")}
    }

    fn calculateShadow(
      shadowDataIndex: f32,
      cascadeCount: f32,
      worldPos: vec3<f32>,
      normal: vec3<f32>,
      NdotL: f32
    ) -> f32 {
      let baseIndex = i32(shadowDataIndex);

      if (baseIndex == -1) {
        return 1.0;
      }

      let last = i32(cascadeCount) - 1;

      if (last < 1) {
        return sampleShadowAtIndex(baseIndex, worldPos, normal, NdotL);
      }

      let viewDepth = -(camera.uViewMatrix * vec4<f32>(worldPos, 1.0)).z;
      let splits = global.uShadowData[baseIndex * 6 + 5].xyz;

      let crossed = step(splits, vec3<f32>(viewDepth));
      let cascadeIndex = i32(min(dot(crossed, vec3<f32>(1.0)), f32(last)));

      let shadow = sampleShadowAtIndex(baseIndex + cascadeIndex, worldPos, normal, NdotL);

${0===(r=Q.M1[e])?"      return shadow;":`      if (cascadeIndex == last) {
        return shadow;
      }

      let hot = vec3<f32>(f32(cascadeIndex == 0), f32(cascadeIndex == 1), f32(cascadeIndex == 2));
      let splitFar = dot(splits, hot);
      let splitNear = dot(splits, vec3<f32>(hot.y, hot.z, 0.0));

      let band = max((splitFar - splitNear) * ${er(r)}, 1e-4);
      let blend = saturate((viewDepth - splitFar + band) / band);

      if (blend <= 0.0) {
        return shadow;
      }

      let next = sampleShadowAtIndex(baseIndex + cascadeIndex + 1, worldPos, normal, NdotL);

      return mix(shadow, next, blend);`}
    }
  `}}}let ei={hard:ea("hard"),pcf:ea("pcf"),"pcf-high":ea("pcf-high")},es={float32:"f32",float32x2:"vec2<f32>",float32x3:"vec3<f32>",float32x4:"vec4<f32>",sint32:"i32",sint32x2:"vec2<i32>",sint32x3:"vec3<i32>",sint32x4:"vec4<i32>",uint32:"u32",uint32x2:"vec2<u32>",uint32x3:"vec3<u32>",uint32x4:"vec4<u32>",float16x2:"vec2<f32>",float16x4:"vec4<f32>",unorm8x2:"vec2<f32>",unorm8x4:"vec4<f32>",snorm8x2:"vec2<f32>",snorm8x4:"vec4<f32>",uint8x2:"vec2<u32>",uint8x4:"vec4<u32>",sint8x2:"vec2<i32>",sint8x4:"vec4<i32>",unorm16x2:"vec2<f32>",unorm16x4:"vec4<f32>",snorm16x2:"vec2<f32>",snorm16x4:"vec4<f32>",uint16x2:"vec2<u32>",uint16x4:"vec4<u32>",sint16x2:"vec2<i32>",sint16x4:"vec4<i32>"},en={collectData(e){e.data.attributes=function(e){let t=Object.create(null);for(let i of e)if(i.attributes)for(let[e,s]of Object.entries(i.attributes))if(e in t){var r;t[e]!==s&&(r=t[e],(0,a.R8M)(`[collectAttributes] Attribute "${e}" redefined with different format: "${r}" \u{2192} "${s}". Keeping original.`))}else t[e]=s;return t}(e.bits)},injectCode(e){let t=function(e){let t=Object.keys(e);if(0===t.length)return"";let r=[];r.push("struct VertexInput {");let i=0;for(let s of t){let t=function(e){let t=es[e];return t||((0,a.R8M)(`[compileAttributesWgsl] Unknown vertex format: "${e}"`),"vec4<f32>")}(e[s]);r.push(`  @location(${i++}) ${s}: ${t},`)}return r.push("}"),r.join("\n")}(e.data.attributes);return{header:t,vertexAttributesParam:t&&"input: VertexInput,"}}};var eo=r(68246),eu=r(67882);function el(e,t,r){(0,a.R8M)(`[collectBindings] Binding "${e}" redefined with different type: "${r}" \u{2192} "${t}". Keeping original.`)}function ed(e,t){let r=Object.create(null);(0,eu.a)(t).forEach(({name:e},t)=>{r[e]={groupIndex:t,bindingIndex:0,resources:Object.create(null),storages:Object.create(null),uniformBuffers:Object.create(null),uniformGroups:Object.create(null)}});let i=Object.create(null);for(let t of e)if(t.structs)for(let[e,r]of Object.entries(t.structs))e in i||(i[e]=r);for(let t of e)if(t.bindings)for(let[e,o]of Object.entries(t.bindings)){if(!o)continue;let u=e in r;for(let{name:l,spec:d,uniformGroup:c}of(0,eo.vu)(o,e)){var s,n;let o=(0,eo.Ac)(d);if(eo.Rx.has(o)){if(u){let t=r[e].resources;l in t?t[l]!==o&&el(l,o,t[l]):t[l]=o}}else if((0,eo.yp)(o)){if(u){let i=(0,eo.BI)(o);if(!i){s=t.name,(0,a.R8M)(`[collectBindings] Bit "${s}" binding "${l}" has invalid storage type: "${o}". Expected format: storage<StructName>`);continue}let n=r[e].storages;l in n||(n[l]=i)}}else if((0,eo.NI)(o)){if(u){let s=(0,eo.wE)(o);if(!s){n=t.name,(0,a.R8M)(`[collectBindings] Bit "${n}" binding "${l}" has invalid uniform buffer type: "${o}". Expected format: uniform<StructName>`);continue}let u=r[e].uniformBuffers;l in u?u[l]!==s&&el(l,s,u[l]):(u[l]=s,i[s]??={})}}else{let t=u?c:e,a=(0,eo.ZH)(t);a in i||(i[a]={});let s=i[a];s[l]&&s[l]!==o?el(l,o,s[l]):s[l]=o,u&&(r[e].uniformGroups[t]=!0)}}}return{structs:i,bindGroups:r}}function ec(e){let{bindGroups:t}=e,r=Object.create(null);for(let e in t){let a=t[e],i=[],s=a.bindingIndex;for(let t in a.uniformGroups[e]&&i.push({name:e,binding:s++,kind:"uniform",type:(0,eo.ZH)(e)}),a.resources)i.push({name:t,binding:s++,kind:"resource",type:a.resources[t]});for(let e in a.storages)i.push({name:e,binding:s++,kind:"storage",type:a.storages[e]});for(let e in a.uniformBuffers)i.push({name:e,binding:s++,kind:"uniform",type:a.uniformBuffers[e]});for(let t in a.uniformGroups)t!==e&&i.push({name:t,binding:s++,kind:"uniform",type:(0,eo.ZH)(t)});r[e]={groupIndex:a.groupIndex,entries:i}}return r}function ep(e){let{structs:t,bindGroups:r}=e;for(let e in r){let{uniformBuffers:a}=r[e];for(let e in a){let r=a[e];if(0===Object.keys(t[r]??{}).length)throw Error(`[emitBindingsWgsl] Binding "${e}" is "uniform<${r}>", but no bit declares fields for a "${r}" struct.`)}}let a=[];for(let e in t){let r=t[e];for(let[t,i]of(a.push(`struct ${e} {`),Object.entries(r)))a.push(`  ${t}: ${i},`);a.push("}")}let i=ec(e);for(let e in i){let{groupIndex:t,entries:r}=i[e];for(let e of r){let r=`@group(${t}) @binding(${e.binding})`;"uniform"===e.kind?a.push(`${r} var<uniform> ${e.name}: ${e.type};`):"resource"===e.kind?a.push(`${r} var ${e.name}: ${e.type};`):a.push(`${r} var<storage, read> ${e.name}: array<${e.type}>;`)}}return a.join("\n")}let ef={collectData(e){e.data.bindings=ed(e.bits,e.template),e.data.structs=e.data.bindings.structs},injectCode:e=>({header:ep(e.data.bindings)})};var eh=r(5086);let em={collectData(e){e.templateString.includes("{{fragmentWriteOutputs}}")&&(e.data.outputs=(0,eh.r)(e.bits))},injectCode(e){let t=e.data.outputs;if(!t)return{};let r=e.outputLocations;return{header:function(e,t){let r=["struct Outputs {"];for(let t in e)r.push(`  ${t}: ${e[t]},`);r.push("}","","struct FragmentOutput {");for(let a=0;a<t.length;a++)e[t[a]]&&r.push(`  @location(${a}) ${t[a]}: ${e[t[a]]},`);return r.push("}"),r.join("\n")}(t,r),fragmentDeclareOutputs:"var outputs: Outputs;",fragmentWriteOutputs:`return FragmentOutput(${r.filter(e=>t[e]).map(e=>`outputs.${e}`).join(", ")});`}}};function eg(e,t){return`${e}${t.charAt(0).toUpperCase()+t.slice(1)}`}var eb=r(33607);let ev={collectData(e){var t=e.templateString;for(let e of(0,eb.m)(t))if(!("header"===e||"textureGetters"===e||e.startsWith("vertex")||e.startsWith("fragment"))){let t=eg("vertex",e),r=eg("fragment",e);(0,a.R8M)(`[compileShader] Template slot {{${e}}} is not prefixed with "vertex" or "fragment". Did you mean {{${t}}} or {{${r}}}?`)}e.data.headers=e.bits.map(e=>e.gpu?.header).filter(e=>!!e?.trim())},injectCode:e=>({header:e.data.headers.join("\n\n")})},ex=new Set(["position","frontFacing","sampleIndex","sampleMask"]);function ey(e){return"i32"===e||"u32"===e||e.includes("<i32>")||e.includes("<u32>")}let e_={collectData(e){e.data.interStage=function(e){let t=Object.create(null);for(let i of e)if(i.interStage){for(let[e,s]of Object.entries(i.interStage))if(!ex.has(e))if(e in t){var r;t[e]!==s&&(r=t[e],(0,a.R8M)(`[compileInterStageWgsl] Inter-stage variable "${e}" redefined with different type: "${r}" \u{2192} "${s}". Keeping original.`))}else t[e]=s}return t}(e.bits)},injectCode:e=>({header:function(e){let t=[],r=Object.keys(e);t.push("struct VertexOutput {"),t.push("  @builtin(position) position: vec4<f32>,");let a=0;for(let i of r){let r=e[i],s=ey(r)?" @interpolate(flat)":"";t.push(`  @location(${a++})${s} ${i}: ${r},`)}for(let i of(t.push("}"),t.push(""),t.push("struct FragmentInput {"),t.push("  @builtin(position) position: vec4<f32>,"),t.push("  @builtin(front_facing) frontFacing: bool,"),a=0,r)){let r=e[i],s=ey(r)?" @interpolate(flat)":"";t.push(`  @location(${a++})${s} ${i}: ${r},`)}return t.push("}"),t.join("\n")}(e.data.interStage)})};var ew=r(85922);let eS={collectData(e){e.data.overrides=(0,ew.b7)(e.bits)},injectCode:e=>({header:(0,ew.OB)(e.data.overrides)})};var eB=r(62815);let eD=/\{\{(.*?)\}\}/g,eC={collectData(e){e.data.vertexSlots=(0,eB.Y)(e.bits,"gpu","vertex"),e.data.fragmentSlots=(0,eB.Y)(e.bits,"gpu","fragment")},injectCode(e){let t={};for(let[r,a]of Object.entries(e.data.vertexSlots))t[eg("vertex",r)]=a.join("\n");for(let[r,a]of Object.entries(e.data.fragmentSlots))t[eg("fragment",r)]=a.join("\n");var r=e.templateString;let i=(0,eb.m)(r),s=function(e){let t=new Set;for(let r of e)if(r)for(let e of r.matchAll(eD))t.add(e[1]);return t}(Object.values(t));for(let[e,r]of Object.entries(t))r&&/\S/.test(r)&&!i.has(e)&&!s.has(e)&&(0,a.R8M)(`[compileShader] Generated code for slot {{${e}}} but template doesn't have it. Slot names are prefixed with stage: vertex.input \u{2192} {{vertexInput}}, fragment.end \u{2192} {{fragmentEnd}}.`);let n=t.fragmentFetch;return t.fragmentInputParam=n?"stageInput: FragmentInput":"input: FragmentInput",n&&(t.fragmentFetch=`var input = stageInput;
${n}`),t}};var eI=r(72763),eM=r(88007);function e$(e){let{bits:t,template:r,extraPlugins:i=[],inputs:s={},outputLocations:n=eh.n}=e,o=[...i,eS,ef,en,e_,em,ev,eC],u={bits:(0,eM.U)(t),template:r,templateString:r.gpu,data:{},inputs:s,outputLocations:n},l=`diagnostic(off, derivative_uniformity);
${(0,eI.R)(u,o)}`;return{vertex:{source:l,entryPoint:"mainVertex"},fragment:{source:l,entryPoint:"mainFragment"},structs:u.data.structs||{},gpuLayout:function(e,t){let r=(0,a.GIW)(e),i=(0,a.W7J)(r),s=Object.create(null);for(let e of t)if(e.bindings){for(let[t,r]of Object.entries(e.bindings))if(r)for(let{name:e,spec:a}of(0,eo.vu)(r,t))e in s||(s[e]=(0,eo.iP)(a))}for(let e of r.groups){let t=s[e.name];if(!t||"both"===t)continue;let r=i[e.group]?.find(t=>t.binding===e.binding);r&&(r.visibility="vertex"===t?a.qdR.VERTEX:a.qdR.FRAGMENT)}return i}(l,u.bits),bits:u.bits}}var eG=r(62933);let eP={injectCode(e){let t=e.data.structs?.Material;if(!t)return{};let r="var material = getMaterial(vMaterialIndex);";return{textureGetters:v({name:"getMaterial",struct:"Material",fields:t,base:"i32(index)",load:e=>`textureLoad(uMaterialStorage, ${(0,eG._C)(e)}, 0)`}),vertexStoreAccess:r,fragmentStoreAccess:r}}};var eR=r(5774),eT=r(62082),eO=r(28960);let eV={name:"global",structs:{Light:m.gT},bindings:{global:{uGlobalLightParams:"vec4<f32>",uTime:"f32",uFogColor:"vec3<f32>",uDisplayExposure:"f32",uFogParams:"vec3<f32>",uExposure:"f32",uHemisphereSky:"vec3<f32>",uHemisphereGround:"vec3<f32>",uHemisphereUp:"vec3<f32>",uLightData:"array<vec4<f32>, 128>",uShadowData:`array<vec4<f32>, ${6*ee.Ou}>`,uSampler:"sampler",uEnvironmentTexture:"texture_cube<f32>",uBrdfLutTexture:"texture_2d<f32>",uBrdfLutSampler:"sampler",uShadowMap:"texture_depth_2d_array",uShadowSampler:"sampler_comparison",uOpaqueDepthTexture:"texture_depth_2d",uOpaqueColorTexture:"texture_2d<f32>",uMaterialStorage:"texture_2d<u32>"}},gpu:{header:`
const LIGHT_DIRECTIONAL: f32 = 0.0;
const LIGHT_POINT: f32 = 1.0;
const LIGHT_SPOT: f32 = 2.0;
`}};function ej(e,t){let r=e._gpuData[t.uid];if(!r){let i=(0,eT.V)(e._lightDataList.data,e._shadowDataList.data);t.ubo.ensureUniformGroup(i),i.buffer.autoGarbageCollect=!1;let s=new a.nDV;s.addressMode="repeat";let n=new a.nDV;n.compare="less";let o=new a.nDV;o.addressMode="clamp-to-edge";let u=new a.TX4({global:i,uSampler:s,uEnvironmentTexture:eO.pC.source,uBrdfLutTexture:a.gPd.EMPTY.source,uBrdfLutSampler:o,uShadowMap:eO.G_.source,uShadowSampler:n,uOpaqueDepthTexture:eO.AZ,uOpaqueColorTexture:a.gPd.EMPTY.source,uMaterialStorage:eO.Nj.source});r=new eR.g(i,u,{opaqueColor:{group:u,slot:"uOpaqueColorTexture"},opaqueDepth:{group:u,slot:"uOpaqueDepthTexture"},shadowMap:{group:u,slot:"uShadowMap"}}),e._gpuData[t.uid]=r}return r}var eL=r(76972),ek=r(71075);function eE(e){return{collectData(t){t.bits.some(e=>e.name.startsWith("materialBindings:"))||t.bits.unshift((0,ek.Vo)(t.bits,e))},injectCode(e){let t=(0,eL.DT)(e.bits),r=e.inputs.textureUvSets,a=new Set(e.bits.flatMap(e=>Object.keys(e.interStage??{}))),i=[],s=[];for(let e=0;e<t.length;e++){let{name:n,type:o}=t[e];i.push(...function(e,t,r){let a=`uMaterialTexture${t}, uMaterialSampler${t}`,[i,s]=r?[", layer: i32",", layer"]:["",""];return[`fn ${e}Direct(uv: vec2<f32>${i}) -> vec4<f32> {`,`  return textureSampleGrad(${a}, uv${s}, vec2<f32>(0.0), vec2<f32>(0.0));`,"}",`fn ${e}Grad(uv: vec2<f32>${i}, ddx: vec2<f32>, ddy: vec2<f32>) -> vec4<f32> {`,`  return textureSampleGrad(${a}, uv${s}, ddx, ddy);`,"}",`fn ${e}(uv: vec2<f32>${i}) -> vec4<f32> {`,`  return textureSample(${a}, uv${s});`,"}"]}(`sample${(0,eo.ZH)(n)}`,e,"texture_2d_array<f32>"===o));let u=r?.[e]===1?"vUV1":"vUV";a.has(u)&&s.push(`let ${n}UV = input.${u};`)}return{textureGetters:i.join("\n"),fragmentMaterial:s.join("\n  ")}}}}var eA=r(21293),ez=r(23278),eF=r(87160),eU=r(85277),eN=r(31360),eW=r(62411),eH=r(70930),eq=r(73390),eY=r(12939),eK=r(52381),eZ=r(35859),eJ=r(79377),eX=r(54355),eQ=r(54544),e0=r(18669),e2=r(30710),e3=r(85623),e1=r(32320),e4=r(52016);let e5=new(r(63116)).X({}),e6={direct:[e1.D,eE("direct")],merged:[e1.D,eP,eE("merged")]},e8={name:"layout",outputs:{color:"vec4<f32>"},interStage:{vNormal:"vec3<f32>",vUV:"vec2<f32>",vPosition:"vec3<f32>",vMaterialIndex:"u32"}},e7={bindGroups:[{name:"global",ubo:!0},"camera","pipe","batch"],gpu:`


{{header}}
{{textureGetters}}
{{vertexHeader}}

@vertex
fn mainVertex(
  {{vertexAttributesParam}}
  @builtin(instance_index) instanceIndex: u32,
  @builtin(vertex_index) vertexIndex: u32
) -> VertexOutput {
  var output: VertexOutput;

  var vMaterialIndex: u32 = 0u;
  var position = vec4<f32>(0.0, 0.0, 0.0, 1.0);
  var normal = vec3<f32>(0.0, 0.0, 1.0);
  var tangent = vec3<f32>(0.0);
  var uv = vec2<f32>(0.0);
  var modelMatrix = mat4x4<f32>(
    vec4<f32>(1.0, 0.0, 0.0, 0.0),
    vec4<f32>(0.0, 1.0, 0.0, 0.0),
    vec4<f32>(0.0, 0.0, 1.0, 0.0),
    vec4<f32>(0.0, 0.0, 0.0, 1.0)
  );

  {{vertexFetch}}

  {{vertexInput}}

  {{vertexStoreAccess}}

  {{vertexDeform}}

  {{vertexBeforeTransform}}

  var worldPosition = modelMatrix * position;
  let modelMatrix3 = mat3x3<f32>(modelMatrix[0].xyz, modelMatrix[1].xyz, modelMatrix[2].xyz);
  let normalScale = 1.0 / vec3<f32>(
    dot(modelMatrix3[0], modelMatrix3[0]),
    dot(modelMatrix3[1], modelMatrix3[1]),
    dot(modelMatrix3[2], modelMatrix3[2])
  );
  var worldNormal = modelMatrix3 * (normal * normalScale);
  var clipPosition = camera.uViewProjectionMatrix * worldPosition;

  {{vertexAfterTransform}}

  {{vertexEnd}}

  output.position = clipPosition;
  output.vPosition = worldPosition.xyz;
  output.vNormal = worldNormal;
  output.vUV = uv;
  output.vMaterialIndex = vMaterialIndex;

  return output;
}

@fragment
fn mainFragment({{fragmentInputParam}}) -> FragmentOutput {
  {{fragmentFetch}}
  {{fragmentDeclareOutputs}}
  var normal = normalize(input.vNormal);
  var albedo: vec3<f32> = vec3<f32>(1.0);
  var finalColor: vec3<f32>;
  var alpha: f32 = 1.0;

  let vMaterialIndex = input.vMaterialIndex;
  {{fragmentStoreAccess}}

  {{fragmentMaterial}}

  finalColor = albedo;

  {{fragmentLighting}}

  finalColor *= inputExposure(global.uExposure, global.uDisplayExposure);

  {{fragmentEnd}}

  outputs.color = vec4<f32>(finalColor * alpha, alpha);

  {{fragmentWriteOutputs}}
}
`},e9=[[a.qdR.VERTEX,"vertex"],[a.qdR.FRAGMENT,"fragment"]];var te=class{static extension={type:[a.AgS.WebGPUSystem],name:"material3d"};_destroyed=!1;_renderer;_shaderCache=new Map;_materialStoreBuffer=null;constructor(e){this._renderer=e}get materialStoreBuffer(){return this._materialStoreBuffer??=new eA.r({alignment:this._renderer.limits.minUniformBufferOffsetAlignment,rendererType:this._renderer.type})}compileViewShader(e,t){let r=e$({bits:[eV,eW.p,...e],template:t});return(0,eF.yA)(r.bits,t),a.Mtr.from({gpu:r})}compilePassShader(e,t,r,a,i={}){let{inputs:s,form:n="direct",bind:o=!0,plugins:u,instanceLayout:l}=i,d=this._buildPassDescriptor(e,t,r,s);if(u||((0,x.Mj)(a),(0,x.Mj)(d.bitsGpu)),o){let t=this.materialStoreBuffer;t.register(e),t.update()}let c=this.compileShader(a,d,e,u,l,n);return o&&c.bindsMaterial&&(c.shader.groups[3]="merged"===n?e._getMergedBindGroup():e._getBindGroup()),c}bindMaterial(e,t){e.groups[3]&&(t._refreshTextureBindings(),e.groups[3]=t._getBindGroup())}compileIsolatedShader(e,t,r){return a.Mtr.from({gpu:e$({bits:e,template:t}),groups:r})}compileShader(e,t,r,i=[],s,n="direct"){let o=[...e],u="";for(let t=0;t<e.length;t++)(0,eF.Uf)(e[t]),u+=`${e[t].name}|`;(t.includeGlobal??!0)&&(o.push(eV),u+=`${eV.name}|`),(t.includeCamera??!0)&&(o.push(eW.p),u+=`${eW.p.name}|`);let l=t.bitsGpu,d=r._materialLayoutBit,c=(0,ek.ff)(l),p=c>=0,f=!1;for(let e=0;e<l.length;e++)e===c&&o.push(d),o.push(l[e]),f||=l[e].interStage?.vUV1!==void 0;u+=t.keyGpu,s&&(0,x.D3)(o)&&(u+=`|inst:${s.key}`);let h=p&&f?r._textureUvSets:void 0;h&&(u+=`|uvSets:${h.join("")}`),p&&(u+=`|${d.name}|${n}`);let m=this._shaderCache.get(u);if(!m){let e=e$({bits:o,template:t.template,extraPlugins:[...p?e6[n]:[],...i],inputs:{instanceLayout:s,textureUvSets:h},outputLocations:t.outputLocations});if((0,eF.yA)(e.bits,t.template),!function(e,t,r,a,i){let{maxSamplersPerShaderStage:s,maxSampledTexturesPerShaderStage:n,maxStorageBuffersPerShaderStage:o}=r;for(let[r,u]of e9){let l=0,d=0,c=0,p=0,f=0;for(let a=0;a<e.length;a++){let i=e[a];if(i)for(let e of i)e.visibility&r&&(e.texture&&(l++,a===t&&c++),e.sampler&&(d++,a===t&&p++),e.buffer&&"uniform"!==e.buffer.type&&f++)}if(f>o)throw Error(`[MaterialSystemGpu] ${a.constructor.name}'s shader binds ${f} storage buffers in the ${u} stage, but this device allows ${o} (maxStorageBuffersPerShaderStage). Remove a storage binding from its bits, or tag one that a single stage reads with that stage's \`visibility\`.`);let h=d>s;if(!h&&l<=n)continue;let m=`${d} samplers`,g=`${s} (maxSamplersPerShaderStage)`,b=`${l} sampled textures`,v=`${n} (maxSampledTexturesPerShaderStage)`,[x,y,_]=h?[m,g,`Sampled textures: ${l} of ${v}`]:[b,v,`Samplers: ${d} of ${g}`],w=(0,eL.sL)(i);throw Error(`[MaterialSystemGpu] ${a.constructor.name}'s shader binds ${x} in the ${u} stage, but this device allows ${y}. ${_}. The engine's globals take ${d-p} samplers and ${l-c} sampled textures, and the material's ${w.length} texture slots take ${p} samplers and ${c} sampled textures: ${w.join(", ")}. Turn off a feature group or remove a texture slot.`)}}(e.gpuLayout,(0,eu.a)(t.template).findIndex(e=>"batch"===e.name),this._renderer.gpu.device.limits,r,e.bits),p){let t=(0,eL.UV)(e.bits);(0,eL.eD)(t,r),(0,eL.zI)(t,r)}m={shader:a.Mtr.from({gpu:{...e,name:u},overrides:t.overrides}),bindsMaterial:p},this._shaderCache.set(u,m)}return m}_buildPassDescriptor(e,t,r,a){let i=e._passes[t.bit]?.shaderDescriptor||t.descriptor?.shaderDescriptor;if(i?.template)return i;if(i&&!t.level)throw Error(`[MaterialSystemGpu] The '${t.name}' pass draws ${e.constructor.name} with a shader that has no template. Give the pass a \`level\`, such as 'shape', to draw it with the material's own bits, or give the shader a template of its own.`);let s=e.fog?r._fogBit:null,n=r._toneMappingBit,o=!!a?.color&&e.vertexColors,u=(0,eH.F)(e,n,!!s||o),l=e.getPrimaryDescriptor(r),d=[eV,e8,u],c=d.length;a?.normal&&d.push(eZ.d);let p=e._textureUvSets;a?.uv&&d.push((0,e2.q)(a.uv)),a?.uv1&&p.includes(1)&&d.push((0,e2.J)(a.uv1)),e.doubleSided&&d.push(eY.v),e.flatShading&&d.push(eK.j);let f=e.textures.normal,h=!!a?.tangent,m=!!a?.uv||!!a?.uv1&&1===p[e._slotByName.normal];f&&f!==eO.lN&&m&&d.push(h?eQ.e:eJ.x),o&&d.push(e3.$);let g=e.lit;a?.billboardBit&&d.push(a.billboardBit);let b=a?.shapeBits;if(b)for(let e=0;e<b.length;e++)d.push(b[e]);for(let e=0;e<l.bitsGpu.length;e++){let t=l.bitsGpu[e];d.push(h?(0,eN.R5)(t):t)}"opaque"===e.alphaMode&&d.push(eU.R),s&&d.push(s),u!==eH.f&&n&&d.push(e._skipsToneCurve?e0.G:n),g&&d.push(a?.receiveShadow!==!1&&r._hasShadows?ei[r.shadowFilter]:eX.d,(0,eq.s)(null!==n));let v=t.level,x=void 0!==v&&"color"!==v,y=x?void 0:l.template,_=(0,ez.iK)(d,t,!!y),w=l.overrides;if(x){let e=c;for(let t=c;t<d.length;t++)(0,e4.R)(d[t],v)&&(d[e++]=d[t]);d.length=e}if(i)for(let e=0;e<i.bitsGpu.length;e++)d.push(i.bitsGpu[e]);let S=e._passes[t.bit]?.extraBits;if(S)for(let e=0;e<S.length;e++)d.push(S[e]);return e5.update({bitsGpu:d,template:y??e7,overrides:{...x&&w?(0,ew.mc)(w,d):w,...i?.overrides},outputLocations:_,includeGlobal:!1})}destroy(){if(!this._destroyed){for(let{shader:e}of(this._destroyed=!0,this._shaderCache.values()))e.destroy();this._shaderCache=null,this._materialStoreBuffer?.destroy(),this._materialStoreBuffer=null}}},tt=r(31190),tr=r(1104),ta=r(86722),ti=r(57412),ts=class extends ta.f{constructor(e){let t=(0,tt.Or)();t.depthTest=!0,t.depthMask=!0,t.culling=!0,t.clockwiseFrontFace=!1,t.blend=!1,super({renderer:e.renderer,name:"shadow",description:"Renders shadow-casting scene geometry into each light shadow map.",bit:tr.J.SHADOW,shadowMapHandle:e.shadowMapHandle,level:"cutout",descriptor:{state:t,shaderDescriptor:{bitsGpu:[ti.Y]}}})}_applyZRangeFix=!0;prepare(e){this._bindShadowSource(e.view3d,this.renderTarget.depthStencilTexture),super.prepare(e)}render(e){let{view3d:t,lights:r}=e,a=this.pipe.renderer,i=a.pipeline,s=t._pipesByMode[this._drawOptions.mode],n=this._drawOptions,{group:o,slot:u}=this._shadowMapBinding,l=o.layout[u];for(let t of(o.setResourceUnwatched(eO.G_.source,l),i.setColorMask(0),r)){if(!(0,ee.ac)(t))continue;let r=(0,ee.lP)(t);for(let i=0;i<r;i++){let r=this._cascadeSlot(t,i);if(r.needsRender){a.renderTarget.bind({target:this.renderTarget,clear:!0,layer:t._shadowDataIndex+i}),a.ubo.updateUniformGroup(r.cameraData.uniformGroup),r.cameraData.uniformGroup.buffer.autoGarbageCollect=!1,n.passUid=r.uid,n.cameraData=r.cameraData,n.cullFrustum=r.cameraData.frustum;for(let t=0;t<s.length;t++)s[t].draw(n,e)}}this._completeShadowUpdate(t)}i.setColorMask(15),o.setResourceUnwatched(this.renderTarget.depthStencilTexture,l),e.activeTarget=null}},tn=r(58506),to=r(41741),tu=r(22628),tl=r(45517),td=r(44847);let tc=new a.Q1f,tp=new a.M_G,tf={x:0,y:0};var th=class{static extension={type:[a.AgS.WebGPUPipes],name:"view3d"};renderer;_viewport=new a.M_G;_managedViews;_destroyed=!1;_colorOutputDraw=null;constructor(e){this.renderer=e,this._managedViews=new td.E(e)}createShadowPass(e){return new ts({renderer:this.renderer,shadowMapHandle:e.shadowMapHandle})}setViewport(e){this.renderer.encoder.setViewport(e)}_depthClearShader=null;_depthClearState=null;clearDepth(e){this._depthClearShader||this._buildDepthClear();let{encoder:t,pipeline:r}=this.renderer;r.setColorMask(0),t.draw({geometry:(0,to.A)(),shader:this._depthClearShader,state:this._depthClearState}),r.setColorMask(15)}_buildDepthClear(){let e=new a.UwB;e.depthTest=!1,e.depthMask=!0,e.culling=!1,e.blend=!1,this._depthClearState=e,this._depthClearShader=a.Mtr.from({gpu:{vertex:{entryPoint:"mainVertex",source:`
            struct VertexOutput { @builtin(position) position: vec4<f32> };

            @vertex
            fn mainVertex(@location(0) aPosition: vec2<f32>) -> VertexOutput {
              var output: VertexOutput;
              output.position = vec4<f32>(aPosition, 1.0, 1.0);
              return output;
            }
          `},fragment:{entryPoint:"mainFragment",source:`
            @fragment
            fn mainFragment() -> @location(0) vec4<f32> {
              return vec4<f32>(0.0, 0.0, 0.0, 1.0);
            }
          `}}})}copyColor(e,t,r){let{target:a,viewport:i}=e;if(!a.colorTexture)return;this.renderer.renderTarget.finishRenderPass();let s=t.frame,n=t.source.resolution;tf.x=Math.round(s.x*n),tf.y=Math.round(s.y*n),this.renderer.renderTarget.copyToTexture(a,t,tp.copyFrom(i),tp,tf),r.activeTarget=null}outputColor(e,t,r,a){e.target.colorTexture&&(this.renderer.renderTarget.finishRenderPass(),(this._colorOutputDraw??=new tl.t(this.renderer)).draw(this,e,t,a),r.activeTarget=null)}generateMips(e,t){let r=t.view3d._graph.getTexture(e,t).source;this.renderer.renderTarget.finishRenderPass(),t.activeTarget=null,this.renderer.mipChain3d.generate(r)}resolveColor(){}copyDepth(e,t,r){let{target:a,viewport:i}=e;a.depthStencilTexture&&(this.renderer.renderTarget.finishRenderPass(),tf.x=0,tf.y=0,this.renderer.renderTarget.copyDepthTexture(a,t,tp.copyFrom(i),tp,tf),r.activeTarget=null)}validateRenderable(){return!1}addRenderable(e,t){this.renderer.renderPipes.batch.break(t),t.add(e)}updateRenderable(){}execute(e){if(!e.isRenderable)return;let t=ej(e,this.renderer),r=this.renderer.renderTarget.renderTarget;e._ensureInitialized(this.renderer,t,r.colorTexture.source.resolution),this._managedViews.track(e);let a=e.environment;a&&t.globalBindGroup.setResource(this.renderer.environment3d.getBrdfLut().source,"uBrdfLutTexture");let i=this.renderer.environment3d.getPrefilteredEnvironment(a);t.globalBindGroup.getResource("uEnvironmentTexture")!==i&&(t.globalBindGroup.setResource(i,"uEnvironmentTexture"),e._invalidateBundleCaches());let s={view3d:e,lights:e.lights,defaultTarget:r,defaultFrontFaceInverted:!1,activeTarget:null,needsDepthClear:!0,viewport:this._viewport,activeViewport:this._viewport,globalBindGroup:t.globalBindGroup,renderer:this.renderer};if(!(0,tn.u)(e,s))return;let n=e._pipes;for(let e=0;e<n.length;e++)n[e].update?.(s);let o=this.renderer.material3d._materialStoreBuffer;o&&(o.update(),t.lastMaterialStoreBufferVersion!==o.bufferVersion&&(t.lastMaterialStoreBufferVersion=o.bufferVersion,e._invalidateDrawCaches()),t.globalBindGroup.setResource(o.texture.source,"uMaterialStorage")),this.prepareView(s),e._graph.run(s)}destroy(){this._destroyed||(this._destroyed=!0,this._managedViews.destroy(),this._colorOutputDraw?.destroy(),this._colorOutputDraw=null,this._depthClearShader?.destroy(),this._depthClearShader=null,this._depthClearState=null)}prepareView(e){let{view3d:t,lights:r}=e;(0,tu.f)(t,r,ej(t,this.renderer)),this._updateGlobalUniforms(t)}_updateGlobalUniforms(e){let{fog:t}=e,r=ej(e,this.renderer).globalUniformGroup,a=r.uniforms;if(a.uTime=performance.now()/1e3,a.uExposure=e.exposure,a.uDisplayExposure=Math.pow(e.exposure,1/2.2),t){tc.setValue(t.color??0xcccccc),(0,tt.Og)(a.uFogColor,0,tc,e.exposure);let r=a.uFogParams;r[0]=t.near||0,r[1]=t.far||0x5f5e0ff,r[2]=t.density||0}r.update(),this.renderer.ubo.updateUniformGroup(r)}};a.XOh.add(u,Z.d,K,X,te,th)}}]);