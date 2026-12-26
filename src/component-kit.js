/* [INPUT]: Three.js、scene.js 的线性色彩和 drive.js 的电机分组
[OUTPUT]: createComponentKit、buildMotor
[POS]: 独立部件共用的轴向几何、材质及拾取层级
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
function createComponentKit(){
  const root=new T.Group(),parts=[],rings=new Map(),materials=new Map();
  function part(name){
    const group=new T.Group();
    group.name=name;
    group.userData.index=parts.length;
    parts.push(group);
    root.add(group);
    return group;
  }
  function mesh(parent,geo,color,x=0,y=0,z=0){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({
      color:lin(color),metalness:.61,roughness:.32,side:T.DoubleSide
    }));
    const object=new T.Mesh(geo,materials.get(color));
    object.position.set(x,y,z);
    parent.add(object);
    return object;
  }
  function ring(parent,outer,inner,depth,color,x=0){
    const key=[outer,inner,depth].join();
    if(!rings.has(key)){
      const section=new T.Shape(),hole=new T.Path();
      section.absarc(0,0,outer,0,2*Math.PI,false);
      hole.absarc(0,0,inner,0,2*Math.PI,true);
      section.holes.push(hole);
      const bevel=Math.min(.01,depth*.16,(outer-inner)*.2);
      rings.set(key,new T.ExtrudeGeometry(section,{
        depth:depth-2*bevel,curveSegments:40,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel
      }).translate(0,0,bevel-depth/2).rotateY(Math.PI/2));
    }
    return mesh(parent,rings.get(key),color,x);
  }
  return {root,parts,part,mesh,ring};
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
