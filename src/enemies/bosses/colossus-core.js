import {
  AmbientLight, DirectionalLight, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial,
  OrthographicCamera, Scene, TorusGeometry, WebGLRenderer
} from 'three';
import { BloomEffect, EffectComposer, EffectPass, RenderPass } from 'postprocessing';

export function createColossusCore(){
  const size=192;
  const renderer=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setSize(size,size,false);
  const scene=new Scene();
  const camera=new OrthographicCamera(-1.75,1.75,1.75,-1.75,.1,18);
  camera.position.set(1.4,1,6);
  camera.lookAt(0,0,0);
  const light=new DirectionalLight(0xffe3af,2.1);
  light.position.set(-2,3,4);
  scene.add(new AmbientLight(0xff9f3d,.9),light);
  const group=new Group();
  const gold=new MeshStandardMaterial({color:0xffbd42,emissive:0xff8506,emissiveIntensity:1.15,roughness:.35,metalness:.48,flatShading:true});
  group.add(new Mesh(new IcosahedronGeometry(.73,0),gold));
  const ringMaterial=new MeshStandardMaterial({color:0xffe0a1,emissive:0xffaa34,emissiveIntensity:.75,roughness:.55});
  const rings=[0,1].map(index=>{
    const mesh=new Mesh(new TorusGeometry(1.06+index*.17,.018,6,36),ringMaterial);
    mesh.rotation.x=Math.PI*(.22+index*.35);
    group.add(mesh);
    return mesh;
  });
  scene.add(group);
  const composer=new EffectComposer(renderer,{multisampling:0});
  composer.addPass(new RenderPass(scene,camera));
  composer.addPass(new EffectPass(camera,new BloomEffect({intensity:.92,luminanceThreshold:.32,luminanceSmoothing:.28})));
  return (ctx,x,y,radius,time)=>{
    group.rotation.y=time*.47;
    group.rotation.z=.23*Math.sin(time*.7);
    rings[1].rotation.y=time*.36;
    composer.render();
    ctx.drawImage(renderer.domElement,x-radius,y-radius,radius*2,radius*2);
  };
}
