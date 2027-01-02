/* [INPUT]: Three.js 渲染器、正交教学相机、传动零件与悬停幅度
[OUTPUT]: renderDriveFocus 按轴向深度合成特写，releaseDriveFocus 释放帧缓存
[POS]: 膝部教学场景的局部景深通道
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
let driveFocus=null;
function createDriveFocus(){
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)});
  const uniforms={
    image:{value:target.texture},depthMap:{value:target.depthTexture},
    pitch:{value:new T.Vector2()},focus:{value:0},range:{value:0},aperture:{value:0}
  };
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 coord;
      uniform sampler2D image,depthMap;
      uniform vec2 pitch;
      uniform float focus,range,aperture;
      void main(){
        float depth=texture2D(depthMap,coord).r;
        if(depth>=1.){gl_FragColor=vec4(0.);return;}
        // Orthographic depth is linear. Preserve the entire face of the selected gear.
        float radius=aperture*smoothstep(.55,3.9,abs(depth-focus)*range);
        vec4 color=texture2D(image,coord);
        if(radius>.09){
          float weight=1.;
          vec2 v=vec2(1.,0.);
          for(int i=0;i<12;i++){
            v=mat2(-.73737,.67549,-.67549,-.73737)*v;
            vec2 p=coord+pitch*v*radius*sqrt((float(i)+.5)/12.);
            float d=texture2D(depthMap,p).r;
            float w=1.-smoothstep(.6,1.6,abs(d-depth)*range);
            color+=texture2D(image,p)*w;
            weight+=w;
          }
          color/=weight;
        }
        gl_FragColor=color;
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
  quad.frustumCulled=false;
  return {target,quad,uniforms,view:new T.Camera(),point:new T.Vector3()};
}
function renderDriveFocus(part,lift){
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float')){
    renderer.render(lessonScene,lessonCam);
    return;
  }
  driveFocus??=createDriveFocus();
  const {target,quad,uniforms,view,point}=driveFocus;
  const scale=Math.min(1.35,Math.sqrt(2400000/(canvas.width*canvas.height)));
  target.setSize(Math.max(1,Math.round(canvas.width*scale)),Math.max(1,Math.round(canvas.height*scale)));
  renderer.setRenderTarget(target);
  try{
    renderer.clear();
    renderer.render(lessonScene,lessonCam);
  }finally{renderer.setRenderTarget(null);}
  part.getWorldPosition(point).project(lessonCam);
  uniforms.focus.value=(point.z+1)/2;
  uniforms.range.value=lessonCam.far-lessonCam.near;
  uniforms.pitch.value.set(1/field.clientWidth,1/field.clientHeight);
  uniforms.aperture.value=Math.min(3.2,field.clientWidth/260)*lift;
  renderer.render(quad,view);
}
function releaseDriveFocus(){
  if(!driveFocus)return;
  driveFocus.target.dispose();
  driveFocus.quad.geometry.dispose();
  driveFocus.quad.material.dispose();
  driveFocus=null;
}
