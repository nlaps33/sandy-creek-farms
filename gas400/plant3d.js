import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const box=document.getElementById('v3d'), msg=document.getElementById('v3dmsg'), labs=document.getElementById('v3dlabels'), bar=document.getElementById('v3dbtn');
try{
/* ===================================================================
   0. CORE: renderer, camera, controls, resource tracking
   =================================================================== */
const W=()=>box.clientWidth,H=()=>box.clientHeight;
const track=(o)=>{TRACK.push(o);return o}; const TRACK=[];
const r=new THREE.WebGLRenderer({antialias:true}); r.setPixelRatio(Math.min(devicePixelRatio,2)); r.setSize(W(),H());
r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate=false; // static plant: shadows rendered on demand
r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=.88; r.outputColorSpace=THREE.SRGBColorSpace;
box.insertBefore(r.domElement,box.firstChild);
const sc=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(38,W()/H(),1,2400);
const ctl=new OrbitControls(cam,r.domElement); ctl.enableDamping=true; ctl.maxPolarAngle=Math.PI/2-0.03; ctl.maxDistance=760; ctl.minDistance=6; ctl.zoomToCursor=true; ctl.zoomSpeed=1.5; ctl.screenSpacePanning=true; ctl.autoRotate=true; ctl.autoRotateSpeed=0.5;
const needShadow=()=>{r.shadowMap.needsUpdate=true};

/* ===================================================================
   1. LIGHTING, SKY, ENVIRONMENT REFLECTIONS, FOG
   =================================================================== */
const sunDir=new THREE.Vector3(0,110,70).normalize();
const HORIZON=0xbccddc;
{ // gradient backdrop that blends with fog
  const c=document.createElement('canvas');c.width=2;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#2f63a0');gr.addColorStop(.45,'#78a3cf');gr.addColorStop(.78,'#bccddc');gr.addColorStop(1,'#bccddc');g.fillStyle=gr;g.fillRect(0,0,2,256);
  const t=track(new THREE.CanvasTexture(c));t.colorSpace=THREE.SRGBColorSpace;sc.background=t;
}
sc.fog=new THREE.Fog(HORIZON,420,1300);
let envTex=null;
try{ // procedural sky -> PMREM reflections (no external HDR needed)
  const skyScene=new THREE.Scene(),sky=new Sky();sky.scale.setScalar(10000);skyScene.add(sky);
  const u=sky.material.uniforms;u.turbidity.value=3.0;u.rayleigh.value=1.2;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.82;u.sunPosition.value.copy(sunDir);
  const pm=new THREE.PMREMGenerator(r);envTex=pm.fromScene(skyScene).texture;pm.dispose();sky.geometry.dispose();sky.material.dispose();
}catch(e){
  const pm=new THREE.PMREMGenerator(r);envTex=pm.fromScene(new RoomEnvironment(),0.04).texture;pm.dispose();
}
sc.environment=envTex;
const hemi=new THREE.HemisphereLight(0xcfe0f5,0x5f5a45,0.38); sc.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1dc,2.3); sun.position.set(20,300,190); sun.target.position.set(40,0,-10); sc.add(sun.target); sun.castShadow=true; sun.shadow.mapSize.set(4096,4096);
{const s=sun.shadow.camera; s.left=-260;s.right=260;s.top=260;s.bottom=-260;s.near=10;s.far=900; sun.shadow.bias=-0.0003; sun.shadow.normalBias=0.06; sun.shadow.radius=2.2;}
sc.add(sun);

/* ===================================================================
   2. TEXTURES AND PBR MATERIAL LIBRARY (color maps sRGB, bump/alpha maps linear)
   =================================================================== */
let sd=11; const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const cv=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
function tx(c,rx,ry,srgb){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return track(t)}
const gray=(v)=>{v=Math.max(0,Math.min(255,v|0));return `rgb(${v},${v},${v})`};
const cNoise=(base,amp,n,sz)=>cv(256,256,(g,w,h)=>{g.fillStyle=gray(base);g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=gray(base+(rnd()-.5)*amp*2);const s=1+rnd()*sz;g.fillRect(rnd()*w,rnd()*h,s,s)}});
const cRib=(rib)=>cv(128,32,(g,w,h)=>{for(let x=0;x<w;x+=rib){const gr=g.createLinearGradient(x,0,x+rib,0);gr.addColorStop(0,'#6e6e6e');gr.addColorStop(.5,'#f0f0f0');gr.addColorStop(1,'#6e6e6e');g.fillStyle=gr;g.fillRect(x,0,rib,h)}});
const cLouver=()=>cv(32,128,(g,w,h)=>{for(let y=0;y<h;y+=8){const gr=g.createLinearGradient(0,y,0,y+8);gr.addColorStop(0,'#f2f2f2');gr.addColorStop(.7,'#555');gr.addColorStop(1,'#111');g.fillStyle=gr;g.fillRect(0,y,w,8)}});
const cContainer=()=>cv(512,256,(g,w,h)=>{g.fillStyle='#e9eef2';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=64){g.fillStyle='#b9c3cc';g.fillRect(x,0,3,h)}g.fillStyle='#c8d1d9';g.fillRect(0,h-26,w,26);g.fillStyle='#aeb9c3';g.fillRect(0,0,w,6);g.strokeStyle='#9aa7b3';g.lineWidth=2;g.strokeRect(w-120,30,100,170);g.beginPath();g.moveTo(w-70,30);g.lineTo(w-70,200);g.stroke()});
const cContBump=()=>cv(512,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=64){g.fillStyle='#202020';g.fillRect(x,0,3,h)}g.fillStyle='#303030';g.fillRect(w-120,30,100,3);g.fillRect(w-70,30,3,170)});
const cChain=()=>cv(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(205,212,220,.95)';g.lineWidth=2.2;for(let i=-w;i<w*2;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke();g.beginPath();g.moveTo(i,h);g.lineTo(i+h,0);g.stroke()}});
const cAsphalt=()=>cv(256,64,(g,w,h)=>{g.fillStyle=gray(52);g.fillRect(0,0,w,h);for(let i=0;i<2200;i++){g.fillStyle=gray(52+(rnd()-.5)*40);g.fillRect(rnd()*w,rnd()*h,1.5,1.5)}g.fillStyle='#d9b32a';g.fillRect(0,h/2-1.5,w*.5,3);g.fillStyle='#e9e9e9';g.fillRect(0,1,w,2);g.fillRect(0,h-3,w,2)});
const cBlob=()=>cv(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,6,64,64,64);gr.addColorStop(0,'rgba(0,0,0,.62)');gr.addColorStop(.55,'rgba(0,0,0,.3)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
const ENV=0.4;
function mat(c,o){return track(new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.25,envMapIntensity:ENV},o||{})))}
const nPad=cNoise(150,34,9000,2.4), nPadB=cNoise(128,60,9000,2.6), nGrav=cNoise(165,48,16000,2.2);
const ribC=cRib(8), ribB=cRib(8);
const M={
 pad:mat(0xc2beb0,{roughness:.95,metalness:0,map:tx(nPad,29,22,true),bumpMap:tx(nPadB,29,22,false),bumpScale:.8}),
 gravel:mat(0xc3b99f,{roughness:1,metalness:0,map:tx(nGrav,8,14,true),bumpMap:tx(nPadB,8,14,false),bumpScale:1.4}),
 slab:mat(0xa7a398,{roughness:.9,metalness:0,map:tx(nPad,3,3,true),bumpMap:tx(nPadB,3,3,false),bumpScale:.5}),
 asphalt:mat(0xffffff,{roughness:.95,metalness:0,map:tx(cAsphalt(),1,1,true)}),
 roof:mat(0xc4c9ce,{roughness:.5,metalness:.4,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false,map:tx(ribC,60,1,true),bumpMap:tx(ribB,60,1,false),bumpScale:2.2}),
 siding:mat(0xdcded9,{roughness:.5,metalness:.55,map:tx(ribC,18,1,true),bumpMap:tx(ribB,18,1,false),bumpScale:2.4}),
 sidingB:mat(0xd9d2c0,{roughness:.55,metalness:.4,map:tx(ribC,12,1,true),bumpMap:tx(ribB,12,1,false),bumpScale:2}),
 sidingDC:mat(0xd0d4d8,{roughness:.5,metalness:.55,map:tx(ribC,26,1,true),bumpMap:tx(ribB,26,1,false),bumpScale:2.4}),
 roofSolid:mat(0xa9afb5,{roughness:.55,metalness:.6,map:tx(ribC,12,1,true),bumpMap:tx(ribB,12,1,false),bumpScale:2}),
 steel:mat(0x8c96a3,{roughness:.35,metalness:.85}),
 galv:mat(0xaeb7c1,{roughness:.45,metalness:.9}),
 dark:mat(0x2a3139,{roughness:.6,metalness:.4}),
 glass:mat(0x1d2c3c,{roughness:.08,metalness:.9,emissive:0x0b1a28,emissiveIntensity:.5}),
 engine:mat(0x2a6847,{roughness:.42,metalness:.4}),
 engineTop:mat(0x1f4d35,{roughness:.5,metalness:.45}),
 gen:mat(0x6f879f,{roughness:.38,metalness:.6}),
 stack:mat(0xa4a8aa,{roughness:.6,metalness:.25}),teal:mat(0x2aa59a,{roughness:.5,metalness:.2}),
 scr:mat(0x8e9396,{roughness:.6,metalness:.3}),
 louver:mat(0xaab3bd,{roughness:.55,metalness:.75,map:tx(cLouver(),1,1,true),bumpMap:tx(cLouver(),1,1,false),bumpScale:3}),
 fan:mat(0x0e1216,{roughness:.5,metalness:.5}),
 pipe:mat(0xe0b21c,{roughness:.4,metalness:.5,emissive:0xe0b21c,emissiveIntensity:0}),
 pipeLight:mat(0xe9c545,{roughness:.35,metalness:.55}),
 valve:mat(0xc9362e,{roughness:.45,metalness:.5}),
 vessel:mat(0xcfd3d6,{roughness:.32,metalness:.6}),
 skid:mat(0x8a96a6,{roughness:.5,metalness:.6}),
 cont:mat(0x6fb585,{roughness:.48,metalness:.35,map:tx(cContainer(),1,1,true),bumpMap:tx(cContBump(),1,1,false),bumpScale:1.2}),
 hvac:mat(0x7d8793,{roughness:.5,metalness:.6}),
 stripeG:mat(0x2f6f48,{roughness:.5,metalness:.3}),
 xfmr:mat(0x8d949a,{roughness:.38,metalness:.5}),
 xfmrFin:mat(0x777e84,{roughness:.45,metalness:.5}),
 porcelain:mat(0xcdb99a,{roughness:.22,metalness:.1}),
 bund:mat(0x9b978d,{roughness:.9,metalness:0}),
 wood:mat(0x7a6648,{roughness:.9,metalness:0}),
 wire:new THREE.LineBasicMaterial({color:0x6BA3DE}),
 chain:track(new THREE.MeshStandardMaterial({color:0xffffff,map:tx(cChain(),1,1,true),transparent:true,alphaTest:.35,side:THREE.DoubleSide,roughness:.6,metalness:.8,envMapIntensity:ENV})),
 blob:track(new THREE.MeshBasicMaterial({map:tx(cBlob(),1,1,true),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:false})),
 leaf:mat(0xffffff,{roughness:1,metalness:0,envMapIntensity:.35}),
 bark:mat(0x4b3a2a,{roughness:1,metalness:0,envMapIntensity:.2})
};
TRACK.push(M.wire);
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(454,454),track(new THREE.MeshStandardMaterial({map:(()=>{const t=new THREE.TextureLoader().load('site-aerial.jpg');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return track(t)})(),roughness:1,metalness:0,envMapIntensity:.15})));
gnd.geometry=track(gnd.geometry); gnd.rotation.x=-Math.PI/2; gnd.receiveShadow=true; sc.add(gnd);
const far=new THREE.Mesh(track(new THREE.PlaneGeometry(4000,4000)),track(new THREE.MeshStandardMaterial({color:0x707458,roughness:1,envMapIntensity:.1}))); far.rotation.x=-Math.PI/2; far.position.y=-.05; far.receiveShadow=true; sc.add(far);

/* ===================================================================
   3. GEOMETRY HELPERS (cached) AND DETAIL / CONTEXT GROUPS
   =================================================================== */
const detailG=new THREE.Group(); detailG.name='detail'; sc.add(detailG);   // hidden in Schematic mode
const treesG=new THREE.Group(); treesG.name='trees'; sc.add(treesG);       // hidden in Schematic mode
const schemG=new THREE.Group(); schemG.name='schem'; sc.add(schemG);       // shown only in Schematic mode
const flowG=new THREE.Group(); flowG.name='flow'; flowG.visible=false; sc.add(flowG);
const GC={}; const G_=(k,f)=>GC[k]||(GC[k]=track(f()));
const bg=(w,h,d)=>G_(`b${w},${h},${d}`,()=>new THREE.BoxGeometry(w,h,d).translate(0,h/2,0));          // base at y=0
const cg=(rd,h,s=20)=>G_(`c${rd},${h},${s}`,()=>new THREE.CylinderGeometry(rd,rd,h,s).translate(0,h/2,0));
const cgX=(rd,len,s=16)=>G_(`x${rd},${len},${s}`,()=>new THREE.CylinderGeometry(rd,rd,len,s).rotateZ(Math.PI/2).translate(0,rd,0));
const cgZ=(rd,len,s=16)=>G_(`z${rd},${len},${s}`,()=>new THREE.CylinderGeometry(rd,rd,len,s).rotateX(Math.PI/2).translate(0,rd,0));
function mesh(g,m,x,y,z,o){const me=new THREE.Mesh(g,m);me.position.set(x,y,z);me.castShadow=!(o&&o.noCast);me.receiveShadow=true;((o&&o.g)||sc).add(me);return me}
const B=(x,y,z,w,h,d,m,o)=>mesh(bg(w,h,d),m,x,y,z,o);           // box with base at y
const Cy=(x,y,z,rd,h,m,o)=>mesh(cg(rd,h),m,x,y,z,o);
const CyX=(x,y,z,rd,len,m,o)=>{const me=mesh(cgX(rd,len),m,x,y-rd,z,o);return me};
function IM(geo,m,list,o){o=o||{};const im=new THREE.InstancedMesh(geo,m,list.length);im.castShadow=!o.noCast;im.receiveShadow=true;const d=new THREE.Object3D();
  list.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(0,p[6]||0,0);d.scale.set(p[3]||1,p[4]||1,p[5]||1);d.updateMatrix();im.setMatrixAt(i,d.matrix);if(o.colors)im.setColorAt(i,o.colors[i])});
  im.instanceMatrix.needsUpdate=true;(o.g||sc).add(im);return im}
function line(pts,c,dash,grp){const g=track(new THREE.BufferGeometry().setFromPoints(pts.map(p=>new THREE.Vector3(...p))));const ln=new THREE.Line(g,dash?track(new THREE.LineDashedMaterial({color:c,dashSize:1.2,gapSize:.8})):(c===0x6BA3DE?M.wire:track(new THREE.LineBasicMaterial({color:c}))));if(dash)ln.computeLineDistances();(grp||sc).add(ln);return ln}
const BLOBS=[]; const blob=(x,z,w,d,k)=>BLOBS.push([x,z,w*(k||1.18),d*(k||1.18)]);

/* ===================================================================
   4. PLANT PAD, FENCE, GATE, ROADS
   =================================================================== */
B(24.5,0,50,145,.3,208,M.pad);
line([[-48,.6,-54],[97,.6,-54],[97,.6,154],[-48,.6,154],[-48,.6,-54]],0xd8dde2,false,schemG);
{ // asphalt ring roads, aisle and gate apron (detail)
  const road=(x,z,len,wid,rot)=>{const g=track(new THREE.PlaneGeometry(len,wid));const m=new THREE.Mesh(g,track(M.asphalt.clone()));m.material.map=tx(cAsphalt(),Math.max(1,len/22),1,true);m.rotation.x=-Math.PI/2;m.rotation.z=rot||0;m.position.set(x,.32,z);m.receiveShadow=true;detailG.add(m)};
  road(24.5,-50.5,138,4);road(24.5,150.5,138,4);road(24.5,50,138,4);road(37,-3.5,92,2.4);road(37,3.5,92,2.4);road(37,96.5,92,2.4);road(37,103.5,92,2.4);road(20,158,8,12,Math.PI/2);
  // fence posts + chain-link + gate
  const posts=[];const P=(x,z)=>posts.push([x,.3,z]);
  for(let x=-48;x<=97;x+=6){P(x,-54);if(!(x>=12&&x<=26))P(x,154)}for(let z=-54;z<=154;z+=6){P(-48,z);P(97,z)}
  IM(bg(.16,2.5,.16),M.galv,posts,{g:detailG});
  const fence=(x,z,len,rot)=>{const g=track(new THREE.PlaneGeometry(len,2.4));const m=new THREE.Mesh(g,track(M.chain.clone()));m.material.map=tx(cChain(),len/1.6,1.5,true);m.position.set(x,1.5,z);m.rotation.y=rot;detailG.add(m)};
  fence(24.5,-54,145,0);fence(-18,154,60,0);fence(61,154,72,0);fence(-48,50,208,Math.PI/2);fence(97,50,208,Math.PI/2);
  IM(bg(.4,3.2,.4),M.steel,[[12,.3,154],[26,.3,154]],{g:detailG});
  B(26,.3,155,9,2.4,.12,M.chain,{g:detailG,noCast:true}); // sliding gate leaf, rolled aside
  B(18,.3,153.6,.5,.8,.5,M.dark,{g:detailG}); // gate operator
}

/* ===================================================================
   5. GAS: twin laterals, isolation valves, gas yard (meters, filters, regulators), header, branches
   =================================================================== */
CyX(-148.5,.95,0,.95,219,M.pipe); CyX(-148.5,.95,5,.95,219,M.pipe);
{ // supports, isolation valves, handwheels
  const sup=[];for(let x=-110;x<=-44;x+=11)sup.push([x,0,2.1]);
  IM(bg(.45,.55,5.6),M.steel,sup,{g:detailG});
  for(const z of [0,5]){mesh(G_('vb',()=>new THREE.SphereGeometry(1.0,16,12)),M.valve,-52,.75,z,{g:detailG});mesh(G_('hw',()=>new THREE.TorusGeometry(.55,.07,8,18).rotateX(Math.PI/2)),M.valve,-52,2.0,z,{g:detailG});Cy(-52,.7,z,.1,1.2,M.valve,{g:detailG})}
}
B(-33,.3,2,12,.3,9,M.slab); blob(-33,2,12,9);
for(let i=0;i<4;i++){Cy(-36.5+i*2.4,.6,2,.9,3.2,M.vessel);mesh(G_('dome',()=>new THREE.SphereGeometry(.9,18,10,0,Math.PI*2,0,Math.PI/2)),M.vessel,-36.5+i*2.4,3.8,2)}
B(-33,.6,-1.2,9,.5,1,M.skid); CyX(-33,1.9,-1.2,.25,8,M.pipeLight); B(-33,.6,5.2,9,.45,.9,M.skid); CyX(-33,1.7,5.2,.2,8,M.pipeLight);
for(let i=0;i<4;i++){B(-36.5+i*2.4,.6,-1.2,.7,1.3,.7,M.valve,{g:detailG});mesh(G_('hw2',()=>new THREE.TorusGeometry(.3,.05,8,14).rotateX(Math.PI/2)),M.valve,-36.5+i*2.4,2.1,-1.2,{g:detailG})}
CyX(-41.5,1.2,2,.5,5,M.pipe);
mesh(G_('hdr',()=>new THREE.CylinderGeometry(.75,.75,283,16).rotateX(Math.PI/2)),M.pipe,-44,1.2,-13.5);
IM(bg(.5,1.1,.9),M.steel,Array.from({length:28},(_,i)=>[-44,0,-150+i*10]),{g:detailG});

const S6=sc.children.length, D6=detailG.children.length, B6=BLOBS.length;
/* ===================================================================
   6. ENGINE HALLS: 2 x 14 engine-generators, radiators, fans, SCR housings, exhaust stacks
   =================================================================== */
{
  const E={blk:[],top:[],gen:[],gtop:[],stk:[],cap:[],scr:[],rad:[],fan:[],stub:[],col:[],beam:[],ar:[]};
  for(const s of [-1,1]){
    const hz=34*s;
    B(16,6,hz+s*2,122,.5,22,M.roof,{noCast:true});
    B(-45.6,0,hz+s*2,.3,6,22,M.siding); B(77.6,0,hz+s*2,.3,6,22,M.siding);
    for(const x of [-42,-22,-2,18,38,58,76]){E.col.push([x,0,hz-s*9]);E.col.push([x,0,hz+s*13])}
    for(let x=-44;x<=76;x+=8)E.beam.push([x,5.6,hz+s*2]);
    CyX(13,1.4,s*23.5,.45,114,M.pipe);
    for(let i=0;i<14;i++){const x=-36+i*8;
      E.blk.push([x,.3,hz+s*1.75]);E.top.push([x,4.3,hz+s*1.75]);E.gen.push([x,.3,hz-s*5.5]);E.gtop.push([x,3.9,hz-s*5.5]);
      E.stk.push([x+1.3,4.5,hz+s*8]);E.cap.push([x+1.3,15,hz+s*8]);E.scr.push([x+3.9,6.0,hz+s*8]);
      E.rad.push([x,.3,hz+s*11.6]);E.fan.push([x-1.2,4.8,hz+s*11.6]);E.fan.push([x+1.2,4.8,hz+s*11.6]);E.stub.push([x,.8,s*24.8]);
      blob(x,hz+s*1.75,5.4,16.5,1.1);
    }
    blob(16,hz+s*11.6,64,3,1.1);
  }
  IM(bg(4.4,4,9.5),M.engine,E.blk); IM(bg(2.2,1,6),M.engineTop,E.top); IM(bg(4.6,3.6,5),M.gen,E.gen); IM(bg(3,.9,3.6),M.steel,E.gtop);
  IM(cg(.85,10.5),M.stack,E.stk); IM(cg(1.05,.35,16),M.stack,E.cap); IM(bg(2.2,2.4,2.2),M.scr,E.scr);
  IM(bg(5,4.5,.9),M.louver,E.rad); IM(bg(5.2,.4,3.4),M.fan,E.rad.map(p=>[p[0],4.5,p[2]])); IM(cg(1.15,.3,24),M.fan,E.fan.map(p=>[p[0],p[1]+.1,p[2]]),{g:detailG}); IM(bg(.4,.4,2.4),M.pipe,E.stub,{g:detailG});
  IM(cg(.3,6,12),M.steel,E.col); IM(bg(.4,.5,22),M.steel,E.beam,{g:detailG});
  // engine detail: exhaust manifold to stack, turbocharger, generator terminal box, hall low walls, doors, roof vents
  const mf=[],tb=[],tbx=[],vt=[];
  for(const s of [-1,1]){const hz=34*s;
    B(16,0,hz-s*9,122,6,.3,M.roof,{noCast:true});B(16,5.0,hz-s*9.2,122,.4,.1,M.teal);B(16,5.0,hz+s*13.1,122,.4,.1,M.teal);
    for(let i=0;i<14;i++){const x=-36+i*8;mf.push([x+1.3,4.3,hz+s*4.6]);tb.push([x-1.2,4.3,hz-s*2.5]);tbx.push([x,.3,hz-s*8.4]);vt.push([x,6.25,hz+s*2])}
    B(16,0,hz-s*9,122,1.2,.3,M.bund,{g:detailG});B(16,0,hz+s*13,122,1.2,.3,M.bund,{g:detailG});
    B(-45.7,0,hz+s*2,.2,4.2,5,M.dark,{g:detailG});B(77.7,0,hz+s*2,.2,4.2,5,M.dark,{g:detailG});
  }
  IM(bg(.75,.75,7),M.steel,mf,{g:detailG}); IM(cg(.75,1.3,16),M.dark,tb,{g:detailG}); IM(bg(1.5,1.1,1.4),M.dark,tbx,{g:detailG}); IM(bg(2.2,.8,2.2),M.galv,vt,{g:detailG});
}
// control building
B(-30,.3,-14,16,4.5,8,M.sidingB); B(-30,4.8,-14,16.4,.4,8.4,M.roofSolid); B(-30,2.3,-9.92,10,1.3,.12,M.glass); B(-24.2,.3,-9.95,1.6,2.3,.14,M.dark);
IM(bg(1.8,1.1,1.8),M.hvac,[[-33,5.2,-14],[-29,5.2,-14],[-25,5.2,-14]],{g:detailG}); blob(-30,-14,16,8);

/* ===================================================================
   7. BATTERIES: 77 containers with seams, HVAC accents and color-coded top stripe
   =================================================================== */
{
  const bt=[],hv=[],st=[];let n=0;
  for(let r_=0;r_<3;r_++)for(let i=0;i<26;i++){if(n>=77)break;const x=-6+i*3.2,z=(r_-1)*7;bt.push([x,.3,z]);hv.push([x,2.3,z+1.18]);st.push([x,3.1,z]);n++}
  IM(bg(2.5,2.8,2.2),M.cont,bt); IM(bg(1.0,.6,.2),M.hvac,hv,{g:detailG}); IM(bg(2.52,.1,2.22),M.stripeG,st);
  for(let r_=0;r_<3;r_++)blob(35.2,(r_-1)*7,84,3.4,1.08);
}

/* ===================================================================
   8. STEP-UP TRANSFORMERS (13): painted tanks, porcelain bushings, conservators, radiator fins, oil bunds
   =================================================================== */
{
  const TR=[];for(let i=0;i<7;i++)TR.push([83,-36+i*12]);for(let i=0;i<6;i++)TR.push([92,-30+i*12]);
  const bund=[],tank=[],cons=[],bush=[],fins=[];
  for(const [cx,z] of TR){bund.push([cx,.3,z]);tank.push([cx,.55,z]);cons.push([cx,4.8,z+2.3?z-.2:z]);for(let k=0;k<3;k++)bush.push([cx-1.2+k*1.2,4.55,z]);for(let f=0;f<5;f++)fins.push([cx+2.7,.95,z-1.6+f*.8]);blob(cx+.4,z,7,6)}
  IM(bg(6.6,.25,5.6),M.bund,bund); IM(bg(5,4,4),M.xfmr,tank); IM(cgZ(.55,3.6),M.steel,TR.map(([cx,z])=>[cx,4.55,z-.2])); IM(cg(.26,1.6,14),M.porcelain,bush); IM(bg(.5,2.6,.3),M.xfmrFin,fins);
}
line([[80,2,-36],[80,2,36]],0x6BA3DE); line([[96,3,-30],[96,3,30]],0x6BA3DE);
/* 8b. SECOND ENGINE BLOCK (halls 3 and 4): same 28-engine module, 100 units south. 56 engines in all */
{ const DZ=100, a=sc.children.slice(S6), b=detailG.children.slice(D6);
  for(const o of a){const c=o.clone();c.position.z+=DZ;sc.add(c)}
  for(const o of b){const c=o.clone();c.position.z+=DZ;detailG.add(c)}
  BLOBS.slice(B6).forEach(q=>BLOBS.push([q[0],q[1]+DZ,q[2],q[3]]));
}
line([[96,3,100],[103,3,100],[103,3,0],[106,3,0]],0x6BA3DE);
/* 8c. TWO COMBINED-CYCLE BLOCKS (7HA.03 class 1x1, air-cooled): gas turbine, HRSG and stack, steam turbine hall, air-cooled condenser, step-up */
B(30,0,-122,160,.3,130,M.pad);
line([[-50,.6,-58],[110,.6,-58],[110,.6,-187],[-50,.6,-187],[-50,.6,-58]],0xd8dde2,false,schemG);
function ccBlock(z0){
  B(-34,.3,z0,8,6,7,M.gen); B(-34,6.3,z0,8.4,.4,7.4,M.roofSolid);                 // generator
  B(-24,.3,z0,9,15,13,M.louver); B(-24,15.3,z0,9.4,.5,13.4,M.roofSolid);          // inlet filter house
  B(-10,.3,z0,20,9,9,M.siding); B(-10,9.3,z0,20.4,.5,9.4,M.roofSolid);            // gas turbine enclosure
  B(14,.3,z0,28,24,13,M.sidingB); B(14,24.3,z0,28.4,.6,13.4,M.roofSolid);         // HRSG
  Cy(32,.3,z0,3,52,M.stack); mesh(G_('ccap',()=>new THREE.CylinderGeometry(3.4,3.4,1.2,24).translate(0,.6,0)),M.stack,32,52.3,z0); // stack
  B(10,.3,z0+19,30,15,13,M.sidingDC); B(10,15.3,z0+19,30.4,.5,13.4,M.roofSolid);  // steam turbine hall
  const col=[],fan=[],ring=[];
  for(let i=0;i<5;i++)for(let k=0;k<4;k++){col.push([46+i*9,.3,z0-14+k*9.3])}
  IM(cg(.6,17),M.steel,col);
  B(64,17.3,z0,44,1.4,38,M.steel); B(64,18.7,z0,44,7,38,M.louver);               // ACC deck and finned walls
  for(let i=0;i<5;i++)for(let k=0;k<4;k++){fan.push([47.5+i*8.3,25.7,z0-13+k*8.7]);ring.push([47.5+i*8.3,25.7,z0-13+k*8.7])}
  IM(cg(3.4,.4,24),M.fan,fan); IM(cg(3.7,.8,24),M.galv,ring.map(p=>[p[0],p[1]-.2,p[2],1,1,1]));
  CyX(39,14,z0+12,1.6,18,M.pipeLight);                                              // steam duct to ACC
  B(96,.3,z0-6,6.6,.25,5.6,M.bund); B(96,.55,z0-6,5,5,4,M.xfmr); B(96,.3,z0+6,6.6,.25,5.6,M.bund); B(96,.55,z0+6,5,5,4,M.xfmr); // GSUs
  CyX(-28,1.4,z0+8,.6,32,M.pipe);                                                   // gas branch from header
  line([[96,5,z0],[103,7,z0],[106,9,-18]],0x6BA3DE);
  blob(14,z0,28,13); blob(-10,z0,20,9); blob(64,z0,44,38,1.05); blob(10,z0+19,30,13);
}
ccBlock(-92); ccBlock(-152);

/* ===================================================================
   9. 138 kV SUBSTATION: gravel yard, galvanized gantries, insulator strings, breakers
   =================================================================== */
B(110,0,0,34,.25,46,M.gravel);
{
  const post=[],ins=[],brk=[],base=[];
  for(const x of [106,114,122])for(const z of [-18,0,18]){post.push([x,0,z]);ins.push([x,7.7,z-.9],[x,7.7,z+.9])}
  IM(cg(.35,9,14),M.galv,post); IM(cg(.13,1.2,10),M.porcelain,ins);
  for(const x of [106,114,122])B(x,8.9,0,.3,.3,36.4,M.galv);
  for(const z of [-18,0,18])B(114,8.9,z,16.4,.3,.3,M.galv);
  for(let i=0;i<5;i++){const x=110+(i%3)*4,z=-8+i*4;base.push([x,.25,z]);for(const dz of [-.5,.5])brk.push([x,1.1,z+dz])}
  IM(bg(1.8,1.0,1.8),M.xfmr,base); IM(cg(.2,2.6,12),M.porcelain,brk);
  for(const x of [106,114,122])for(const z of [-18,0,18])blob(x,z,2.4,2.4,1.2);
}
for(const x of [106,114,122])line([[x,9,-18],[x,9,18]],0x6BA3DE);
for(const z of [-18,0,18])line([[106,9,z],[122,9,z]],0x6BA3DE);
line([[96,3,0],[106,3,0]],0x6BA3DE);

/* ===================================================================
   10. PRIVATE LINE, DATA CENTER, OPTIONAL UTILITY TIE
   =================================================================== */
{
  const poles=[132,146,160].map(x=>[x,0,0]);
  IM(cg(.4,12,12),M.wood,poles); IM(bg(.3,.3,5),M.wood,[132,146,160].map(x=>[x,11.4,0]));
  IM(cg(.12,.8,8),M.porcelain,[132,146,160].flatMap(x=>[-1.8,0,1.8].map(dz=>[x,11.6,dz])));
}
for(const dz of [-1.8,0,1.8])line([[122,9,dz*3],[132,11.5,dz],[146,11.5,dz],[160,11.5,dz],[170,5,dz*2]],0x6BA3DE);
B(182,0,0,34,9,26,M.sidingDC); B(182,9,0,34.4,.5,26.4,M.roofSolid);
IM(bg(3,1.6,5),M.hvac,[-12,-8,-4,0,4,8,12].map(z=>[190,9.5,z]).concat([-12,-4,4,12].map(z=>[176,9.5,z])),{g:detailG});
for(let i=0;i<6;i++)B(168.2,2,-9+i*3.6,.3,3,1.8,M.louver);
B(182,0,-13.12,6,4,.2,M.dark,{g:detailG}); blob(182,0,34,26,1.06);
for(const z of [-30,-48]){Cy(114,0,z,.4,11,M.galv);B(114,10.2,z,.3,.3,3.4,M.galv)}
line([[114,9,-18],[114,10.5,-30],[114,10.5,-48]],0x7D8EA0,true);

/* ===================================================================
   11. CONTACT SHADOWS (one instanced mesh of soft blobs under every footprint)
   =================================================================== */
{ const bm=new THREE.InstancedMesh(G_('blobG',()=>new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),M.blob,BLOBS.length),d=new THREE.Object3D();
  BLOBS.forEach((b,i)=>{d.position.set(b[0],.33,b[1]);d.scale.set(b[2],1,b[3]);d.updateMatrix();bm.setMatrixAt(i,d.matrix)});bm.renderOrder=2;sc.add(bm);}

/* ===================================================================
   12. SITE CONTEXT: irregular instanced trees, cedars and shrubs outside the fence; grass detail overlay (hidden in Schematic mode)
   =================================================================== */
{
  let hs=3; const hr=()=>{hs=(hs*16807)%2147483647;return hs/2147483647};
  // lumpy canopy blob: displaced icosahedron, darker underside via vertex colors
  const lump=G_('lump',()=>{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,col=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.28*Math.sin(x*5.1+z*3.3)*Math.cos(y*4.2+x*2.1)+.12*Math.sin(z*9+y*7);p.setXYZ(i,x*n,y*n*.82,z*n);const k=.62+.38*Math.min(1,Math.max(0,(y+1)/2));col[i*3]=col[i*3+1]=col[i*3+2]=k}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g});
  const cedarG=G_('cedar',()=>{const g=new THREE.ConeGeometry(1.15,5.6,8,3).translate(0,2.8+1.2,0),p=g.attributes.position,col=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.12*Math.sin(y*6+x*4)+.08*Math.cos(z*7);p.setXYZ(i,x*n,y,z*n);const k=.6+.4*Math.min(1,Math.max(0,(y-1)/5));col[i*3]=col[i*3+1]=col[i*3+2]=k}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g});
  const leafM=track(new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,metalness:0,envMapIntensity:.25}));
  const outside=(x,z,m)=>!(x>-62-m&&x<226+m&&z>-195-m&&z<170+m)&&!(Math.abs(z-2)<5&&x<-40);
  const palette=()=>{const r_=hr();return r_<.62?new THREE.Color().setHSL(.2+hr()*.06,.28+hr()*.12,.13+hr()*.1):(r_<.9?new THREE.Color().setHSL(.09+hr()*.04,.3+hr()*.1,.17+hr()*.08):new THREE.Color().setHSL(.14+hr()*.04,.3,.24+hr()*.06))};
  const slots=[[0,2.6,0,1.45],[.9,3.1,.5,1.1],[-.8,3.3,-.4,1.15],[.2,4.1,-.7,1],[-.3,4.4,.6,.9]];
  const lumps=slots.map(()=>[]),lc=slots.map(()=>[]),trunk=[],cedar=[],cedc=[],shrub=[],shc=[];let n=0,tries=0;
  while(n<400&&tries++<6000){const x=(hr()-.5)*430,z=(hr()-.5)*430;if(!outside(x,z,0))continue;
    const s0=.8+hr()*1.1,ry=hr()*6.28,sy=s0*(.85+hr()*.4),base=palette();trunk.push([x,0,z,s0*.75,sy*1.05,s0*.75,ry]);
    slots.forEach((q,k)=>{const c=Math.cos(ry),sn=Math.sin(ry),ox=(q[0]*c-q[2]*sn)*s0,oz=(q[0]*sn+q[2]*c)*s0,r_=q[3]*s0*(.85+hr()*.35);lumps[k].push([x+ox,q[1]*sy,z+oz,r_,r_*(.9+hr()*.2),r_,hr()*6.28]);lc[k].push(base.clone().offsetHSL((hr()-.5)*.02,0,(hr()-.5)*.05))});n++}
  n=0;while(n<150&&tries++<12000){const x=(hr()-.5)*430,z=(hr()-.5)*430;if(!outside(x,z,0))continue;const s0=.7+hr()*1.0;cedar.push([x,0,z,s0,s0*(.9+hr()*.5),s0,hr()*6.28]);cedc.push(new THREE.Color().setHSL(.33+hr()*.05,.22+hr()*.1,.1+hr()*.06));n++}
  n=0;while(n<500&&tries++<20000){const x=(hr()-.5)*430,z=(hr()-.5)*430;if(!outside(x,z,2))continue;const r_=.5+hr()*.9;shrub.push([x,r_*.3,z,r_*1.3,r_*.8,r_*1.1,hr()*6.28]);shc.push(palette().offsetHSL(0,-.04,.02));n++}
  IM(cg(.18,1.9,8),M.bark,trunk,{g:treesG});
  slots.forEach((q,k)=>IM(lump,leafM,lumps[k],{g:treesG,colors:lc[k]}));
  IM(cedarG,leafM,cedar,{g:treesG,colors:cedc}); IM(lump,leafM,shrub,{g:treesG,colors:shc});
  // grass/ground detail overlay: tiled noise multiplied over the aerial so close-ups are not blurry
  const gt=tx(cv(512,512,(g,w,h)=>{g.fillStyle='#f2f2f2';g.fillRect(0,0,w,h);for(let i=0;i<26000;i++){const v=205+(hr()*50)|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(hr()*w,hr()*h,1+hr()*2.5,1+hr()*4)}for(let i=0;i<500;i++){const v=165+(hr()*50)|0;g.fillStyle=`rgba(${v},${v},${v},.35)`;g.beginPath();g.ellipse(hr()*w,hr()*h,4+hr()*14,3+hr()*9,hr()*3,0,6.3);g.fill()}}),95,95,true);
  const ov=new THREE.Mesh(track(new THREE.PlaneGeometry(454,454)),track(new THREE.MeshBasicMaterial({map:gt,blending:THREE.MultiplyBlending,transparent:true,premultipliedAlpha:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));
  ov.rotation.x=-Math.PI/2;ov.position.y=.04;ov.renderOrder=1;treesG.add(ov);
}

/* ===================================================================
   13. GAS & POWER FLOW HIGHLIGHT (animated pulses along the real routes)
   =================================================================== */
const PATHS=[
  {c:0xffd34a,pts:[[-250,1.4,0],[-44,1.4,0],[-44,1.4,-23.5],[68,1.4,-23.5]]},
  {c:0xffd34a,pts:[[-250,1.4,4.2],[-44,1.4,4.2],[-44,1.4,23.5],[68,1.4,23.5]]},
  {c:0x9fd0ff,pts:[[72,3,-34],[80,3,-34],[80,3,0],[96,3,0],[106,3,0],[122,9,0],[132,11.5,0],[170,5,0]]},
  {c:0x9fd0ff,pts:[[72,3,34],[80,3,34],[80,3,0]]},
  {c:0xffd34a,pts:[[-44,1.4,0],[-44,1.4,76.5],[68,1.4,76.5]]},{c:0xffd34a,pts:[[-44,1.4,100],[-44,1.4,123.5],[68,1.4,123.5]]},
  {c:0xffd34a,pts:[[-44,1.4,0],[-44,1.4,-88],[-12,1.4,-88]]},{c:0xffd34a,pts:[[-44,1.4,-88],[-44,1.4,-148],[-12,1.4,-148]]},
  {c:0x9fd0ff,pts:[[96,3,100],[103,3,100],[103,3,0],[106,3,0]]},{c:0x9fd0ff,pts:[[96,5,-92],[103,7,-92],[106,9,-18]]},{c:0x9fd0ff,pts:[[96,5,-152],[103,7,-152],[106,9,-18]]}];
PATHS.forEach(p=>{p.v=p.pts.map(q=>new THREE.Vector3(...q));p.L=[0];for(let i=1;i<p.v.length;i++)p.L.push(p.L[i-1]+p.v[i].distanceTo(p.v[i-1]));p.len=p.L[p.L.length-1];
  p.n=Math.max(10,Math.round(p.len/16));const m=track(new THREE.MeshBasicMaterial({color:p.c,toneMapped:false,fog:false}));p.im=new THREE.InstancedMesh(G_('dot',()=>new THREE.SphereGeometry(.95,10,8)),m,p.n);p.im.frustumCulled=false;flowG.add(p.im)});
const _o=new THREE.Object3D(),_v=new THREE.Vector3();
function flowUpdate(t){for(const p of PATHS){for(let k=0;k<p.n;k++){let s=((t*.09+k/p.n)%1)*p.len,i=1;while(i<p.L.length-1&&p.L[i]<s)i++;const f=(s-p.L[i-1])/(p.L[i]-p.L[i-1]||1);_v.lerpVectors(p.v[i-1],p.v[i],f);_o.position.copy(_v);_o.scale.setScalar(.85+.25*Math.sin(t*5+k));_o.updateMatrix();p.im.setMatrixAt(k,_o.matrix)}p.im.instanceMatrix.needsUpdate=true}
  M.pipe.emissiveIntensity=.25+.25*Math.sin(t*3)}

/* ===================================================================
   14. LABELS: priority, distance culling, viewport clamping, overlap avoidance
   =================================================================== */
const L=[ // text, anchor, color, priority (0 = most important)
 ['ENGINE HALLS 1-2: 28 ENGINES (PHASE 1 = FIRST 22)',[16,9,-34],'#6FB38A',0],['ENGINE HALLS 3-4: 28 ENGINES (PHASE 2)',[16,9,134],'#6FB38A',0],
 ['COMBINED CYCLE BLOCK 1 (PHASE 3)',[0,30,-92],'#6FB38A',0],['COMBINED CYCLE BLOCK 2 (PHASE 3)',[0,30,-152],'#6FB38A',0],
 ['GAS YARD: METERS, HEATERS, REGULATORS',[-33,5,2],'#E0B21C',0],['STEP-UP TRANSFORMERS',[88,7,0],'#9DB5A3',1],
 ['TWO 20-IN GAS LINES, ABOUT 1.4 MI FROM THE TAP',[-62,3,2],'#E0B21C',1],['BATTERY BUFFER',[20,5,0],'#C8D3DC',1],
 ['PLANT SUBSTATION',[106,12,0],'#6BA3DE',1],['DATA CENTER (LOAD)',[182,12,0],'#6BA3DE',1],
 ['AIR-COOLED CONDENSER',[64,29,-92],'#AFC0CE',2],['HRSG AND STACK',[32,56,-152],'#AFC0CE',2],['GAS TURBINE',[-10,12,-152],'#AFC0CE',2],
 ['PRIVATE LINES TO DATA CENTER',[146,15,0],'#6BA3DE',2],['CONTROL ROOM',[-30,7,-14],'#AFC0CE',3],['EXHAUST STACKS',[45,16,-42],'#AFC0CE',3],
 ['STEAM TURBINE HALL',[10,18,-73],'#AFC0CE',3],['OPTIONAL UTILITY TIE',[114,13,-38],'#7D8EA0',3]];
const els=L.map(l=>{const d=document.createElement('div');d.className='v3l';d.textContent=l[0];d.style.color=l[2];d.style.border='1px solid '+l[2]+'55';d.style.left='0';d.style.top='0';d.style.willChange='transform';labs.appendChild(d);return d});
const ORDER=L.map((_,i)=>i).sort((a,b)=>L[a][3]-L[b][3]);
const SZ=els.map(()=>[0,0]); let barR=null;
function measure(){els.forEach((e,i)=>{SZ[i]=[e.offsetWidth||120,e.offsetHeight||18]});const bb=bar.getBoundingClientRect(),bx=box.getBoundingClientRect();barR=[bb.left-bx.left-4,bb.top-bx.top-4,bb.width+8,bb.height+8]}
setTimeout(measure,1200);
let showL=true; const _p=new THREE.Vector3(); const camD=new THREE.Vector3();
const hit=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
function place(){
  if(!showL){els.forEach(e=>{e.style.display='none'});return}
  const w=W(),h=H(),m=6,dist=cam.position.distanceTo(ctl.target),placed=barR?[barR]:[];
  for(const i of ORDER){const e=els[i],l=L[i];
    _p.set(...l[1]).project(cam);camD.set(...l[1]);const dd=cam.position.distanceTo(camD);
    const out=_p.z>1||Math.abs(_p.x)>1.08||Math.abs(_p.y)>1.08||(l[3]>=3&&dd>330)||(l[3]===2&&dd>470);
    if(out){e.style.display='none';continue}
    const [lw,lh]=SZ[i];let x=(_p.x+1)/2*w-lw/2,y=(1-_p.y)/2*h-lh-6;
    x=Math.min(Math.max(x,m),Math.max(m,w-lw-m));y=Math.min(Math.max(y,m),Math.max(m,h-lh-m));
    let ok=false;const dys=[0,-(lh+3),lh+3,-2*(lh+3),2*(lh+3)];
    for(const dy of dys){const yy=Math.min(Math.max(y+dy,m),h-lh-m),r_=[x,yy,lw,lh];if(!placed.some(p=>hit(r_,p))){placed.push(r_);y=yy;ok=true;break}}
    if(!ok){e.style.display='none';continue}
    e.style.display='block';e.style.transform=`translate(${x|0}px,${y|0}px)`}
}

/* ===================================================================
   15. CAMERA PRESETS WITH SMOOTH TRANSITIONS
   =================================================================== */
const PRE={iso:[[-210,250,330],[30,2,-10]],top:[[25,560,.1],[25,2,-10]],side:[[25,40,520],[25,2,-10]],
  ov:[[200,330,420],[40,2,-10]],gas:[[-118,44,100],[-8,3,2]],bat:[[42,46,92],[58,2,0]],sub:[[96,40,92],[140,4,0]],
  cc:[[-80,95,-20],[25,12,-122]],eng:[[-60,80,210],[20,3,60]]};
let tw=null; const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function go(k,instant){const p=PRE[k];if(!p)return;if(instant){cam.position.set(...p[0]);ctl.target.set(...p[1]);ctl.update();return}
  tw={p0:cam.position.clone(),t0:ctl.target.clone(),p1:new THREE.Vector3(...p[0]),t1:new THREE.Vector3(...p[1]),t:0,d:1.25}}
ctl.addEventListener('start',()=>{tw=null});
go('iso',true);

/* ===================================================================
   16. UI: preset buttons (existing data-v names kept), context and flow toggles
   =================================================================== */
let detailed=true,flow=false,closed=true;
function setRoof(){M.roof.opacity=closed?1:.22;M.roof.transparent=!closed;M.roof.depthWrite=closed;M.roof.color.set(closed?0xd3d6d2:0xc4c9ce);M.roof.needsUpdate=true;needShadow()}
function applyContext(){detailG.visible=detailed;treesG.visible=detailed;schemG.visible=!detailed;needShadow()}
function setActive(b){bar.querySelectorAll('button[data-p]').forEach(x=>{x.style.borderColor='';x.style.color=''});if(b){b.style.borderColor='#D98F3D';b.style.color='#E7EDF3'}}
bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.v;
 if(k==='spin'){ctl.autoRotate=!ctl.autoRotate;b.textContent='SPIN: '+(ctl.autoRotate?'ON':'OFF')}
 else if(k==='lab'){showL=!showL;b.textContent='LABELS: '+(showL?'ON':'OFF')}
 else if(k==='ctx'){detailed=!detailed;b.textContent='SITE CONTEXT: '+(detailed?'DETAILED':'SCHEMATIC');applyContext()}
 else if(k==='roof'){closed=!closed;b.textContent='HALLS: '+(closed?'CLOSED':'OPEN');setRoof()}
 else if(k==='flow'){flow=!flow;flowG.visible=flow;b.textContent='FLOW: '+(flow?'ON':'OFF');if(!flow)M.pipe.emissiveIntensity=0}
 else if(k==='in'||k==='out'){ctl.autoRotate=false;tw=null;const f=k==='in'?.6:1.6;const d=cam.position.clone().sub(ctl.target).multiplyScalar(f);if(d.length()<6)d.setLength(6);cam.position.copy(ctl.target).add(d);ctl.update()}
 else if(PRE[k]){ctl.autoRotate=false;const sp=bar.querySelector('[data-v=spin]');if(sp)sp.textContent='SPIN: OFF';go(k);setActive(b)}});
function onResize(){r.setSize(W(),H());cam.aspect=W()/H();cam.updateProjectionMatrix();measure()}
addEventListener('resize',onResize);

/* ===================================================================
   17. RENDER LOOP (paused when off-screen) AND CLEAN DISPOSAL
   =================================================================== */
applyContext(); setRoof(); msg.remove();
let raf=0,vis=true,last=performance.now(),t0=last;
const io=('IntersectionObserver' in window)?new IntersectionObserver(es=>{vis=es[0].isIntersecting}):null; if(io)io.observe(box);
function loop(now){raf=requestAnimationFrame(loop);if(!vis)return;const dt=Math.min(.05,(now-last)/1000);last=now;
  if(tw){tw.t+=dt;const k=Math.min(1,tw.t/tw.d),e=ease(k);cam.position.lerpVectors(tw.p0,tw.p1,e);ctl.target.lerpVectors(tw.t0,tw.t1,e);if(k>=1)tw=null}
  if(flow)flowUpdate((now-t0)/1000);
  ctl.update();r.render(sc,cam);place()}
raf=requestAnimationFrame(loop);
function dispose(){cancelAnimationFrame(raf);removeEventListener('resize',onResize);if(io)io.disconnect();ctl.dispose();
  sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()});TRACK.forEach(o=>o.dispose&&o.dispose());
  if(envTex)envTex.dispose();r.dispose();r.forceContextLoss();els.forEach(e=>e.remove())}
addEventListener('pagehide',dispose,{once:true});
window.__plant3d={go,dispose,get detailed(){return detailed}};
}catch(e){console.error(e);msg.textContent='3D VIEW NEEDS WEBGL.'}
