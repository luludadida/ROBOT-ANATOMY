/* [INPUT]: Three.js、scene.js 的线性色彩和 drive.js 的电机分组与车削纹理
[OUTPUT]: createComponentKit、buildMotor
[POS]: 独立部件共用的轴向几何、车削面投影、分材质反射与剖切材质及拾取层级
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function createComponentKit(){
  const root=new T.Group(),parts=[],rings=new Map(),materials=new Map(),turned=new Map();
  const projected=new WeakSet(),finishes=new Map();
  function finish(colors,metalness,roughness,envMapIntensity=1){
    for(const color of colors)finishes.set(color,{metalness,roughness,envMapIntensity});
  }
  finish([0xa0afbe,0x8296ac],.81,.29,1.12);
  finish([0xe7eff7,0xe1eaf3],.91,.17,1.15);
  finish([0x42536b,0x273b54,0x348991],.65,.38);
  finish([0xc78e49,0xfab047,0xffde94],.77,.25,1.08);
  finish([0x06554a,0x111b28,0xd57329],.1,.54);
  function part(name){
    const group=new T.Group();
    group.name=name;
    group.userData.index=parts.length;
    parts.push(group);
    root.add(group);
    return group;
  }
  function mesh(parent,geo,color,x=0,y=0,z=0,palette=materials){
    if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({
      color:lin(color),metalness:.61,roughness:.32,side:T.DoubleSide,
      ...finishes.get(color),...(palette===turned?drive.turning:{})
    }));
    const object=new T.Mesh(geo,palette.get(color));
    object.position.set(x,y,z);
    parent.add(object);
    return object;
  }
  function turnedMesh(parent,geo,color,x=0,y=0,z=0){
    if(!projected.has(geo)){
      geo.computeBoundingBox();
      const {min,max}=geo.boundingBox;
      const diameter=2*Math.max(-min.y,max.y,-min.z,max.z);
      const {position,uv}=geo.attributes;
      for(let i=0;i<position.count;i++){
        uv.setXY(i,.5+position.getY(i)/diameter,.5+position.getZ(i)/diameter);
      }
      projected.add(geo);
    }
    return mesh(parent,geo,color,x,y,z,turned);
  }
  function ring(parent,outer,inner,depth,color,x=0){
    const key=[outer,inner,depth].join();
    if(!rings.has(key)){
      const section=new T.Shape(),hole=new T.Path();
      section.absarc(0,0,outer,0,2*Math.PI,false);
      hole.absarc(0,0,inner,0,2*Math.PI,true);
      section.holes.push(hole);
      const bevel=Math.min(.01,depth*.16,(outer-inner)*.2);
      const geo=new T.ExtrudeGeometry(section,{
        depth:depth-2*bevel,curveSegments:40,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel
      }).translate(0,0,bevel-depth/2).rotateY(Math.PI/2);
      rings.set(key,geo);
    }
    return turnedMesh(parent,rings.get(key),color,x);
  }
  function prepareSection(){
    const materials=new Set();
    root.traverse(o=>{if(o.isMesh)materials.add(o.material);});
    for(const material of materials){
      material.side=T.DoubleSide;
      material.onBeforeCompile=markSectionEdge;
    }
  }
  return {root,parts,part,mesh,turnedMesh,ring,prepareSection};
}

// r147 computes vClipPosition after instancing and deformation. Mark only
// the surviving surface next to the cut, without inventing solid end caps.
function markSectionEdge(shader){
  const output='#include <output_fragment>';
  shader.fragmentShader=shader.fragmentShader.replace(output,`
    #if NUM_CLIPPING_PLANES > 0
      float gap = clippingPlanes[0].w - dot(vClipPosition, clippingPlanes[0].xyz);
      float edge = 1.0 - smoothstep(0.0, max(0.009, 2.0*fwidth(gap)), gap);
      outgoingLight = mix(outgoingLight, vec3(2.0, 0.38, 0.014), edge);
    #endif
    ${output}`);
}

function buildMotor(kit){
  // Reuse the knee model's geometry without sharing its pose or selection state.
  const {stator,windings,magnets,rotor}=drive.motor;
  const groups=[stator,windings,magnets,rotor].map((source,i)=>{
    const target=kit.part(['core','windings','magnets','hub'][i]);
    for(const mesh of source.children){
      if(mesh===windings||mesh===magnets)continue;
      const copy=mesh.clone();
      copy.material=mesh.material.clone();
      copy.material.emissive.setRGB(0,0,0);
      target.add(copy);
    }
    return target;
  });
  function update(turns,spread){
    groups.forEach((p,i)=>p.position.x=(i-1.5)*2.14*spread);
    groups[2].rotation.x=groups[3].rotation.x=turns*2*Math.PI;
  }
  return {update,readout:t=>tr('转子 ','Rotor ')+(t*360).toFixed(0)+'°'};
}
