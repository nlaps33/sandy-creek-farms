import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import D from './corridor-data.js';
const box=document.getElementById('v3c'), msg=document.getElementById('v3cmsg'), labs=document.getElementById('v3clabels');
if(box){try{
const W=()=>box.clientWidth,H=()=>box.clientHeight, K=D.mpp/10; // 1 unit = 10 m
const [X0,Y0,X1,Y1]=D.box, CX=(X0+X1)/2, CY=(Y0+Y1)/2;
const P=(p,y=0)=>new THREE.Vector3((p[0]-CX)*K,y,(p[1]-CY)*K);
const r=new THREE.WebGLRenderer({antialias:true}); r.setPixelRatio(Math.min(devicePixelRatio,2)); r.setSize(W(),H()); r.shadowMap.enabled=true; r.toneMapping=THREE.ACESFilmicToneMapping; box.insertBefore(r.domElement,box.firstChild);
const sc=new THREE.Scene(); sc.fog=new THREE.Fog(0x9a9f8c,600,1500);
const skyC=document.createElement('canvas');skyC.width=2;skyC.height=256;{const g=skyC.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#3d6fa8');gr.addColorStop(.55,'#9bbad6');gr.addColorStop(1,'#e8d9c0');g.fillStyle=gr;g.fillRect(0,0,2,256)}
const skyT=new THREE.CanvasTexture(skyC);skyT.colorSpace=THREE.SRGBColorSpace;sc.background=skyT;
const cam=new THREE.PerspectiveCamera(36,W()/H(),1,4000);
const ctl=new OrbitControls(cam,r.domElement); ctl.enableDamping=true; ctl.maxPolarAngle=Math.PI/2-0.04; ctl.maxDistance=1100; ctl.minDistance=6; ctl.autoRotate=false; ctl.zoomToCursor=true; ctl.zoomSpeed=1.6; ctl.screenSpacePanning=true; ctl.panSpeed=1.2;
const tapP=P(D.stations.tap), sitP=P(D.stations.site), plP=P(D.stations.plant);
function view(v){ const mid=tapP.clone().lerp(sitP,.5); ctl.target.copy(mid);
 if(v==='top'){cam.position.set(mid.x,520,mid.z+.1)} else if(v==='tap'){ctl.target.copy(tapP);cam.position.set(tapP.x-60,45,tapP.z+90)} else if(v==='line'){const m=plP.clone().lerp(sitP,.5);ctl.target.copy(m);cam.position.set(m.x-60,70,m.z+140)} else if(v==='plant'){ctl.target.copy(plP);cam.position.set(plP.x-70,50,plP.z+95)} else {cam.position.set(mid.x-100,210,mid.z+440)} ctl.update(); }
view('iso');
sc.add(new THREE.HemisphereLight(0xcfe0f5,0x5a5440,.9));
const sun=new THREE.DirectionalLight(0xfff0d8,2.2); sun.position.set(-200,300,150); sc.add(sun);
// ground
const gw=(X1-X0)*K, gh=(Y1-Y0)*K;
const tex=new THREE.TextureLoader().load('corridor-aerial.jpg'); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8;
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(gw,gh),new THREE.MeshStandardMaterial({map:tex,roughness:1})); gnd.rotation.x=-Math.PI/2; sc.add(gnd);
const far=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshStandardMaterial({color:0x555a45,roughness:1})); far.rotation.x=-Math.PI/2; far.position.y=-.3; sc.add(far);
function mat(c,o){return new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.2},o||{}))}
function tube(pts,rad,c){const path=new THREE.CurvePath(); for(let i=0;i<pts.length-1;i++)path.add(new THREE.LineCurve3(pts[i],pts[i+1])); const m=new THREE.Mesh(new THREE.TubeGeometry(path,pts.length*4,rad,8,false),mat(c)); sc.add(m); return m}
function Bx(p,w,h,d,c,y=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c)); m.position.set(p.x,y+h/2,p.z); sc.add(m); return m}
// parcels
for(const pc of D.parcels){const pts=pc.pts.map(p=>P(p,.5)); const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:pc.bar?0xFF7A1A:0x8FD0FF})); sc.add(l)}
// two 20-inch laterals, Option D: tap to plant (1.38 mi), width exaggerated so they read from the air
const latPts=[D.stations.tap,D.stations.bore,D.stations.plant];
for(const dx of [-1.1,1.1]){const rt=latPts.map(p=>P(p,1.2).add(new THREE.Vector3(dx,0,0))); tube(rt,.7,0xFF7A1A); const dk=tube(rt,.85,0x1a1a1a); dk.material.transparent=true; dk.material.opacity=.45}
// station posts every 1,000 ft along the laterals
{let acc=0,next=304.8; for(let i=0;i<latPts.length-1;i++){const a=P(latPts[i]),b=P(latPts[i+1]),L=a.distanceTo(b)*10; while(acc+L>=next){const t=(next-acc)/L,p=a.clone().lerp(b,t); Bx(p,.5,5,.5,0xffffff); next+=304.8} acc+=L}}
// tap station at Bradley Gas Plant 2
Bx(tapP,9,3,6,0xe8b070); for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(1,1,5,16),mat(0xcfd8e2)); c.position.set(tapP.x+(i-1)*3,4.5,tapP.z-4); sc.add(c)}
// plant footprint at Option D, about 200 ac to scale (900 x 900 m = 90 x 90 units), west and north of where the laterals arrive
const PC=new THREE.Vector3(plP.x-47,0,plP.z-40);
Bx(PC,90,.5,90,0x8a8576);
// gas yard at the south-east corner where the laterals arrive
Bx(new THREE.Vector3(plP.x-5,0,plP.z-2),8,.4,6,0x6b6f76,.5); for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,2.6,12),mat(0xe8b070)); c.position.set(plP.x-8+i*2,1.9,plP.z-2); sc.add(c)}
// Phases 1-2: 56 engines in four halls of 14 (south half), exaggerated pitch
for(let h=0;h<4;h++){const z=PC.z+12+h*8; for(let i=0;i<14;i++){Bx(new THREE.Vector3(PC.x-36+i*2.6,0,z),2,2.4,3,0xD98F3D,.5)} const rf=Bx(new THREE.Vector3(PC.x-19,0,z),38,.3,4.2,0xc9cfd6,3.2); rf.material.transparent=true; rf.material.opacity=.45}
// Phase 3: two combined-cycle blocks (north half): turbine + HRSG + stack + air-cooled condenser
for(const z of [PC.z-32,PC.z-14]){
  Bx(new THREE.Vector3(PC.x-34,0,z),12,3,4,0xb9c1c9,.5);           // gas turbine and generator
  Bx(new THREE.Vector3(PC.x-22,0,z),12,7,5,0xd8d2c0,.5);           // HRSG
  const st=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,16,16),mat(0xa4a8aa)); st.position.set(PC.x-15,8.5,z); sc.add(st);
  Bx(new THREE.Vector3(PC.x-24,0,z+5.5),10,4,4,0xd0d4d8,.5);       // steam turbine hall
  Bx(new THREE.Vector3(PC.x-2,0,z),20,6,14,0x6f7a86,.5);           // air-cooled condenser
}
// battery buffer, schematic block
{const g=new THREE.BoxGeometry(1.1,1.1,.9),m=mat(0xe6ebf0),im=new THREE.InstancedMesh(g,m,120),d=new THREE.Object3D();let n=0;
 for(let r=0;r<8;r++)for(let i=0;i<15;i++){d.position.set(PC.x+14+i*1.5,1.05,PC.z+14+r*1.8);d.updateMatrix();im.setMatrixAt(n++,d.matrix)} sc.add(im)}
// step-up transformers and the plant substation on the east side
for(let i=0;i<20;i++){Bx(new THREE.Vector3(PC.x+38,0,PC.z-36+i*3.6),1.8,1.9,1.6,0x3d6a9a,.5)}
Bx(new THREE.Vector3(PC.x+30,0,PC.z-20),12,.4,24,0x9a9484,.5);
// private line: poles + wires
const pw=D.power.map(p=>P(p,0)); {let acc=0,next=0; const wire=[]; for(let i=0;i<pw.length-1;i++){const a=pw[i],b=pw[i+1],L=a.distanceTo(b)*10; if(acc>=next){const p=a.clone(); const c=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,9,8),mat(0x9a8a70)); c.position.set(p.x+3,4.5,p.z); sc.add(c); next+=150} acc+=L}
 const wp=pw.map(p=>new THREE.Vector3(p.x+3,9,p.z)); for(const dx of [-.8,0,.8]){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(wp.map(q=>new THREE.Vector3(q.x+dx,q.y,q.z))),new THREE.LineBasicMaterial({color:0x6BA3DE})); sc.add(l)}}
tube(pw.map(p=>new THREE.Vector3(p.x+3,9,p.z)),.25,0x6BA3DE);
// data center campus at the SCF site reference (concept: 8 halls)
for(let k=0;k<8;k++){const c=new THREE.Vector3(sitP.x-30+(k%4)*20,0,sitP.z-12+Math.floor(k/4)*26); Bx(c,16,6,20,0xb8c3d0); Bx(c,16.4,.4,20.4,0x8d99a8,6)}
// labels
const bore=P(D.stations.bore,6),ent=P(D.stations.entry,6);
const L=[
 ['ENERGY TRANSFER TAP, BRADLEY GAS PLANT 2',tapP.clone().setY(12),'#D98F3D'],
 ['E1520 RD BORE, STA 19+88',bore,'#D98F3D'],
 ['TWO 20-IN GAS LATERALS, OPTION D, ABOUT 1.4 MI',P([746,780],16).add(new THREE.Vector3(-30,0,0)),'#D98F3D'],
 ['HYBRID GAS PLANT, ABOUT 200 AC: 56 ENGINES + 2 COMBINED-CYCLE BLOCKS',new THREE.Vector3(PC.x,24,PC.z),'#D98F3D'],
 ['PRIVATE HIGH-VOLTAGE LINES, ABOUT 1.8 MI',P(D.power[Math.floor(D.power.length/2)],14),'#6BA3DE'],
 ['DATA CENTER CAMPUS (CONCEPT)',new THREE.Vector3(sitP.x,15,sitP.z),'#6BA3DE']];
const els=L.map(l=>{const d=document.createElement('div');d.className='v3l';d.textContent=l[0];d.style.color=l[2];d.style.border='1px solid '+l[2]+'55';labs.appendChild(d);return d});
let showL=true; const v=new THREE.Vector3();
function place(){L.forEach((l,i)=>{v.copy(l[1]).project(cam); const vis=showL&&v.z<1; els[i].style.display=vis?'block':'none'; els[i].style.left=((v.x+1)/2*W())+'px'; els[i].style.top=((1-v.y)/2*H())+'px'})}
document.getElementById('v3cbtn').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.v;
 if(k==='in'||k==='out'){const f=k==='in'?.6:1.6; const d=cam.position.clone().sub(ctl.target).multiplyScalar(f); if(d.length()<6)d.setLength(6); cam.position.copy(ctl.target).add(d); ctl.update()} else if(k==='lab'){showL=!showL;b.textContent='LABELS: '+(showL?'ON':'OFF')} else view(k)});
addEventListener('resize',()=>{r.setSize(W(),H());cam.aspect=W()/H();cam.updateProjectionMatrix()});
msg.remove();
(function loop(){requestAnimationFrame(loop);ctl.update();r.render(sc,cam);place()})();
}catch(e){msg.textContent='3D VIEW NEEDS WEBGL. SEE THE ALIGNMENT SHEET (EXHIBIT 01).'}}
