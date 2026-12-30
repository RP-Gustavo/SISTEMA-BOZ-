
let pendingThrow=null,charge=null,slide=[],cheerAt=-5000,cheerSeat=-1,sceneName="club",backdrop,voiceRoom=null,voiceKey="",voiceRecorder,voiceStream,voicePending=false,voiceActive=false,voiceURL,voicePlayer,statsOn=false,frameCount=0,frameTime=0;
const T=THREE,$=id=>document.getElementById(id);
// Mesmo método de bozo_die no servidor. Cada face tem 10.922 valores possíveis.
const dieWord=new Uint16Array(1);
function rnd6(){
  let n;
  do { n=crypto.getRandomValues(dieWord)[0] } while(n>=65532);
  return 1+n%6;
}
function freshVisualSeed(){return crypto.getRandomValues(new Uint32Array(1))[0]}

const prng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const KEY=[1,'fu',4,2,'seg',5,3,'qd',6,null,'gen',null];
const LAB=['Ás','Full','Quadra','Duque','Seguida','Quina','Terno','Quadrada','Sena',null,'General',null];
const LAB2=LAB;
const INK=['#b02a63','#1f4fc4','#c26a00','#168a7e'],PC=[0xd94f8a,0x3a86ff,0xff9f1c,0x2ec4b6];
const SEATS=[[0],[0,2],[0,1,2],[0,1,2,3]],RD=6.6,ang=k=>-k*Math.PI/2;
let pm=null,G=null,V=0,busy=false,disp=[1,2,3,4,5],R_=null,start=0,db=null,myId='l'+Math.random().toString(36).slice(2),myName='',best=0,unsub=[],lobby=[],chatCode='',chatMsgs=[],seen=0,camA=0,CD=26;


const tot=p=>Object.values(p.S).reduce((a,b)=>a+b,0),clone=o=>JSON.parse(JSON.stringify(o));
const mine=()=>G&&G.mode!=='spectator'&&(G.mode==='bot'?!G.players[G.turn].cpu:G.mode!=='online'||G.players[G.turn].id===myId);
const seatOf=j=>SEATS[(G?G.players.length:1)-1][j];
const homeView=()=>G.mode==='bot'?0:G.mode==='online'?Math.max(0,G.players.findIndex(p=>p.id===myId)):G.turn;
function calc(k,first){
  const c=[0,0,0,0,0,0,0];G.d.forEach(v=>c[v]++);
  const s=c.slice(1).filter(x=>x).sort((a,b)=>b-a).join('');let p=0;
  if(typeof k==='number')return[c[k]*k,0];
  if(k==='gen')p=s==='5'?(first?80:40):0;
  if(k==='fu')p=s==='32'?(first?15:10):0;
  if(k==='seg'){const q=[...G.d].sort().join('');p=q==='12345'||q==='23456'?(first?25:20):0}
  if(k==='qd')p=s==='41'?(first?35:30):0;
  return[p,p&&first?1:0];
}
function fullThrow(game){return game?.rl?.length===5}
function combo(){const p=G.players[G.turn];for(const k of['fu','seg','qd','gen']){if(k in p.S)continue;const[v,b]=calc(k,fullThrow(G));
  if(v)return{k,pts:v,txt:({fu:'Full',seg:'Seguida',qd:'Quadrada',gen:'General'})[k]+(b?' de boca!':' simples')+' · '+v+' pontos'}}return null}
// ---------- cena: mesa de madeira e feltro, iluminação de estúdio ----------
const mobileClient=matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'');
const smallDevice=mobileClient||innerWidth<720;
if(mobileClient)document.body.classList.add('mobile-ui');
function mobileMode(mode){$('lobbyHome').setAttribute('data-mode',mode);for(const [id,v] of [['modeSolo','solo'],['modeLocal','local'],['modeOnline','online']])$(id).setAttribute('aria-pressed',String(mode===v))}
$('modeSolo').onclick=()=>mobileMode('solo');$('modeLocal').onclick=()=>mobileMode('local');$('modeOnline').onclick=()=>mobileMode('online');
$('retry3D').onclick=()=>location.reload();

let compatibleMode=false,graphicsUnavailable=false,graphicsPreference='auto',ren;
try{if(!mobileClient&&localStorage.getItem('bozo-graphics')==='light')graphicsPreference='light'}catch(e){}
function lightweightRenderer(){return {domElement:document.createElement('canvas'),shadowMap:{},capabilities:{getMaxAnisotropy:()=>1},setPixelRatio(){},setSize(){},render(){}}}
if(graphicsPreference==='light'){compatibleMode=true;ren=lightweightRenderer()}
else{
 try{ren=new T.WebGLRenderer({antialias:!smallDevice||devicePixelRatio<1.65,alpha:false,powerPreference:'high-performance'})}
 catch(e){try{ren=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'low-power',precision:'mediump'})}catch(e2){ren=lightweightRenderer();if(mobileClient){graphicsUnavailable=true;console.warn('WebGL indisponível no smartphone.')}else{compatibleMode=true;console.warn('WebGL indisponível: usando modo leve.')}}}
}
if(compatibleMode)document.body.classList.add('compat-mode');if(graphicsUnavailable)document.body.classList.add('graphics-unavailable');
$('graphicsMode').value=graphicsPreference;
$('graphicsMode').onchange=()=>{try{localStorage.setItem('bozo-graphics',$('graphicsMode').value);location.reload()}catch(e){if($('graphicsMode').value==='light')activateCompatible()}};
function activateCompatible(){if(compatibleMode||graphicsUnavailable)return;if(mobileClient){graphicsUnavailable=true;document.body.classList.add('graphics-unavailable');$('mobileErrorRoom').textContent=G?.rm?'Código para retornar à sala: '+G.rm:'';return}compatibleMode=true;document.body.classList.add('compat-mode');frameDirty=true;ui()}
let quality=3;try{const saved=localStorage.getItem('bozo-quality');if(saved!==null&&/^[0-3]$/.test(saved))quality=Number(saved)}catch{}
$('quality3').selectedIndex=quality;
$('quality3').onchange=()=>{try{localStorage.setItem('bozo-quality',$('quality3').selectedIndex);location.reload()}catch{}};
const dprCeiling=()=>Math.max(.8,Math.min(devicePixelRatio||1,(mobileClient?[1.8,1,1.95,2.35]:[1.4,1,1.3,1.65])[quality],Math.sqrt((mobileClient?(quality===3?1570000:1120000):1970000)/(innerWidth*innerHeight))));let maxDpr=dprCeiling(),renderDpr=maxDpr,frameDirty=true,shadowDirty=true;
ren.setPixelRatio(renderDpr);
ren.shadowMap.enabled=true;ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=true;ren.shadowMap.type=smallDevice&&quality!==3?T.PCFShadowMap:T.PCFSoftShadowMap;ren.outputEncoding=T.sRGBEncoding;
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.985;$('v').appendChild(ren.domElement);
if(!compatibleMode&&!graphicsUnavailable)ren.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();activateCompatible()});
const sc=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.1,200),EL=54*Math.PI/180;
sc.background=new T.Color(0x130e0b);sc.fog=new T.FogExp2(0x181713,.015);
function fit(){frameDirty=true;maxDpr=dprCeiling();renderDpr=Math.min(renderDpr,maxDpr);ren.setPixelRatio(renderDpr);const w=innerWidth,h=innerHeight,a=w/h;ren.setSize(w,h);cam.aspect=a;CD=Math.max(a<1?19:24,(a<1?10.6:9.8)/(2*Math.tan(21.5*Math.PI/180)*a));cam.updateProjectionMatrix()}
addEventListener('resize',fit);fit();
const cameraFocusTarget=()=>G?.players.length>1?1.35:busy?1.5:mobileClient&&innerHeight>innerWidth?Math.max(3.4,Math.min(5.85,5.25-(innerHeight-640)*.009)):innerWidth/innerHeight<1&&innerHeight<740?5.25:3.1;
let camFocus=3.1,camZoom=1;
function rollZoom(){
 const base=mobileClient&&innerWidth<innerHeight?1.29:1;
 if(!G?.rolls||innerWidth>=innerHeight)return busy&&!smallDevice?.95:base;
 const a=ang(seatOf(V)),c=Math.cos(a),s=Math.sin(a),social=G.players.length>1;
 const half=Math.tan(21.5*Math.PI/180)*cam.aspect,el=(social?32:49)*Math.PI/180;
 let zoom=base;
 for(let i=0;i<5;i++){
  const p=G.held[i]?savedSlots[i]:landed[i];if(!p)continue;
  const x=Math.abs(p.x*c-p.z*s),z=p.x*s+p.z*c-cameraFocusTarget();
  zoom=Math.max(zoom,((x+1.42)/half+z*Math.cos(el)+(p.y-(social?1.65:0))*Math.sin(el))/(CD*(social?1.16:1)))
 }
 return zoom
}
function camUpdate(){const social=G?.players.length>1,EL=(social?32:49)*Math.PI/180;const c=Math.cos(camA),s=Math.sin(camA),rz=(x,z)=>[x*c+z*s,-x*s+z*c];
  camFocus+=(cameraFocusTarget()-camFocus)*.055;camZoom+=(rollZoom()-camZoom)*.11;
  const side=mobileClient?0:desktopDecor.matches&&G&&!G.over?Math.max(.55,Math.min(3.2,(1.68-innerWidth/innerHeight)*8.8)) : 0;
  const [tx,tz]=rz(side,camFocus),[ox,oz]=rz(0,CD*camZoom*Math.cos(EL));
  const widen=(social?1.20:1.025)*(desktopDecor.matches&&G?Math.max(1,(1.34+.19*s*s)*innerHeight/innerWidth):1);cam.position.set(tx+ox*widen,CD*camZoom*Math.sin(EL)*widen,tz+oz*widen);cam.lookAt(tx,social?1.65:0,tz)}
sc.add(new T.HemisphereLight(0xfff7ee,0x443223,.42));
const L=new T.DirectionalLight(0xffecd1,1.73);L.position.set(-7,16,8);L.castShadow=true;
L.shadow.mapSize.set(quality===1?512:smallDevice&&quality!==3?768:1024,quality===1?512:smallDevice&&quality!==3?768:1024);L.shadow.radius=3.2;L.shadow.bias=-.0003;L.shadow.normalBias=.026;
Object.assign(L.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:55});sc.add(L);
const fill=new T.DirectionalLight(0xd1e8ff,.28);fill.position.set(10,8,-9);sc.add(fill);
const rim=new T.DirectionalLight(0xffcf90,.79);rim.position.set(-6,7,-12);sc.add(rim);
const mk=(g,c,r=.7)=>new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:r}));
const tex=(c,repeatX=1,repeatY=1,srgb=true)=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=Math.min(smallDevice?4:8,ren.capabilities.getMaxAnisotropy());if(srgb)t.encoding=T.sRGBEncoding;return t};
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function studioEnv(){const c=canvas(512,256),g=c.getContext('2d');g.fillStyle='#77776f';g.fillRect(0,0,512,256);
  const glow=(x,y,r,col)=>{const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,512,256)};
  glow(110,65,135,'rgba(255,244,221,1)');glow(392,100,95,'rgba(205,224,255,.85)');g.fillStyle='#302c27';g.fillRect(0,212,512,44);
  const t=tex(c);t.mapping=T.EquirectangularReflectionMapping;
  const gen=new T.PMREMGenerator(ren),env=gen.fromEquirectangular(t);sc.environment=env.texture;t.dispose();gen.dispose()}
try{if(!compatibleMode&&!graphicsUnavailable&&typeof fetch!=='function')studioEnv()}catch(e){console.warn('Reflexos simplificados',e)}
function woodTexture(){const c=canvas(1024,512),g=c.getContext('2d'),r=prng(9827);g.fillStyle='#6e3a23';g.fillRect(0,0,1024,512);
  for(let y=0;y<512;y++){const n=(Math.sin(y*.17)+Math.sin(y*.613)*.45+Math.sin(y*.039)*.7)*11;g.fillStyle='rgb('+Math.round(105+n)+','+Math.round(54+n*.7)+','+Math.round(30+n*.5)+')';g.fillRect(0,y,1024,1)}
  for(let i=0;i<1100;i++){const y=r()*512,x=r()*1024,l=50+r()*380,a=(r()-.5)*8;g.strokeStyle=r()>.48?'rgba(26,12,7,.16)':'rgba(230,156,98,.13)';g.lineWidth=.5+r()*1.7;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+l*.25,y+a,x+l*.65,y-a,x+l,y+a*.2);g.stroke()}
  return c}
const wood=woodTexture(),wmap=tex(wood,2,1),woodMat=new T.MeshPhysicalMaterial({map:wmap,roughness:.31,metalness:.04,envMapIntensity:.55});
const floorCanvas=canvas(1024,1024),fg=floorCanvas.getContext('2d'),floorRand=prng(67142);
fg.fillStyle='#251e18';fg.fillRect(0,0,1024,1024);
for(let row=0;row<8;row++){const y=row*128,shift=(row%2)*256;
 for(let x=-shift;x<1024;x+=512){const c=32+Math.floor(floorRand()*14);fg.fillStyle='rgb('+(c+11)+','+(c+2)+','+(c-5)+')';fg.fillRect(x+2,y+2,508,124);
 fg.save();fg.beginPath();fg.rect(x+2,y+2,508,124);fg.clip();
 for(let j=0;j<130;j++){const yy=y+floorRand()*128,xx=x+floorRand()*512,l=40+floorRand()*350;fg.strokeStyle=floorRand()<.5?'rgba(8,4,2,.20)':'rgba(166,125,79,.09)';fg.lineWidth=.6+floorRand()*1.5;fg.beginPath();fg.moveTo(xx,yy);fg.bezierCurveTo(xx+l*.35,yy-3,xx+l*.7,yy+3,xx+l,yy);fg.stroke()}
 fg.restore();fg.fillStyle='#171410';fg.fillRect(x,y,2,128);fg.fillRect(x,y+126,512,2)}
}
const floor=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshStandardMaterial({map:tex(floorCanvas,11,11),color:0x363539,roughness:.97,envMapIntensity:.12}));floor.rotation.x=-Math.PI/2;floor.position.y=-2;floor.receiveShadow=true;sc.add(floor);
function roundedBlock(w,h,d,r,mat){const geo=new T.BoxGeometry(w,h,d,w>18?48:8,6,d>18?48:8),p=geo.attributes.position,n=geo.attributes.normal,v=new T.Vector3(),c=new T.Vector3(),half=[w/2-r,h/2-r,d/2-r];
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(Math.max(-half[0],Math.min(half[0],v.x)),Math.max(-half[1],Math.min(half[1],v.y)),Math.max(-half[2],Math.min(half[2],v.z)));const q=v.clone().sub(c).normalize();v.copy(c).addScaledVector(q,r);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,q.x,q.y,q.z)}return new T.Mesh(geo,mat)}
const brass=new T.MeshStandardMaterial({color:0xc49954,metalness:.75,roughness:.3,envMapIntensity:.7});
const darkWood=new T.MeshStandardMaterial({color:0x392118,roughness:.38,envMapIntensity:.35});
function block(w,h,d,r,mat,x,y,z){const m=roundedBlock(w,h,d,r,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;sc.add(m);return m}
// Shared footprint for the cushion, felt, apron, inlays and dice. Quarter-turn
// symmetry keeps the same playing space when the camera changes seats.
const TABLE_HALF=11, TABLE_R=7.8, STRAIGHT=TABLE_HALF-TABLE_R;
function outline(segments){
 const points=[];
 for(let k=0;k<4;k++){
  const cx=k===0||k===3?STRAIGHT:-STRAIGHT,cz=k<2?STRAIGHT:-STRAIGHT;
  for(let j=0;j<=segments;j++){
   const a=(k+j/segments)*Math.PI/2,nx=Math.cos(a),nz=Math.sin(a);
   const x=cx+nx*TABLE_R,z=cz+nz*TABLE_R,prev=points.at(-1);
   points.push({x,z,nx,nz,d:prev?prev.d+Math.hypot(x-prev.x,z-prev.z):0})
  }
 }
 points.push({...points[0],d:points.at(-1).d+2*STRAIGHT});
 return points
}
const loopRim=outline(smallDevice&&quality===1?16:32);
function rimSweep(profile,material,shadow=true){
 const v=[],uv=[],idx=[],width=profile.length;
 const len=loopRim.at(-1).d;
 loopRim.forEach(({x,z,nx,nz,d},i)=>profile.forEach(([dr,y],j)=>{
  v.push(x+nx*dr,y,z+nz*dr);uv.push(d/len*3,j/(width-1));
  const n=i*width+j;
  if(i&&j)idx.push(n-width-1,n-1,n,n-width-1,n,n-width)
 }));
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const mesh=new T.Mesh(g,material);mesh.castShadow=shadow;mesh.receiveShadow=true;sc.add(mesh);return mesh
}
function rolledTrim(offset,y,r,material){
 return rimSweep(Array.from({length:13},(_,i)=>[offset-r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6)]),material,false)
}
function cutFelt(){
 const xyz=[0,0,0],uv=[.5,.5],index=[];
 loopRim.forEach(({x,z},i)=>{xyz.push(x,0,z);uv.push(.5+x/(2*TABLE_HALF),.5-z/(2*TABLE_HALF));if(i)index.push(0,i+1,i)});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g
}
rimSweep([[-.18,-.14],[1.04,-.14],[1.15,-.21],[1.16,-.34],[1.08,-.39],[1.02,-.51],[.95,-1.37],[.89,-1.52],[.68,-1.61],[0,-1.62]],woodMat);
rimSweep([[.94,-.41],[1.12,-.42],[1.14,-.49],[1.07,-.59],[.98,-.63]],darkWood);
rolledTrim(1.16,-.29,.059,brass);rolledTrim(1.04,-.62,.032,brass);rolledTrim(.94,-1.38,.038,brass);

function suede(){const S=smallDevice&&quality!==3?1024:1536,c=canvas(S,S),g=c.getContext('2d'),r=prng(16409);g.fillStyle='#0c4837';g.fillRect(0,0,S,S);
  const im=g.getImageData(0,0,S,S);for(let i=0;i<im.data.length;i+=4){const q=(r()-.5)*25;im.data[i]+=q*.65;im.data[i+1]+=q;im.data[i+2]+=q*.7}g.putImageData(im,0,0);
  for(let i=0;i<(smallDevice?18000:32000);i++){const x=r()*S,y=r()*S,a=r()*6.28,l=1+r()*3;g.strokeStyle=r()<.5?'rgba(152,208,162,.08)':'rgba(0,23,12,.10)';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
  const v=g.createRadialGradient(S/2,S/2,S*.1,S/2,S/2,S*.72);v.addColorStop(0,'rgba(88,162,112,.15)');v.addColorStop(1,'rgba(0,15,8,.25)');g.fillStyle=v;g.fillRect(0,0,S,S);

  return c}
// Fichas físicas: três lotes instanciados, texturas de cerâmica e marcações em relevo.
const pot3D=new T.Group();pot3D.position.set(3.67,.016,0);pot3D.visible=false;sc.add(pot3D);
const chipGeo=new T.CylinderGeometry(.46,.46,.062,48,1,false);
function chipMaterial(value,base,light){
  const c=canvas(256,256),g=c.getContext('2d');
  const ring=(rad,col,w)=>{g.beginPath();g.arc(128,128,rad,0,Math.PI*2);g.strokeStyle=col;g.lineWidth=w;g.stroke()};
  const grad=g.createRadialGradient(98,80,10,128,128,128);grad.addColorStop(0,light);grad.addColorStop(1,base);
  g.fillStyle=grad;g.fillRect(0,0,256,256);
  for(let i=0;i<8;i++){g.save();g.translate(128,128);g.rotate(i*Math.PI/4);g.fillStyle='#f2e7cf';g.fillRect(-13,-128,26,33);g.fillStyle='#c0aa83';g.fillRect(-2,-128,4,33);g.restore()}
  ring(123,'#ffffff80',2);ring(93,'#e4d8ba',4);ring(87,'#281e1c80',2);
  ring(70,'#f8e9cb',2);g.fillStyle='#fff4da';g.textAlign='center';g.textBaseline='middle';g.font='900 61px sans-serif';g.fillText(value,128,123,142);g.font='bold 16px sans-serif';g.fillText('BOZÓ',128,171);
  const e=canvas(256,32),h=e.getContext('2d');h.fillStyle=base;h.fillRect(0,0,256,32);
  for(let i=0;i<8;i++){h.fillStyle='#e8dbbb';h.fillRect(i*32+11,0,10,32)}
  h.fillStyle='#ffffff55';h.fillRect(0,0,256,3);h.fillStyle='#00000050';h.fillRect(0,28,256,4);
  const face=new T.MeshStandardMaterial({map:tex(c),roughness:.54,metalness:.03});
  return [new T.MeshStandardMaterial({map:tex(e),roughness:.64}),face,face];
}
const chipBatches=[ [100,'#1b342a','#34734d'],[50,'#962d2b','#d05a45'],[25,'#233f76','#426aa2'],[1,'#403525','#ae8746'],[5,'#754b24','#dc9434'],[500,'#522952','#b365a1'],[1000,'#196266','#419e98'],[5000,'#283343','#717987'],[10000,'#7d541b','#d09124'] ].map(([v,b,l])=>{
 const m=new T.InstancedMesh(chipGeo,chipMaterial(v,b,l),48);m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;pot3D.add(m);return m;
});
const potLabelCanvas=canvas(512,144),potLabelCtx=potLabelCanvas.getContext('2d'),potLabelTexture=tex(potLabelCanvas);
const potLabel=new T.Mesh(new T.PlaneGeometry(1.72,.48),new T.MeshBasicMaterial({map:potLabelTexture,transparent:true,depthWrite:false,toneMapped:false}));
potLabel.rotation.x=-Math.PI/2;potLabel.position.set(0,.025,1.12);pot3D.add(potLabel);
let shownPot=-1;
const potStacks=[{x:-.34,z:.4,count:0},{x:.34,z:-.4,count:0}];
function activePiles(angle){
 const scale=pot3D.scale.x;
 return potStacks.filter(a=>a.count>0).map(a=>{
 const p=new T.Vector3(a.x*scale,0,a.z*scale).applyAxisAngle(UP,pot3D.rotation.y).add(pot3D.position).applyAxisAngle(UP,-angle);
 return {p,r:.475*scale,h:a.count*.063*scale+.018}
 })
}
function setPot(amount){
 amount=Math.max(0,Math.min(400000,Math.floor(Number(amount))||0));if(shownPot===amount)return;shownPot=amount;
 pot3D.visible=!smallDevice&&amount>0;chipBatches.forEach(m=>m.count=0);
 const dummy=new T.Object3D();potStacks.forEach(a=>a.count=0);
 if(smallDevice)return;
 let remaining=amount,idx=0;
 const values=[100,50,25,1,5,500,1000,5000,10000];
 const cap=[1,5,25,50,100,500,1000,5000,10000].find(v=>amount<=40*v);
 while(remaining>=1){
   const b=[8,7,6,5,0,1,2,4,3].find(i=>values[i]<=cap&&values[i]<=remaining),v=values[b],m=chipBatches[b],p=idx%2;
   dummy.position.set(potStacks[p].x+Math.sin(idx*4)*.011,.032+potStacks[p].count++*.063,potStacks[p].z+Math.cos(idx*5)*.011);dummy.rotation.set(0,idx*.64,0);dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix);remaining-=v;idx++;
 }
 chipBatches.forEach(m=>m.instanceMatrix.needsUpdate=true);
 const g=potLabelCtx;g.clearRect(0,0,512,144);g.fillStyle='#112b23';g.fillRect(12,12,488,120);g.strokeStyle='#d7b77a';g.lineWidth=4;g.strokeRect(12,12,488,120);g.textAlign='center';g.fillStyle='#f6e3b9';g.font='bold 56px sans-serif';g.fillText(amount.toLocaleString('pt-BR'),256,77);g.font='bold 23px sans-serif';g.fillText('FICHAS NO POTE',256,111);potLabelTexture.needsUpdate=true;
 frameDirty=shadowDirty=true;
}
const feltCanvas=suede();
{const g=feltCanvas.getContext('2d'),w=feltCanvas.width,grad=g.createRadialGradient(w*.48,w*.47,w*.15,w*.5,w*.5,w*.69);
grad.addColorStop(0,'rgba(117,191,155,.13)');grad.addColorStop(.7,'rgba(2,15,14,.28)');grad.addColorStop(1,'rgba(0,10,9,.81)');g.fillStyle=grad;g.fillRect(0,0,w,w);
}
const felt=new T.Mesh(cutFelt(),new T.MeshStandardMaterial({map:tex(feltCanvas),bumpMap:tex(feltCanvas,1,1,false),bumpScale:.036,roughness:.96,envMapIntensity:.18}));felt.receiveShadow=true;sc.add(felt);
function railLeather(){const c=canvas(512,256),g=c.getContext('2d'),r=prng(31);g.fillStyle='#38251d';g.fillRect(0,0,512,256);for(let i=0;i<17000;i++){const a=r();g.fillStyle=a<.55?'rgba(0,0,0,.08)':'rgba(213,160,112,.09)';g.fillRect(r()*512,r()*256,1+r()*2,1+r()*2)}return c}
const leatherMap=tex(railLeather(),4,1),RM=new T.MeshPhysicalMaterial({map:leatherMap,roughness:.58,clearcoat:.15,envMapIntensity:.45,bumpMap:leatherMap,bumpScale:.05});
rimSweep([[-.035,-.12],[-.04,.15],[-.025,.37],[.035,.51],[.13,.60],[.24,.66],[.41,.694],[.65,.692],[.84,.65],[.985,.56],[1.055,.42],[1.075,.27],[1.06,.095],[.99,-.11],[.88,-.15],[0,-.16]],RM);
rolledTrim(.165,.632,.022,brass);
rolledTrim(.925,.604,.017,darkWood);
rolledTrim(1.07,.048,.075,woodMat);
const studs=new T.InstancedMesh(new T.CylinderGeometry(.087,.11,.024,24),brass,16),pin=new T.Object3D();
for(let k=0;k<4;k++)for(let j=0;j<4;j++){
 const a=(k+(j+.5)/4)*Math.PI/2;
 pin.position.set((k===0||k===3?1:-1)*STRAIGHT+Math.cos(a)*(TABLE_R+.53),.701,(k<2?1:-1)*STRAIGHT+Math.sin(a)*(TABLE_R+.53));
 pin.scale.set(j===1||j===2?1.1:.82,1,1);pin.updateMatrix();studs.setMatrixAt(4*k+j,pin.matrix)
}
sc.add(studs);

// Adereços exclusivamente visuais, sem alterar o resultado de nenhuma partida.
const desktopDecor=matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)');
const sideProps=new T.Group();sc.add(sideProps);sideProps.position.set(12.9,-.05,0);sideProps.rotation.y=0;sideProps.visible=false;
const propWood=new T.MeshPhysicalMaterial({map:wmap,roughness:.32,clearcoat:.48,metalness:.02});
const propCeramic=new T.MeshPhysicalMaterial({color:0x202726,roughness:.23,clearcoat:.85,metalness:.08});
const propGold=new T.MeshStandardMaterial({color:0xc7a064,metalness:.7,roughness:.34});
const propWhite=new T.MeshStandardMaterial({color:0xf0e9d7,roughness:.78});
const propFilter=new T.MeshStandardMaterial({color:0xc09054,roughness:.87});
function propBox(w,h,d,r,mat,x,y,z,parent=sideProps){const m=roundedBlock(w,h,d,r,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
function propTube(r1,r2,len,mat,x,y,z,parent){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,len,24),mat);m.rotation.z=Math.PI/2;m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
const tray=propBox(3.55,.34,4.65,.14,propWood,0,.03,0);
const trayLip=propBox(3.46,.07,4.56,.03,propGold,0,.235,0);
propBox(3.32,.085,4.43,.04,propWood,0,.27,0);
const ash=new T.Group();ash.position.set(0,.35,-.95);sideProps.add(ash);
const ashBowl=new T.Mesh(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.83,0),new T.Vector2(1.02,.13),new T.Vector2(1.04,.27),new T.Vector2(.91,.33),new T.Vector2(.68,.18),new T.Vector2(0,.13)],48),propCeramic);ashBowl.castShadow=true;ash.add(ashBowl);
const ashRim=new T.Mesh(new T.TorusGeometry(.98,.025,8,48).rotateX(Math.PI/2),propGold);ashRim.position.y=.28;ash.add(ashRim);
const cigarMat=(()=>{const c=canvas(512,128),g=c.getContext('2d'),r=prng(7613);g.fillStyle='#784526';g.fillRect(0,0,512,128);for(let i=0;i<4200;i++){g.strokeStyle=r()<.5?'#c58b5066':'#3c211a55';let x=r()*512,y=r()*128;g.beginPath();g.moveTo(x,y);g.lineTo(x+6+r()*15,y+(r()-.5)*4);g.stroke()}return new T.MeshStandardMaterial({map:tex(c),bumpMap:tex(c,1,1,false),bumpScale:.025,roughness:.82})})();
const cigar=new T.Group();cigar.position.set(0,.77,-.95);cigar.rotation.y=-.26;sideProps.add(cigar);
propTube(.135,.142,1.88,cigarMat,0,0,0,cigar);
propTube(.146,.146,.31,propGold,.49,0,0,cigar);
propTube(.149,.149,.15,new T.MeshStandardMaterial({color:0x632a25,roughness:.62}),.49,0,0,cigar);
const cigarTip=propTube(.138,.138,.08,new T.MeshStandardMaterial({color:0x575049,roughness:1,emissive:0xb74115,emissiveIntensity:0}),-.96,0,0,cigar);
const pack=new T.Group();pack.position.set(.17,.49,.96);pack.rotation.y=.22;sideProps.add(pack);
const packTex=(()=>{const c=canvas(512,640),g=c.getContext('2d');g.fillStyle='#f2eee4';g.fillRect(0,0,512,640);g.fillStyle='#183c31';g.fillRect(0,0,512,194);g.fillStyle='#c9a45e';g.fillRect(0,192,512,10);g.fillRect(28,225,456,5);g.fillStyle='#193b32';g.font='bold 148px Georgia';g.textAlign='center';g.fillText('gift',256,386);g.fillStyle='#c29c57';g.fillRect(97,419,318,5);g.font='24px sans-serif';g.fillStyle='#32463d';g.fillText('CIGARROS',256,474);g.strokeStyle='#d1b879';g.lineWidth=6;g.strokeRect(20,20,472,600);return tex(c)})();
const packBase=new T.MeshStandardMaterial({color:0xeee7d7,roughness:.66});
const packFront=new T.MeshPhysicalMaterial({map:packTex,roughness:.52,clearcoat:.25});
propBox(1.15,.31,1.58,.065,[packBase,packBase,packFront,packBase,packBase,packBase],0,0,0,pack);
const cigarette=new T.Group();cigarette.position.set(-.07,.78,1.03);cigarette.rotation.y=.65;sideProps.add(cigarette);
propTube(.064,.064,.78,propWhite,-.15,0,0,cigarette);propTube(.065,.065,.28,propFilter,.38,0,0,cigarette);
const cigaretteTip=propTube(.063,.063,.04,new T.MeshStandardMaterial({color:0x77756b,roughness:1,emissive:0xcc531d,emissiveIntensity:0}),-.56,0,0,cigarette);cigarette.visible=false;
const smokeTex=(()=>{const c=canvas(128,128),g=c.getContext('2d'),r=g.createRadialGradient(64,64,6,64,64,64);r.addColorStop(0,'rgba(225,233,230,.9)');r.addColorStop(.45,'rgba(206,222,218,.35)');r.addColorStop(1,'rgba(206,222,218,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return tex(c)})();
const wisps=Array.from({length:12},(_,i)=>{const m=new T.Sprite(new T.SpriteMaterial({map:smokeTex,color:0xd4ded9,transparent:true,depthWrite:false,opacity:0}));m.visible=false;sc.add(m);return m});
cigarette.visible=true;cigarette.position.y=.72;
for(const [name,obj] of Object.entries({cigar,cigarette,pack,ash,cigarTip,cigaretteTip}))obj.name=name;
cigarMat.bumpMap=cigarMat.map;cigarMat.bumpScale=.025;
for(const x of [.316,.66])propTube(.147,.147,.016,propGold,x,0,0,cigar);
propTube(.066,.066,.019,propGold,.24,0,0,cigarette);
const grain=canvas(256,128),gc=grain.getContext('2d'),noise=prng(492);
gc.fillStyle='#fff';gc.fillRect(0,0,256,128);
for(let i=0;i<4200;i++){gc.fillStyle='rgba(85,49,24,'+noise()*.55+')';gc.fillRect(noise()*256,noise()*128,1+noise()*3,1)}
propFilter.map=tex(grain);propWhite.bumpMap=propFilter.map;propWhite.bumpScale=.009;
ash.position.x=cigar.position.x=-.48;
pack.position.set(-.61,.49,1.1);cigarette.position.set(-.36,.72,.98);
const whisky=new T.Group();whisky.name='whisky';whisky.position.set(.92,.36,.62);sideProps.add(whisky);
const crystal=new T.MeshPhysicalMaterial({color:0xc8e7ed,transparent:true,opacity:.22,roughness:.12,clearcoat:1,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.8});
const bright=new T.MeshStandardMaterial({color:0xcbdad7,metalness:.55,roughness:.16});
const amber=new T.MeshStandardMaterial({color:0x451000,roughness:.31,metalness:.28,envMapIntensity:.35,transparent:true,opacity:.96});
function glassPart(g,m,y,name,parent=whisky){const o=new T.Mesh(g,m);o.position.y=y;o.name=name;parent.add(o);return o}
glassPart(new T.CylinderGeometry(.66,.66,.055,40),propCeramic,.0,'coaster',sideProps).position.set(.92,.34,.62);
glassPart(new T.LatheGeometry([[0,0],[.49,0],[.514,.07],[.574,1.14],[.55,1.14],[.485,.16],[0,.16]].map(p=>new T.Vector2(...p)),48),crystal,0,'walls').renderOrder=5;
for(const [y,r] of [[.06,.505],[.14,.495],[1.14,.562]])glassPart(new T.TorusGeometry(r,.013,6,48).rotateX(Math.PI/2),bright,y,'rim');
const liquid=new T.CylinderGeometry(.508,.475,.46,40);
glassPart(liquid,amber,.39,'drink').renderOrder=2;
const iceMat=new T.MeshPhysicalMaterial({color:0x67959a,roughness:.16,clearcoat:.8,transparent:true,opacity:.65,depthWrite:false});
for(let i=0;i<3;i++){
 const ice=roundedBlock(.345,.31,.33,.065,iceMat),a=i*2.094;
 ice.name='cube'+i;ice.position.set(.258*Math.cos(a),.63+i*.038,.258*Math.sin(a));ice.rotation.set(.28+i*.15,a,.28);ice.renderOrder=3;whisky.add(ice)
}
let glassHand,lastGlass=null;
function holdGlass(){
 const h=new T.Group();
 function pad(x,y,z,w,d,l){const m=new T.Mesh(cupBall,itemSkin);m.position.set(x,y,z);m.scale.set(w,d,l);h.add(m)}
 pad(.72,.53,.21,.235,.396,.37);pad(.79,.39,.59,.225,.235,.39);
 for(let i=0;i<5;i++){
 const thumb=i===4,pts=[];
 for(let j=0;j<=10;j++){const a=(thumb?1:-1)*(.08+j*(thumb?.134:.154-i*.009)),r=thumb?.674:.645-i*.008;
 pts.push(new T.Vector3(Math.cos(a)*r,thumb?.51+.025*j:.805-i*.179-.042*Math.sin(j*.34),Math.sin(a)*r))}
 const rad=thumb?.108:.084;
 h.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,rad,10,false),itemSkin));
 const v=pts[10];pad(v.x,v.y,v.z,rad,rad,rad);
 const nail=new T.Mesh(cupBall,nailMat);nail.scale.set(.062,.046,.018);nail.position.copy(v);nail.position.z+=(thumb?1:-1)*rad*.9;h.add(nail)
 }
 h.userData.wrist=new T.Vector3(.79,.39,.72);sc.add(h);return h
}
function sip(now){
 const {item,copy,p,q,at}=puff,t=(now-at)/1000,hold=t>.42&&t<3.05;
 const reach=ss(0,.42,t)*(1-ss(3.05,3.48,t)),lift=ss(.42,1.44,t)*(1-ss(2,3.05,t));
 const tilt=ss(1.05,1.76,t)*(1-ss(1.94,2.54,t)),view=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(cam.quaternion).add(cam.position);
 item.visible=!hold;copy.visible=hold;
 copy.position.lerpVectors(p,view(.035,-1.26,-3.65),lift);copy.position.y+=1.24*Math.sin(lift*Math.PI);
 copy.quaternion.copy(q).slerp(cam.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.63*tilt)),lift);
 reachItem(glassHand,copy,reach,lift,true);
 const slope=hold?Math.max(-.72,Math.min(.72,-new T.Vector3(0,0,1).applyQuaternion(copy.quaternion).y/Math.max(.45,new T.Vector3(0,1,0).applyQuaternion(copy.quaternion).y)+.085*Math.sin(15*t)*Math.sin(lift*Math.PI))):0;
 const attr=copy.getObjectByName('drink').geometry.attributes.position;
 for(let j=0;j<attr.count;j++)if(liquid.attributes.position.getY(j)>0)attr.setY(j,.23+slope*attr.getZ(j));
 attr.needsUpdate=true;copy.getObjectByName('drink').geometry.computeVertexNormals();
 for(let i=0;i<3;i++){const cube=copy.getObjectByName('cube'+i),a=i*2.094+.21*tilt+.065*Math.sin(t*9+i)*lift;
 cube.position.set(.258*Math.cos(a),.63+.038*i+slope*.258*Math.sin(a)+.025*Math.sin(12*t+i)*lift,.258*Math.sin(a));cube.rotation.x=.28+i*.15-Math.atan(slope)*.7}
 if(t>3.48)endPuff();shadowDirty=frameDirty=true;return true
}

const tables=[0,1,2,3].map(k=>{
 const root=k?sideProps.clone():sideProps,a=ang(k),x=13.56,z=3.1;
 sc.add(root);root.rotation.y=a;root.position.set(x*Math.cos(a)+z*Math.sin(a),-.05,z*Math.cos(a)-x*Math.sin(a));
 const table={root};for(const n of ['cigar','cigarette','pack','ash','whisky'])table[n]=root.getObjectByName(n);
 return table
});
const styleFields=[
 ['Cabelo','Raspado','Clássico','Ondulado','Crespo','Longo'],
 ['Barba','Sem barba','Bigode','Cavanhaque','Curta','Cheia'],
 ['Nariz','Fino','Reto','Largo','Curto','Alongado'],
 ['Boca','Fina','Média','Cheia','Larga','Sorriso'],
 ['Olhos','Castanhos','Verdes','Azuis','Mel','Cinza'],
 ['Blusa','Petróleo','Vinho','Areia','Marinho','Grafite'],
 ['Pele','Clara','Dourada','Bronze','Castanha','Escura']
];
const shirts=[0x14635c,0x822839,0xcaa777,0x21365d,0x30333b],skins=[0xf6c4a3,0xe1a178,0xba7752,0x895137,0x573226];
let look='1311011',styles={},actors=[],actorKey='',preview=null;
const validLook=x=>typeof x==='string'&&/^[0-4]{7}$/.test(x);

const skinColor=n=>new T.Color(n).convertSRGBToLinear().multiplyScalar(.63);
const characterBall=new T.SphereGeometry(1,20,14),cloth=new T.MeshStandardMaterial({roughness:.76,envMapIntensity:.33});
// Rings at anatomical landmarks. Surface detail is built once for each appearance.
// Local, uncompressed GLB 2.0 assets only. One mesh, tightly packed float attributes and uint16 indices.
const salon={},clubUrl=name=>'./assets/'+name+(name==='ivory.glb'?'?v=studio32':'');
async function clubMesh(name){
 const res=await fetch(clubUrl(name+'.glb'));if(!res.ok)throw Error(name);
 const buf=await res.arrayBuffer(),dv=new DataView(buf),len=dv.getUint32(12,true);
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len)));
 const g=new T.BufferGeometry(),idx=[],attrs={position:[],normal:[],uv:[]};
 function data(i){
 const a=j.accessors[i],v=j.bufferViews[a.bufferView],o=28+len+(v.byteOffset||0)+(a.byteOffset||0);
 return a.type==='SCALAR'?new Uint16Array(buf,o,a.count):new Float32Array(buf,o,a.count*(a.type==='VEC3'?3:2))
 }
 for(const part of j.meshes[0].primitives){
 const start=attrs.position.length/3,faces=data(part.indices);
 g.addGroup(idx.length,faces.length,part.material||0);
 for(const n of faces)idx.push(n+start);
 for(const [key,id] of Object.entries(part.attributes))for(const x of data(id))attrs[key==='TEXCOORD_0'?'uv':key.toLowerCase()].push(x)
 }
 for(const [key,values] of Object.entries(attrs))if(values.length)g.setAttribute(key,new T.Float32BufferAttribute(values,key==='uv'?2:3));
 g.setIndex(idx);if(!g.attributes.normal)g.computeVertexNormals();
 const node=j.nodes.find(v=>v.mesh===0);if(node?.rotation)g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().fromArray(node.rotation).normalize()));return g
}
async function clubMap(name,x=1,y=1,linear=false){
 const t=await new T.TextureLoader().loadAsync(clubUrl(name+'.webp'));
 t.encoding=linear?T.LinearEncoding:T.sRGBEncoding;t.anisotropy=Math.min(smallDevice&&quality===1?2:4,ren.capabilities.getMaxAnisotropy());
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,y);return t
}
function dirtyClub(){frameDirty=true;shadowDirty=true}
async function loadClub(){
 const tasks=[loadGrips(),
 clubMesh('ivory').then(g=>{
 const materials=[new T.MeshPhysicalMaterial({color:0xfff1d9,roughness:.253,envMapIntensity:.39}),new T.MeshStandardMaterial({color:0x050709,roughness:.43,envMapIntensity:.09})];
 salon.resin=materials[0];for(const d of DM){d.geometry=g;d.scale.setScalar(SZ/1.22);d.material=materials}
 DG.dispose();for(const m of DMAT){m.map.dispose();m.bumpMap.dispose();m.dispose()}
 if(profile)applyCosmetics(profile)
 }),
 Promise.all([clubMap('hide',3,1),clubMap('grain',3,1,true),clubMap('walnut',2,1),clubMap('cloth',8,9,true)]).then(([hide,grain,walnut,clothN])=>{
 Object.assign(woodMat,{map:walnut,roughness:.32,color:new T.Color(0xefbc97)});woodMat.needsUpdate=true;propWood.map=walnut;propWood.color.setHex(0x985b3e);propWood.needsUpdate=true;
 const rail=hide.clone(),wrinkle=grain.clone();rail.repeat.set(7,1);wrinkle.repeat.set(7,1);rail.needsUpdate=wrinkle.needsUpdate=true;
 Object.assign(RM,{map:rail,normalMap:wrinkle,normalScale:new T.Vector2(.54,.54),bumpMap:null,roughness:.52,color:new T.Color(0x51362b)});RM.needsUpdate=true;
 Object.assign(cOut.material,{map:hide,normalMap:grain,normalScale:new T.Vector2(.72,.72),bumpMap:null,color:new T.Color(0xab673f),roughness:.57});cOut.material.needsUpdate=true;
 felt.material.normalMap=clothN;felt.material.normalScale.set(.185,.185);felt.material.needsUpdate=true;if(profile)applyCosmetics(profile);else tailorTable();
 }),
 clubMap('studio').then(t=>{
 t.mapping=T.EquirectangularReflectionMapping;
 const gen=new T.PMREMGenerator(ren),env=gen.fromEquirectangular(t);sc.environment=env.texture;gen.dispose();t.dispose()
 }),
 clubMap('lounge').then(t=>{
 backdrop=t;paintVenue();
 const rug=canvas(256,256),a=rug.getContext('2d'),soft=a.createRadialGradient(128,128,38,128,128,127);
 soft.addColorStop(0,'rgba(0,0,0,.86)');soft.addColorStop(1,'rgba(0,0,0,0)');a.fillStyle=soft;a.fillRect(0,0,256,256);
 const ambient=new T.MeshBasicMaterial({map:tex(rug),transparent:true,depthWrite:false,toneMapped:false});
 for(const seat of tables){
 const shadow=new T.Mesh(new T.PlaneGeometry(5.9,7.6),ambient);
 shadow.rotation.x=-Math.PI/2;shadow.position.set(.11,-.45,-.2);seat.root.add(shadow)
 }
 }),
 Promise.all([clubMesh('portrait'),clubMesh('hand'),clubMap('skin'),clubMap('skin-n',1,1,true),clubMesh('seated').then(tailorSeated).catch(()=>null)]).then(([head,hand,skin,normal,seated])=>{salon.seated=seated;
 Object.assign(salon,{head,hand,skin,normal});actorKey='@';skin.flipY=normal.flipY=false;
 // Keep the articulated wall-following grip. The sculpted open palm asset is
 // reserved for resting hands; bending its vertices around the cup distorted fingers.
 if($('customize').open||home.dataset.page==='play'&&!G)salon.preview?.()
 })
 ];
 await Promise.allSettled(tasks.map(t=>t.then(dirtyClub).catch(e=>console.warn('Modo de reserva',e))));
 dirtyClub()
}
function portrait3D(head,hair,beard,nose,mouth,eye,skin){
 const geo=salon.head.clone(),pos=geo.attributes.position,uv=geo.attributes.uv;
 const sheet=canvas(1024,1024),ctx=sheet.getContext('2d'),rd=prng(107+beard);
 ctx.drawImage(salon.skin.image,0,0,1024,1024);
 const tones=[];
 for(let i=0;i<pos.count;i++){
 let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.abs(x);
 const zone=(px,py,w,h)=>Math.exp(-(((a-px)/w)**2+((y-py)/h)**2));
 if(z>.48){
 const ns=zone(0,-.31,.23,.255),ms=zone(0,-.829,.41,.155);
 z+=ns*[-.035,.022,.064,-.078,.109][nose]+ms*[0,.024,.05,-.024,.018][mouth];
 x*=1+ns*[-.07,.065,.33,-.12,.02][nose]+ms*[-.066,.11,.036,-.16,.08][mouth];
 y+=ms*(a-.1)*[0,.12,-.085,.031,.23][mouth];
 z-=.045*zone(.39,.025,.185,.072);
 z+=.034*zone(.39,.214,.29,.097)+.052*zone(.57,-.27,.246,.201)+.038*zone(0,-1.13,.33,.145);
 x*=1+.059*zone(.58,-.93,.37,.36);
 
 }
 const front=ss(.48,.91,z),warm=front*(.18*zone(.55,-.31,.29,.24)+.27*zone(.12,-.827,.27,.086));
 const light=1+front*(.105*zone(.48,-.22,.27,.104)+.09*zone(.013,-.19,.082,.27)-.22*zone(.395,.097,.237,.088)-.14*zone(.135,-.494,.139,.056)-.18*zone(0,-.975,.253,.055));
 tones.push(light*(1+warm*.46),light*(1-warm*.48),light*(1-warm*.34));
 pos.setXYZ(i,x,y,z)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));geo.computeVertexNormals();
 if(beard){
 const ids=geo.index.array;
 for(let f=0;f<ids.length;f+=3){
 const A=ids[f],B=ids[f+1],C=ids[f+2],x=pos.getX(A),y=pos.getY(A),z=pos.getZ(A),a=Math.abs(x);
 if(z<.08||y< -1.46||y>-.39||a>.92)continue;
 const moustache=a<.42&&y<-.575-.19*a&&y>-.675-.19*a;
 const jaw=y< -1.04+.59*a*a+(beard>=3?.153:0)&&!(a<.379&&Math.abs(y+.81)<.175);
 if(!(moustache||beard===2&&jaw&&a<.27||beard>=3&&jaw))continue;
 for(let k=0;k<21;k++){
 const u=rd(),v=rd()*(1-u),w=1-u-v;
 const px=(uv.getX(A)*u+uv.getX(B)*v+uv.getX(C)*w)*1024,py=(uv.getY(A)*u+uv.getY(B)*v+uv.getY(C)*w)*1024;
 ctx.strokeStyle=rd()<.76?'#281b1869':'#39271b47';ctx.lineWidth=.76+rd()*.85;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+x*rd()*5,py+2+rd()*(beard===4?14:6));ctx.stroke()
 }
 }
 }
 const skinTex=tex(sheet);skinTex.flipY=false;
 const tone=skins.indexOf(skin),tint=[0xffefdf,0xe4cba9,0xbc926c,0x825033,0x47281e][tone];
 const mat=new T.MeshStandardMaterial({map:skinTex,normalMap:salon.normal,normalScale:new T.Vector2(.78,-.78),vertexColors:true,color:tint,roughness:.54,envMapIntensity:.45});
 const smile=pos.clone(),surprise=pos.clone();
 for(let i=0;i<pos.count;i++){
  const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i);if(z<.48)continue;
  const lip=Math.exp(-(((x-.31)/.18)**2+((y+.82)/.15)**2));
  smile.setY(i,y+.083*lip);
  surprise.setY(i,y+.073*Math.exp(-(((x-.4)/.28)**2+((y-.23)/.13)**2))-.048*Math.exp(-((x/.34)**2+((y+.91)/.105)**2)))
 }
 geo.morphAttributes.position=[smile,surprise];mat.morphTargets=true;
 const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.userData.portrait=true;head.userData.expression=mesh;head.add(mesh);
 const eyes=head.userData.eyes=[];
 for(const sign of [-1,1]){
 const c=canvas(256,104),g=c.getContext('2d');
 g.fillStyle='#43271f';g.fillRect(0,0,256,104);
 const white=g.createRadialGradient(128,68,6,128,68,135);
 white.addColorStop(0,'#fff2df');white.addColorStop(.61,'#e6d5c4');white.addColorStop(1,'#955c50');
 g.fillStyle=white;g.fillRect(0,0,256,104);
 const iris=g.createRadialGradient(128,45,20,128,45,52);
 iris.addColorStop(0,'#21150f');iris.addColorStop(.62,['#67442b','#49654c','#466d86','#946b3b','#626669'][eye]);iris.addColorStop(1,'#171419');
 g.fillStyle=iris;g.beginPath();g.ellipse(128,45,49,65,0,0,7);g.fill();
 for(let k=0;k<124;k++){const a=k*.05067;g.strokeStyle=k%3?'#1c121024':'#fff4b225';g.beginPath();g.moveTo(128+24*Math.cos(a),45+32*Math.sin(a));g.lineTo(128+43*Math.cos(a+.025),45+55*Math.sin(a+.025));g.stroke()}
 g.fillStyle='#100e0d';g.beginPath();g.ellipse(128,45,26,34,0,0,7);g.fill();
 const shade=g.createLinearGradient(0,0,0,104);shade.addColorStop(0,'#211210fc');shade.addColorStop(.36,'#32191053');shade.addColorStop(.79,'#421e1500');shade.addColorStop(.94,'#80382845');shade.addColorStop(1,'#673325ac');g.fillStyle=shade;g.fillRect(0,0,256,104);
 g.fillStyle='#fff9ee';g.beginPath();g.ellipse(111,34,9,8,0,0,7);g.fill();g.fillStyle='#ffe9ca9c';g.beginPath();g.arc(145,67,4,0,7);g.fill();
 const eyeGeo=new T.PlaneGeometry(.35,.112,20,8),p=eyeGeo.attributes.position;
 for(let j=0;j<p.count;j++){const u=p.getX(j)/.175;p.setY(j,p.getY(j)*(1-.96*u*u)+.009*sign*u);p.setZ(j,.024*(1-u*u)-.055*sign*u)}
 const e=new T.Mesh(eyeGeo,new T.MeshBasicMaterial({map:tex(c)}));e.position.set(sign*.386,.026,1.019);e.userData.portrait=true;head.add(e);eyes.push(e)
 }
}

function sculpt(head,hair,beard,nose,mouth,eye,skin){
 const rndHair=prng(11454);
 if(salon.head)portrait3D(head,hair,beard,nose,mouth,eye,skin);
 else{
 const wide=[.108,.135,.185,.147,.127][nose],tip=[-.36,-.395,-.375,-.30,-.47][nose],reach=[.29,.35,.31,.24,.415][nose];
 const lips=[.29,.323,.337,.395,.373][mouth],full=[.052,.082,.115,.076,.075][mouth];
 const rnd=prng(5017+toneSeed(skin)),sheet=canvas(1024,1024),ctx=sheet.getContext('2d');
 function toneSeed(x){return x%117}
 ctx.fillStyle='#'+skin.toString(16).padStart(6,'0');ctx.fillRect(0,0,1024,1024);
 ctx.translate(512,512);ctx.scale(455,-328);
 const blot=(x,y,w,h,color)=>{ctx.save();ctx.translate(x,y);ctx.scale(w,h);const grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,color);grad.addColorStop(1,'rgba(90,24,12,0)');ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()};
 function line(x,y,a,b,w,color){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()}
 function mouthY(x){return -.725+.014*Math.cos(x*19)+(mouth===4?.098:.016)*(x/lips)**2}
 for(const s of [-1,1]){
  blot(.42*s,.075,.375,.226,'rgba(52,19,13,.39)');blot(.55*s,-.281,.31,.271,'rgba(188,59,38,.19)');
  blot(s*.118,tip-.078,.094,.057,'rgba(39,11,6,.94)');
  blot(s*.162,tip+.025,.093,.213,'rgba(130,47,26,.22)');
  for(let j=0;j<400;j++){const u=rnd(),x=.157+u*.536,y=.208+.097*Math.sin(2.75*u)-.064*u+(rnd()-.5)*.074*(1-u*.6);
  line(s*x,y,s*(x+.052),y+.02-.056*u,.003+rnd()*.005,'rgba(41,24,18,.54)')}
 }
 blot(0,tip-.115,.244,.064,'rgba(78,30,17,.42)');blot(0,-.88,.24,.094,'rgba(92,39,23,.42)');
 for(let j=-180;j<=180;j++){const u=j/180,x=u*lips,h=full*.85*Math.sqrt(1-u*u),y=mouthY(x);
 line(x,y-h,x,y+h*(.64+.25*Math.sin(Math.abs(u)*6)),.004,'rgba(128,47,44,.67)');
 line(x,y-.007,x,y+.006,.004,'rgba(58,16,12,.86)')}
 for(let j=0;j<(smallDevice?11000:28000);j++){const x=rnd()*2.24-1.12,y=rnd()*3.1-1.55;ctx.fillStyle=rnd()<.5?'rgba(80,36,24,.1)':'rgba(255,224,179,.10)';ctx.fillRect(x,y,.0035,.004)}
 if(beard)for(let j=0;j<34000;j++){
 const x=rnd()*2-1,y=-rnd()*1.48,a=Math.abs(x),stache=a<.41&&y<tip-.103-a*.12&&y>-.637-.17*a;
 const jaw=beard>=2&&y<-.951+.026*Math.cos(a*17)+rnd()*.049+Math.max(0,a-.27)**1.54*(beard>=3?1.85:0)&&a<(beard===2?.276:1);
 if(stache||jaw){const len=(beard===4?.098:.043)*rnd();line(x,y,x+(stache?x*.069:-x*.043),y-len,.005+rnd()*.006,rnd()<.78?'rgba(34,22,17,.56)':'rgba(83,55,37,.42)')}
 }
 for(const side of [-1,1]){
  blot(side*.42,-.084,.244,.045,'rgba(87,45,29,.24)');
  blot(side*.56,-.22,.207,.08,'rgba(255,218,171,.18)');
  blot(side*.13,.42,.32,.36,'rgba(255,222,192,.085)');
 }
 const rings=[[-1.44,.02,.04,.51],[-1.37,.33,.35,.48],[-1.18,.57,.59,.385],[-.87,.77,.79,.216],[-.47,.87,.954,.064],[-.19,.97,1,.022],[.18,.988,1.035,0],[.65,1.015,1.04,-.04],[1.06,.906,.955,-.083],[1.32,.67,.69,-.1],[1.51,.27,.29,-.1],[1.54,.002,.002,-.1]];
 const geo=new T.PlaneGeometry(1,1,96,84),p=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<p.count;i++){
 const a=(uv.getX(i)-.5)*Math.PI*2,y=uv.getY(i)*2.98-1.44,k=Math.max(1,rings.findIndex(v=>v[0]>=y-1e-6)),lo=rings[k-1],hi=rings[k],mix=j=>lo[j]+(hi[j]-lo[j])*(y-lo[0])/(hi[0]-lo[0]);
 const x=Math.sin(a)*mix(1),f=Math.max(0,Math.cos(a)),abs=Math.abs(x),bell=(cx,cy,w,h)=>Math.exp(-(((abs-cx)/w)**2+((y-cy)/h)**2));
 const relief=.092*bell(.413,.21,.344,.134)-.106*bell(.413,.045,.29,.123)+.103*bell(.534,-.27,.27,.253)
 +.196*bell(0,-.112,wide,.39)+reach*bell(0,tip,wide*1.25,.131)+.108*bell(.145,tip-.03,.091,.081)
 +.105*bell(0,-.72,.411,.218)+.063*bell(0,mouthY(x)-.052,lips,full)+.084*bell(0,-1.11,.34,.165);
 const chin=beard===4?Math.max(0,-y-.96)*.53:0;
 p.setXYZ(i,x,y-chin,mix(3)+Math.cos(a)*mix(2)+f*relief);uv.setXY(i,Math.cos(a)>0?.5+x*455/1024:.002,.5+y*328/1024)
 }
 geo.computeVertexNormals();const map=tex(sheet);map.wrapS=map.wrapT=T.ClampToEdgeWrapping;

 piece(geo,new T.MeshStandardMaterial({map,color:0xbababa,roughness:.67,envMapIntensity:.36}));
 }
 function piece(g,m){const o=new T.Mesh(g,m);o.userData.portrait=true;head.add(o);return o}
 if(hair){
 const cap=new T.PlaneGeometry(1,1,152,46),v=cap.attributes.position,colors=[];
 for(let i=0;i<v.count;i++){
 const a=v.getX(i)*Math.PI*2,t=v.getY(i)+.5,front=Math.max(0,Math.cos(a)),back=Math.max(0,-Math.cos(a));
 const locks=.087*Math.sin(11*a)+.045*Math.cos(23*a)+.049*rndHair();
 const base=-.09+.93*front**.65+.06*Math.sin(5*a)+(hair===2?.106*Math.sin(3*a)*front-.21*front+.06*Math.sin(9*a)*front:0)-.66*back+(hair===4?-(1.46+locks)*(1-ss(.04,.57,front))+.22*Math.sin(3*a)*front:.032*Math.sin(11*a));
 const curl=hair===3?.089*Math.cos(a*19+t*12)*Math.sin(t*32-a*6):hair===2?.047*Math.sin(a*9+t*8):.012*Math.sin(a*17+t*8);
 const h=base+(1.55-base)*Math.sin(t*Math.PI/2),r=Math.sqrt(Math.max(.0001,1-(Math.max(0,h-.44)/1.11)**2))*(1.023+(hair===3?.18:hair===4?.129:.034)+curl+.018*Math.sin(36*a+t*13));
 const wave=hair===4?(.055*Math.sin(10*a+h*4)+.095*Math.max(-h,0)+locks*.28):0;
 v.setXYZ(i,Math.sin(a)*(r+wave)-(hair===2?.16*t:.058*t),h+(hair===3?.32:hair===2?.137:.118)*t+curl*t,Math.cos(a)*(r*1.196+wave+.076*front*(1-t))-.116-.18*Math.max(-h,0));
 const q=(.39+rndHair()*.33+.19*Math.cos(31*a+t*12)+.11*Math.sin(17*a-8*t))*(.74+t*.34);colors.push(.051*q,.033*q,.024*q)
 }
 const strands=canvas(1024,512),d=strands.getContext('2d');d.fillStyle='#91847a';d.fillRect(0,0,1024,512);
 for(let j=0;j<6400;j++){
  const x=rndHair()*1170-68,y=rndHair()*650-80,length=48+rndHair()*192;
  d.strokeStyle=rndHair()<.47?'#412d2180':'#f3d6bc70';d.lineWidth=.47+rndHair()*1.46;
  d.beginPath();d.moveTo(x,y);d.bezierCurveTo(x+16,y+length*.43,x+42,y+length*.7,x+30,y+length);d.stroke()
 }
 cap.setAttribute('color',new T.Float32BufferAttribute(colors,3));cap.computeVertexNormals();const comb=tex(strands);
 piece(cap,new T.MeshStandardMaterial({map:comb,bumpMap:comb,bumpScale:.014,vertexColors:true,roughness:.56,side:T.DoubleSide}))
 }
}
// Each grip is modeled in the object's frame, not attached to a stretched sleeve.
// Four independent curved fingers and an opposing thumb wrap the real prop.
function actorGrip(a,kind){
 const glass=kind==='whisky',cigar=kind==='cigar',g=new T.Group(),mat=a.gripSkin,nails=a.gripNails;
 if(grips[kind]){
  const m=gripMesh(kind,mat),wrist=glass?new T.Vector3(.82,.28,.86):new T.Vector3(.72,-.31,1.124);
  if(glass){m.scale.z=-1;wrist.z*=-1}
  g.add(m);return {g,wrist}
 }
 const pad=(x,y,z,rx,ry,rz,material=mat)=>{const m=new T.Mesh(characterBall,material);m.position.set(x,y,z);m.scale.set(rx,ry,rz);g.add(m);return m};
 function digit(pts,r){
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
  const geom=new T.TubeGeometry(curve,12,r,8,false),m=new T.Mesh(geom,mat);m.userData.gripOwned=true;g.add(m);
  const tip=pts.at(-1);pad(...tip,r*.93,r*.93,r*.93);
  const outward=glass?new T.Vector3(tip[0],0,tip[2]):new T.Vector3(0,tip[1],tip[2]);
  if(outward.lengthSq()>.001){outward.normalize();const nail=pad(tip[0]+outward.x*r*.84,tip[1]+outward.y*r*.84,tip[2]+outward.z*r*.84,r*.64,.011,r*.74,nails);nail.quaternion.setFromUnitVectors(UP,outward)}
  if(!glass){const attr=geom.attributes.position,limit=cigar?.151:.071;
   for(let j=0;j<attr.count;j++){const y=attr.getY(j),z=attr.getZ(j),d=Math.hypot(y,z);if(d<limit+.009&&d>1e-5)attr.setXYZ(j,attr.getX(j),y*(limit+.009)/d,z*(limit+.009)/d)}
   geom.computeVertexNormals()
  }
  return tip
 }
 let wrist;
 if(glass){
  pad(.76,.48,-.12,.18,.33,.25);pad(.88,.32,-.25,.17,.19,.18);
  wrist=new T.Vector3(.97,.29,-.34);
  for(let i=0;i<4;i++){
   const y=.24+i*.145,r=.071-i*.003,rad=.53+r+.016;
   const pts=[0,.35,.76,1.17,1.58,1.9].map((ang,j)=>[rad*Math.cos(ang),y+.026*Math.sin(j*.6),rad*Math.sin(ang)]);
   digit(pts,r)
  }
  digit([[.77,.59,-.27],[.63,.69,-.42],[.39,.78,-.57],[.16,.80,-.63]],.079)
 }else{
  const r=cigar?.15:.07,base=cigar?.36:.23,amp=cigar?1:.91;
  pad(base,-.285,-.14,.28*amp,.125,.19);pad(base+.26,-.26,-.23,.165,.14,.18);
  wrist=new T.Vector3(base+.36,-.27,-.34);
  // Index and middle finger cradle the cylinder. Their paths leave air around
  // the burning tip and never pass through the shaft.
  for(let i=0;i<4;i++){
   const x=base-.21+i*.137,rad=r+.062;let pts;
   if(i<2)pts=[[-.09,-.16],[-.05,-rad],[rad*.71,-rad*.71],[rad,0],[rad*.74,rad*.67],[0,rad]].map(([y,z])=>[x,y,z]);
   else pts=[[x,-.20,-.13],[x+.035,-.15,-.20],[x+.09,-.07,-.18],[x+.075,-.055,-.11]];
   const finger=.061-i*.003;
   pts=pts.map(([x,y,z])=>{const len=Math.hypot(y,z),limit=r+finger+.008;return len<limit?[x,y*limit/len,z*limit/len]:[x,y,z]});
   digit(pts,finger)
  }
  digit([[base+.31,-.25,-.11],[base+.27,-.11,-r-.076],[base+.14,.015,-r-.066],[base+.015,.026,-r-.061]],.077)
 }
 // Concealed wrist blends into the cuff, and hand and object rotate as a unit.
 pad(wrist.x,wrist.y,wrist.z,.13,.135,.14);
 return {g,wrist}
}
function actorArm(a,grip){
 const wrist=grip.wrist.clone().applyMatrix4(a.prop.matrix),shoulder=new T.Vector3(1.57,2.10,.14);
 // Natural elbow stays out from the chest. Two independent segments do not stretch the hand.
 const elbow=new T.Vector3(Math.max(.98,(shoulder.x+wrist.x)*.5+.43),Math.min(1.72,(shoulder.y+wrist.y)*.5-.57),Math.max(.77,(shoulder.z+wrist.z)*.5-.12));
 const chain=[shoulder,elbow,wrist];
 a.reach.forEach((m,i)=>{
  const d=chain[i+1].clone().sub(chain[i]);m.position.lerpVectors(chain[i],chain[i+1],.5);m.scale.y=d.length()+(i?.13:.21);m.quaternion.setFromUnitVectors(UP,d.normalize());m.visible=true
 })
 a.elbow.position.copy(elbow);a.elbow.visible=true
}
// Pose MakeHuman's clothing surface once. Build two shoulder poses for
// transitions to the dedicated cup and glass rigs, shared by every seat.
function tailorSeated(source){
 const g=source.clone(),p=g.attributes.position,uv=[],colors=[],weights=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),side=Math.sign(x),a=Math.abs(x),y=p.getY(i),z=p.getZ(i);
  const sleeve=ss(1.43,2.12,a),upper=ss(1.7,3.15,a),fore=ss(3.05,4.32,a);
  const neck=ss(5.44,6.06,y)*(1-ss(.58,1.09,a)),front=ss(.07,.8,z);
  const center=.22+.42*ss(5.6,3.5,y);
  const folds=.032*Math.sin(17*y+4*a)*ss(.6,1.4,a)*(1-ss(4.05,5.2,y));
  let X=x*(1.09-.06*neck),Y=(y-3.37)*1.03-.17*front*neck,Z=(z-center)*1.12+folds;
  const radius=Math.max(.001,Math.hypot(X,Z));
  const collar=Math.max(.72,.76-.12*ss(2.32,2.8,Y));
  const fit=Math.max(1+neck*(collar/radius-1),Y>2.12?collar/radius:0);
  X*=fit;Z*=fit;
  // Project each limb onto the shoulder-elbow-wrist chain in seated space.
  const u=Math.min(1,Math.max(0,((a-1.68)*1.45+(5.25-y)*1.76)/5.2));
  const v=Math.min(1,Math.max(0,((a-3.13)*1.18+(3.49-y)*1.28+(z-.13)*1.6)/5.6));
  const radial=(a-1.68)*.772+(y-5.25)*.636;
  const axial=(a-3.13)*.73+(y-3.49)*.67;
  const armX=1.73+.28*u+radial*.88,armY=1.94-1.52*u,armZ=.12+.2*u+(z-.14)*.88;
  const f=ss(2.86,3.57,a);
  const fx=2.01-.15*v+axial*.78,fy=.42+.34*v+((z-.13)*.73-(a-3.13)*.42+(y-3.49)*.48)*.77,fz=.32+.94*v;
  X+=(side*(armX+(fx-armX)*f)-X)*sleeve;
  Y+=(armY+(fy-armY)*f-Y)*sleeve;Z+=(armZ+(fz-armZ)*f-Z)*sleeve;
  p.setXYZ(i,X,Y,Z);weights.push([side,sleeve*ss(1.79,2.92,a)]);
  uv.push(.5+x*.21+z*.064,(y+z*.22)*.54);
  const shade=.99-.36*neck-.14*upper-.13*fore+.06*Math.sin(y*18+a*3)*sleeve;
  colors.push(shade,shade,shade)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 g.morphAttributes.position=[1,-1].map(side=>{
  const dst=p.clone();
  weights.forEach(([sign,w],i)=>{if(sign!==side||!w)return;
   dst.setXYZ(i,p.getX(i)*(1-w)+side*1.49*w,p.getY(i)*(1-w)+1.93*w,p.getZ(i)*(1-w)+.15*w)
  });return dst
 });
 return g
}
function person(style){
 const [hair,beard,nose,mouth,eye,shirt,tone]=[...style].map(Number),skin=skins[tone],dark=0x30221b,lip=[0xa65448,0x914338,0x873f38,0x73362d,0x572224][tone],root=new T.Group(),head=new T.Group();
 head.position.y=4.43;head.scale.set(.935,.965,1.01);root.add(head);
 const batch=new T.InstancedMesh(characterBall,cloth,108);batch.frustumCulled=false;head.add(batch);
 const tmp=new T.Object3D();let n=0;
 function dot(x,y,z,a,b,c,color,rz=0,rx=0){
 tmp.position.set(x,y,z);tmp.scale.set(a,b,c);tmp.rotation.set(rx,0,rz);tmp.updateMatrix();batch.setMatrixAt(n,tmp.matrix);batch.setColorAt(n++,skinColor(color))}
 function oval(x,y,z,a,b,c,color,parent=root){
 const m=new T.Mesh(characterBall,new T.MeshStandardMaterial({color:skinColor(color),roughness:.8}));m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m}
 // One continuous knit surface. The last rows form the ribbed neckline.
 let bodyGeo=salon.seated;
 if(!bodyGeo){
 const outline=[[1.55,-1.62],[1.64,-.22],[1.66,.38],[1.68,.63],[1.72,1.05],[1.74,1.24],[1.76,1.45],[1.78,1.64],[1.81,1.84],[1.85,2.06],[1.87,2.21],[1.81,2.32],[1.65,2.395],[1.36,2.46],[1.03,2.54],[.87,2.597],[.819,2.608],[.815,2.622],[.784,2.65],[.71,2.69],[.648,2.712],[.584,2.697]];
 bodyGeo=new T.LatheGeometry(outline.map(([x,y])=>new T.Vector2(x,y)),48);
 const pos=bodyGeo.attributes.position,colors=[];
 for(let k=0;k<pos.count;k++){
  const row=k%outline.length,x=pos.getX(k),z=pos.getZ(k),y=pos.getY(k),a=Math.abs(x),u=z/outline[row][0],front=Math.max(0,u),rib=ss(13,19,row);
  const folds=(.035*Math.sin(y*17+a*6)+.017*Math.sin(y*24-a*4))*ss(.54,1.55,a)*ss(.05,.84,y)*(1-ss(1.6,2.38,y));
  const drape=.052*Math.sin(x*7+.9*y)*ss(.25,1.25,a)*(1-rib);
  const dim=1-.32*rib-.19*ss(1.37,1.89,a)-.17*(1-ss(.05,.7,y))+(row===16?-.19:0)+folds*1.8;
  colors.push(dim,dim,dim);
  pos.setXYZ(k,x,y-.36*front**3*ss(12,20,row),z*(.57+.458*rib)+front*(folds+drape+.035*Math.sin(y*4)))
 }
 bodyGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 bodyGeo.computeVertexNormals();
 }
 const weave=salon.weave||(salon.weave=canvas(256,256));
 if(!salon.knit){
 const weaver=weave.getContext('2d'),thread=prng(448);
 weaver.fillStyle='#bfbfbd';weaver.fillRect(0,0,256,256);
 for(let y=0;y<256;y+=4)for(let x=0;x<256;x+=4){
  const v=148+Math.floor(thread()*64);
  weaver.fillStyle='rgb('+v+','+v+','+v+')';weaver.fillRect(x,y,4,4);
  weaver.fillStyle='#ffffff96';weaver.fillRect(x+1,y+1,2,3);weaver.fillStyle='#10121270';weaver.fillRect(x,y,1,3)
 }
 salon.knit=tex(weave,2.4,1.4);salon.cuff=tex(weave,1.6,1.4)
 }
 function garment(geo,sleeve=false){
  const knit=sleeve?salon.cuff:salon.knit;
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:skinColor(shirts[shirt]).multiplyScalar(shirt===4?2.47:1.57),map:knit,bumpMap:knit,bumpScale:.007,roughness:.84,vertexColors:!sleeve,side:T.DoubleSide}));
  m.userData.portrait=true;m.receiveShadow=true;root.add(m);return m
 }
 const jersey=garment(bodyGeo);
 if(salon.seated){jersey.material.morphTargets=true;jersey.material.side=T.FrontSide;jersey.userData.sharedBody=true}
 const neckGeo=new T.LatheGeometry([[.52,-.67],[.563,-.38],[.597,-.18],[.601,.09],[.585,.36],[.596,.68]].map(q=>new T.Vector2(...q)),40),np=neckGeo.attributes.position,nc=[];
 for(let i=0;i<np.count;i++){
  const x=np.getX(i),y=np.getY(i),z=np.getZ(i),tendon=Math.exp(-(((Math.abs(x)-.32-y*.34)/.103)**2))*ss(0,.38,z);
  np.setZ(i,z+.043*tendon+.041*Math.exp(-((x*x+y*y)/.058))*ss(0,.38,z));const ao=.82-.32*ss(-.155,.33,y)-.34*(1-ss(-.47,-.15,y))+.062*tendon;nc.push(ao,ao*.97,ao*.95)
 }
 neckGeo.setAttribute('color',new T.Float32BufferAttribute(nc,3));neckGeo.computeVertexNormals();
 const throat=new T.Mesh(neckGeo,new T.MeshStandardMaterial({color:skinColor(skin).multiplyScalar(1.18),roughness:.71,vertexColors:true}));
 throat.userData.portrait=true;throat.position.set(0,2.864,-.018);root.add(throat);
 sculpt(head,hair,beard,nose,mouth,eye,skin);
 if(!salon.head)for(const side of [-1,1]){
 dot(side*.95,-.16,0,.159,.309,.141,skin,side*.12);
 dot(side*.998,-.16,.125,.07,.151,.034,lip);
 dot(side*.405,.043,.881,.192,.068,.089,0xc6bba9,side*.055);
 dot(side*.407,.043,.961,.068,.068,.016,[0x633c24,0x427150,0x41769a,0xa16b25,0x647481][eye]);
 dot(side*.407,.041,.977,.04,.044,.011,0x140e0b);
 dot(side*.395-.019,.069,.989,.016,.015,.008,0xffffff);
 dot(side*.41,.113,.944,.198,.014,.018,dark,side*.043);
 dot(side*.412,.142,.935,.196,.034,.034,skin,side*.044);
 dot(side*.415,-.024,.929,.175,.026,.034,skin,side*.04);
 }
 batch.count=n;
 function palm(sign){
  const h=new T.Group();root.add(h);h.position.set(sign*1.86,.754,1.39);
  if(salon.hand){
   const geo=salon.hand.clone(),p=geo.attributes.position;
   for(let j=0;j<p.count;j++){
    const z=p.getZ(j);p.setXYZ(j,.84*p.getX(j)*(1-.27*Math.max(0,z-.9)),1.02*p.getY(j)-Math.max(0,z-1.06)**2*.64,.75*z-.45)
   }
   geo.computeVertexNormals();const hand=new T.Mesh(geo,new T.MeshStandardMaterial({color:skinColor(skin),roughness:.59}));
   hand.scale.x=sign;hand.userData.portrait=true;h.add(hand);return h
  }
  oval(0,0,0,.374,.209,.375,skin,h);
  const fingers=new T.InstancedMesh(characterBall,cloth,9);h.add(fingers);
  for(let j=0;j<9;j++){
   const i=j%4,len=[.23,.276,.252,.185][i],tip=j>=4;
   tmp.position.set(sign*(i-1.5)*.167,tip?-.095:0,tip?.32+len:.26);
   tmp.scale.set(.091,.119,tip?.15:len);tmp.rotation.set(tip?.86:.16,sign*(i-1.5)*.07,0);
   if(j===8){tmp.position.set(-sign*.326,-.04,.134);tmp.scale.set(.128,.137,.29);tmp.rotation.set(.15,-sign*.43,0)}
   tmp.updateMatrix();fingers.setMatrixAt(j,tmp.matrix);fingers.setColorAt(j,skinColor(skin))
  }
  return h
 }
 function sleeve(side){
  if(salon.seated){
   const pivot=new T.Group();pivot.material=jersey.material.clone();pivot.material.morphTargets=false;pivot.material.vertexColors=false;return pivot
  }
  const shape=[[-.88,.291,.57],[-.72,.369,.54],[-.67,.346,.51],[-.66,.416,.5],[-.52,.449,.425],[-.45,.418,.4],[-.32,.49,.355],[-.19,.45,.32],[.32,.503,.06],[.58,.53,-.066],[.77,.465,-.14],[.87,.332,-.18],[.912,.08,-.218]];
  const geo=new T.LatheGeometry(shape.map(([y,r])=>new T.Vector2(r,y)),32),p=geo.attributes.position;
  for(let j=0;j<p.count;j++){const y=p.getY(j),k=shape[j%shape.length];p.setXYZ(j,p.getX(j)-side*.195*y,p.getY(j),p.getZ(j)+k[2])}
  geo.computeVertexNormals();const m=garment(geo,true);
  m.position.set(side*1.85,1.39,.5);m.scale.y=1.18;m.userData.portrait=true;root.add(m);return m
 }
 const arm=sleeve(1),hand=palm(1);const otherArm=sleeve(-1),otherHand=palm(-1);
 const gripSkin=new T.MeshStandardMaterial({color:skinColor(skin),roughness:.64}),gripNails=new T.MeshStandardMaterial({color:skinColor(skin).lerp(new T.Color(0xc99181).convertSRGBToLinear(),.35),roughness:.52});
 const reach=[new T.CylinderGeometry(.33,.42,1,20),new T.CylinderGeometry(.155,.32,1,20)].map(geo=>{
  const m=new T.Mesh(geo,arm.material);m.visible=false;m.userData.gripOwned=true;root.add(m);return m
 });
 const elbow=new T.Mesh(characterBall,arm.material);elbow.visible=false;elbow.scale.set(.34,.34,.34);root.add(elbow);
 return {root,head,jersey,arm,hand,otherArm,otherHand,reach,elbow,gripSkin,gripNails}
}
function discardActor(a){
 if(!a)return;a.cloud?.material.dispose();a.root.parent?.remove(a.root);
 const own=new Set();a.root.traverse(o=>{
  if(o.isInstancedMesh)o.dispose();
  else if(o.userData.gripOwned){o.geometry.dispose()}
  else if(o.userData.portrait){if(![salon.knit,salon.cuff].includes(o.material.map))o.material.map?.dispose();if(!o.userData.sharedBody)o.geometry.dispose();own.add(o.material)}
  else if(o.geometry===characterBall&&o.material?.isMaterial&&!a.reach?.some(m=>m.material===o.material)&&o.material!==a.gripSkin&&o.material!==a.gripNails)own.add(o.material)
 });
 for(const grip of Object.values(a.grips||{}))if(!grip.g.parent)grip.g.traverse(o=>{if(o.userData.gripOwned)o.geometry.dispose()});if(a.jersey?.userData.sharedBody){a.arm.material.dispose();a.otherArm.material.dispose()}own.forEach(m=>m.dispose());a.gripSkin?.dispose();a.gripNails?.dispose()
}
function styleFor(i){const player=G.players[i];return player.id===myId||(!i&&G.mode!=='online')?look:(G.mode==='online'?styles[player.id]?.look:null)||['2203222','2112322','3420433','4034140'][i%4]}
function signalSeat(act=''){
 if(!code||!sb)return;
 rpc('bozo_seat_visual',{p_room:code,p_style:look,p_gesture:act}).catch(()=>{if(code)$('neterr').textContent='Não foi possível sincronizar o personagem.'})
}
function readSeats(row){
 const old=styles;styles={};
 for(const p of row.players||[]){
 const v=row.seat_visuals?.[p.id];if(!validLook(v?.look))continue;
 const fresh=roomRev>=0&&v.at!==old[p.id]?.at&&!!row.game_state;
 styles[p.id]={look:v.look,at:v.at,act:v.act,start:fresh?performance.now():old[p.id]?.start};
 }
 frameDirty=true
}
function stagePeople(now){
 const key=G&&G.players.length>1?G.players.map((p,i)=>p.id+styleFor(i)).join('/'):'';
 if(key!==actorKey){actors.forEach(discardActor);actors=[];actorKey=key;
 if(key)G.players.forEach((p,i)=>{const a=person(styleFor(i)),angle=ang(seatOf(i));a.root.scale.set(1.43,1.26,1.29);a.root.position.set(13.2*Math.sin(angle),0,13.2*Math.cos(angle));a.root.rotation.y=angle+Math.PI;sc.add(a.root);actors.push(a)})}
 let active=false;
 actors.forEach((a,i)=>{
 const info=styles[G.players[i].id],t=(now-info?.start)/1000,using=G.players[i].id!==myId&&t>=0&&t<3.5&&['whisky','cigar','cigarette'].includes(info.act);
 a.root.visible=i!==V&&!G.players[i].left;
 const throwing=busy&&G.turn===i&&RIG.visible;
 const clock=(now-start)/1000;
 const lean=throwing?ss(.12,.71,clock)*(1-ss(3.03,3.45,clock))*(.11+.119*ss(1.9,IMPACT,clock)*(1-ss(2.6,3.02,clock))):0;
 a.root.rotation.order='YXZ';a.root.rotation.x=lean;
 if(a.jersey.userData.sharedBody){
  a.jersey.morphTargetInfluences[0]=throwing||using?1:0;
  a.jersey.morphTargetInfluences[1]=throwing?1:0
 }
 a.otherArm.visible=a.otherHand.visible=!throwing;
 const recovery=busy&&G.turn===i&&!throwing?1-ss(3.21,3.65,(now-start)/1000):0;
 a.otherHand.position.y=.754+.18*recovery;a.otherHand.rotation.x=-.23*recovery;
 a.head.position.y=4.43+.026*Math.sin(now*.002+i);
 const blink=(now+i*1617)%4450;
 if(a.head.userData.eyes)for(const e of a.head.userData.eyes)e.scale.y=blink<172?Math.max(.024,Math.abs(blink-86)/86):1;
 const joy=i===cheerSeat?Math.max(0,1-(now-cheerAt)/1500):0;
 const gaze=G.rolls?Math.max(-.23,Math.min(.23,DM[G.rl?.[0]??0].position.x*.035)):0;
 a.head.rotation.y+=(gaze+.042*Math.sin(now*.0008+i)-a.head.rotation.y)*.19;
 a.head.rotation.x=-.088-lean*.61+(throwing?.095*Math.sin(now*.007):0)-joy*.16*Math.sin((now-cheerAt)*.011);
 const face=a.head.userData.expression;
 if(face){face.morphTargetInfluences[0]=joy;face.morphTargetInfluences[1]=throwing?.45:0}
 a.root.position.y=.023*Math.sin(now*.002+i)+joy*.12;
 a.head.rotation.z=joy*.095*Math.sin(now*.009);
 a.arm.visible=a.hand.visible=!throwing;
 a.reach.forEach(m=>m.visible=false);a.elbow.visible=false;
 if(a.prop&&(!using||a.act!==info.act)){
  a.root.remove(a.prop);a.prop=null;a.grip.g.parent?.remove(a.grip.g);a.grip=null;frameDirty=true
 }
 if(a.cloud)a.cloud.visible=false;if(a.prop)a.prop.visible=!throwing;
 if(using&&!throwing&&a.root.visible){
  active=true;const k=ss(0,1,t)*(1-ss(2,3.45,t)),glass=info.act==='whisky';
  if(!a.prop){
   a.act=info.act;a.prop=tables[seatOf(i)][info.act].clone();a.prop.visible=true;a.root.add(a.prop);
   a.grips??={};a.grip=a.grips[info.act]??(a.grips[info.act]=actorGrip(a,info.act));a.prop.add(a.grip.g);
   a.prop.scale.setScalar(.96);
  }
  const tilt=glass?-.57*k:0,rot=glass?0:1.18*k+.17*(1-k);
  a.prop.position.set(1.98*(1-k)+(glass?.06:info.act==='cigar'?-.27:-.12)*k,.75+(glass?2.13:2.92)*k,1.43+(glass?.04:.32)*k);
  a.prop.rotation.set(tilt,rot,0);if(!glass&&grips.cigar)a.prop.rotateX(-.82*(1-k));a.prop.updateMatrix();
  a.arm.visible=a.hand.visible=false;actorArm(a,a.grip);
  if(!glass){if(!a.cloud){a.cloud=new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false}));a.root.add(a.cloud)}
   a.cloud.visible=true;a.cloud.position.set(0,3.5+t*.51,2);a.cloud.scale.setScalar(.6+t*.47);a.cloud.material.opacity=.34*k}
 }else{if(a.cloud)a.cloud.visible=false;a.hand.rotation.x=-.23*recovery;a.hand.position.set(1.86,.754+.18*recovery,1.39);a.arm.position.set(1.85,1.39,.5);a.arm.scale.y=1.18;a.arm.quaternion.identity()}
 });return active
}

let puff=null,gesture=null;const itemHands={};
function pinch(){
 const hand=new T.Group(),sphere=new T.SphereGeometry(1,24,16);
 function oval(x,y,z,w,h,d,mat=itemSkin){const m=new T.Mesh(sphere,mat);m.position.set(x,y,z);m.scale.set(w,h,d);hand.add(m);return m}
 function segment(a,b,r,s,mat=itemSkin){const u=new T.Vector3(...a),v=new T.Vector3(...b),m=new T.Mesh(new T.CylinderGeometry(s,r,u.distanceTo(v),20),mat);m.position.lerpVectors(u,v,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());hand.add(m)}
 oval(.47,-.33,.56,.41,.22,.43).rotation.z=-.37;
 oval(.66,-.33,.39,.21,.19,.32);
 hand.userData.wrist=new T.Vector3(.54,-.34,.77);
 for(let i=0;i<5;i++){
 const x=.39-i*.166,y=-.07-i*.065;
 const pts=i===4?[[.68,-.32,.48],[.75,-.26,.26],[.57,-.18,.06],[.41,-.16,0]]:i===0?[[x,y,.48],[.34,.13,.27],[.29,.195,.04],[.21,.15,-.14]]:[[x,y,.48],[x-.04,y+.06,.19],[x+.015,y-.08,.08],[x+.13,y-.17,.16]];
 pts.forEach((p,j)=>{const r=(i===4?.127:.105)-.009*j;oval(...p,r,r,r);if(j)segment(pts[j-1],p,r+.009,r)});
 const [a,b,c]=pts[3];if(!i)oval(a,b+.071,c,.058,.014,.074,nailMat).rotation.x=-.25;
 }
 sc.add(hand);return hand
}
function endPuff(){
 if(!puff)return;
 reachArm.root.visible=false;
 puff.item.visible=true;sc.remove(puff.copy);if(puff.drink){puff.copy.getObjectByName('drink').geometry.dispose();glassHand.visible=false}else{puff.tip.material.dispose();gesture.visible=false}wisps.forEach(m=>m.visible=false);puff=null;shadowDirty=frameDirty=true
}
function waitingAtTable(){return G?.mode==='online'&&G.players.some(p=>p.id===myId)&&G.players[G.turn]?.id!==myId}
function pickProp(){
 if(mobileClient||compatibleMode||!desktopDecor.matches||puff)return false;
 const seat=seatOf(homeView()),table=tables[seat];if(!table?.root.visible)return false;
 if(RC.intersectObject(table.whisky,true).length){
   const at=performance.now();
   if(!lastGlass||lastGlass.table!==table||at-lastGlass.at>520){lastGlass={table,at};return true}
   lastGlass=null;const item=table.whisky,copy=item.clone();copy.getObjectByName('drink').geometry=liquid.clone();sc.add(copy);
   dressHands(homeView(),itemSkin,itemCloth,itemCuff);glassHand=glassHand||(grips.whisky?propHand("whisky"):holdGlass());glassHand.visible=true;
   puff={drink:true,seat,item,copy,at,p:item.getWorldPosition(new T.Vector3()),q:item.getWorldQuaternion(new T.Quaternion())};
   signalSeat("whisky");return sip(at)
 }
 lastGlass=null;
 const kind=RC.intersectObjects([table.cigar,table.ash],true).length?'cigar':RC.intersectObjects([table.cigarette,table.pack],true).length?'cigarette':null;
 if(!kind)return false;
 const item=table[kind],copy=item.clone(),tip=copy.getObjectByName(kind+'Tip');tip.material=tip.material.clone();sc.add(copy);
 dressHands(homeView(),itemSkin,itemCloth,itemCuff);
 gesture=itemHands[kind]??(itemHands[kind]=grips[kind]?propHand(kind):pinch());gesture.visible=true;
 gesture.scale.setScalar(grips[kind]||kind==='cigar'?1:.84);
 puff={seat,item,copy,tip,at:performance.now(),p:item.getWorldPosition(new T.Vector3()),q:item.getWorldQuaternion(new T.Quaternion())};
 signalSeat(kind);updateDecor(puff.at);return true
}
function updateDecor(now){
 const enabled=!mobileClient&&!compatibleMode&&desktopDecor.matches&&!!G&&!G.over;
 tables.forEach(({root},k)=>{const visible=enabled&&SEATS[G.players.length-1].includes(k);if(root.visible!==visible){root.visible=visible;shadowDirty=frameDirty=true}});
 if(!puff)return false;
 const {seat,item,copy,tip,at,p,q}=puff,t=(now-at)/1000;
 if(!enabled||((busy||writing)&&!waitingAtTable())||seat!==seatOf(homeView())||t>4.6){endPuff();return false}
 if(puff.drink)return sip(now);
 const view=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(cam.quaternion).add(cam.position);
 const grab=ss(0,.55,t)*(1-ss(3.4,3.95,t)),lift=ss(.55,1.68,t)*(1-ss(2.24,3.4,t));
 const held=t>=.55&&t<3.4;item.visible=!held;copy.visible=held;gesture.visible=t<3.95;
 copy.position.lerpVectors(p,view(-.14,-.61,-3.16),lift);copy.position.y+=Math.sin(lift*Math.PI)*1.8;copy.position.addScaledVector(new T.Vector3(1,0,0).applyQuaternion(cam.quaternion),(.82-.72*lift)*Math.sin(lift*Math.PI));
 copy.quaternion.copy(q).slerp(cam.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.04,-.63,-.19))),lift);
 reachItem(gesture,copy,grab,lift,false);
 tip.material.emissiveIntensity=ss(.8,1.76,t)*(1-ss(2.16,3.25,t))*3.2;
 const ember=tip.getWorldPosition(new T.Vector3());
 wisps.forEach((m,i)=>{const u=(t-(i<4?1.49:2.27)-i*.055)/1.65;m.visible=u>0&&u<1;if(!m.visible)return;
 const v=i<4?.4:1;m.position.copy(i<4?ember:view(.07,-.67,-2.5)).add(new T.Vector3(v*(Math.sin(6*u+i*.45)*.22-u*.39),u*1.65,-u*.6).applyQuaternion(cam.quaternion));m.scale.setScalar(v*(.18+u*1.18));m.material.opacity=.38*Math.sin(Math.PI*u)});
 shadowDirty=true;return true
}
// caderno (#)
const GX=90,GY=76,CW=281,CH=177,GEN_Y=626,GEN_H=116;
let writing=null,queuedWriting=null;
// Textura em alta resolução: toda a escrita mantém as coordenadas originais.
const BOARD_SCALE=smallDevice?(quality===1?1:1.5):1.75;
const BASE=document.createElement('canvas');BASE.width=1024*BOARD_SCALE;BASE.height=768*BOARD_SCALE;
const bx=BASE.getContext('2d');bx.scale(BOARD_SCALE,BOARD_SCALE);
const FN=(n,weight=800)=>weight+' '+n+'px Arial, Helvetica, sans-serif';
// Traços em coordenadas de caneta. Cada segmento usa a pressão do início ao fim.
const penDigits=[
 [[26,3,8,10,1,45],[1,45,-4,81,19,87],[19,87,43,88,48,45],[48,45,54,-4,26,3]],
 [[6,34,20,23,35,3],[35,3,29,39,27,87]],
 [[2,24,12,-5,34,5],[34,5,60,17,32,47],[32,47,15,65,1,85],[1,85,23,82,48,85]],
 [[3,11,25,3,46,4],[46,4,32,25,18,40],[18,40,49,30,46,59],[46,59,41,99,1,80]],
 [[33,3,20,28,1,54],[1,54,25,56,51,51],[39,22,35,55,33,87]],
 [[48,3,33,2,9,5],[9,5,8,21,4,40],[4,40,44,21,45,54],[45,54,44,92,1,83]],
 [[46,3,9,10,3,54],[3,54,0,88,22,87],[22,87,48,86,45,59],[45,59,39,30,4,55]],
 [[1,6,22,1,49,4],[49,4,22,48,10,87],[19,45,34,43,46,44]],
 [[26,42,-13,24,13,6],[13,6,33,-5,42,15],[42,15,48,28,22,43],[22,43,-13,67,10,83],[10,83,35,98,46,70],[46,70,50,56,26,42]],
 [[41,40,51,5,28,3],[28,3,4,2,3,26],[3,26,2,62,41,40],[41,40,40,80,4,88]]
];
function inkScore(g,v,spot){
 const str=String(v).padStart(2,'0'),r=prng(1009+spot.x*13+spot.y+v);
 g.save();g.translate(spot.x-56,spot.y-79);g.rotate((r()-.5)*.045);
 g.strokeStyle='#112947';g.lineCap='round';g.lineJoin='round';
 for(const digit of str){
  for(const [x,y,a,b,u,w] of penDigits[+digit]){
   let lx=x,ly=y;
   for(let j=1;j<=12;j++){
    const t=j/12,k=1-t,X=k*k*x+2*t*k*a+t*t*u,Y=k*k*y+2*t*k*b+t*t*w;
    g.beginPath();g.lineWidth=7.1+Math.sin(t*Math.PI)*1.5+r()*.8;g.moveTo(lx,ly);g.lineTo(X,Y);g.stroke();lx=X;ly=Y
   }
  }
  g.translate(63,1-r()*2)
 }
 g.restore()
}

function base(){
  bx.clearRect(0,0,1024,768);
  const pulp=bx.createLinearGradient(0,0,160,768);pulp.addColorStop(0,'#ebddc1');pulp.addColorStop(.07,'#fcf7e9');pulp.addColorStop(.7,'#f9f2df');pulp.addColorStop(1,'#efe2c7');bx.fillStyle=pulp;bx.fillRect(0,0,1024,768);
  const fiber=prng(763);for(let i=0;i<(smallDevice?18000:32000);i++){bx.fillStyle='rgba(116,83,45,.075)';bx.fillRect(fiber()*1024,fiber()*768,1+fiber()*4,.86)}
  const shade=bx.createLinearGradient(0,0,1024,67);shade.addColorStop(0,'#80562935');shade.addColorStop(.07,'#ffffff00');shade.addColorStop(.92,'#ffffff00');shade.addColorStop(1,'#83532323');bx.fillStyle=shade;bx.fillRect(0,0,1024,768);
  // Grades retas, pretas e espessas, sem a transparência da versão anterior.
  bx.strokeStyle='#172232';bx.lineWidth=8;bx.lineJoin='round';bx.lineCap='butt';
  bx.beginPath();
  for(let i=1;i<3;i++){bx.moveTo(GX+CW*i,GY);bx.lineTo(GX+CW*i,GY+3*CH)}
  for(let i=1;i<3;i++){bx.moveTo(GX,GY+CH*i);bx.lineTo(GX+3*CW,GY+CH*i)}
  // Fecha Duque, Quina, Full e Quadrada; conserva as demais aberturas.
  bx.moveTo(GX+CW,GY);bx.lineTo(GX+2*CW,GY);
  bx.moveTo(GX+CW,GY+3*CH);bx.lineTo(GX+2*CW,GY+3*CH);
  bx.moveTo(GX,GY+CH);bx.lineTo(GX,GY+2*CH);
  bx.moveTo(GX+3*CW,GY+CH);bx.lineTo(GX+3*CW,GY+2*CH);
  bx.stroke();
  bx.fillStyle='#131313';bx.font=FN(39);bx.textAlign='left';
  for(let i=0;i<9;i++)bx.fillText(LAB[i],GX+(i%3)*CW+17,GY+Math.floor(i/3)*CH+44,CW-34);
  bx.strokeStyle='#171714';bx.lineWidth=5;bx.beginPath();bx.moveTo(GX,GEN_Y);bx.lineTo(GX+3*CW,GEN_Y);bx.stroke();
  bx.font=FN(40);bx.fillText('General',GX+17,GEN_Y+72);

}
const penP=new T.Group();{
  const body=new T.Mesh(new T.CylinderGeometry(.075,.075,1.55,16),new T.MeshPhysicalMaterial({color:0x244537,roughness:.25,clearcoat:.6,metalness:.15}));
  const tip=new T.Mesh(new T.ConeGeometry(.075,.24,16),new T.MeshStandardMaterial({color:0x292a25,metalness:.55,roughness:.3}));
  const cap=new T.Mesh(new T.CylinderGeometry(.085,.085,.25,16),new T.MeshStandardMaterial({color:0x244537,roughness:.32}));tip.position.y=.895;cap.position.y=-.9;
  penP.add(body,tip,cap);penP.rotation.set(0,.5,Math.PI/2);penP.position.set(3.45,.31,2.4);penP.traverse(o=>o.castShadow=true)
}
const NBS=[];
function scoreSpot(k){
  const i=KEY.findIndex(v=>v!==null&&String(v)===String(k));
  if(i===10)return {x:GX+3*CW*.72,y:GEN_Y+75,w:CW};
  if(i<0||i>8)return null;
  return {x:GX+(i%3)*CW+CW/2,y:GY+Math.floor(i/3)*CH+CH*.76,w:CW};
}
function scoreAt(x,y){
  if(x<GX||x>=GX+3*CW)return null;
  if(y>=GEN_Y&&y<GEN_Y+GEN_H)return 'gen';
  if(y<GY||y>=GY+3*CH)return null;
  return KEY[Math.floor((y-GY)/CH)*3+Math.floor((x-GX)/CW)];
}
function makeCounter(grp){
  const c=canvas(768,640),ctx=c.getContext('2d'),texture=tex(c);
  const m=new T.Mesh(new T.PlaneGeometry(3.55,1.98),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false,fog:false}));
  m.rotation.x=-Math.PI/2;m.position.set(-6.35,.026,1.03);grp.add(m);return {ctx,texture,m};
}
function drawCounter(c,p){
  const g=c.ctx;g.clearRect(0,0,768,640);
  g.fillStyle='rgba(9,30,21,.88)';g.fillRect(12,12,744,616);
  g.strokeStyle='#c9aa70';g.lineWidth=5;g.strokeRect(20,20,728,600);
  g.textAlign='center';g.fillStyle='#fff5db';g.font=FN(78);g.fillText('PONTOS',384,185);
  g.fillStyle='#ffffff';g.font=FN(230);g.fillText(tot(p),384,488);
  c.texture.needsUpdate=true;
}

function buildBooks(){
  shadowDirty=frameDirty=true;
  NBS.forEach(b=>{sc.remove(b.grp);b.tex.dispose();b.counter.texture.dispose();
    b.grp.traverse(o=>{if(o.isMesh&&!b.restingPen.children.includes(o)){if(o.userData.paperShade)o.material.map.dispose();o.geometry?.dispose();o.material?.dispose()}})});
  NBS.length=0;
  const pl=G?G.players:[{}],seats=SEATS[pl.length-1];
  pl.forEach((p,j)=>{
    const cv=document.createElement('canvas');cv.width=1024*BOARD_SCALE;cv.height=768*BOARD_SCALE;const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(smallDevice?4:8,ren.capabilities.getMaxAnisotropy());const cx=cv.getContext('2d');cx.scale(BOARD_SCALE,BOARD_SCALE);
    const grp=new T.Group(),a=ang(seats[j]);grp.rotation.y=a;const radius=pl.length>2?6.85:RD;grp.position.set(radius*Math.sin(a),0,radius*Math.cos(a));
    if(pl.length>2)grp.scale.set(.86,1,.86);
    const cover=roundedBlock(8.7,.11,6.5,.045,new T.MeshStandardMaterial({color:0x2e1a12,roughness:.65}));cover.position.y=.055;cover.rotation.y=-.04;cover.castShadow=cover.receiveShadow=true;
    const bb=roundedBlock(8.51,.15,6.33,.04,new T.MeshStandardMaterial({color:0xcbb78e,roughness:.94}));bb.position.y=.145;bb.rotation.y=-.04;bb.castShadow=bb.receiveShadow=true;
    for(let k=0;k<4;k++){const line=mk(new T.BoxGeometry(8.46,.01,.018),0xb5a489,.95);line.position.set(0,.085+k*.027,3.166);line.rotation.y=-.04;grp.add(line)}
    const mesh=new T.Mesh(new T.PlaneGeometry(8.4,6.3),new T.MeshStandardMaterial({map:tex,roughness:.94,color:0xe3ded8,toneMapped:false,emissiveMap:tex,emissive:0x282522,envMapIntensity:.23}));
    mesh.rotation.order='YXZ';mesh.rotation.set(-Math.PI/2,-.04,0);mesh.position.y=.222;mesh.receiveShadow=true;
    const paperShadow=canvas(256,192),pc=paperShadow.getContext('2d');
    pc.shadowColor='#000';pc.shadowBlur=6;pc.fillRect(10,10,236,172);
    const shade=new T.Mesh(new T.PlaneGeometry(9.47,7.26),new T.MeshBasicMaterial({map:new T.CanvasTexture(paperShadow),transparent:true,opacity:.63,depthWrite:false}));
    shade.rotation.order='YXZ';shade.rotation.set(-Math.PI/2,-.04,0);shade.position.set(.065,.014,-.045);shade.userData.paperShade=true;grp.add(shade);
    const restingPen=penP.clone(),counter=makeCounter(grp);grp.add(cover,bb,mesh,restingPen);sc.add(grp);NBS.push({cx,tex,mesh,grp,restingPen,counter})});
}
function drawNB(){
  NBS.forEach((b,j)=>{
    const nx=b.cx,p=G?G.players[j]:{name:'',S:{},B:{}};
    const hide=writing&&writing.player===j&&!writing.revealed?String(writing.key):'';
    const signature=JSON.stringify([p.name,p.S,p.B,G?.turn===j,G?.over,best,hide]);
    if(b.signature===signature)return;b.signature=signature;
    const nameInk=['#76133c','#153d83','#7b4100','#07564d'][j%4];
    nx.drawImage(BASE,0,0,1024,768);nx.textAlign='left';
    if(G){
      nx.fillStyle=nameInk;let f=48;nx.font=FN(f);
      const w=nx.measureText(p.name).width;if(w>550){f=Math.max(30,Math.floor(f*550/w));nx.font=FN(f)}
      nx.fillText(p.name,GX+9,51,550);
      if(j===G.turn&&!G.over){nx.font=FN(30);nx.fillStyle='#111111';nx.textAlign='right';nx.fillText('NA VEZ',GX+3*CW-7,49)}
    }
    nx.textAlign='center';
    for(const k of [...KEY.slice(0,9),'gen']){
      const spot=scoreSpot(k);let v=null,ink=1;
      if(k in p.S)v=p.S[k];
      if(v===null||(writing&&writing.player===j&&String(writing.key)===String(k)&&!writing.revealed))continue;
      nx.font='italic bold 86px Georgia,serif';nx.fillStyle='#102647';if(v===0)nx.fillText('*',spot.x,spot.y,spot.w-24);else inkScore(nx,v,spot);
      if(ink&&p.B[k]){nx.font=FN(22);nx.fillStyle='#8b1020';nx.fillText('DE BOCA',spot.x,spot.y+27)}
    }
    drawCounter(b.counter,p);
    b.tex.needsUpdate=true;frameDirty=true;
  });
}
base();buildBooks();
// Mão de escrita articulada, com o bico da caneta alinhado à folha.
const WRITER=new T.Group();
const skinWrite=new T.MeshStandardMaterial({color:0xd4a17f,roughness:.62}),nailWrite=new T.MeshStandardMaterial({color:0xebc1ad,roughness:.45});
function ovalHand(x,y,z,sx,sy,sz,mat=skinWrite){const m=new T.Mesh(new T.SphereGeometry(1,20,14),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;WRITER.add(m);return m}
function limb(a,b,r1,r2,mat=skinWrite){const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.clone().sub(va);const m=new T.Mesh(new T.CylinderGeometry(r2,r1,d.length(),16),mat);m.position.copy(va.clone().add(vb).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.castShadow=true;WRITER.add(m);return m}
// O bico da caneta é a origem local. O pulso fica acima e à direita.
const grip=[.28,.66,.28],back=[.78,1.65,.74];
limb([0,.05,0],grip,.035,.073,new T.MeshStandardMaterial({color:0x242420,metalness:.55,roughness:.3}));
limb(grip,back,.078,.078,new T.MeshPhysicalMaterial({color:0x244537,roughness:.25,clearcoat:.6,metalness:.15}));
ovalHand(.62,.72,.59,.37,.22,.46);
ovalHand(.86,.75,.9,.28,.24,.32);
limb([.85,.75,.92],[1.42,.74,1.42],.24,.29);
limb([1.4,.74,1.42],[2.8,.78,2.6],.31,.38,new T.MeshStandardMaterial({color:0x283d31,roughness:.85}));
for(const [a,b,c] of [
 [[.48,.73,.38],[.26,.78,.16],[.19,.58,.24]],
 [[.64,.67,.27],[.43,.56,.19],[.28,.49,.27]],
 [[.8,.62,.4],[.55,.49,.41],[.43,.47,.48]],
 [[.84,.59,.58],[.66,.45,.59],[.53,.44,.65]],
 [[.46,.80,.74],[.25,.65,.62],[.28,.62,.32]]
]){limb(a,b,.105,.085);limb(b,c,.085,.072);ovalHand(...c,.078,.075,.078);ovalHand(c[0],c[1]+.06,c[2],.05,.019,.065,nailWrite)}
WRITER.visible=false;sc.add(WRITER);
function clearWrite(){shadowDirty=frameDirty=true;if(writing){NBS[writing.player]?.restingPen&&(NBS[writing.player].restingPen.visible=true)}WRITER.visible=false;writing=null;queuedWriting=null;sc.add(WRITER)}
function startWrite(player,key){if(G?.players[player]?.B?.[key]){cheerAt=performance.now();cheerSeat=player;celebrate('De boca! · '+G.players[player].name,1200,true)}shadowDirty=frameDirty=true;
  const spot=scoreSpot(key),book=NBS[player];if(!spot||!book)return false;
  if(writing)clearWrite();
  book.grp.add(WRITER);book.restingPen.visible=false;WRITER.rotation.y=-.04;WRITER.visible=true;
  writing={player,key,spot,started:performance.now(),revealed:false};
  // Posição da ponta no plano do papel, inclusive na pequena rotação do caderno.
  writeFrame(0);sndWrite();drawNB();if(['fu','seg','qd','gen'].includes(String(key))&&G.players[player].S[key]>0)celebrateMark(key,G.players[player].S[key]);return true;
}
function writeFrame(time){
  if(!writing)return;const w=writing,t=Math.max(0,time),u=Math.min(1,Math.max(0,(t-.22)/.73)),lift=t<.22?(.22-t)*2:t>1.0?Math.min(.5,(t-1)*2):0;
  const x=(w.spot.x/1024-.5)*8.4-.34+u*.68+Math.sin(u*7*Math.PI)*.06;
  const z=(w.spot.y/768-.5)*6.3-.24+Math.sin(u*8*Math.PI)*.105;
  WRITER.position.set(x*Math.cos(-.04)+z*Math.sin(-.04),.23+lift,-x*Math.sin(-.04)+z*Math.cos(-.04));
  if(t>=.78&&!w.revealed){w.revealed=true;drawNB()}
  if(t>=1.25){clearWrite();drawNB();ui();if(G?.over)showEnd();flushDeferred()}
}
function newMark(oldState,newState){
  for(let i=0;i<newState.players.length;i++){const p=newState.players[i],old=oldState.players.find(q=>q.id===p.id);if(!old)continue;for(const k of Object.keys(p.S))if(!(k in old.S))return {player:i,key:k}}
  return null;
}
// dados creme com pontos pretos
const PIP={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[0,2],[2,2],[1,1]],6:[[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]]};
function faceTex(n,bump=false){
  const res=smallDevice&&quality===1?256:512,c=canvas(res,res),g=c.getContext('2d');g.scale(res/128,res/128);
  g.fillStyle=bump?'#e8e8e8':'#fffaf0';g.fillRect(0,0,128,128);
  if(!bump){const grad=g.createRadialGradient(45,35,3,64,64,96);grad.addColorStop(0,'rgba(255,255,255,.48)');grad.addColorStop(1,'rgba(153,125,86,.12)');g.fillStyle=grad;g.fillRect(0,0,128,128)}
  // Keep each pip inside the flat face, with a dark core and a narrow recessed rim.
  PIP[n].forEach(([x,y])=>{
    const px=33+x*31,py=33+y*31,r=12.25,q=g.createRadialGradient(px,py,0,px,py,r);
    if(bump){q.addColorStop(0,'#444');q.addColorStop(.64,'#555');q.addColorStop(1,'#e8e8e8')}
    else{q.addColorStop(0,'#06080a');q.addColorStop(.94,'#07090b');q.addColorStop(1,'#343433')}
    g.fillStyle=q;g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.fill()
  });
  return tex(c,1,1,!bump);
}
const DMAT=[3,4,1,6,2,5].map(n=>new T.MeshPhysicalMaterial({map:faceTex(n),bumpMap:faceTex(n,true),bumpScale:.012,roughness:.39,clearcoat:.22,clearcoatRoughness:.32,envMapIntensity:.48}));
function rbox(s,r){const g=new T.BoxGeometry(s,s,s,10,10,10),p=g.attributes.position,n=g.attributes.normal,h=s/2-r,v=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(Math.max(-h,Math.min(h,v.x)),Math.max(-h,Math.min(h,v.y)),Math.max(-h,Math.min(h,v.z)));
    const q=v.clone().sub(c).normalize();v.copy(c).addScaledVector(q,r);p.setXYZ(i,v.x,v.y,v.z);n.setXYZ(i,q.x,q.y,q.z)}return g}
const SZ=1.12,SX=[-.78,.78,0,-.78,.78],SZZ=[-1.55,-1.55,0,1.55,1.55],yaw=[.3,-.5,.8,-.2,.5];
const NRM={1:[0,1,0],6:[0,-1,0],3:[1,0,0],4:[-1,0,0],2:[0,0,1],5:[0,0,-1]};
function fq(v,y){const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(...NRM[v]),new T.Vector3(0,1,0));
  return new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),y).multiply(q)}
const DM=[],RING=[],DSH=[],DG=rbox(SZ,.19);
const shadowCanvas=canvas(64,64),sgc=shadowCanvas.getContext('2d'),shg=sgc.createRadialGradient(32,32,6,32,32,31);shg.addColorStop(0,'rgba(0,0,0,.8)');shg.addColorStop(1,'rgba(0,0,0,0)');sgc.fillStyle=shg;sgc.fillRect(0,0,64,64);const shTex=tex(shadowCanvas);
function updateShadows(){DM.forEach((m,i)=>{DSH[i].visible=!R_||G.held[i]||!RIG.visible||m.position.y<2;const surface=deskHeight(m.position.x,m.position.z),h=Math.max(0,m.position.y-SZ/2-surface),shadow=DSH[i];shadow.position.set(m.position.x,surface+.012,m.position.z);shadow.scale.setScalar(1+h*.33);shadow.material.opacity=.8/(1+h*1.3)})}
for(let i=0;i<5;i++){
  const m=new T.Mesh(DG,DMAT);m.castShadow=m.receiveShadow=true;sc.add(m);DM.push(m);const sh=new T.Mesh(new T.PlaneGeometry(2.48,2.48),new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,opacity:.48}));sh.rotation.x=-Math.PI/2;sc.add(sh);DSH.push(sh);
  const r=new T.Mesh(new T.RingGeometry(.8,.91,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffd23f}));
  r.position.set(SX[i],.03,SZZ[i]);r.visible=false;sc.add(r);RING.push(r);
}
const landed=Array(5).fill(null),savedSlots=Array(5).fill(null);
function resetLanding(){landed.fill(null);savedSlots.fill(null)}
function refreshSlots(){
 if(!G?.rolls){resetLanding();return}
 for(let i=0;i<5;i++)if(!G.held[i])savedSlots[i]=null;
 for(let i=0;i<5;i++)if(G.held[i]){
  if(savedSlots[i]&&landed.every((p,j)=>G.held[j]||!p||dieGap(p,savedSlots[i])>1.58))continue;
  savedSlots[i]=null;savedSlots[i]=diceTarget(i)
 }
}
function deskHeight(x,z){
 for(const book of NBS){
  const a=book.grp.rotation.y,dx=x-book.grp.position.x,dz=z-book.grp.position.z;
  if(Math.abs(dx*Math.cos(a-.04)-dz*Math.sin(a-.04))<4.26*book.grp.scale.x+.46&&Math.abs(dx*Math.sin(a-.04)+dz*Math.cos(a-.04))<3.17*book.grp.scale.z+.46)return .225;
 }
 return 0
}
function worldDie(x,z,a){const p=new T.Vector3(x,0,z).applyAxisAngle(UP,a);p.y=SZ/2+deskHeight(p.x,p.z);return p}
function dieGap(p,q){return Math.hypot(p.x-q.x,p.z-q.z)}
function cushionContact(b,margin=.90){
 const x=Math.sign(b.x)*Math.max(0,Math.abs(b.x)-STRAIGHT),z=Math.sign(b.z)*Math.max(0,Math.abs(b.z)-STRAIGHT);
 const r=TABLE_R-margin,d=Math.hypot(x,z);if(d<=r)return;
 const nx=x/d,nz=z/d;b.x-=(d-r)*nx;b.z-=(d-r)*nz;
 if(b.vx===undefined)return;
 const vn=b.vx*nx+b.vz*nz;
 if(vn>0){b.vx-=1.44*vn*nx;b.vz-=1.44*vn*nz;b.spin*=.86}
}
const cushionSegments=outline(10);
function tableColliders(box){
 box(0,-.25,0,TABLE_HALF,.25,TABLE_HALF);
 for(let i=1;i<cushionSegments.length;i++){
  const a=cushionSegments[i-1],b=cushionSegments[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
  box((a.x+b.x)/2+.12*dz/l,2.5,(a.z+b.z)/2-.12*dx/l,.16,2.6,l*.5+.025,Math.atan2(dx,dz),.42)
 }
}

function restDice(){
 const piles=pot3D.visible?activePiles(0):[];
 const a=RP.rotation.y,placed=G.held.map((h,i)=>h?diceTarget(i):null).filter(Boolean);
 
 for(const d of R_){
  const end=d.path[d.path.length-1],x=end[0],z=end[2];
  let p;
  for(let k=0;k<600;k++){
   const rad=.11*Math.sqrt(k),phi=2.39996*k;
   const pos={x:x+rad*Math.cos(phi),z:z+rad*Math.sin(phi)};cushionContact(pos,.98);
   p=worldDie(pos.x,pos.z,a);
   if(placed.every(q=>dieGap(p,q)>1.60)&&piles.every(stack=>dieGap(p,stack.p)>stack.r+.801))break
  }
  placed.push(p);d.target=p;landed[d.i]=p;
 }
}

function diceTarget(i){
  const kept=!!G?.held[i],a=G?ang(seatOf(G.turn)):0;
  const held=G?G.held.map((v,j)=>v?j:-1).filter(j=>j>=0):[];
  const free=G?G.held.map((v,j)=>!v?j:-1).filter(j=>j>=0):[0,1,2,3,4];
  if(!kept&&G?.rolls&&landed[i])return landed[i].clone();
  if(kept){
   if(savedSlots[i])return savedSlots[i].clone();
   for(const x of [-3.98,-5.67,3.98])for(const z of [-.87,.87,-2.61,2.61]){
    const p=worldDie(x,z,a);
    if(free.every(j=>!landed[j]||dieGap(landed[j],p)>1.56)&&savedSlots.every(q=>!q||dieGap(q,p)>1.33))return p;
   }
  }
  const rank=free.indexOf(i),n=free.length;
  const layouts={1:[[0,0]],2:[[-.78,0],[.78,0]],3:[[-.78,-.78],[.78,-.78],[0,.78]],4:[[-.78,-.78],[.78,-.78],[-.78,.78],[.78,.78]],5:SX.map((x,j)=>[x,SZZ[j]])};
  const [x,z]=kept?[-2.52,(held.indexOf(i)-(held.length-1)/2)*1.32]:layouts[n][rank];
  const dx=x,dz=z;
  return new T.Vector3(dx*Math.cos(a)+dz*Math.sin(a),SZ/2+(kept?.14:0),-dx*Math.sin(a)+dz*Math.cos(a));
}
function orientPot(){
  const a=G?ang(seatOf(V)):0,dist=smallDevice?3.44:6.05,z=smallDevice?.76:5.15;
  pot3D.position.x=dist*Math.cos(a)+z*Math.sin(a);pot3D.position.z=z*Math.cos(a)-dist*Math.sin(a);pot3D.rotation.y=a;
}
function place(i){const p=diceTarget(i);DM[i].position.copy(p);RING[i].position.set(p.x,p.y-SZ/2+.03,p.z);DM[i].quaternion.copy(fq(disp[i],G?.held[i]?ang(seatOf(G.turn)):yaw[i]))}
const topFace=(g,i)=>g?.top_d?.[i]||((g?.last_below&&g.raw_d?.[i])?g.raw_d[i]:g?.d?.[i])||i+1;
function syncDice(glide=false){
 const old=glide?DM.map(m=>m.position.clone()):null;slide=[];refreshSlots();shadowDirty=frameDirty=true;orientPot();for(let i=0;i<5;i++){if(!busy)disp[i]=topFace(G,i);place(i);RING[i].visible=!!(G&&G.held[i]);
 if(old&&old[i].distanceToSquared(DM[i].position)>.001&&!compatibleMode){slide.push({i,from:old[i],to:DM[i].position.clone(),at:performance.now()});DM[i].position.copy(old[i])}
 }}
// cumbuca de couro
const SK=new T.MeshPhysicalMaterial({color:0xd6a17c,roughness:.68,clearcoat:.08,envMapIntensity:.28}),SLM=new T.MeshStandardMaterial({color:PC[0],roughness:.8});
const GOLD=new T.MeshStandardMaterial({color:0xc69a52,metalness:.72,roughness:.26,envMapIntensity:.85});
const RP=new T.Group(),RIG=new T.Group();RP.add(RIG);sc.add(RP);
function leather(){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.scale(4,2);g.fillStyle='#66351f';g.fillRect(0,0,256,256);
  const patina=g.createLinearGradient(0,0,0,256);['#31180d','#844425','#532814','#8e542e','#391c10'].forEach((c,i)=>patina.addColorStop(i/4,c));g.fillStyle=patina;g.fillRect(0,0,256,256);
  for(let i=0;i<(smallDevice?9000:22000);i++){g.fillStyle='rgba('+(Math.random()<.5?'0,0,0,':'255,200,150,')+Math.random()*.25+')';g.fillRect(Math.random()*256,Math.random()*256,.65,1.15)}
  g.strokeStyle='#f1d28a';g.lineWidth=1.7;g.setLineDash([3,1.6]);[16,240].forEach(y=>{g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke()});
  g.setLineDash([]);g.strokeStyle='rgba(30,10,0,.35)';g.lineWidth=5;g.strokeRect(0,60,256,2);
  return tex(c)}
const prof=a=>new T.SplineCurve(a.map(([x,y])=>new T.Vector2(x,y-.75))).getPoints(28);
const cOut=new T.Mesh(new T.LatheGeometry(prof([[0,0],[.72,0],[.86,.025],[.906,.13],[.93,.59],[.954,1.12],[.96,1.5]]),40),new T.MeshPhysicalMaterial({map:leather(),roughness:.59,clearcoat:.13,envMapIntensity:.32,side:T.DoubleSide}));
const cIn=new T.Mesh(new T.LatheGeometry(prof([[0,.066],[.57,.066],[.796,.066],[.859,.126],[.868,.36],[.888,.99],[.897,1.5]]),40),new T.MeshStandardMaterial({color:0x682e1b,roughness:.91,side:T.DoubleSide}));
const stitching=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshStandardMaterial({color:0xb1844e,roughness:.79}),152);
const stitch=new T.Object3D();
for(let i=0;i<152;i++){
 const t=i*Math.PI/38,rad=i<76?.965:.928;
 stitch.position.set(rad*Math.sin(t),i<76?.608:-.434,rad*Math.cos(t));stitch.rotation.y=t;stitch.scale.set(.024,.007,.014);stitch.updateMatrix();stitching.setMatrixAt(i,stitch.matrix)
}
cOut.add(stitching);
cOut.material.bumpMap=cOut.material.map;cOut.material.bumpScale=.033;
for(const [y,r] of [[1.45,.954],[1.39,.954],[.25,.918]]){
const seam=new T.Mesh(new T.TorusGeometry(r,.015,8,72),new T.MeshStandardMaterial({color:0xbb8b52,roughness:.68}));seam.rotation.x=Math.PI/2;seam.position.y=y-.75;cOut.add(seam)}
cOut.castShadow=cIn.castShadow=true;cOut.scale.set(1.35,1.29,1.35);cIn.scale.copy(cOut.scale);cIn.receiveShadow=true;cOut.receiveShadow=true;RIG.add(cOut,cIn);
[[.93,.75,.067],[.922,-.49,.018],[.896,-.639,.029]].forEach(([r,y,t])=>{const b=new T.Mesh(new T.TorusGeometry(r,t,10,40).rotateX(Math.PI/2),GOLD);b.position.y=y*1.29;b.scale.set(1.35,1.35,1.35);RIG.add(b)});
const CUP_HANDS=[];
const skinShade=new T.MeshStandardMaterial({color:0xb57b57,roughness:.76});
const nailMat=new T.MeshStandardMaterial({color:0xe4a58d,roughness:.42});
const cuffMat=new T.MeshStandardMaterial({color:0xf5eee0,roughness:.92});
const cupBall=new T.SphereGeometry(1,12,9);
const gripProfile=cOut.geometry.parameters.points;
function wallAt(y){
  let radius=0;
  for(let j=1;j<gripProfile.length;j++){
    const a=gripProfile[j-1],b=gripProfile[j],h=y/cOut.scale.y;
    if(a.y<=h&&b.y>=h)radius=Math.max(radius,cOut.scale.x*(a.x+(b.x-a.x)*(h-a.y)/(b.y-a.y||1)));
  }
  for(const [h,r,t] of [[.75,.93,.067],[-.49,.922,.018],[-.639,.896,.029],[.70,.954,.012],[.64,.954,.012],[-.5,.918,.012]]){
    if(Math.abs(y-h*1.29)<t*1.4+.04)radius=Math.max(radius,(r+t)*1.35)
  }
  return radius;
}
// Four continuous meshes in object coordinates. Share their buffers across seats.
const grips={},itemSkin=SK.clone(),itemCloth=SLM.clone(),itemCuff=cuffMat.clone();
const propNails=nailMat.clone();
function fingertips(m,kind,mat){
 const cup=kind==='cup',glass=kind==='whisky',tips=[];
 if(cup||glass){
  for(let i=0;i<4;i++){
   const a=(cup?[1.12,1.21,1.12,.91]:[1.69,1.8,1.67,1.4])[i]-.13;
   const r=(cup?[.117,.118,.106,.093]:[.09,.091,.084,.074])[i];
   tips.push([Math.cos(a),0,-Math.sin(a),cup?.366-.232*i-.016:.819-.184*i-.016,r])
  }
  tips.push(cup?[.622,0,.783,.363,.129]:[.233,0,.972,.738,.11])
 }else tips.push([0,.79,-.61,0,.077]);
 const nails=new T.InstancedMesh(cupBall,mat,tips.length),o=new T.Object3D(),ray=new T.Raycaster();
 tips.forEach(([x,y,z,h,r],i)=>{
  const n=new T.Vector3(x,y,z).normalize(),origin=n.clone().multiplyScalar(2);
  origin.y+=h;if(!cup&&!glass)origin.x=.17;
  ray.set(origin,n.clone().negate());const hit=ray.intersectObject(m,false)[0];
  if(!hit){o.scale.setScalar(0)}else{
   o.position.copy(hit.point).addScaledVector(n,-r*.102);
   o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),n);
   o.scale.set(r*.175,r*.51,r*.62)
  }
  o.updateMatrix();nails.setMatrixAt(i,o.matrix)
 });
 m.add(nails)
}

function dressHands(index,skin,cloth,cuff){
 const who=styleFor(index),shade=+who[5],knit=salon.cuff||null;
 skin.color.copy(skinColor(skins[+who[6]]));skin.roughness=.76;skin.clearcoat=.008;skin.envMapIntensity=.17;
 (skin===SK?nailMat:propNails).color.copy(skin.color).lerp(skinColor(0xeeb19d),.34);
 for(const m of [cloth,cuff]){
  m.color.copy(skinColor(shirts[shade])).multiplyScalar((shade===4?2.47:1.57)*(m===cuff?.82:1));
  if(m.map!==knit){m.map=m.bumpMap=knit;m.bumpScale=.007;m.needsUpdate=true}
 }
}
function gripMesh(kind,material){
 const m=new T.Mesh(grips[kind],material);m.castShadow=m.receiveShadow=true;
 return m
}
async function loadGrips(){
 const src=await clubMesh('grips'),poses=['cup','whisky','cigar','cigarette'];
 if(src.groups.length!==4)throw Error('grips');
 src.groups.forEach(({start,count},j)=>{
  const ids=src.index.array.slice(start,start+count),a=Math.min(...ids),b=Math.max(...ids);
  const geo=new T.BufferGeometry(),p=new T.Float32BufferAttribute(src.attributes.position.array.slice(3*a,3*b+3),3);
  for(let n=0;n<p.count;n++){
   let x=p.getX(n),y=p.getY(n),z=p.getZ(n);
   const d=j<2?Math.hypot(x,z):Math.hypot(y,z),limit=[j===0?wallAt(y)+.009:0,.515+.056*y,.153,.070][j];
   if(d<limit&&d>0){if(j<2)x*=limit/d;else y*=limit/d;z*=limit/d}
   p.setXYZ(n,x,y,z)
  }
  geo.setAttribute('position',p);geo.setIndex(new T.BufferAttribute(ids.map(i=>i-a),1));geo.computeVertexNormals();
  grips[poses[j]]=geo
 });
 src.dispose();
 for(const h of CUP_HANDS){
  h.g.traverse(o=>{if(o.isMesh)o.geometry.dispose()});h.g.clear();h.fingers=[];
  const m=gripMesh('cup',SK);fingertips(m,'cup',nailMat);m.scale.x=h.s;h.g.add(m);h.sculpt=m;h.wrist=new T.Vector3(1.51*h.s,-.2,.78)
 }
}
function propHand(kind){
 const g=new T.Group(),m=gripMesh(kind,itemSkin);fingertips(m,kind,propNails);g.add(m);
 g.userData.wrist=kind==='whisky'?new T.Vector3(.82,.28,.86):new T.Vector3(.72,-.31,1.124);
 sc.add(g);return g
}
// First-person forearm. The grip follows the item, but the elbow stays on
// the player's side, past the bottom edge even as the view rotates or zooms.
const reachArm=(()=>{
 const root=new T.Group(),axis=new T.Vector3(),end=new T.Vector3(),wrist=new T.Vector3(),local=new T.Vector3();
 const up=new T.Vector3(0,1,0);

 function section(profile,mat){
  const geo=new T.LatheGeometry(profile.map(([t,r])=>new T.Vector2(r,t)),28);
  const m=new T.Mesh(geo,mat);m.receiveShadow=true;m.castShadow=true;root.add(m);
  return m
 }
 section([[-.05,.162],[.07,.184],[.19,.185],[.38,.201],[.54,.214],[.59,.213]],itemSkin);
 section([[.46,.197],[.47,.236],[.50,.252],[.535,.243],[.703,.254],[.72,.267],[.761,.259]],itemCuff);
 const cloth=section([[0,.239],[.024,.282],[.061,.287],[.091,.272],[.144,.36],[.201,.391],[.218,.378],[.303,.431],[.43,.459],[.58,.46],[.77,.476],[1,.49]],itemCloth);
 const seam=cloth.geometry.attributes.position;
 for(let i=0;i<seam.count;i++){
  const h=seam.getY(i),a=Math.atan2(seam.getX(i),seam.getZ(i)),r=1+.025*Math.sin(6*a+3*h)+.014*Math.sin(13*a-5*h);
  seam.setXYZ(i,seam.getX(i)*r,h+.012*Math.sin(a*2+h*6)*Math.sin(h*Math.PI),seam.getZ(i)*r)
 }
 cloth.geometry.computeVertexNormals();
 const rest=seam.clone(),bow=new T.Vector3(),inverse=new T.Quaternion();
 cloth.frustumCulled=false;
 const joint=new T.Mesh(cupBall,itemSkin);joint.scale.set(.193,.188,.193);root.add(joint);
 sc.add(root);root.visible=false;
 return {root,pose(hand){
  root.visible=hand.visible;
  wrist.copy(hand.userData.wrist).multiply(hand.scale).applyQuaternion(hand.quaternion).add(hand.position);
  local.copy(wrist).sub(cam.position).applyQuaternion(cam.quaternion.clone().invert());
  const depth=Math.max(2,-local.z),z=depth*.44,edge=z*Math.tan(cam.fov*Math.PI/360)/cam.zoom;
  end.set(1.72+depth*(.43+.207*ss(5,19,depth)),-edge*1.32-1.65,-z).applyQuaternion(cam.quaternion).add(cam.position);
  end.y=Math.max(1.58,end.y);
  axis.subVectors(end,wrist);const length=axis.length();axis.normalize();
  root.position.copy(wrist);root.quaternion.setFromUnitVectors(up,axis);
  cloth.position.y=.718;
  const span=Math.max(1,length-.718),bend=ss(3,14,span);
  bow.set(.86,.61,0).applyQuaternion(cam.quaternion).applyQuaternion(inverse.copy(root.quaternion).invert());
  // Keep the wrist and far end fixed. The sleeve rounds over the elbow.
  for(let i=0;i<seam.count;i++){
   const h=rest.getY(i),t=h<.303?h/.303:(1-h)/.697;
   const k=bend*t*(1.5-.5*t*t),width=1+bend*(.22*ss(.02,.21,h)+.16*ss(.32,.55,h));
   seam.setXYZ(i,rest.getX(i)*width+bow.x*k,h*span+bow.y*k,rest.getZ(i)*width+bow.z*k)
  }
  seam.needsUpdate=true;cloth.geometry.computeVertexNormals();
 }}
})();
function reachItem(hand,item,reach,lift,glass){
 const start=new T.Vector3(12.6,-8.7,-12).applyQuaternion(cam.quaternion).add(cam.position);
 hand.position.lerpVectors(start,item.position,reach);
 const arc=Math.sin(Math.PI*reach);
 hand.position.y+=arc*(glass?1.28:1.95);
 hand.position.addScaledVector(new T.Vector3(1,0,0).applyQuaternion(cam.quaternion),arc*(glass?.73:1.25));
 hand.quaternion.copy(item.quaternion);
 if(!glass)hand.rotateX(-(1.46+.06*arc)*(1-lift));
 hand.rotateZ(-.29*(1-reach));
 reachArm.pose(hand)
}

function hand(s){
  const g=new T.Group(),mirror=x=>s*x;
  function blob(x,y,z,rx,ry,rz,mat=SK,parent=g){const m=new T.Mesh(cupBall,mat);m.position.set(mirror(x),y,z);m.scale.set(rx,ry,rz);m.castShadow=true;parent.add(m);return m}
  function link(a,b,r1,r2,mat=SK,parent=g){const va=new T.Vector3(mirror(a[0]),a[1],a[2]),vb=new T.Vector3(mirror(b[0]),b[1],b[2]),delta=vb.clone().sub(va);
    const mesh=new T.Mesh(new T.CylinderGeometry(r2,r1,delta.length(),16),mat);mesh.position.copy(va.clone().add(vb).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());mesh.castShadow=true;parent.add(mesh);return mesh}
  // Follow the actual lathed wall, including the raised trim.
  const palm=blob(1.34,.025,.16,.255,.495,.49);palm.rotation.z=-s*.21;
  blob(1.30,-.135,.435,.255,.316,.30);
  const fingers=[];
  for(let i=0;i<4;i++){
    const y=.385-i*.222,len=[1.03,1.12,1.04,.87][i],rad=[.111,.114,.105,.092][i];
    const f=new T.Group();g.add(f);fingers.push({g:f,i});
    const pts=[];
    for(let k=0;k<=6;k++){
      const a=(k/6)*len-.055,h=y-.066*Math.sin(k*.41)+.026*k/6;
      const r=wallAt(h)+rad+.036+.032*Math.cos(k*2.1);
      pts.push([r*Math.cos(a),h,-r*Math.sin(a)]);
    }
    const curve=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(mirror(v[0]),v[1],v[2])));
    const skin=new T.Mesh(new T.TubeGeometry(curve,18,rad,12,false),SK);skin.castShadow=true;f.add(skin);
    blob(...pts[0],rad*1.14,rad,rad,SK,f);blob(...pts[6],rad,rad,rad,SK,f);
    const tip=pts[6],a=len-.055;
    const nail=blob(tip[0]+.091*Math.cos(a),tip[1]+.018,tip[2]-.091*Math.sin(a),.016,.062,.08,nailMat,f);
    nail.rotation.y=s*a;
  }
  const thumb=new T.Group();g.add(thumb);
  link([1.34,.065,.46],[1.20,.34,.79],.195,.155,SK,thumb);
  blob(1.2,.34,.79,.155,.156,.159,SK,thumb);
  link([1.2,.34,.79],[.925,.43,1.075],.155,.122,SK,thumb);
  blob(.925,.43,1.075,.124,.125,.125,SK,thumb);
  const tn=blob(.947,.531,1.106,.09,.022,.093,nailMat,thumb);tn.rotation.y=-s*.74;
  const wrist=[1.33,-.21,.54];
  blob(...wrist,.264,.25,.27);
  // Fit once in cup space. Clone shared primitives before deforming them.
  g.traverse(m=>{if(!m.isMesh)return;m.updateMatrix();const geo=m.geometry.clone().applyMatrix4(m.matrix),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),limit=wallAt(p.getY(i))+.032;
      if(r<limit)p.setXYZ(i,x*limit/r,p.getY(i),z*limit/r)
    }
    geo.computeVertexNormals();m.geometry=geo;m.position.set(0,0,0);m.quaternion.identity();m.scale.setScalar(1);m.receiveShadow=true;
  });
  // Combine only rigid parts, keeping each finger and thumb independently articulated.
  for(const parent of [g,thumb,...fingers.map(f=>f.g)]){
    const parts=parent.children.filter(o=>o.isMesh&&o.material===SK);
    if(parts.length<2)continue;
    const merged=new T.BufferGeometry(),attrs={position:[],normal:[],uv:[]},idx=[];
    for(const m of parts){
      m.updateMatrix();const geo=m.geometry.clone().applyMatrix4(m.matrix),offset=attrs.position.length/3;
      for(const key in attrs)attrs[key].push(...geo.attributes[key].array);
      for(const i of geo.index.array)idx.push(i+offset);
      parent.remove(m);geo.dispose();
    }
    for(const key in attrs)merged.setAttribute(key,new T.Float32BufferAttribute(attrs[key],key==='uv'?2:3));
    merged.setIndex(idx);const part=new T.Mesh(merged,SK);part.castShadow=true;parent.add(part)
  }
  const arm=[SK,cuffMat,SLM,SLM].map((mat,i)=>{
    const tube=new T.Mesh(new T.CylinderGeometry([.39,.46,.61,.69][i],[.36,.42,.47,.61][i],1,24),mat);tube.castShadow=true;tube.visible=false;RP.add(tube);return tube
  });
  const elbow=new T.Mesh(cupBall,SLM);elbow.scale.setScalar(.61);elbow.visible=false;RP.add(elbow);
  RIG.add(g);CUP_HANDS.push({g,fingers,thumb,s,arm,elbow});
}
for(const m of [SK,skinShade,nailMat,propWhite,propFilter,propGold,propCeramic,cOut.material,cIn.material,cigarMat])m.color.convertSRGBToLinear().multiplyScalar(.42);SK.bumpMap=null;SK.roughness=.57;RIG.scale.setScalar(1.52);hand(-1);hand(1);RIG.visible=false;
function gripMotion(t){
  const shake=ss(.58,.85,t)*(1-ss(1.7,2.1,t))+.86*ss(2.28,2.5,t)*(1-ss(2.54,2.84,t));
  for(const h of CUP_HANDS){
    const w=(h.wrist?h.wrist.clone():new T.Vector3(h.s*1.33,-.21,.54)).applyMatrix4(RIG.matrix);
    const reach=G&&G.turn!==V?new T.Vector3(h.s*2.43,2.44,13.0-.49*ss(.12,.71,t)*(1-ss(3.03,3.45,t))-.45*ss(1.9,IMPACT,t)*(1-ss(2.6,3.02,t))):new T.Vector3(h.s*6.8,1.25,17.5);
    const press=ss(2.09,IMPACT,t)*(1-ss(2.64,3.02,t));
    const elbow=w.clone().lerp(reach,.58);
    elbow.x+=h.s*(.81+.51*press+.18*shake);
    elbow.y=Math.max(1.58,elbow.y-.68+.13*Math.sin(18*t+h.s*.16)*shake);
    h.elbow.visible=RIG.visible;h.elbow.position.copy(elbow);
    const axis=elbow.clone().sub(w).normalize(),base=w.clone().addScaledVector(axis,.74),end=w.clone().addScaledVector(axis,1.06);
    const chain=[w,base,end,elbow,reach];
    h.arm.forEach((m,i)=>{m.visible=RIG.visible;if(!m.visible)return;const diff=chain[i+1].clone().sub(chain[i]);m.position.lerpVectors(chain[i],chain[i+1],.5);m.scale.y=diff.length()+(i===0?.32:.085);m.quaternion.setFromUnitVectors(UP,diff.normalize())});
    if(h.sculpt){
      const squeeze=1-.006*shake*(.72+.28*Math.cos(19*t));
      h.sculpt.scale.set(h.s*squeeze,1,squeeze)
    }
    for(const f of h.fingers){f.g.rotation.y=h.s*shake*Math.sin(t*26+f.i*.6)*.003;f.g.position.x=0}
    h.thumb.rotation.y=h.s*shake*Math.sin(t*23)*.006;
  }
}
// ---------- animação: coleta, sacudida, lançamento e quiques ----------
const ss=(a,b,t)=>{t=Math.min(1,Math.max(0,(t-a)/(b-a)));return t*t*(3-2*t)};
const HOLD=new T.Vector3(0,2.84,1.46),HOLD2=new T.Vector3(0,3.88,1.92),HOME=new T.Vector3(0,1.8,16),IMPACT=2.52,OPEN=2.85,TT=4.72;
let throwCharge=.5,hitPlayed=false;
// The lip is a raised torus. Its lower edge touches the felt when inverted.
const lipHeight=(.75*1.29+.067)*RIG.scale.y;
function releaseLayout(n){
 const a=.598;
 if(n===1)return [[0,0]];
 if(n===2)return [[-a,0],[a,0]];
 if(n===3)return [[-a,-.45],[a,-.45],[0,.76]];
 return [[-a,-a],[a,-a],[-a,a],[a,a],[0,0]].slice(0,n)
}
function throwImpulse(i,n,x,z,p,r){
 const full=p>=1,angle=Math.atan2(z,x)+(r()-.5)*.47;
 const dir=(x||z)?angle:r()*Math.PI*2;
 const speed=(full?8.9+r()*3.5:(n===5?3.53+1.21*p:1.54+2.83*p)+r()*.44)*(i===4&&!full?.13:1);
 const spin=(full?16:3.2+p*7.6)*(.82+r()*.36)*(i===4&&!full?.36:1);
 return {vx:Math.cos(dir)*speed,vy:i===4?1.38:full?2.9+r()*1.4:(n===5?2.26:1.09)+p*.71,vz:Math.sin(dir)*speed,spin}
}
const UP=new T.Vector3(0,1,0);let cupPhase=0;
function dieSupport(q){const {x,y,z,w}=q;return (SZ/2-.19)*(Math.abs(2*(x*y+z*w))+Math.abs(1-2*(x*x+z*z))+Math.abs(2*(y*z-x*w)))+.19}
// Fixed-step visual simulation. Never chooses/scores the dice value.
let throwWorker=null,physicsJob=null,jobSerial=0;
if(!compatibleMode&&!graphicsUnavailable&&typeof Worker!=='undefined'){
 try{
  throwWorker=new Worker('./bozo-physics.js?v=club36',{type:'module'});
  throwWorker.onmessage=({data})=>{
   const job=physicsJob;if(!job||data.id!==job.id||R_!==job.dice)return;
   if(data.error){finishPhysics(job,null);return}
   finishPhysics(job,data);
  };
  throwWorker.onerror=()=>{throwWorker?.terminate();throwWorker=null;if(physicsJob&&R_===physicsJob.dice)finishPhysics(physicsJob,null)};
 }catch(e){throwWorker=null}
}
function initialCupSlots(count){
 if(count===1)return [[0,-.45,0]];
 if(count===2)return [[-.405,-.45,0],[.405,-.45,0]];
 if(count===3)return [[-.405,-.45,-.405],[.405,-.45,-.405],[0,-.45,.405]];
 const low=[[-.405,-.45,-.405],[.405,-.45,-.405],[0,-.45,.405]];
 return count===4?[[0,.36,0],...low]:[[-.405,.36,0],[.405,.36,0],...low];
}
function preparePhysics(bodies,seed){
 const az=RP.rotation.y,turn=new T.Quaternion().setFromAxisAngle(UP,az),slots=initialCupSlots(bodies.length),boxes=[],piles=[];
 const box=(x,y,z,w,h,d,angle=0,elastic=.28)=>boxes.push({x,y,z,w,h,d,angle,elastic});
 tableColliders(box);
 for(const b of NBS){const p=b.grp.position.clone().applyAxisAngle(UP,-az);box(p.x,.11,p.z,4.26*b.grp.scale.x,.11,3.17*b.grp.scale.z,b.grp.rotation.y-.04-az,.21)}
 if(pot3D.visible)for(const {p,h,r} of activePiles(az))piles.push({x:p.x,z:p.z,h,r});
 G.held.forEach((held,i)=>{if(held){const p=diceTarget(i).applyAxisAngle(UP,-az);box(p.x,p.y,p.z,.56,.56,.56)}});
 const id=++jobSerial,dice=R_;
 dice.forEach((d,i)=>{d.slot=new T.Vector3(...slots[i]);d.pose=new T.Quaternion()});
 const job={id,dice,bodies,turn,since:performance.now()};physicsJob=job;
 if(!throwWorker){finishPhysics(job,null);return}
 try{throwWorker.postMessage({id,seed,slots,boxes,piles,bodies:bodies.map((b,i)=>{
  const {x,y,z,vx,vy,vz,delay}=b,d=dice[i],q=turn.clone().invert().multiply(d.sq),ax=d.ax.clone().multiplyScalar(b.spin);
  return {x,y,z,vx,vy,vz,delay,q:{x:q.x,y:q.y,z:q.z,w:q.w},ax:{x:ax.x,y:ax.y,z:ax.z}}
 })})}catch(e){finishPhysics(job,null)}
}
function finishPhysics(job,data){
 if(physicsJob!==job||R_!==job.dice)return;
 physicsJob=null;
 const sim=data||simulateDiceBodies(job.bodies);
 R_.forEach((d,i)=>{
  d.path=sim.tracks[i];
  if(data){d.shake=sim.shake[i];for(const f of d.path)if(f[4])f[4]=job.turn.clone().multiply(new T.Quaternion().fromArray(f[4]));}
  alignRoll(d)
 });
 restDice();
 const audio=ac();if(audio)sim.impacts.slice(0,12).forEach(h=>{const time=Math.max(audio.currentTime+.01,audio.currentTime+OPEN+h.time-(performance.now()-start)/1000);tick(time,1050+1250*h.energy+Math.random()*220,3,.14*h.energy,.032+.023*h.energy);thump(time,170,.08*h.energy)});
 frameDirty=true;
}
// Relabel a symmetric cube while it is inside the cup. The requested face is
// the one physically facing up at rest, without a second spin on the cloth.
function alignRoll(d){
 const end=d.path[d.path.length-1][4];if(!end)return;
 let top=null,dot=-2;
 for(const normal of Object.values(NRM)){
  const v=new T.Vector3(...normal),y=v.clone().applyQuaternion(end).y;
  if(y>dot){dot=y;top=v}
 }
 const face=topFace(G,d.i);
 d.symmetry=new T.Quaternion().setFromUnitVectors(new T.Vector3(...NRM[face]),top);
 for(const frame of d.path)if(frame[4])frame[4].multiply(d.symmetry);
 const relative=end.clone().multiply(fq(face,0).invert());
 d.yw=2*Math.atan2(relative.y,relative.w)
}
function simulateDiceBodies(bodies, duration=1.46){
 const dt=1/120,frames=Math.ceil(duration/dt),radius=.69,grav=20;
 const tracks=bodies.map(()=>[]), impacts=[];
 for(let k=0;k<=frames;k++){
  for(const b of bodies){
   if(k*dt<b.delay)continue;
   if(!b.active){b.active=true;continue}
   b.vy-=grav*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
   const ground=b.support?b.support(b.angle):.66;
   if(b.y<ground){b.y=ground;if(b.vy<-.9){if(b.vy<-2)impacts.push({time:k*dt,energy:Math.min(1,-b.vy/10)});b.vy*=-.42}else b.vy=0;b.vx*=.956;b.vz*=.956;b.spin*=.965}
   cushionContact(b);
   b.angle+=b.spin*dt;b.spin*=.996;
  }
  for(let iter=0;iter<3;iter++)for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
   const a=bodies[i],b=bodies[j];if(!a.active||!b.active)continue;
   let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz);
   if(d>=radius*2)continue;if(d<1e-5){dx=.001;dy=dz=0;d=.001}
   const nx=dx/d,ny=dy/d,nz=dz/d,sep=(2*radius-d)*.51;
   a.x-=nx*sep;a.y=Math.max(a.support?a.support(a.angle):.66,a.y-ny*sep);a.z-=nz*sep;b.x+=nx*sep;b.y=Math.max(b.support?b.support(b.angle):.66,b.y+ny*sep);b.z+=nz*sep;
   const approach=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny+(b.vz-a.vz)*nz;
   if(approach<0){const imp=-approach*.72;a.vx-=imp*nx;a.vy-=imp*ny;a.vz-=imp*nz;b.vx+=imp*nx;b.vy+=imp*ny;b.vz+=imp*nz;a.spin+=imp*.5;b.spin-=imp*.5}
  }
  bodies.forEach((b,i)=>{cushionContact(b);tracks[i].push([b.x,b.y,b.z,b.angle])});
 }
 return {tracks,impacts,dt,duration};
}

function cupPose(t){const p=new T.Vector3();let tilt=0,rock=0,twist=0;
  if(t<.58){p.lerpVectors(HOME,HOLD,ss(0,.455,t));tilt=.18*Math.sin(ss(0,.455,t)*Math.PI)}
  else if(t<1.9){p.copy(HOLD);const a=ss(.58,.82,t)*(1-ss(1.7,1.9,t)),phase=(t-.58)*20+Math.sin(cupPhase)*1.35*(t-.58)+2.2*Math.sin(t*5+cupPhase);p.x+=a*(.53*Math.sin(phase)+.14*Math.sin(phase*2.1));p.y+=a*(.25*Math.cos(phase*1.45)+.10*Math.sin(phase*2.4));p.z+=a*.38*Math.cos(phase*.88);rock=.25*a*Math.sin(phase+.8);twist=.28*a*Math.sin(phase*.72);tilt=.29*a*Math.cos(phase*1.12)}
  else if(t<2.07){p.lerpVectors(HOLD,HOLD2,ss(1.9,2.07,t));tilt=.24*ss(1.9,2.07,t)}
  else {
    const flip=ss(2.07,2.43,t),drive=Math.min(1,Math.max(0,(t-2.28)/.24));
    const dt=Math.max(0,t-IMPACT),lift=ss(2.66,2.99,t),away=ss(3.03,3.66,t);
    // Accelerate into contact, compress the grip and rebound without crossing the felt.
    const kick=(.07+.105*throwCharge)*Math.sin(Math.PI*ss(0,.127,dt));
    p.set(.16*Math.sin(flip*Math.PI)*Math.sin(cupPhase),3.88+(lipHeight-3.88)*drive*drive+.29*Math.sin(flip*Math.PI)+kick+3.97*lift,1.92*(1-flip)+.55*lift);
    tilt=.24-(Math.PI+.24)*flip+Math.PI*ss(3.06,3.58,t);
    rock=.106*Math.sin(Math.PI*flip)*Math.cos(cupPhase);
    twist=.15*Math.sin(flip*Math.PI);
    p.lerp(HOME,away);
  }
  RIG.position.copy(p);RIG.rotation.set(tilt,twist,rock);RIG.visible=p.z<(G&&G.turn!==V?10.8:14);RIG.updateMatrix();gripMotion(t);RP.updateMatrix();RP.matrixWorld.copy(RP.matrix);RIG.matrixWorld.multiplyMatrices(RP.matrixWorld,RIG.matrix);
}
// Positions and orientations from the rigid body simulation in cup space.
function cupSlot(r,t){
 const slot=r.slot.clone(),q=new T.Quaternion();
 if(r.shake&&t>=.74){
  const f=Math.min(r.shake.length-1,(t-.74)*120),k=Math.floor(f),a=r.shake[k],b=r.shake[Math.min(k+1,r.shake.length-1)],u=f-k;
  slot.set(a[0],a[1],a[2]).lerp(new T.Vector3(b[0],b[1],b[2]),u);
  q.fromArray(a,3).slerp(new T.Quaternion().fromArray(b,3),u)
 }
 // Turn gradually toward the exit orientation before passing the lip.
 const orient=ss(2.04,2.36,t),exit=ss(2.17,IMPACT,t);
 q.slerp(r.pose,orient);slot.lerp(r.mouth,exit);
 return {slot,q}
}
// While collecting, separate oriented cubes along the least penetrating face.
// No forces are applied to the reserved dice or the authoritative result.
const localAxes=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)];
function separatePickup(){
 const slots=R_.map(d=>{const m=DM[d.i];return {p:m.position,axes:localAxes.map(a=>a.clone().applyQuaternion(m.quaternion))}});
 const span=(h,n)=>.17+.44*(Math.abs(h.axes[0].dot(n))+Math.abs(h.axes[1].dot(n))+Math.abs(h.axes[2].dot(n)));
 const delta=new T.Vector3();
 for(let it=0;it<7;it++){
  let changed=false;
  for(let i=1;i<slots.length;i++)for(let j=0;j<i;j++){
   const a=slots[i],b=slots[j];delta.subVectors(a.p,b.p);
   if(delta.lengthSq()>3.62)continue;
   let depth=Infinity,best;
   for(let k=0;k<6;k++){
    const n=k<3?a.axes[k]:b.axes[k-3],overlap=span(a,n)+span(b,n)-Math.abs(delta.dot(n));
    if(overlap<depth){depth=overlap;best=n}if(depth<=0)break
   }
   if(depth>0){const step=(depth+.002)*(delta.dot(best)<0?-.505:.505);a.p.addScaledVector(best,step);b.p.addScaledVector(best,-step);changed=true}
  }
  if(!changed)break
 }
}
function anim(t){
  // Independent visual paths use new entropy; the final faces still follow the authoritative roll.
  cupPose(t);
  if(t>=IMPACT&&!hitPlayed){
   hitPlayed=true;const a=ac();if(a){thump(a.currentTime,119,.15+.18*throwCharge);tick(a.currentTime,610,1.2,.09+.1*throwCharge,.055)}
   $('hint').textContent='Conferindo os dados…'
  }
  R_.forEach(r=>{
    const m=DM[r.i],target=r.target;
    const release=r.when;
    if(t>=IMPACT&&t<release){
      m.position.copy(r.release);m.quaternion.copy(r.sq);if(r.symmetry)m.quaternion.multiply(r.symmetry)
    }else if(t<release){
      const {slot:lane,q:inside}=cupSlot(r,t);
      const q=new T.Quaternion().setFromAxisAngle(UP,RP.rotation.y).multiply(RIG.quaternion);
      q.multiply(inside);if(r.symmetry)q.multiply(r.symmetry);
      
      if(t<.8){
        const high=r.slot.y>0,wait=high?.142:0;
        const u=ss(.04,.47,t),down=ss(.442+wait,.65+wait,t);
        const entry=lane.clone();entry.y+=(1-down)*(1.5+(high?.92:0)-lane.y);
        m.position.lerpVectors(r.origin,entry.applyMatrix4(RIG.matrixWorld),u);
        m.position.y+=Math.sin(u*Math.PI)*1.53;
        m.quaternion.copy(r.pickup).slerp(q,u)
      }else{
        m.position.copy(lane.applyMatrix4(RIG.matrixWorld));m.quaternion.copy(q)
      }
    }else{
      const p=Math.min(r.path.length-1,Math.max(Math.round((release-OPEN)*120),(t-OPEN)*120)),k=Math.floor(p),f=p-k,a=r.path[k],b=r.path[Math.min(k+1,r.path.length-1)];
      const local=new T.Vector3(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f);
      local.applyAxisAngle(UP,RP.rotation.y);
      const settle=ss(r.symmetry?4.37:3.62+r.order*.032,TT-.06,t);m.position.lerpVectors(local,target,ss(4.12,TT-.075,t));
      const spin=a[4]?a[4].clone().slerp(b[4],f):new T.Quaternion().setFromAxisAngle(r.ax,a[3]+(b[3]-a[3])*f).multiply(r.sq);
      m.quaternion.copy(spin).slerp(fq(topFace(G,r.i),r.yw),settle);m.position.y=Math.max(m.position.y,dieSupport(m.quaternion)+deskHeight(m.position.x,m.position.z));

    }
  });
  if(t>.04&&t<.456&&R_.length>1)separatePickup();
}
function play(power=.5){
  if(G.mode==='online'&&mine()&&pendingThrow?.seq===G.seq-1&&pendingThrow.turn===G.turn)power=pendingThrow.power;
  pendingThrow=null;slide=[];throwCharge=power;hitPlayed=false;
  if(compatibleMode)$('compatDice').style.setProperty('--shake-time',(.36-.24*power)+'s');
  if(compatibleMode){busy=true;start=performance.now();pm=null;R_=G.rl.map(i=>({i,yw:yaw[i]}));sndRoll(G.rl.length);ui();return}
  const seed=freshVisualSeed(),r=prng(seed);cupPhase=r()*Math.PI*2;dressHands(G.turn,SK,SLM,cuffMat);RP.rotation.y=ang(seatOf(G.turn));busy=true;start=performance.now();pm=null;orientPot();sndRoll(G.rl.length);
  // Capture initial positions and release points up front: skipped animation frames cannot change the path.
  R_=G.rl.map((i,order)=>{
    const off=new T.Vector3((r()-.5)*.68,0,(r()-.5)*.68),ax=new T.Vector3(r()-.5,r()-.5,r()-.5).normalize();
    
    return {i,order,off,ax,ang:Math.PI*(4+r()*4),yw:r()*6.28,sq:DM[i].quaternion.clone(),origin:DM[i].position.clone(),target:diceTarget(i),curve:(r()-.5)*1.2,curveZ:(r()-.5)*1.2,heightScale:.82+r()*.36,phase:r()*Math.PI*2};
  });
  // Pack a lower tier and a single upper die. The cup lifts vertically
  // before the table simulation starts, keeping the rim clear of the cast.
  const layout=releaseLayout(R_.length);cupPose(IMPACT);
  const bodies=R_.map((d,i)=>{
    const [x,z]=layout[i],height=i===4?1.73:.572,delay=0;
    d.when=OPEN;d.mouth=new T.Vector3(x,lipHeight-height,-z).divideScalar(RIG.scale.y);
    d.pickup=d.sq;d.pose=new T.Quaternion();
    d.sq=new T.Quaternion().setFromAxisAngle(UP,RP.rotation.y).multiply(RIG.quaternion);
    d.release=d.mouth.clone().applyMatrix4(RIG.matrixWorld);
    const local=d.release.clone().applyAxisAngle(UP,-RP.rotation.y);
    const {vx,vy,vz,spin}=throwImpulse(i,R_.length,x,z,power,r);d.spin=spin;
    d.velocity=new T.Vector3(vx,vy,vz).applyAxisAngle(UP,RP.rotation.y);
    return {x:local.x,y:local.y,z:local.z,vx,vy,vz,angle:0,spin,delay,active:false,kept:G.held.some(Boolean),support:a=>dieSupport(new T.Quaternion().setFromAxisAngle(d.ax,a).multiply(d.sq))};
  });
  preparePhysics(bodies,seed);
  cupPose(0);ui();
}
function done(){R_.forEach(r=>{disp[r.i]=topFace(G,r.i);yaw[r.i]=r.yw});R_=null;busy=false;RIG.visible=false;CUP_HANDS.forEach(h=>{h.elbow.visible=false;h.arm.forEach(m=>m.visible=false)});syncDice();drawNB();pm=mine()&&!G.over?(G.rolls===3?'c':combo()?'n':null):null;if(queuedWriting){const w=queuedWriting;queuedWriting=null;startWrite(w.player,w.key)}ui();if(G.over&&!writing)showEnd();flushDeferred()}
// ---------- som (sintetizado, sem arquivos) ----------
let AC=null,SND=true,NZ=null;
function ac(){if(!SND)return null;if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate,b=AC.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;NZ=b}catch(e){return null}}if(AC.state==='suspended')AC.resume();return AC}
function tick(t,f,q,g,d){const a=ac();if(!a)return;const s=a.createBufferSource(),fl=a.createBiquadFilter(),ga=a.createGain();s.buffer=NZ;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;
  ga.gain.setValueAtTime(g,t);ga.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(ga);ga.connect(a.destination);s.start(t,Math.random()*.8);s.stop(t+d+.02)}
function thump(t,f,g){const a=ac();if(!a)return;const o=a.createOscillator(),ga=a.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.5,t+.12);
  ga.gain.setValueAtTime(g,t);ga.gain.exponentialRampToValueAtTime(.0001,t+.14);o.connect(ga);ga.connect(a.destination);o.start(t);o.stop(t+.16)}
function sndTick(){const a=ac();if(a)tick(a.currentTime,1600,3,.25,.05)}
function sndRoll(n){const a=ac();if(!a)return;const t=a.currentTime,k=Math.min(1,n/3+.3);
  for(let i=0;i<6;i++){
   const beat=t+.63+i*.216+Math.random()*.028;
   thump(beat,172+Math.random()*40,.047*k);
   for(let j=0;j<n+1;j++){const at=beat+Math.random()*.098;tick(at,900+Math.random()*1600,3,.105*k,.039);tick(at+.004,3900+Math.random()*1600,5,.045*k,.019)}
  }
  tick(t+2.28,1250,1.4,.065,.091)
}
function sndWrite(){const a=ac();if(!a)return;const t=a.currentTime+.065;
 for(const [offset,duration,f] of [[0,.13,1700],[.155,.088,2500],[.278,.17,1850]]){
 tick(t+offset,950,2,.036,.022);
 for(let i=0;i<duration;i+=.012)tick(t+offset+i,f+620*Math.sin(i*33)+Math.random()*260,1.3,.026+.026*Math.sin(Math.PI*i/duration),.036)
 }}
addEventListener('pointerdown',()=>ac());
// ---------- adversário: avalia apenas os dados já revelados ----------
// Cada código representa as quantidades de faces 1..6 em base 6.
const BOT_POW=[1,6,36,216,1296,7776];
const BOT_CATS=[1,2,3,4,5,6,'fu','seg','qd','gen'];
const BOT_COST={1:1.8,2:3.6,3:5.4,4:7.2,5:9,6:10.8,fu:6,seg:11,qd:14,gen:17};
let botTimer=null,botDist=null;
function botTurn(){return !!(G&&G.mode==='bot'&&G.players[G.turn]?.cpu&&!G.over)}
function clearBot(){if(botTimer!==null)clearTimeout(botTimer);botTimer=null}
function botCode(dice){return dice.reduce((c,v)=>c+BOT_POW[v-1],0)}
function botCounts(code){return BOT_POW.map(x=>Math.floor(code/x)%6)}
function rollDistributions(){
  if(botDist)return botDist;
  const sets=[new Map([[0,1]])];
  for(let n=1;n<=5;n++){const m=new Map();for(const [code,p] of sets[n-1])for(const x of BOT_POW)m.set(code+x,(m.get(code+x)||0)+p/6);sets.push(m)}
  return botDist=sets.map(m=>[...m]);
}
function botPoints(k,c,first){
  if(typeof k==='number')return c[k-1]*k;
  const shape=c.filter(x=>x).sort((a,b)=>b-a).join('');
  if(k==='fu'&&shape==='32')return first?15:10;
  if(k==='qd'&&shape==='41')return first?35:30;
  if(k==='gen'&&shape==='5')return first?80:40;
  if(k==='seg'&&(c.join('')==='111110'||c.join('')==='011111'))return first?25:20;
  return 0;
}
function botDecision(dice,rolls,scoreSheet,level="expert",full=rolls===1){
  const available=BOT_CATS.filter(k=>!(k in scoreSheet)),dist=rollDistributions(),memo=new Map(),stopCache=new Map();
  function bestScore(code,first){const key=code*2+Number(first);if(stopCache.has(key))return stopCache.get(key);
    const counts=botCounts(code);let best={value:-Infinity,key:null,pts:0};
    for(const k of available){const pts=botPoints(k,counts,first),cost=available.length===1?0:BOT_COST[k]*(.5+.5*(available.length-1)/9);
      const value=pts-cost;if(value>best.value)best={value,key:k,pts}}
    stopCache.set(key,best);return best;
  }
  function decide(code,remaining,first){
    const mk=code*8+remaining*2+Number(first);if(memo.has(mk))return memo.get(mk);
    const stop=bestScore(code,first);let best={...stop,keep:null};
    if(remaining>0){
      const counts=botCounts(code);
      function subsets(face,kept,n){
        if(face===6){if(n===5)return;let ev=0;for(const [result,p] of dist[5-n])ev+=p*decide(kept+result,remaining-1,n===0).value;
          if(ev>best.value+.12)best={value:ev,key:null,keep:kept};return}
        for(let m=0;m<=counts[face];m++)subsets(face+1,kept+m*BOT_POW[face],n+m);
      }
      subsets(0,0,0);
    }
    memo.set(mk,best);return best;
  }
  if(level==='easy'||level==='medium'){
    const code=botCode(dice),stop=bestScore(code,full),c=botCounts(code);
    if(rolls>=3||stop.pts>=(level==='easy'?12:18))return {...stop,keep:null};
    const face=c.map((n,i)=>({i,n,value:n*(level==='easy'?1:i+1)})).filter(x=>available.includes(x.i+1)||available.includes('gen')||available.includes('qd')).sort((a,b)=>b.value-a.value||b.i-a.i)[0];
    if(!face||face.n===5)return {...stop,keep:null};
    return {key:null,keep:face.n*BOT_POW[face.i]};
  }
  return decide(botCode(dice),level==='hard'?Math.min(1,3-rolls):3-rolls,full);
}
function scheduleBot(){
  if(!botTurn()||busy||writing||pending){clearBot();return}
  if(botTimer!==null)return;
  const game=G;
  botTimer=setTimeout(()=>{botTimer=null;if(G!==game||!botTurn()||busy||writing||pending)return;botStep()},650);
}
function botStep(){
  if(!botTurn()||busy||writing||pending)return;
  if(G.rolls===0){doRoll(true);return}
  const choice=botDecision(G.d,G.rolls,G.players[G.turn].S,G.botLevel||'expert',fullThrow(G));
  if(choice.keep===null){if(choice.key!==null)score(choice.key,true);return}
  const remaining=botCounts(choice.keep);
  G.held=G.d.map(v=>remaining[v-1]>0?(remaining[v-1]--,1):0);
  syncDice();sndTick();
  const game=G;
  // Give the human time to see what the opponent chose to keep.
  botTimer=setTimeout(()=>{botTimer=null;if(G===game&&botTurn()&&!busy&&!writing)doRoll(true)},420);
  ui();
}

// ---------- jogo ----------
let belowArmed=false;
const isBelowArmed=()=>G?.mode==='online'?G.below_armed===true:belowArmed;
const canBelow=()=>!!G&&!busy&&!writing&&!pending&&!G.over&&mine()&&G.rolls<3&&!G.held.every(Boolean);
$('below').onclick=()=>{if(canBelow()){if(G.mode==='online')onlineAction('set_below',isBelowArmed()?'off':'on');else{belowArmed=!belowArmed;ui()}}};
function doRoll(fromBot=false,power=.5){
  if(writing||graphicsUnavailable)return;
  if(G?.mode==='online'){if(canBelow()){
    const shot=pendingThrow={power,seq:G.seq,turn:G.turn};
    onlineAction(isBelowArmed()?'roll_below':'roll').then(ok=>{if(!ok&&pendingThrow===shot)pendingThrow=null});
  }return}
  if(busy||!G||G.over||!(mine()||(fromBot===true&&botTurn()))||G.rolls>=3||G.held.every(x=>x))return;
  const use=fromBot!==true&&belowArmed;belowArmed=false;
  G.top_d=G.d.map((v,i)=>v?topFace(G,i):0);G.last_below=use;G.raw_d=[null,null,null,null,null];
  G.rolls++;G.seq++;G.rl=[];for(let i=0;i<5;i++)if(!G.held[i]){const raw=rnd6();G.raw_d[i]=raw;G.top_d[i]=raw;G.d[i]=use?7-raw:raw;G.rl.push(i)}
  if(fullThrow(G)&&G.d.every(v=>v===G.d[0])&&!('gen' in G.players[G.turn].S)){const p=G.players[G.turn];p.S.gen=80;p.B.gen=1;queuedWriting={player:G.turn,key:'gen'};G.over=true;G.win=[G.turn];G.reason='GENERAL de boca! 80 pontos'}
  V=homeView();pm=null;play(power);
}
function score(k,fromBot=false){
  if(writing)return;
  if(G?.mode==='online'){if(k!==null&&!busy&&!G.over&&mine()&&G.rolls>0)onlineAction('score',k);return}
  if(!G||G.over||k===null||!(mine()||(fromBot===true&&botTurn()))||G.rolls===0||busy)return;
  const p=G.players[G.turn];if(k in p.S)return;
  const writerIndex=G.turn;const[v,b]=calc(k,fullThrow(G));p.S[k]=v;if(b)p.B[k]=1;
  G.d=[0,0,0,0,0];G.held=[0,0,0,0,0];G.rolls=0;G.rl=[];G.last_below=false;G.raw_d=[];G.top_d=[0,0,0,0,0];belowArmed=false;pm=null;
  if(G.players.every(q=>q.left||Object.keys(q.S).length===10)){const m=Math.max(...G.players.map(tot));G.over=true;G.win=G.players.map((q,j)=>tot(q)===m?j:-1).filter(j=>j>=0)}
  else advance();
  V=homeView();syncDice();startWrite(writerIndex,k);drawNB();ui();if(G.over&&!writing)showEnd();
}
function pop(){
  const e=$('pop');if(!G||busy||writing||pending||G.over||!mine()||!pm){e.style.display='none';return}
  e.innerHTML='';const add=(t,f,c,box)=>{const b=document.createElement('button');b.textContent=t;b.className=c;b.onclick=f;(box||e).appendChild(b)};
  if(pm==='n'){const c=combo();if(!c){pm=null;e.style.display='none';return}
    const h=document.createElement('div');h.textContent=c.txt;e.appendChild(h);
    add('Marcar '+c.pts+' pontos',()=>score(c.k),'big');add('Continuar jogando',()=>{pm=null;ui()},'big sec')}
  else{const p=G.players[G.turn],h=document.createElement('div'),g=document.createElement('div');h.textContent='Onde marcar?';g.className='og';e.append(h);if(G.d.some((v,i)=>topFace(G,i)!==v)){const info=document.createElement('div');info.className='score-values';info.textContent='Valores válidos: '+G.d.join(' · ');e.appendChild(info)}e.appendChild(g);
    [0,3,6,1,4,7,2,5,8,10].forEach(i=>{const k=KEY[i];if(k in p.S)return;const[v,b]=calc(k,fullThrow(G));
      add(LAB2[i]+' · '+(v?String(v).padStart(2,'0')+(b?' (de boca)':''):'Cortar'),()=>score(k),'opt'+(v?' hi':''),g)});
    if(G.rolls<3)add('Voltar e jogar de novo',()=>{pm=null;ui()},'big sec')}
  e.style.display='flex';
}
function paintBelow(){
  const b=$('below'),r=$('belowResult'),t=$('touchDice');
  b.style.display=G&&!G.over?'block':'none';b.disabled=!canBelow();
  const armed=!!G&&isBelowArmed();
  b.setAttribute('aria-pressed',String(armed));b.textContent=armed?'✓ Em baixo ATIVADO':'Cantar em baixo';
  const converted=G&&!busy&&!writing&&G.rolls>0&&G.d.some((v,i)=>topFace(G,i)!==v);
  r.style.display=armed||converted?'block':'none';
  const count=G?G.held.filter(x=>!x).length:0;
  const changed=G?.rl?.filter(i=>G.last_below&&topFace(G,i)!==G.d[i])||[];
  r.textContent=armed?'Embaixo só na cumbuca · '+count+(count===1?' dado':' dados')+' · '+(5-count)+' na mesa':changed.length?'Embaixo · '+changed.map(i=>topFace(G,i)+' → '+G.d[i]).join(' · ')+' | Mesa mantida · '+G.d.filter((_,i)=>!G.rl.includes(i)).join(' + '):converted?'Valores mantidos · '+G.d.join(' · '):'';
  if(changed.length===5&&!armed)r.textContent=r.textContent.split(' |')[0];
  t.className=G&&!G.over&&!busy&&!writing&&G.rolls>0?'active':'';t.innerHTML='';
  if(t.className)G.d.forEach((v,i)=>{const b=document.createElement('button');const top=topFace(G,i);b.textContent=['','⚀','⚁','⚂','⚃','⚄','⚅'][top];if(top!==v){const label=document.createElement('small');label.textContent='Vale '+v;b.appendChild(label)}b.className=G.held[i]?'keep':'';b.setAttribute('aria-label','Dado '+(i+1)+': topo '+top+', vale '+v+(G.held[i]?', mantido':''));b.disabled=!mine()||pending||G.rolls>=3;b.onclick=()=>toggleDie(i);t.appendChild(b)});
}
function paintCompat(){
  const root=$('compatGame');root.style.display=compatibleMode&&G?'block':'none';if(!compatibleMode||!G)return;
  const p=G.players[V]||G.players[G.turn],turn=G.players[G.turn];
  $('compatTurn').textContent=busy?'Sacudindo a cumbuca…':G.over?'Fim da partida':(mine()?'Sua vez':('Vez de '+turn.name));
  $('compatPlayer').textContent=p.name;$('compatPoints').textContent=tot(p)+' pontos';
  $('compatMeta').textContent=G.rolls?'Jogada '+G.rolls+' de 3 • Dados guardados: '+G.held.filter(Boolean).length:'Jogue para começar';
  const dice=$('compatDice');dice.innerHTML='';
  for(let i=0;i<5;i++){
    const b=document.createElement('button'),rolling=busy&&!G.held[i],face=G.rolls?topFace(G,i):i+1;
    b.className='compatDie'+(G.held[i]?' keep':'')+(rolling?' rolling':'');
    b.disabled=busy||!!writing||pending||!mine()||G.over||G.rolls<1||G.rolls>=3;
    b.onclick=()=>toggleDie(i);
    b.setAttribute('aria-label','Dado '+(i+1)+(rolling?', em movimento':': '+face+', vale '+(G.d[i]||face))+(G.held[i]?', guardado':''));
    if(rolling)b.textContent='?';
    else{
      for(let y=0;y<3;y++)for(let x=0;x<3;x++){const dot=document.createElement('span');dot.className='pip'+(PIP[face].some(([px,py])=>x===px&&y===py)?'':' blank');b.appendChild(dot)}
      if(G.rolls&&face!==G.d[i]){const label=document.createElement('span');label.className='dieValue';label.textContent='Vale '+G.d[i];b.appendChild(label)}
    }
    dice.appendChild(b)
  }
  const grid=$('compatScore');grid.innerHTML='';
  [...KEY.slice(0,9),'gen'].forEach((k,i)=>{
    const b=document.createElement('button'),marked=Object.prototype.hasOwnProperty.call(p.S,k);
    b.className='compatCell';const title=document.createElement('span'),value=document.createElement('b');
    title.textContent=i===9?'General':LAB[i];value.textContent=marked?(p.S[k]===0?'*':String(p.S[k]).padStart(2,'0')):'—';
    if(writing&&writing.player===V&&String(writing.key)===String(k)&&!writing.revealed)value.textContent='—';
    b.append(title,value);b.disabled=marked||busy||!!writing||pending||!mine()||G.over||V!==G.turn||G.rolls===0;
    b.setAttribute('aria-label',title.textContent+(marked?(p.S[k]===0?', cortado':', '+p.S[k]+' pontos'):', livre'));
    b.onclick=()=>score(k);grid.appendChild(b)
  });
}
function ui(){
  frameDirty=true;paintBelow();updateDecor(performance.now());paintCompat();
  if(!G){clearBot();$('roll').style.display='none';$('scoreHud').className='';$('roll').disabled=true;$('stop').style.display='none';$('hint').textContent='';$('pop').style.display='none';$('chips').innerHTML='';$('opt').style.display='none';return}
  $('roll').style.display='';const p=G.players[G.turn];$('scoreHud').className='hud-active';$('hudPts').textContent=tot(G.players[V]||p);$('chips').innerHTML='';$('opt').style.display='block';
  G.players.forEach((q,i)=>{const b=document.createElement('button');b.textContent=(q.id===myId&&profile?.avatar?profile.avatar+' ':'')+q.name+' · '+tot(q);b.className=(i===G.turn?'a ':'')+(i===V?'v':'');b.onclick=()=>{V=i;ui()};$('chips').appendChild(b)});
  $('roll').textContent=(isBelowArmed()?'Jogar em baixo':'Jogar')+'  '+'⚄'.repeat(Math.max(0,3-G.rolls));
  $('roll').setAttribute('aria-label','Jogar · '+(3-G.rolls)+' tentativas restantes');
  $('roll').disabled=busy||!!writing||pending||G.over||!mine()||G.rolls>=3||(G.rolls>0&&G.held.every(x=>x));
  $('stop').style.display=mine()&&!busy&&!writing&&!pending&&!G.over&&G.rolls>0&&G.rolls<3?'':'none';
  $('hint').textContent=writing?'Marcando pontos…':busy?'Sacudindo a cumbuca…':G.over?'Fim de jogo':botTurn()?'Máquina pensando…':!mine()?'Vez de '+p.name:G.rolls===0?'Sua vez, '+p.name+'. Jogue a cumbuca.':G.rolls<3?'Toque num dado para escolher o número que fica na mesa (o resto volta pra cumbuca) e jogue de novo, ou toque em Marcar':'Escolha onde marcar';
  if(mobileClient&&!writing&&!busy&&!G.over&&!botTurn()&&mine())$('hint').textContent=G.rolls===0?'Sua vez! Jogue a cumbuca.':G.rolls<3?'Toque nos dados para guardar. Jogue ou marque.':'Escolha onde marcar.';
  if(G.mode==='online' && G.seq===0 && G.turn===G.starter && !G.over && !busy && !writing){
    const who=mine()?'Você':p.name;
    $('hint').textContent=who+(G.rematch?' começa a revanche.':' começa por sorteio.');
  }
  pop();scheduleBot();
}
function begin(){cancelCharge();pendingThrow=null;if(G.mode!=='online')setScene($('localScene').value);resetLanding();belowArmed=false;clearBot();clearWrite();pm=null;if(G.mode==='online')openChat();$('en').style.display='none';$('rematchError').textContent='';$('ov').style.display='none';buildBooks();V=homeView();syncDice();SLM.color.setHex(PC[G.turn%4]).convertSRGBToLinear().multiplyScalar(.35);drawNB();ui()}
function newGame(ps,mode){if(graphicsUnavailable)return;G={players:ps,turn:0,d:[0,0,0,0,0],held:[0,0,0,0,0],rolls:0,seq:0,rl:[],over:false,win:[],mode,rm:'',botLevel:$('botLevel').value||'hard'};begin()}
function showEnd(){
  if(!G._celebrated){G._celebrated=true;celebrate("🏆 Fim da partida",2100,true)}
  const o=G.players.map((q,i)=>[q.name,tot(q),i]).sort((a,b)=>b[1]-a[1]);
  if(G.mode==='online')loadProfile();
  if(memberId&&G.mode==='solo'&&tot(G.players[0])>best&&!G.reason){best=tot(G.players[0]);try{localStorage.setItem('bozo3d-best:'+memberId,best)}catch(e){}}
  $('et').textContent=(G.reason?G.reason+'\n'+G.players[G.win[0]].name+' vence na hora! 🏆\n':G.players.length>1?'🏆 '+G.win.map(j=>G.players[j].name).join(' e ')+' vence!\n':'Fim de jogo!\n')+o.map((x,i)=>(i+1)+'º '+x[0]+': '+x[1]+' pts').join('\n');
  $('payout').textContent=G.mode==='online'&&roomChips.settled?(roomChips.payouts[myId]?'Você recebeu '+fmtChips(roomChips.payouts[myId])+' fichas.':'Pote distribuído aos vencedores.'):'';
  $('lobbyHome').style.display=$('lb').style.display='none';$('en').style.display='flex';$('ov').style.display='flex';paintEndButtons();
}
function menu(){cancelCharge();pendingThrow=null;slide=[];closeVoice();setScene('club');resetLanding();styles={};closeClub();endPuff();belowArmed=false;clearBot();clearWrite();$('om').style.display='none';$('fan').style.display='none';unsub.forEach(f=>f());unsub=[];chatCode='';$('cb').style.display=$('chat').style.display='none';G=null;V=0;busy=false;R_=null;RIG.visible=false;CUP_HANDS.forEach(h=>{h.elbow.visible=false;h.arm.forEach(m=>m.visible=false)});pm=null;buildBooks();drawNB();
  $('en').style.display=$('lb').style.display='none';$('lobbyHome').style.display='flex';$('ov').style.display='flex';ui();loadWallet()}
const nm=()=>($('nm').value.includes('@')?'Visitante':$('nm').value.trim()||'Visitante').slice(0,12);
$('b1').onclick=()=>{myName=nm();newGame([{id:myId,name:myName,S:{},B:{}}],'solo')};
$('botMode').onclick=()=>{myName=nm();newGame([{id:myId,name:myName,S:{},B:{}},{id:'bozo-cpu',name:'Máquina',cpu:true,S:{},B:{}}],'bot')};
function buildNames(){const n=+$('np').value;$('nms').innerHTML='';for(let i=0;i<n;i++){const x=document.createElement('input');x.className='pn';if(!i)x.value=$('nm').value;x.maxLength=12;x.placeholder='Nome do jogador '+(i+1);$('nms').appendChild(x)}}
$('np').onchange=buildNames;buildNames();
$('b2').onclick=()=>{const a=[...document.querySelectorAll('.pn')].map((x,i)=>({id:'p'+i,name:x.value.trim()||(i?'Jogador '+(i+1):'Visitante'),S:{},B:{}}));newGame(a,'local')};
$('bk').onclick=menu;
// ---------- online: Supabase, com estado e regras validados no banco ----------
const SUPABASE_URL='https://ppemzehuweaafscpiqmm.supabase.co';
const SUPABASE_KEY='sb_publishable_UgJMpmsSjSNgnBggfKPIvg_AuJu5zy8';
let sb=null,code='',isHost=false,roomRev=-1,gameVersion=-1,appliedVersion=-1,
    deferred=null,channel=null,pollTimer=null,pollBusy=false,pending=false,epoch=0,chatLast=null;
// Reuse only the guest storage used by earlier versions. A nickname never identifies a wallet.
try{
 if(window.supabase)sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{
  auth:{storage:localStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
 });
}catch{sb=null}
if(!sb){$('b3').disabled=$('b4').disabled=true;$('er').textContent='Online indisponível. Verifique a internet e recarregue.'}
function onlineError(e){
 if(e?.code==='28000')return 'Sessão encerrada. Recarregue a página.';
 const m=e?.message||String(e);
 if(/Failed to fetch|NetworkError|fetch failed/i.test(m))return 'Sem conexão com o Supabase. Verifique sua internet e tente de novo.';
 if(e?.status===429||/rate.limit|too many requests|over_request_rate_limit/i.test(m))return 'Muitas tentativas. Aguarde um minuto.';
 if(e?.code&&e.code!=='P0001'&&!e.bozoSafe)return 'Não foi possível concluir a operação online. Tente novamente.';
 return m.slice(0,220);
}
// Optional diagnostics, scoped to this tab. Never collect message bodies or player names.
const bozoMonitor=(()=>{
 let enabled=false,timer=0,last=0,loaded=false,serial=0;
 const fresh=()=>({ms:0,frames:0,requests:0,total:0,e:0,r:0,p:0});
 let a=fresh();
 const problem=()=>{if(enabled)a.e++};
 const reset=()=>{last=0};
 async function flush(){
   if(!enabled||!sb||document.hidden||!a.frames&&!a.requests&&!a.e&&!a.r)return;
   const ticket=serial;
   try{
     const session=(await sb.auth.getSession()).data?.session;
     if(!session||!enabled||serial!==ticket)return;
     const v=a;a=fresh();last=0;
     const cap=(n,max=100)=>Math.min(max,Math.max(0,Math.round(n)));
     const heap=performance.memory?.usedJSHeapSize;
     const load=performance.getEntriesByType('navigation')[0]?.loadEventEnd;
     const {error}=await sb.rpc('bozo_metricas',{
       f:v.frames?Math.max(1,cap(1000*v.frames/v.ms,240)):null,
       l:v.requests?cap(v.total/v.requests,60000):null,
       c:!loaded&&load?cap(load,120000):null,
       e:cap(v.e),r:cap(v.r),p:cap(v.p),m:heap?cap(heap/1048576,16384):null
     });
     if(!error&&serial===ticket)loaded=true;
   }catch{} // A diagnostic failure must never affect a turn.
 }
 const btn=document.createElement('button');
 btn.className='big sec';btn.type='button';btn.id='bozoDiagnostics';
 function label(){
   btn.textContent=enabled?'Desativar diagnóstico online':'Ativar diagnóstico online';
   btn.setAttribute('aria-pressed',String(enabled));
 }
 label();$('statsToggle').after(btn);
 Object.assign($('om').style,{maxHeight:'calc(100dvh - 74px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))',overflowY:'auto'});
 for(const item of $('om').children)item.style.flexShrink='0';
 btn.onclick=()=>{
   if(!enabled&&!window.confirm('Enviar métricas de desempenho online nesta aba? FPS, memória, tempos e contagens de falhas vão ao Supabase a cada 5 minutos. Usamos um código temporário da conta para limitar envios. Retenção de cerca de 24 h. Sem nomes ou conversas nas métricas. Desative aqui a qualquer momento.'))return;
   enabled=!enabled;serial++;a=fresh();reset();label();
   clearInterval(timer);
   if(enabled)timer=setInterval(flush,300000);
   for(const event of ['error','unhandledrejection'])window[enabled?'addEventListener':'removeEventListener'](event,problem);
   document[enabled?'addEventListener':'removeEventListener']('visibilitychange',reset);
 };
 return {
   problem,
   reconnect(){if(enabled)a.r++},
   request(start){if(enabled){a.requests++;a.total+=performance.now()-start}},
   frame(now,rolling){
     if(!enabled)return;
     if(!rolling){last=0;return}
     if(last&&now>last){const dt=now-last;a.ms+=dt;a.frames++;if(dt>=250)a.p++}
     last=now;
   }
 };
})();

const home=$('lobbyHome');
const memberId='';
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function setTheme(ruby){
 home.dataset.palette=ruby?'ruby':'jade';
 $('themeBtn').querySelector('span').textContent=ruby?'Rubi':'Esmeralda';
 $('themeBtn').setAttribute('aria-pressed',String(ruby));
}
try{setTheme(localStorage.getItem('bozo-color')==='ruby')}catch{}
$('themeBtn').onclick=()=>{setTheme(home.dataset.palette!=='ruby');try{localStorage.setItem('bozo-color',home.dataset.palette)}catch{}};
function updateNickname(){
 const field=$('nm'),name=field.value.trim(),valid=name&&!name.includes('@');
 $('accountKind').textContent=valid?'SEU JOGADOR':'VISITANTE';
 $('identityInfo').textContent=name.includes('@')?'Use um apelido sem e-mail.':valid?'Este nome aparece na mesa.':'Sem apelido, você joga como Visitante.';
 const first=$('nms').firstElementChild;if(first)first.value=valid?field.value:'';
}
$('nm').oninput=updateNickname;
$('visit').onclick=()=>{
 $('nm').value='';updateNickname();
 $('identityInfo').textContent='Você entrou como Visitante. Escolha a partida.';
 document.querySelector('.tabs [aria-pressed=true]')?.focus();
};
function startHall(){
 try{const saved=localStorage.getItem('bozo-look:guest');if(validLook(saved))look=saved}catch{}
 updateNickname();loadWallet();loadProfile()
}
let authPromise=null;
async function authOnline(){
 if(authPromise)return authPromise;
 authPromise=identifyOnline();
 try{await authPromise}finally{authPromise=null}
}
async function identifyOnline(){
  if(!sb)throw Error('Supabase indisponível');
  const {data,error}=await sb.auth.getSession();if(error)throw error;
  let session=data.session;
  if(home.dataset.page!=='play')throw Error('Escolha uma forma de acesso.');
  if(!session){const r=await sb.auth.signInAnonymously();if(r.error)throw r.error;session=r.data.session}
  if(!session?.user?.id||session.user.is_anonymous!==true)throw Error('Sessão de visitante indisponível. Recarregue o jogo.');
  if(G&&['bot','solo'].includes(G.mode)&&G.players[0]?.id===myId)G.players[0].id=session.user.id;
  myId=session.user.id;
}
async function rpc(name,args){const began=performance.now();let result;
 try{result=await sb.rpc(name,args)}catch(err){bozoMonitor.problem();throw err}finally{bozoMonitor.request(began)}
 const {data,error}=result;if(error){bozoMonitor.problem();throw error}if(data&&typeof data.error==='string')throw Error(data.error);return data}
const fmtChips=n=>Number(n).toLocaleString('pt-BR');
let walletState=null,walletOffset=0,walletBusy=false,walletError='',walletRequest=0;
let roomChips={stake:0,pot:0,settled:false,payouts:{}};
let rematchReady=[],rematchEligible=[];
function setWallet(w){walletState=w;walletOffset=Date.parse(w.server_now)-Date.now();walletError='';paintWallet()}
function paintWallet(){
 const w=walletState,remaining=w?Math.max(0,Date.parse(w.next_claim)-Date.now()-walletOffset):0;
 const ready=!!w&&(w.can_claim||remaining===0);
 $('balance').textContent=w?fmtChips(w.balance):'—';$('gameBalance').textContent=w?fmtChips(w.balance):'—';
 $('claim').disabled=walletBusy||!ready||!sb;
 $('claimStatus').textContent=walletError||(walletBusy?'Consultando carteira…':!w?'Carteira indisponível.':ready?'Bônus de 5.000 fichas disponível.':'Próximo bônus em '+[Math.floor(remaining/3600000),Math.floor(remaining/60000)%60,Math.floor(remaining/1000)%60].map(x=>String(x).padStart(2,'0')).join(':'));
}
async function loadWallet(){
 if(!sb){walletError='Carteira online indisponível.';paintWallet();return}
 if(walletBusy)return;
 const seq=++walletRequest;
 try{await authOnline();const w=await rpc('bozo_wallet');if(seq===walletRequest)setWallet(w)}
 catch(e){if(seq===walletRequest){walletError='Carteira: '+onlineError(e);paintWallet()}}
}
$('claim').onclick=async()=>{
 if(walletBusy||$('claim').disabled)return;
 walletBusy=true;++walletRequest;walletError='';paintWallet();
 try{await authOnline();setWallet(await rpc('bozo_claim_chips'))}
 catch(e){walletError=onlineError(e)}
 finally{walletBusy=false;paintWallet();loadWallet()}
};
function updateRoomChips(row){
 const prev=roomChips;
 roomChips={stake:Number(row.chip_stake)||0,pot:Number(row.chip_pot)||0,settled:!!row.chip_settled,payouts:row.chip_payouts||{}};
 const active=!!roomChips.pot&&!roomChips.settled;
 const compact=(row.players||[]).length>2;pot3D.scale.setScalar(compact?1.39:smallDevice?1.47:1.61);pot3D.position.x=compact?2.64:3.67;potLabel.visible=!smallDevice&&!compact;orientPot();
 setPot(active?roomChips.pot:0);$('potHud').style.display=active?'block':'none';$('potAmount').textContent=fmtChips(roomChips.pot);anchorChat();
 if(prev.pot!==roomChips.pot||prev.settled!==roomChips.settled)loadWallet();
}
function renderLobby(){
  $('cod').textContent=code;
  $('lobbyStake').textContent=roomChips.stake?'Entrada: '+fmtChips(roomChips.stake)+' fichas por jogador\nPote previsto: '+fmtChips(roomChips.stake*lobby.length)+' fichas\nDesconto somente ao começar.':'Sala gratuita';
  $('pl').textContent=lobby.map((p,i)=>(i+1)+'. '+p.name+(i===0?' (anfitrião)':'')).join('\n');
  $('st').style.display=isHost?'':'none';$('st').disabled=pending||lobby.length<2;
}
function renderChat(){
  const m=$('msgs');const atBottom=m.scrollHeight-m.scrollTop-m.clientHeight<24,oldTop=m.scrollTop;m.innerHTML='';
  chatMsgs.forEach(x=>{const d=document.createElement('div'),b=document.createElement('b');b.textContent=x.n+': ';d.append(b,document.createTextNode(x.x));m.appendChild(d)});
  m.scrollTop=atBottom?m.scrollHeight:oldTop;
  if($('chat').style.display!=='none'){seen=0;chatLast=chatMsgs.at(-1)?.key||null}
  $('bd').textContent=seen>0?' '+seen:'';
}
let panelOrigin=null;
function placePanel(){
 const panel=$('chat');
 if(!panelOrigin||panel.style.display!=='flex')return;
 const view=window.visualViewport,x=view?.offsetLeft||0,y=view?.offsetTop||0;
 const w=view?.width||innerWidth,h=view?.height||innerHeight;
 const fit=(pos,start,space,size)=>Math.max(start+4,Math.min(pos,start+space-size-4));
 panel.style.left=fit(panelOrigin.x*innerWidth,x,w,panel.offsetWidth)+'px';
 panel.style.top=fit(panelOrigin.y*innerHeight,y,h,panel.offsetHeight)+'px';
 panel.style.bottom=panel.style.right='auto';
}
function openChat(){
 if(!code)return;
 if(chatButton.offsetWidth){
  const rect=chatButton.getBoundingClientRect();
  panelOrigin={x:rect.left/innerWidth,y:rect.top/innerHeight};
 }else if(chatPosition){
  const b=chatBounds();
  panelOrigin={x:b.x*chatPosition.x/innerWidth,y:b.y*chatPosition.y/innerHeight};
 }
 $('chat').style.display='flex';chatButton.style.display='none';renderChat();placePanel()
}
const chatButton=$('cb');let chatPosition=null,chatDrag=null,skipChatClick=false;
try{const pos=JSON.parse(localStorage.getItem('bozo-chat-position'));if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.y))chatPosition=pos}catch(e){}
function chatBounds(){const w=chatButton.offsetWidth||90,h=chatButton.offsetHeight||42;return {x:Math.max(0,innerWidth-w),y:Math.max(0,innerHeight-h)}}
function placeChat(x,y){const b=chatBounds();chatButton.style.left=Math.min(b.x,Math.max(0,x))+'px';chatButton.style.top=Math.min(b.y,Math.max(0,y))+'px';chatButton.style.right='auto';chatButton.style.bottom='auto'}
function anchorChat(){
 if(chatDrag)return;
 if(chatPosition){const b=chatBounds();placeChat(b.x*chatPosition.x,b.y*chatPosition.y);return}
 if(!mobileClient)return;
 const box=$('potHud').getBoundingClientRect?.();
 chatButton.style.top=box?.height?(box.bottom+7)+'px':'';
}
chatButton.onclick=e=>{if(skipChatClick&&e.detail!==0){skipChatClick=false;return}openChat()};
chatButton.addEventListener('pointerdown',e=>{
 if(e.button!==0||chatDrag)return;skipChatClick=false;
 const p=chatButton.getBoundingClientRect();chatDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:p.left,top:p.top,moved:false};chatButton.setPointerCapture?.(e.pointerId)
});
chatButton.addEventListener('pointermove',e=>{
 const d=chatDrag;if(!d||e.pointerId!==d.id)return;
 const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<6)return;
 d.moved=true;placeChat(d.left+dx,d.top+dy);e.preventDefault()
});
function endChatDrag(e){const d=chatDrag;if(!d||e.pointerId!==d.id)return;chatDrag=null;
 if(d.moved){const b=chatBounds(),p=chatButton.getBoundingClientRect();chatPosition={x:b.x?p.left/b.x:0,y:b.y?p.top/b.y:0};skipChatClick=true;
 try{localStorage.setItem('bozo-chat-position',JSON.stringify(chatPosition))}catch(e){}
 }
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])chatButton.addEventListener(type,endChatDrag);
addEventListener('resize',anchorChat);
addEventListener('resize',placePanel);
window.visualViewport?.addEventListener('resize',placePanel);
window.visualViewport?.addEventListener('scroll',placePanel);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(placePanel).observe($('chat'));
if(mobileClient&&typeof ResizeObserver!=='undefined')new ResizeObserver(anchorChat).observe($('potHud'));
$('chatMin').onclick=()=>{if(code){$('chat').style.display='none';$('cb').style.display='block';anchorChat();$('mi').blur?.()}};
function updateChat(next){
  const last=next.at(-1)?.key||null;
  if(last!==chatLast&&$('chat').style.display==='none'){
    const i=next.findIndex(x=>x.key===chatLast);seen=Math.min(40,seen+(i<0?next.length:next.length-i-1));
  }
  const changed=next.length!==chatMsgs.length||last!==chatLast;
  const incoming=next.at(-1);if(changed&&incoming&&['😂','👏','😎','🍀','🔥','😢','😞','😭'].includes(incoming.x))celebrate(incoming.n+' '+incoming.x,1500);
  chatLast=last;chatMsgs=next;if(changed)renderChat();
}
async function send(){
  const x=$('mi').value.trim().slice(0,160);if(!x||pending||!code)return;
  if(await onlineAction('chat',x))$('mi').value='';
}
$('ms').onclick=send;$('mi').onkeydown=e=>{if(e.key==='Enter')send()};
function showOnlineError(message){
  $('neterr').textContent=message;
  $('er').textContent=message;
}
function controls(){
  $('visit').disabled=$('nm').disabled=$('b1').disabled=$('b2').disabled=$('botMode').disabled=pending;
  $('b3').disabled=$('b4').disabled=pending||!sb;
  $('ms').disabled=pending;
  if(code)renderLobby();
  if(G)ui();
  if(G?.over)paintEndButtons();
}
function detachOnline(){closeVoice();
  epoch++;clearInterval(pollTimer);pollTimer=null;
  if(channel&&sb)sb.removeChannel(channel).catch(()=>{});channel=null;
  rematchReady=[];rematchEligible=[];code='';isHost=false;roomRev=-1;gameVersion=-1;appliedVersion=-1;deferred=null;pending=false;pollBusy=false;chatLast=null;
  $('neterr').textContent='';updateRoomChips({});controls();
}
function goLobby(row){
  code=row.code;roomRev=-1;gameVersion=-1;appliedVersion=-1;deferred=null;
  isHost=row.host_id===myId;lobby=[];chatMsgs=[];seen=0;chatLast=null;$('msgs').innerHTML='';$('mi').value='';
  $('lobbyHome').style.display='none';$('lb').style.display='flex';$('en').style.display='none';$('ov').style.display='flex';
  openChat();$('er').textContent='';$('neterr').textContent='';
  unsub.push(detachOnline);
  styles={};acceptRoom(row);signalSeat();
  const token=epoch,c=code;
  channel=sb.channel('bozo-'+c+'-'+crypto.randomUUID())
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'rooms',filter:'code=eq.'+c},p=>{if(token===epoch)acceptRoom(p.new)})
    .subscribe(status=>{if(token===epoch){if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED')bozoMonitor.reconnect();$('linkState').textContent=status==='SUBSCRIBED'?'● Online':'↻ Reconectando';if(status==='SUBSCRIBED')refreshRoom()}});
  pollTimer=setInterval(refreshRoom,3000);refreshRoom();
}
async function refreshRoom(){
  if(!code||pollBusy)return;
  const token=epoch,c=code;pollBusy=true;
  try{
    const {data,error}=await sb.from('rooms').select('code,host_id,players,game_state,status,created_at,revision,game_version,chat,chip_stake,chip_pot,chip_settled,chip_payouts,rematch_ready,seat_visuals,ambience,voice_key').eq('code',c).maybeSingle();
    if(token!==epoch)return;
    if(error)throw error;
    if(!data){menu();$('er').textContent='Você não está mais nesta sala.';return}
    if(Date.now()-Date.parse(data.created_at)>12*3600000){menu();$('er').textContent='Sala expirada. Crie uma nova.';return}
    acceptRoom(data);
    if($('neterr').textContent==='Conexão instável. Reconectando…')$('neterr').textContent='';
  }catch(e){if(token===epoch)showOnlineError('Conexão instável. Reconectando…')}
  finally{if(token===epoch)pollBusy=false}
}
function acceptRoom(row){
  if(!row||row.code!==code)return;
  if(!voiceKey&&row.voice_key)voiceKey=row.voice_key;
  if(Number(row.revision)<=roomRev)return;
  if(row.voice_key&&voiceKey!==row.voice_key){closeVoice();voiceKey=row.voice_key}
  if(row.ambience)setScene(row.ambience);
  $('roomScene').disabled=row.host_id!==myId;
  readSeats(row);roomRev=Number(row.revision);gameVersion=Number(row.game_version);isHost=row.host_id===myId;updateRoomChips(row);
  if(row.status==='closed'){menu();$('er').textContent='A sala foi encerrada pelo anfitrião.';return}
  lobby=row.players||[];renderLobby();updateChat(row.chat||[]);
  rematchEligible=lobby.filter(p=>row.game_state?.players?.some(q=>q.id===p.id&&!q.left)).map(p=>p.id);
  rematchReady=(row.rematch_ready||[]).filter(id=>rematchEligible.includes(id));
  if(G?.over)paintEndButtons();
  if(row.game_state&&gameVersion>appliedVersion){
    if(busy||writing){deferred={state:row.game_state,version:gameVersion};return}
    applyRoomState(row.game_state,gameVersion);
  }
}
function applyRoomState(s,version){
  if(version<=appliedVersion||!code)return;
  appliedVersion=version;
  if(!G){G=s;begin();if(G.over)showEnd();else if(mine()&&G.rolls>0){pm=G.rolls===3?'c':combo()?'n':null;ui()}return}
  if(G.over&&!s.over){G=s;begin();return}
  const seq=G.seq,turn=G.turn,mark=newMark(G,s);
  G=s;
  if(G.turn!==turn||G.rolls===0||G.seq!==seq){belowArmed=false;if(G.turn!==turn){V=homeView();pm=null}}
  if(G.seq!==seq&&G.rl?.length){if(mark)queuedWriting=mark;V=homeView();play();return}
  syncDice(!mark&&G.rolls>0);if(mark)startWrite(mark.player,mark.key);drawNB();
  if(mine()&&G.rolls===3&&!G.over)pm='c';
  ui();if(G.over&&!writing)showEnd();
}
function flushDeferred(){if(deferred&&!busy&&!writing){const x=deferred;deferred=null;applyRoomState(x.state,x.version)}}
async function onlineAction(action,arg=null){
  if(!code||pending)return false;
  const token=epoch,c=code;pending=true;showOnlineError('');controls();
  try{
    const row=await rpc('bozo_action',{p_code:c,p_action:action,p_version:gameVersion,p_arg:arg===null?null:String(arg)});
    if(token!==epoch)return false;
    if(action==='leave'){updateRoomChips(row);menu();return true}
    acceptRoom(row);return true;
  }catch(e){if(token===epoch){showOnlineError(onlineError(e));await refreshRoom()}return false}
  finally{if(token===epoch){pending=false;controls()}}
}
async function enterOnline(create){
  if($('nm').value.includes('@')){$('er').textContent='Seu nome fica visível na mesa. Use um apelido sem e-mail.';$('nm').focus();return}
  if(pending||graphicsUnavailable)return;
  const c=$('cd').value.trim().toUpperCase();
  if(!create&&!/^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$/.test(c)){ $('er').textContent='Digite o código da sala (4 ou 8 caracteres).';return}
  pending=true;controls();$('er').textContent=create?'Criando sala…':'Entrando na sala…';
  try{
    await authOnline();myName=nm();
    let row;
    if(create){
      const stake=Number($('stake').value);
      if(!$('stake').value.trim()||!Number.isInteger(stake)||stake<0||stake>100000){$('er').textContent='Informe de 0 a 100.000 fichas inteiras.';return}
      row=await rpc('bozo_create_chips',{p_name:myName,p_stake:stake});
      if($('publicRoom').checked){try{row=await rpc('bozo_room_visibility',{p_code:row.code,p_public:true})}catch(e){$('neterr').textContent='Sala criada como privada: '+onlineError(e)}}
    }else{
      const info=await rpc('bozo_room_price',{p_code:c});
      if(info.stake&&!info.member&&!window.confirm('Esta sala custa '+fmtChips(info.stake)+' fichas por jogador, debitadas quando a partida começar. Entrar?')){$('er').textContent='Entrada cancelada.';return}
      row=await rpc('bozo_join_chips',{p_code:c,p_name:myName,p_stake:info.stake});
    }
    goLobby(row);
    clubRPC('bozo_profile',{p_name:myName}).then(p=>{profile=p}).catch(()=>{});
  }catch(e){$('er').textContent=onlineError(e)}
  finally{pending=false;controls()}
}
$('b3').onclick=()=>enterOnline(true);$('b4').onclick=()=>enterOnline(false);
$('cd').onkeydown=e=>{if(e.key==='Enter')enterOnline(false)};
$('cp').onclick=async()=>{try{await navigator.clipboard.writeText(code);$('cp').textContent='Copiado!'}catch(e){$('cp').textContent='Anote: '+code}setTimeout(()=>$('cp').textContent='Copiar código',1800)};
$('st').onclick=()=>onlineAction('start');
function leaveOnline(){if(code){if(!pending)onlineAction('leave')}else menu()}
$('bk').onclick=leaveOnline;
function paintEndButtons(){
  const online=G?.mode==='online',n=rematchEligible.length,ready=rematchReady.length,mineReady=rematchReady.includes(myId);
  const waiting=online&&mineReady&&ready<n;
  $('again').textContent=waiting?'Aguardando jogadores…':online&&mineReady?'Iniciar revanche':'Jogar de novo';
  $('again').style.display=G?.mode==='spectator'?'none':'';
  $('again').disabled=G?.mode==='spectator'||pending||!!(online&&(n<2||!rematchEligible.includes(myId)||waiting||(roomChips.pot&&!roomChips.settled)));
  $('endExit').disabled=pending;
  $('rematchStatus').textContent=online?(n<2?'Os outros jogadores saíram.':(roomChips.stake?'Nova entrada de '+fmtChips(roomChips.stake)+' fichas por jogador. ':'')+ready+'/'+n+' confirmações. Quando todos aceitarem, a vez de começar passa ao próximo jogador.'):'';
}
async function rematchAction(choice){
  if(!code||pending||!G?.over)return;
  const token=epoch,c=code;pending=true;$('rematchError').textContent='';controls();
  try{
    const row=await rpc('bozo_rematch',{p_code:c,p_version:gameVersion,p_choice:choice});
    if(token!==epoch)return;
    if(choice==='leave'){menu();return}
    acceptRoom(row);
  }catch(e){if(token===epoch){$('rematchError').textContent=onlineError(e);await refreshRoom()}}
  finally{if(token===epoch){pending=false;controls()}}
}
$('again').onclick=()=>{
  if(!G?.over||pending||$('again').disabled)return;
  if(G.mode==='online'){
    if(!rematchReady.includes(myId)&&roomChips.stake&&!window.confirm('Confirmar revanche? A nova entrada de '+fmtChips(roomChips.stake)+' fichas será descontada somente quando todos aceitarem.'))return;
    rematchAction('again');
  }else newGame(G.players.map(p=>({id:p.id,name:p.name,...(p.cpu?{cpu:true}:{}),S:{},B:{}})),G.mode);
};
$('endExit').onclick=()=>{if(!G?.over||pending)return;if(G.mode==='online')rematchAction('leave');else menu()};
function advance(){
  const n=G.players.length;
  for(let i=0;i<n;i++){G.turn=(G.turn+1)%n;const p=G.players[G.turn];if(!p.left&&Object.keys(p.S).length<10)return}
}
// Toque na mesa ou nos dados grandes do smartphone.
function toggleDie(i){
  if(!G||busy||writing||pending||G.over||!mine()||G.rolls<1||G.rolls>=3)return;
  if(G.mode==='online'){onlineAction('hold',i).then(ok=>{if(ok)sndTick()});return}
  const v=G.d[i],g=[0,1,2,3,4].filter(j=>G.d[j]===v),hc=g.filter(j=>G.held[j]).length;
  if(!G.held[i])g.forEach(j=>G.held[j]=1);else if(hc===g.length&&g.length>1){g.forEach(j=>G.held[j]=0);G.held[i]=1}else g.forEach(j=>G.held[j]=0);
  sndTick();syncDice(true);ui();
}
const RC=new T.Raycaster();
if(!compatibleMode&&!graphicsUnavailable)ren.domElement.addEventListener('pointerdown',e=>{
  if(!G||G.over||((busy||writing||pending)&&!waitingAtTable()))return;const b=ren.domElement.getBoundingClientRect();
  RC.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),cam);
  if(pickProp()||busy||writing||pending)return;
  const nb=NBS[G.turn],h=RC.intersectObjects([...DM,...(V===G.turn?[nb.mesh]:[])])[0];if(!h)return;
  const i=DM.indexOf(h.object);
  if(i>=0){toggleDie(i);return}
  if(G.rolls===0)return;
  const k=scoreAt(h.uv.x*1024,(1-h.uv.y)*768);if(k!==null)score(k);
});
$('roll').onclick=e=>{if(e.detail===0&&!charge)doRoll()};$('stop').onclick=()=>{pm='c';ui()};
let qc=0;
$('opt').onclick=()=>{const o=$('om');o.style.display=o.style.display==='flex'?'none':'flex';qc=0;$('qt').textContent='🏠 Sair para o menu'};
$('sn').onclick=()=>{SND=!SND;$('sn').textContent='🔊 Som: '+(SND?'ligado':'desligado');if(SND)sndTick()};
$('qt').onclick=()=>{if(!qc){qc=1;$('qt').textContent='Toque de novo para sair';return}$('om').style.display='none';leaveOnline()};
$('cl').onclick=()=>{$('om').style.display='none'};
const RULES=[['🎯 Objetivo','São 10 rodadas por jogador, uma para cada casa do caderno. Quem somar mais pontos no final vence.'],
['🔄 Quem começa no online','Na primeira partida, todos têm a mesma chance de começar. A cada revanche, a vez de começar passa ao próximo jogador que continuar na mesa. O servidor sorteia cada dado com a mesma chance para as seis faces. A força só muda a animação.'],
['🎲 Jogadas','Na sua vez você tem até 3 jogadas com 5 dados. Depois de cada jogada, toque nos dados dos números que quer manter na mesa: o resto volta para a cumbuca. Dá para parar antes e marcar.'],
['🔢 Números','Ás (1), Duque (2), Terno (3), Quadra (4), Quina (5) e Sena (6): vale a soma dos dados daquele número. Ex.: 3 dados com 6 = 18 pontos.'],
['🃏 Combinadas','Full: 3 iguais + 2 iguais de outro número. Seguida: 1-2-3-4-5 ou 2-3-4-5-6. Quadrada: 4 iguais + 1 diferente. General: 5 dados iguais.'],
['⭐ Pontos','Full 10 · Seguida 20 · Quadrada 30 · General 40. "De boca" (quando os cinco dados são lançados juntos, em qualquer uma das três tentativas) vale mais: Full 15 · Seguida 25 · Quadrada 35 · General 80. General de boca vence a partida na hora se a casa ainda estiver livre.'],
['🎲 Cantar em baixo','Antes de cada jogada, ative Cantar em baixo para contar a face oposta dos dados lançados (1 ↔ 6, 2 ↔ 5, 3 ↔ 4). Os dados mantidos não mudam. A opção se desativa após cada lançamento.'],
['🪙 Fichas','Reivindique 5.000 fichas no menu a cada 24 horas. Nas salas online, todos contribuem com a mesma entrada ao começar. O vencedor recebe o pote virtual; empates dividem o valor. Os modos locais e contra a máquina são gratuitos.'],
['✍️ Marcar','No fim das jogadas, escolha onde marcar. Cada casa só vale uma vez. Sem jogada boa? Corte uma casa (*, vale 0 ponto), inclusive o General. Uma casa cortada não pode ser usada novamente.']];
const FC=RULES.map(([h,t],i)=>{const d=document.createElement('div');d.className='fc';const a=document.createElement('h3'),p=document.createElement('p');a.textContent=h;p.textContent=t;d.append(a,p);d.onclick=()=>fanSel(i);$('fcs').appendChild(d);return d});
function fanSel(s){FC.forEach((c,i)=>{const d=i-s;c.style.transform=d?'translateX('+d*34+'px) rotate('+Math.max(-50,Math.min(50,d*13))+'deg)':'translateY(-26px) scale(1.04)';c.style.zIndex=10-Math.abs(d)})}
function fanOpen(){$('om').style.display='none';$('fan').style.display='flex';FC.forEach((c,i)=>{c.style.transition='none';c.style.transform='none';c.style.zIndex=10-i});setTimeout(()=>{FC.forEach(c=>c.style.transition='');fanSel(0)},40)}
$('rl').onclick=fanOpen;$('rl2').onclick=fanOpen;$('fx').onclick=()=>{$('fan').style.display='none'};
const COSMETICS=[
 ['classic','Mesa clássica','theme',0,0xffffff],['burgundy','Bordô','theme',350,0xb33744],['navy','Azul noturno','theme',350,0x467cde],['rustic','Rústica','theme',350,0xa3a157],
 ['ivory','Marfim','dice',0,0xffffff],['obsidian','Ônix','dice',300,0xa3a9b2],['amber','Âmbar','dice',300,0xf2ba66],
 ['leather','Couro clássico','cup',0,0xffffff],['walnut','Castanho','cup',250,0xb6a08c],['midnight','Couro noturno','cup',250,0x596f83]
];
let profile=null,clubData=null,clubPeriod='all',clubTab='profile',clubBusy=false,watchCode='',watchTimer=null,watchToken=0,watchVersion=-1;
const tiers=x=>x>=10000?'Lendário':x>=5000?'Diamante':x>=2500?'Ouro':x>=1000?'Prata':'Bronze';
function applyCosmetics(p){
 if(!p)return;
 const theme=p.selected_theme||'classic',dice=p.selected_dice||'ivory',cup=p.selected_cup||'leather';
 chosenFelt=theme;chosenCup=cup;
 if(salon.resin)salon.resin.color.setHex(dice==='obsidian'?0x566276:dice==='amber'?0xf1a351:0xffeed0);
 DMAT.forEach(m=>{m.color.setHex(COSMETICS.find(x=>x[0]===dice)?.[4]||0xffffff);m.roughness=dice==='obsidian'?.22:.32});
 if(cup!=='leather')cOut.material.color.setHex(COSMETICS.find(x=>x[0]===cup)?.[4]||0xffffff);
 tailorTable();dirtyClub()

}
function elNode(tag,label,cls){const e=document.createElement(tag);if(label!==undefined)e.textContent=label;if(cls)e.className=cls;return e}
function clubButton(label,handler){const b=elNode('button',label,'clubBtn');b.type='button';b.onclick=handler;return b}
function clubRow(title,subtitle){const row=elNode('div',undefined,'clubRow'),txt=elNode('div');txt.append(elNode('strong',title),elNode('small',subtitle));row.append(txt);return row}
function clubMsg(msg){$('clubStatus').textContent=msg||''}
async function clubRPC(name,args){await authOnline();return rpc(name,args)}
async function refreshClub(){
 if(clubBusy)return;clubBusy=true;clubMsg('Carregando…');
 try{profile=await clubRPC('bozo_profile',{});applyCosmetics(profile);clubData=await clubRPC('bozo_club',{p_period:clubPeriod});if(memberId&&clubTab==='profile')clubData.history=await clubRPC('bozo_recent_matches',{});renderClub();clubMsg('')}
 catch(e){clubMsg(onlineError(e))}
 finally{clubBusy=false}
}
async function clubAct(name,args){if(clubBusy)return;clubBusy=true;clubMsg('Aguarde…');try{
  const r=await clubRPC(name,args);if(name==='bozo_profile'||name==='bozo_cosmetic'){profile=r;applyCosmetics(profile);if(name==='bozo_cosmetic')loadWallet()}
  clubData=await clubRPC('bozo_club',{p_period:clubPeriod});if(memberId&&clubTab==='profile')clubData.history=await clubRPC('bozo_recent_matches',{});renderClub();clubMsg('');
 }catch(e){clubMsg(onlineError(e))}finally{clubBusy=false}}
function renderClub(){
 const body=$('clubContent');body.replaceChildren();document.querySelectorAll('[data-club]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.club===clubTab)));
 if(!profile||!clubData){body.append(elNode('p','Conecte-se para acessar o clube.'));return}
 if(clubTab==='cup'){showCup(body);return}
 if(clubTab==='profile'){
  if(!memberId){body.append(elNode('h2',nm()),elNode('p','Seu apelido aparece na mesa. As fichas de visitante ficam vinculadas a este navegador. Partidas de visitante não entram no ranking.'));return}
  const p=profile;body.append(elNode('h2',p.avatar+' '+p.name),elNode('p',tiers(p.xp)+' · Nível '+(1+Math.floor(p.xp/100))+' · '+p.xp+' XP'));
  const stats=elNode('div',undefined,'clubStats');
  for(const [n,l] of [[p.matches,'Partidas'],[p.wins,'Vitórias'],[p.matches?Math.round(100*p.wins/p.matches)+'%':'—','Aproveitamento'],[p.best,'Recorde'],[p.general,'Generais de boca'],[p.streak,'Vitórias seguidas']]){
    const d=elNode('div');d.append(elNode('b',String(n)),elNode('small',l));stats.append(d);
  }body.append(stats);
  const name=elNode('input');name.value=p.name;name.maxLength=12;name.placeholder='Nome do jogador';
  const avatar=elNode('select');for(const a of ['♟','🎲','🦊','🦁','🐺','🏆','⚡','🎯']){const o=elNode('option',a);o.value=a;avatar.append(o)}avatar.value=p.avatar;
  const label=elNode('label',undefined,'clubCheck'),check=elNode('input');check.type='checkbox';check.checked=p.visible;label.append(check,document.createTextNode('Aparecer no ranking e na lista online'));
  body.append(name,avatar,label,clubButton('Salvar perfil',async()=>{await clubAct('bozo_profile',{p_name:name.value,p_avatar:avatar.value,p_visible:check.checked});if(profile)$('nm').value=profile.name}));
  body.append(elNode('small','Histórico de partidas online concluídas com esta conta.'));
  const achievements=[p.wins>=1?'🏅 Primeira vitória':null,p.wins>=10?'🏆 Dez vitórias':null,p.general>=1?'🎲 General de boca':null,p.streak>=3?'🔥 Três vitórias seguidas':null,p.best>=200?'⭐ 200 pontos':null].filter(Boolean);
  body.append(elNode('h3','Conquistas'),elNode('p',achievements.join(' · ')||'Conclua suas primeiras partidas para desbloquear conquistas.'));
  body.append(elNode('h3','Últimas partidas'));
  const matches=clubData.history||[];if(!matches.length)body.append(elNode('p','Ainda não há partidas registradas.'));
  matches.forEach(m=>{const row=clubRow(m.abandoned?'Desistência':m.won?'Vitória':'Derrota',new Date(m.played_at).toLocaleDateString('pt-BR')+' · '+m.points+' pontos');row.append(elNode('b','+'+m.xp+' XP'));body.append(row)});
 }else if(clubTab==='ranking'){
  const filter=elNode('div',undefined,'clubActions');for(const [k,l] of [['week','Semana'],['month','Mês'],['all','Geral']]){const b=clubButton(l,()=>{clubPeriod=k;refreshClub()});b.setAttribute('aria-pressed',String(clubPeriod===k));filter.append(b)}body.append(filter);
  if(!clubData.ranking.length)body.append(elNode('p','Nenhum jogador no ranking ainda. Ative a visibilidade no perfil e conclua partidas online.'));
  clubData.ranking.forEach((p,i)=>{const r=clubRow((i+1)+'º '+p.avatar+' '+p.name,tiers(p.xp)+' · '+p.wins+' vitórias');r.append(elNode('b',p.xp+' XP'));body.append(r)});
 }else if(clubTab==='rooms'){
  body.append(elNode('p','Salas públicas permitem entrar ou assistir. Salas privadas não aparecem aqui.'));
  if(!clubData.rooms.length)body.append(elNode('p','Nenhuma sala pública disponível.'));
  clubData.rooms.forEach(r=>{const row=clubRow(r.host+' · '+r.code,r.players+'/4 jogadores · '+r.stake+' fichas · '+(r.status==='waiting'?'Aguardando':'Em jogo'));if(r.status==='waiting'&&r.players<4)row.append(clubButton('Entrar',()=>{closeClub();$('cd').value=r.code;enterOnline(false)}));if(r.status==='playing')row.append(clubButton('Assistir',()=>watchRoom(r.code)));body.append(row)});
 }else if(clubTab==='friends'){
  const f=elNode('input');f.placeholder='Código de amigo';body.append(clubButton('Copiar meu código',async()=>{try{await navigator.clipboard.writeText(profile.friend_code);clubMsg('Código copiado!')}catch(e){clubMsg(profile.friend_code)}}),f,clubButton('Enviar convite',()=>clubAct('bozo_friend',{p_code:f.value.trim(),p_action:'request'})));
  body.append(elNode('h3','Amigos'));
  clubData.friends.forEach(p=>{const row=clubRow(p.avatar+' '+p.name,p.accepted?(p.online?'Online':'Offline'):(p.incoming?'Convite recebido':'Convite enviado'));if(!p.accepted&&p.incoming)row.append(clubButton('Aceitar',()=>clubAct('bozo_friend',{p_code:p.friend_code,p_action:'accept'})));row.append(clubButton(p.accepted?'Remover':'Cancelar',()=>clubAct('bozo_friend',{p_code:p.friend_code,p_action:'remove'})));body.append(row)});
  body.append(elNode('h3','Jogadores online'));clubData.online.forEach(p=>{const row=clubRow(p.avatar+' '+p.name,'Disponível');row.append(clubButton('Adicionar',()=>clubAct('bozo_friend',{p_code:p.friend_code,p_action:'request'})));body.append(row)});
 }else if(clubTab==='shop'){
  body.append(elNode('p','Itens exclusivamente visuais. Fichas fictícias, sem valor em dinheiro.'));
  for(const [id,title,kind,price,color] of COSMETICS){const selected=profile['selected_'+kind]===id,owned=profile.owned.includes(id),row=clubRow(title,kind==='theme'?'Mesa':kind==='dice'?'Dados':'Cumbuca');const sample=elNode('span',kind==='dice'?'⚄':kind==='cup'?'◕':'▰','swatch');sample.style.backgroundColor='#'+color.toString(16).padStart(6,'0');row.prepend(sample);
    const b=clubButton(selected?'Equipado':owned?'Equipar':price+' fichas',()=>{if(owned||window.confirm('Desbloquear '+title+' por '+price+' fichas virtuais?'))clubAct('bozo_cosmetic',{p_item:id,p_buy:!owned})});b.disabled=selected;row.append(b);body.append(row);}
 }
}
function openClub(){$('clubOverlay').style.display='flex';refreshClub()}
function closeClub(){$('clubOverlay').style.display='none'}
$('clubOpen').onclick=openClub;$('clubClose').onclick=closeClub;$('clubRefresh').onclick=refreshClub;
document.querySelectorAll('[data-club]').forEach(b=>b.onclick=()=>{clubTab=b.dataset.club;renderClub();refreshClub()});
async function loadProfile(){try{profile=await clubRPC('bozo_profile',{});applyCosmetics(profile);if(memberId&&!$('nm').value&&profile.name!=='Jogador'&&!profile.name.includes('@')){$('nm').value=profile.name;$('nm').oninput()}}catch(e){}}
function stopWatch(){watchToken++;clearInterval(watchTimer);watchTimer=null;watchCode='';watchVersion=-1;$('watchHud').style.display='none'}
async function watchRoom(c){if(G||pending)return;closeClub();watchCode=c;watchVersion=-1;const t=++watchToken;unsub.push(stopWatch);
 const poll=async()=>{if(busy||writing)return;try{const r=await clubRPC('bozo_watch',{p_code:c});if(t!==watchToken||Number(r.version)<=watchVersion)return;watchVersion=Number(r.version);
 const was=G;G=r.state;if(!was||(was.over&&!G.over)){begin();$('watchHud').style.display='block'}else if(G.seq!==was.seq&&G.rl?.length&&!busy&&!writing){V=G.turn;play()}else if(!busy&&!writing){syncDice();drawNB();ui()}if(G.over&&!busy&&!writing)showEnd();
 }catch(e){if(t===watchToken){menu();$('er').textContent=onlineError(e)}}};await poll();if(t===watchToken)watchTimer=setInterval(poll,3000)}
$('watchExit').onclick=menu;

let celebrationTimer=null;
function celebrate(label,duration=1800,party=false){const e=$('celebrate');e.textContent=label;e.style.display='block';if(party&&!matchMedia('(prefers-reduced-motion: reduce)').matches){for(let i=0;i<12;i++){const p=elNode('i',undefined,'confetti');p.style.cssText='--dx:'+Math.round(Math.cos(i*2.4)*150)+'px;--dy:'+Math.round(Math.sin(i*2.4)*90+50)+'px;--h:'+(i*39)+';--r:'+(i*73)+'deg';e.append(p)}}clearTimeout(celebrationTimer);celebrationTimer=setTimeout(()=>e.style.display='none',duration)}
function celebrateMark(k,pts){const label={fu:'Full',seg:'Seguida',qd:'Quadrada',gen:'General'}[k];celebrate((pts===80?'🏆 GENERAL DE BOCA':label)+' · '+pts+' pontos',pts===80?2500:1800,pts===80);const a=ac();if(a){const t=a.currentTime;[392,523,659].forEach((f,i)=>thump(t+i*.12,f,.06))}}
document.querySelectorAll('#reactBar button').forEach(b=>b.onclick=()=>{if(code&&!pending)onlineAction('chat',b.textContent)});
$('inviteLink').onclick=async()=>{const url=location.origin+'/?sala='+encodeURIComponent(code);try{if(navigator.share)await navigator.share({title:'Bozó 3D',url});else await navigator.clipboard.writeText(url);$('inviteLink').textContent='Convite compartilhado!'}catch(e){$('inviteLink').textContent='Código: '+code}};
try{const invite=new URLSearchParams(location.search).get('sala');if(invite&&/^(?:[A-Z0-9]{4}|[A-Z0-9]{8})$/.test(invite))$('cd').value=invite}catch(e){}
for(let i=0;i<5;i++)place(i);drawNB();ui();startHall();setInterval(paintWallet,1000);
setInterval(()=>{if(home.dataset.page==='play'&&document.visibilityState==='visible'&&profile)clubRPC('bozo_profile',{}).then(p=>{profile=p}).catch(()=>{})},90000);
let lab=null;let lastShadowFrame=-100,lastFrame=performance.now(),lastRender=0,lastAdjust=0,slowFrames=0,fastFrames=0;
(function loop(){requestAnimationFrame(loop);
 const now=performance.now();
 if(document.hidden||(!G&&$('lobbyHome').style.display!=='none'&&$('ov').style.display!=='none')){lastFrame=now;return}
 if(graphicsUnavailable)return;
 if(compatibleMode){if(R_&&(now-start)/1000>=TT)done();if(writing)writeFrame((now-writing.started)/1000);return}
 const framePeriod=smallDevice?1000/30:1000/60;
 if(now-lastFrame<framePeriod-2)return;
 const delta=Math.min(100,Math.max(1,now-lastFrame));lastFrame=now;
 const tg=G?ang(seatOf(Math.min(writing&&G.mode==='local'?writing.player:V,G.players.length-1))):0,d=((tg-camA+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 if(!slide.length&&!frameDirty&&!busy&&!writing&&!puff&&now-lastRender<65&&Math.abs(d)<.001&&Math.abs(camZoom-rollZoom())<.002&&Math.abs(camFocus-cameraFocusTarget())<.01)return;
 if(slide.length){
  slide=slide.filter(({i,from,to,at})=>{const t=ss(0,235,now-at),m=DM[i];m.position.lerpVectors(from,to,t);m.position.y+=.12*Math.sin(t*Math.PI);RING[i].position.set(m.position.x,m.position.y-SZ/2+.03,m.position.z);return t<1});shadowDirty=true
 }
 const avatarsMoving=stagePeople(now),decorMotion=updateDecor(now)||avatarsMoving;
 const motion=slide.length>0||Math.abs(camZoom-rollZoom())>.002||!!R_||!!writing||Math.abs(d)>.001||Math.abs(camFocus-cameraFocusTarget())>.01||decorMotion;
 if(!motion&&!frameDirty&&(!actors.length||now-lastRender<125)&&!shadowDirty)return;
 if(motion)camA+=d*(1-Math.pow(.92,delta/16.67));
 camUpdate();
 if(R_){
  if(physicsJob?.dice===R_){
   if(now-physicsJob.since>2800)finishPhysics(physicsJob,null);
   else if(now-start>660)start=now-660;
  }
  const t=(now-start)/1000;if(t>=TT)done();else anim(t);shadowDirty=true
 }
 if(writing){writeFrame((now-writing.started)/1000);shadowDirty=true}
 if(motion){
  if(delta>framePeriod*1.46){slowFrames++;fastFrames=0}else if(delta<framePeriod*1.15){fastFrames++;slowFrames=Math.max(0,slowFrames-1)}
  if(now-lastAdjust>1600&&(slowFrames>7||fastFrames>130)){
   const next=slowFrames>7?Math.max(Math.min(maxDpr,.82),renderDpr*.87):Math.min(maxDpr,renderDpr+.07);
   if(Math.abs(next-renderDpr)>.04){renderDpr=next;ren.setPixelRatio(renderDpr);frameDirty=true}
   slowFrames=fastFrames=0;lastAdjust=now;
  }
 }
 // Resolution does not jump back up after each throw. Update expensive
 // shadow maps less frequently than the scene, while dice contact shadows follow every frame.
 if(shadowDirty&&now-lastShadowFrame>=(smallDevice&&quality!==3?132:88)){ren.shadowMap.needsUpdate=true;shadowDirty=false;lastShadowFrame=now}
 potLabel.rotation.z=camA-pot3D.rotation.y;updateShadows();try{if(lab)lab.render(now);else ren.render(sc,cam);bozoMonitor.frame(now,!!R_)}catch(e){bozoMonitor.problem();console.warn('Falha da renderização 3D; usando modo leve.',e);activateCompatible()}lastRender=now;frameDirty=false;
 if(statsOn){frameCount++;if(now-frameTime>900){$('meter').textContent=Math.round(1000*frameCount/(now-frameTime))+' FPS · '+ren.info.render.calls+' chamadas · '+ren.info.memory.textures+' texturas';frameCount=0;frameTime=now}}
})();
if($('avatarOpen')?.addEventListener&&document.querySelector){
 const modal=$('customize'),panel=$('features');let previewActor,stage,lens;
 function refreshPreview(){
  if(compatibleMode||graphicsUnavailable)return;
  if(!preview){
   preview=new T.WebGLRenderer({canvas:$('portrait'),alpha:true,antialias:true});preview.setSize(460,406,false);preview.outputEncoding=T.sRGBEncoding;
   stage=new T.Scene();lens=new T.PerspectiveCamera(30,460/406,.1,50);lens.position.set(1,4.38,9);lens.lookAt(0,4.13,0);
   const light=new T.DirectionalLight(0xfff3dc,1.48);light.position.set(-3,6,5);stage.add(light,new T.HemisphereLight(0xfff9ee,0xb2bacc,.86));
  }
  discardActor(previewActor);previewActor=person(look);stage.add(previewActor.root);preview.render(stage,lens);
  const tile=$('faceTile');tile.getContext('2d').drawImage($('portrait'),27,0,406,406,0,0,240,240);$('faceFallback').hidden=true
 }
 salon.preview=refreshPreview;
 styleFields.forEach(([title,...choices],i)=>{
 const label=document.createElement('label'),input=document.createElement('select');label.textContent=title;
 choices.forEach((v,j)=>input.add(new Option(v,j)));input.value=look[i];input.onchange=()=>{look=look.slice(0,i)+input.value+look.slice(i+1);try{localStorage.setItem('bozo-look:'+(memberId||'guest'),look)}catch{}refreshPreview()};
 label.appendChild(input);panel.appendChild(label)
 });
 $('avatarOpen').onclick=()=>{modal.showModal();refreshPreview()};
 $('avatarDone').onclick=()=>modal.close()
}

if(!compatibleMode&&!graphicsUnavailable&&typeof fetch==='function')salon.ready=loadClub();

// Palette, metal, upholstery, cup leather, accent, bounce lighting and panorama.
const roomsArt={
 club:{band:-1,felt:'#115741',rail:0x533328,wood:0xd6a17a,metal:0xdaa85f,cup:0x9e5d3b,ink:'#f2ce89',shade:'#170e0a',sun:0xffecd1,sky:0xd1e8ff,edge:0xffcf90},
 bar:{band:0,felt:'#006864',rail:0x934623,wood:0xe8aa56,metal:0xdd9150,cup:0x914924,ink:'#ffe6a6',shade:'#24140d',sun:0xffe4bd,sky:0xbde2de,edge:0xffb552},
 gold:{band:1,felt:'#81213a',rail:0x321c29,wood:0x47252a,metal:0xffc156,cup:0x6b2730,ink:'#ffce63',shade:'#200810',sun:0xffe7be,sky:0xffd6c1,edge:0xffc04a},
 farm:{band:2,felt:'#586633',rail:0x834928,wood:0xebc797,metal:0xbf8448,cup:0xb7733c,ink:'#ffe1a3',shade:'#23160d',sun:0xffe9be,sky:0xd3edff,edge:0xff934e},
 city:{band:3,felt:'#19396c',rail:0x20283c,wood:0x4c5364,metal:0xbcdcff,cup:0x313952,ink:'#85dfff',shade:'#06132c',sun:0xe7edff,sky:0x95cfff,edge:0xda98ff}
};
let roomImage=null,roomLoading=false,chosenFelt='classic',chosenCup='leather';
function fabricEdge(g,S,inset){
 g.beginPath();
 for(const p of loopRim){
  const x=S*(.5+(p.x-inset*p.nx)/22),y=S*(.5+(p.z-inset*p.nz)/22);
  if(!p.d)g.moveTo(x,y);else g.lineTo(x,y)
 }
 g.closePath()
}
function tailorTable(){
 if(lab)lab.restoreFinish();
 const art=roomsArt[sceneName],key=sceneName+'-'+chosenFelt;
 RM.color.setHex(art.rail);woodMat.color.setHex(art.wood);brass.color.setHex(art.metal);
 RM.clearcoat=sceneName==='gold'?.33:sceneName==='farm'?.065:.16;
 woodMat.roughness=sceneName==='farm'||chosenFelt==='rustic'?.58:.31;
 if(chosenCup==='leather')cOut.material.color.setHex(art.cup);
 if(lab)lab.refreshFinish();
 const fabric={burgundy:'#832f40',navy:'#173d66',rustic:'#6d6940'}[chosenFelt]||art.felt;
 const css=$('compatGame').style;css.setProperty('--game-felt',fabric);css.setProperty('--game-trim',art.ink);css.setProperty('--game-rail','#'+RM.color.getHexString());
 if(felt.userData.theme===key)return;
 const S=feltCanvas.width,g=canvas(S,S).getContext('2d');g.drawImage(feltCanvas,0,0);
 g.globalCompositeOperation='color';g.fillStyle=fabric;g.fillRect(0,0,S,S);
 g.globalCompositeOperation='soft-light';g.fillRect(0,0,S,S);g.globalCompositeOperation='source-over';
 for(const [inset,width,col] of [[0,1.12,'#02060a24'],[0,.57,'#03080639'],[0,.25,'#0006'],[.29,.022,art.ink+'a0'],[.41,.017,art.ink+'90']]){
  fabricEdge(g,S,inset);g.lineWidth=S*width/22;g.strokeStyle=col;if(inset===.41)g.setLineDash([S*.005,S*.003]);g.stroke()
 }
 g.setLineDash([]);g.translate(S*.5,S*.5);g.scale(S/22,S/22);
 g.strokeStyle=g.fillStyle=art.ink;g.lineWidth=.032;g.lineCap='round';g.lineJoin='round';
 // Four damask prints, fired into the texture only on a material change.
 for(let k=0;k<4;k++){
  g.save();g.translate(0,-4.15);g.scale(.84,.84);g.globalAlpha=.34;
  const path=(a)=>{g.beginPath();for(const [x,y] of a)g.lineTo(x,y);g.stroke()};
  if(sceneName==='gold'){
   for(let j=-4;j<=4;j++){const a=j*.29;path([[0,.63],[Math.sin(a)*1.28,.63-Math.cos(a)*1.28]])}
   for(const r of [1.02,1.27]){g.beginPath();g.arc(0,.63,r,-2.74,-.40);g.stroke()}
  }else if(sceneName==='city'){
   path([[-1.6,.4],[-1.3,.4],[-1.3,-.15],[-.88,-.15],[-.88,-.42],[-.48,-.42],[-.48,.4],[-.28,.4],[-.28,-.7],[0,-.98],[.28,-.7],[.28,.4],[.54,.4],[.54,-.34],[.96,-.34],[.96,.02],[1.3,.02],[1.3,.4],[1.6,.4]]);
   path([[-1.4,.58],[1.4,.58]]);path([[0,-1.25],[0,.28]])
  }else if(sceneName==='farm'){
   g.lineWidth=.18;g.beginPath();g.arc(0,-.05,.66,-.54,Math.PI+.54);g.stroke();g.lineWidth=.035;
   for(const j of [-1,1]){path([[j*.86,.45],[j*1.38,-.55]]);for(let t=0;t<4;t++)path([[j*(.86+t*.13),.21-t*.25],[j*(.92+t*.13),.32-t*.25],[j*(1.12+t*.13),.34-t*.25]])}
  }else if(sceneName==='bar'){
   for(let j=0;j<8;j++){g.beginPath();g.ellipse(.5,0,.4,.13,0,0,Math.PI*2);g.stroke();g.rotate(Math.PI/4)}
   path([[-1.13,0],[0,-1.13],[1.13,0],[0,1.13],[-1.13,0]])
  }else{
   for(const j of [-1,1]){g.save();g.scale(j,1);g.beginPath();g.arc(0,-.3,1.07,.05,1.43);g.stroke();for(let m=0;m<7;m++){g.beginPath();g.ellipse(1.04,-.24,.125,.06,-.6,0,Math.PI*2);g.fill();g.rotate(.188)}g.restore()}
   path([[-.44,-.42],[0,-.68],[.44,-.42],[.44,.12],[0,.37],[-.44,.12],[-.44,-.42],[0,-.17],[.44,-.42]]);path([[0,-.17],[0,.37]])
  }
  g.restore();g.rotate(Math.PI/2)
 }
 const prev=felt.material.map;felt.material.map=tex(g.canvas);prev?.dispose();felt.userData.theme=key;dirtyClub()
}
function paintVenue(){
 const art=roomsArt[sceneName],a=innerWidth/innerHeight;
 const src=art.band<0?backdrop?.image:roomImage;
 if(!src)return;
 const key=sceneName+'-'+a.toFixed(2);
 if(sc.background?.userData?.venue===key)return;
 const W=smallDevice?960:1536,H=Math.min(1700,Math.round(W/Math.max(.7,a))),c=canvas(W,H),g=c.getContext('2d');
 g.fillStyle=art.shade;g.fillRect(0,0,W,H);
 const h=H*(a<.85?.49:.44),band=src.height/4;
 const sy=art.band<0?0:art.band*band+2,sh=art.band<0?src.height:band-4;
 const crop=Math.min(src.width,sh*(innerWidth/(innerHeight*h/H))*1.15);
 const shift=sceneName==='farm'?.79:sceneName==='bar'?.67:sceneName==='city'?.68:.5;
 const sx=(src.width-crop)*shift;
 g.save();g.filter='blur('+(smallDevice?1.15:1.85)+'px)';
 g.drawImage(src,sx,sy,crop,sh,-5,-4,W+10,h+10);
 g.translate(0,h*2);g.scale(1,-1);g.globalAlpha=.24;g.filter='blur(16px)';g.drawImage(src,sx,sy,crop,sh,-5,-4,W+10,h+12);g.restore();
 const dark=g.createLinearGradient(0,0,0,H);for(const [p,v] of [[0,.18],[.18,.04],[h/H*.83,.30],[h/H,.94],[.67,.5],[1,.98]])dark.addColorStop(p,art.shade+Math.round(v*255).toString(16).padStart(2,'0'));
 g.fillStyle=dark;g.fillRect(0,0,W,H);
 const fade=g.createRadialGradient(W*.5,H*.24,0,W*.5,H*.24,W*.67);fade.addColorStop(0,'#0000000a');fade.addColorStop(.83,'#00000055');fade.addColorStop(1,'#00000090');g.fillStyle=fade;g.fillRect(0,0,W,H);
 const prev=sc.background,t=tex(c);t.encoding=T.LinearEncoding;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.userData={venue:key};sc.background=t;floor.visible=false;if(prev?.isTexture)prev.dispose();dirtyClub()
}
let venueResize;
addEventListener('resize',()=>{clearTimeout(venueResize);venueResize=setTimeout(paintVenue,150)});
function setScene(name){
 if(!Object.hasOwn(roomsArt,name))return;
 sceneName=name;$('roomScene').value=name;
 const {sun,sky,edge,band}=roomsArt[name];L.color.setHex(sun);fill.color.setHex(sky);rim.color.setHex(edge);
 if(band>=0&&!roomImage&&!roomLoading){
  roomLoading=true;const image=new Image();
  image.onload=()=>{roomImage=image;roomLoading=false;paintVenue()};image.onerror=()=>{roomLoading=false};image.src=clubUrl('ambientes.webp')
 }
 tailorTable();paintVenue();dirtyClub()
}
setScene(sceneName);

$('roomScene').onchange=async()=>{const name=$('roomScene').value;try{if(!isHost||!await rpc('bozo_ambience',{p_room:code,p_scene:name}))throw Error();setScene(name)}catch{$('roomScene').value=sceneName;showOnlineError('Não foi possível trocar o ambiente.')}}
$('statsToggle').onclick=()=>{statsOn=!statsOn;$('meter').hidden=!statsOn;frameCount=0;frameTime=performance.now();$('statsToggle').textContent=statsOn?'Ocultar desempenho':'Mostrar desempenho';frameDirty=true};
let chargeLabel='Jogar';
const chargeLevel=ms=>Math.max(0,Math.min(1,ms/1050));
function cancelCharge(){
 if(!charge)return;
 cancelAnimationFrame(charge.frame);charge=null;
 $('power').hidden=true;if($('roll').textContent==='Força máxima')$('roll').textContent=chargeLabel;
}
function chargeTick(){
 if(!charge)return;
 const level=chargeLevel(performance.now()-charge.at);
 $('power').value=level;
 $('power').style.accentColor=level<.33?'#75cfff':level<.75?'#ffd263':'#ff9147';
 if(level<1)charge.frame=requestAnimationFrame(chargeTick);else $('roll').textContent='Força máxima'
}
$('roll').onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary||charge||$('roll').disabled)return;
 $('roll').setPointerCapture(e.pointerId);
 chargeLabel=$('roll').textContent;charge={id:e.pointerId,at:e.timeStamp,frame:0};
 $('power').hidden=false;chargeTick()
};
$('roll').onpointercancel=$('roll').onlostpointercapture=e=>{if(e.pointerId===charge?.id)cancelCharge()};
window.addEventListener('blur',cancelCharge);
$('roll').onpointerup=e=>{
 if(!charge||charge.id!==e.pointerId)return;
 const power=chargeLevel(e.timeStamp-charge.at),b=$('roll').getBoundingClientRect();
 cancelCharge();
 if(!$('roll').disabled&&e.clientX>=b.left-16&&e.clientX<=b.right+16&&e.clientY>=b.top-16&&e.clientY<=b.bottom+16)doRoll(false,power)
};
$('roll').oncontextmenu=e=>e.preventDefault();
async function showCup(body){
 const panel=elNode('div','Carregando…');body.append(panel);
 try{
 const {daily,cup,rivals}=await clubRPC('bozo_cup',{});panel.replaceChildren(elNode('h3','Missões de hoje'));
 for(const [i,target,label] of [[0,3,'Terminar 3 partidas'],[1,1,'Vencer uma partida'],[2,150,'Fazer 150 pontos em uma partida']]){
 const row=clubRow(label,daily[i]>=target?'✓ Concluída':daily[i]+' de '+target);const progress=elNode('progress');progress.max=target;progress.value=daily[i];row.append(progress);panel.append(row)}
 panel.append(elNode('h3','Copa semanal'),elNode('p','Soma das três melhores partidas online da semana, sem desistências. Ative a visibilidade no perfil para participar. Reinicia segunda-feira, pelo horário de Campo Grande.'));
 if(!cup.length)panel.append(elNode('p','Ainda não há participantes.'));
 cup.forEach((r,i)=>panel.append(clubRow((i+1)+'º '+r.name+(r.mine?' · Você':''),r.pts+' pontos · '+r.games+'/3 partidas')));
 panel.append(elNode('h3','Confrontos com amigos'));
 if(!rivals.length)panel.append(elNode('p','Jogue com amigos do clube para comparar os resultados.'));
 for(const r of rivals)panel.append(clubRow(r.name+' · '+r.games+' partidas','Vitórias suas e do amigo · '+r.wins+' × '+r.theirs+' | Recordes · '+r.best+' × '+r.other_best))
 }catch{panel.textContent='Não foi possível carregar a Copa. Tente atualizar.'}
}
function stopMic(){voiceStream?.getTracks().forEach(t=>t.stop());voiceStream=null}
$('muteVoice').onclick=()=>{const key=voiceKey;closeVoice();voiceKey=key};
function closeVoice(){
 $('muteVoice').hidden=true;
 voiceActive=false;voiceKey='';if(voiceRecorder?.state==='recording')voiceRecorder.stop();stopMic();
 if(voiceRoom&&sb)sb.removeChannel(voiceRoom).catch(()=>{});voiceRoom=null;
 voicePlayer?.pause();if(voiceURL)URL.revokeObjectURL(voiceURL);voiceURL=null;$('hear').hidden=true;$('voice').textContent='Voz'
}
function joinVoice(){
 if(!voiceKey||!code||voiceRoom)return;
 const key=voiceKey;
 voiceRoom=sb.channel('audio-'+key).on('broadcast',{event:'clip'},({payload})=>{
 if(key!==voiceKey||!voiceActive||typeof payload?.data!=='string'||payload.data.length>125000||!/^data:audio\/(webm|mp4|ogg);base64,[a-zA-Z0-9+/=]+$/.test(payload.data))return;
 let raw;try{raw=atob(payload.data.split(',')[1])}catch{return}if(voiceURL)URL.revokeObjectURL(voiceURL);
 voiceURL=URL.createObjectURL(new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:payload.data.split(';')[0].slice(5)}));
 $('hear').hidden=false;$('hear').onclick=()=>{voicePlayer?.pause();voicePlayer=new Audio(voiceURL);voicePlayer.play().catch(()=>showOnlineError('Áudio incompatível com este navegador.'))}
 }).subscribe()
}
$('voice').onclick=async()=>{
 if(!voiceKey||!code||voicePending)return;
 if(!voiceActive){voiceActive=true;$('muteVoice').hidden=false;joinVoice();$('voice').textContent='🎙 Gravar';celebrate('Voz ligada · toque para gravar até 5 s',2400);return}
 if(voiceRecorder?.state==='recording'){voiceRecorder.stop();return}
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){showOnlineError('Gravação indisponível neste navegador.');return}
 const key=voiceKey,session=voiceRoom;voicePending=true;
 try{
 const stream=await navigator.mediaDevices.getUserMedia({audio:true});if(key!==voiceKey||session!==voiceRoom||!voiceActive){stream.getTracks().forEach(t=>t.stop());return}
 voiceStream=stream;const rec=voiceRecorder=new MediaRecorder(stream,{audioBitsPerSecond:32000}),parts=[];
 rec.ondataavailable=e=>parts.push(e.data);
 rec.onstop=async()=>{
 stream.getTracks().forEach(t=>t.stop());if(key!==voiceKey||session!==voiceRoom||!voiceActive)return;
 $('voice').textContent='🎙 Gravar';const blob=new Blob(parts,{type:rec.mimeType.split(';')[0]});
 if(blob.size>92000||!blob.size){showOnlineError('Tente uma mensagem mais curta.');return}
 const reader=new FileReader();reader.onload=()=>{if(key===voiceKey&&voiceActive)voiceRoom?.send({type:'broadcast',event:'clip',payload:{data:reader.result}})};reader.readAsDataURL(blob)
 };
 rec.start();$('voice').textContent='■ Enviar';setTimeout(()=>{if(rec.state==='recording')rec.stop()},5000)
 }catch{stopMic();showOnlineError('Não foi possível acessar o microfone.')}finally{voicePending=false}
};
// Beta local. A cena original continua responsável por todos os estados da partida.
function createLighting(){
 let advanced=ren.capabilities.isWebGL2&&ren.extensions.has('EXT_color_buffer_float');
 const group=new T.Group();sc.add(group);
 const lamp=new T.MeshStandardMaterial({color:0xd8ab57,metalness:.48,roughness:.21,emissive:0xffa74d,emissiveIntensity:4.6});
 const mask=canvas(128,128),ctx=mask.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [k,c] of [[0,'white'],[.25,'#888'],[.62,'#191919'],[1,'black']])grad.addColorStop(k,c);
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const halo=new T.InstancedMesh(new T.PlaneGeometry(1.18,1.18),new T.MeshBasicMaterial({alphaMap:new T.CanvasTexture(mask),color:0xffb65f,transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending}),16);
 const pinPose=new T.Object3D();
 for(let i=0;i<16;i++){studs.getMatrixAt(i,pinPose.matrix);pinPose.position.setFromMatrixPosition(pinPose.matrix);pinPose.position.y+=.023;pinPose.rotation.x=-Math.PI/2;pinPose.updateMatrix();halo.setMatrixAt(i,pinPose.matrix)}
 group.add(halo);
 const seed=prng(759),coords=[];for(let i=0;i<(smallDevice?100:230);i++)coords.push(seed()*24-12,seed()*10,seed()*17-12);
 const fogGeo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(coords,3));
 const dust=new T.Points(fogGeo,new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float t;varying float a;
 void main(){vec3 p=position;float k=p.x*17.+p.y;
 p.x+=.38*sin(.54*t+k);p.y+=.65*cos(.38*t+k);p.z+=.28*cos(.58*t+k);
 vec4 v=modelViewMatrix*vec4(p,1.);a=(.28+.16*sin(k+t))*(.12+.88*smoothstep(0.,4.,p.y));
 gl_Position=projectionMatrix*v;gl_PointSize=clamp((44.+20.*sin(k))/-v.z,1.,5.);}`,
 fragmentShader:`varying float a;void main(){float f=1.-smoothstep(.05,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.71,.36,f*a);}`}));
 group.add(dust);
 const original=new Map();
 function tune(m,props){
  if(!m)return;if(!original.has(m))original.set(m,Object.fromEntries(Object.keys(props).map(k=>[k,m[k]])));
  Object.assign(m,props);
 }
 let current=false,prevTime=0,lastThrow=null;
 function style(on){
  current=on;group.visible=on;studs.material=on?lamp:brass;
  for(const [m,data] of original)Object.assign(m,data);
  original.clear();
  if(on){
   tune(L,{intensity:1.48});tune(fill,{intensity:.4});tune(rim,{intensity:1.06});
   tune(RM,{roughness:.42,clearcoat:.46,clearcoatRoughness:.32,envMapIntensity:.68});
   tune(woodMat,{roughness:.28,clearcoat:.56,clearcoatRoughness:.23,envMapIntensity:.72});
   tune(cOut.material,{roughness:.46,clearcoat:.29,clearcoatRoughness:.31,envMapIntensity:.55});
   tune(felt.material,{roughness:.91,envMapIntensity:.26});
   tune(brass,{roughness:.23,envMapIntensity:1.12});
   tune(salon.resin,{roughness:.32,clearcoat:.21,clearcoatRoughness:.26,envMapIntensity:.45});
   tune(L.shadow,{normalBias:.017,bias:-.00021});
  }
  prevTime=0;dirtyClub();
 }
 const makeRT=depth=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:depth,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 const hdr=makeRT(true),glow=makeRT(false),soft=makeRT(false);
 hdr.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);
 const lens=new T.OrthographicCamera(-1,1,1,-1,0,2),screen=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2));screen.add(quad);quad.frustumCulled=false;
 const tracks=DM.map(()=>new T.Vector4()),prev=DM.map(()=>new T.Vector3()),point=new T.Vector3();
 const U={src:{value:hdr.texture},depthMap:{value:hdr.depthTexture},lightMap:{value:soft.texture},dir:{value:new T.Vector2()},size:{value:new T.Vector2()},world:{value:new T.Matrix4()},eye:{value:cam.position},track:{value:tracks},moving:{value:false},radius:{value:0},gain:{value:1}};
 const shader=frag=>new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'varying vec2 v;uniform sampler2D src;uniform vec2 dir,size;'+frag});
 const bright=shader(`
 vec3 hot(vec2 p){vec3 c=texture2D(src,p).rgb;return c*smoothstep(1.65,3.4,max(c.r,max(c.g,c.b)));}
 void main(){vec2 d=1./size;gl_FragColor=vec4(.25*(hot(v+d)+hot(v-d)+hot(v+vec2(d.x,-d.y))+hot(v+vec2(-d.x,d.y))),1.);}`);
 const diffuse=shader(`void main(){vec3 c=texture2D(src,v).rgb*.227027;
 c+=.316216*(texture2D(src,v+dir*1.384615).rgb+texture2D(src,v-dir*1.384615).rgb);
 c+=.07027*(texture2D(src,v+dir*3.23077).rgb+texture2D(src,v-dir*3.23077).rgb);
 gl_FragColor=vec4(c,1.);}`);
 const compose=shader(`
 uniform sampler2D depthMap,lightMap;uniform mat4 world;uniform vec3 eye;
 uniform vec4 track[5];uniform bool moving;uniform float radius,gain;
 // Integral of Gaussian scattering along the visible segment of the camera ray.
 float shaft(vec3 ray,float farT,vec3 center,vec3 axis,float width){
  vec3 o=eye-center;vec3 a=(o-axis*dot(o,axis))/width+axis*dot(o,axis)*.105;
  vec3 b=(ray-axis*dot(ray,axis))/width+axis*dot(ray,axis)*.105;
  float s=inversesqrt(dot(b,b)),t=-dot(a,b)*s*s;
  vec3 nearP=a+t*b;
  return exp(-dot(nearP,nearP))*(smoothstep(-1.,1.,(farT-t)/s)-smoothstep(-1.,1.,-t/s))*s;
 }
 void main(){
 vec3 c=texture2D(src,v).rgb;
 if(moving){
  vec2 vel=vec2(0.);float weight=0.;
  for(int i=0;i<5;i++){vec4 tr=track[i];float w=1.-smoothstep(radius*.48,radius,length((v-tr.xy)*size));
   if(w>weight){weight=w;vel=tr.zw*w;}}
  if(length(vel*size)>.55)c=.4*c+.2*(texture2D(src,v-vel*.3).rgb+texture2D(src,v-vel*.65).rgb+texture2D(src,v-vel).rgb);
 }
 vec4 h=world*vec4(v*2.-1.,texture2D(depthMap,v).x*2.-1.,1.);
 vec3 delta=h.xyz/h.w-eye;float d=length(delta);vec3 ray=delta/max(d,.001);
 float fog=shaft(ray,d,vec3(-7.,6.,-6.),normalize(vec3(.52,-1.,.25)),1.85)+.46*shaft(ray,d,vec3(-3.9,6.,-6.),normalize(vec3(.52,-1.,.25)),.64);
 float face=clamp(dot(c,vec3(.25,.65,.1))*2.5,0.,1.);
 float air=smoothstep(1.2,5.,delta.y+eye.y);
 c+=gain*(vec3(1.,.68,.31)*.032*fog*mix(.06,1.,air)+.15*texture2D(lightMap,v).rgb*(.12+.88*face));
 c=max(vec3(0.),(c-.013)*1.028);
 c*=1.-.22*dot(v-.5,v-.5);
 gl_FragColor=linearToOutputTexel(vec4(ACESFilmicToneMapping(c),1.));}`);
 compose.toneMapped=true;
 const dims=new T.Vector2();
 function pass(material,target,input){quad.material=material;U.src.value=input.texture;ren.setRenderTarget(target);ren.render(screen,lens)}
 function render(now){
  if(!current){ren.render(sc,cam);return}
  dust.material.uniforms.t.value=now*.001;
  if(!advanced){ren.render(sc,cam);return}
  ren.getDrawingBufferSize(dims);
  const w=dims.x,h=dims.y;
  if(hdr.width!==w||hdr.height!==h){hdr.userDataChecked=false;hdr.setSize(w,h);glow.setSize(Math.ceil(w/4),Math.ceil(h/4));soft.setSize(glow.width,glow.height);U.size.value.copy(dims)}
  try{
  ren.toneMapping=T.NoToneMapping;
  ren.setRenderTarget(hdr);
  if(!hdr.userDataChecked){const gl=ren.getContext();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('HDR');hdr.userDataChecked=true}
  ren.render(sc,cam);
  U.world.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
  const dt=now-prevTime;
  U.moving.value=!!R_&&lastThrow===R_&&prevTime>0&&dt<90;
  U.radius.value=h*1.25/Math.max(12,cam.position.length());
  for(let i=0;i<5;i++){
   DM[i].getWorldPosition(point).project(cam);point.x=.5+.5*point.x;point.y=.5+.5*point.y;
   const dx=point.x-prev[i].x,dy=point.y-prev[i].y;
   const k=G?.held[i]?0:Math.min(9/Math.max(dt,1),9/Math.max(.001,Math.hypot(dx*w,dy*h)));
   tracks[i].set(point.x,point.y,dx*k,dy*k);prev[i].copy(point)
  }
  prevTime=now;lastThrow=R_;
  pass(bright,soft,hdr);U.dir.value.set(1/glow.width,0);pass(diffuse,glow,soft);
  U.dir.value.set(0,1/glow.height);pass(diffuse,soft,glow);
  ren.toneMapping=T.ACESFilmicToneMapping;pass(compose,null,hdr)
  }catch(e){
   ren.setRenderTarget(null);ren.toneMapping=T.ACESFilmicToneMapping;advanced=false;
   select(false);ren.render(sc,cam)
  }
 }

 function select(on){
  style(on);
  $('lightToggle').setAttribute('aria-pressed',String(on));
  $('lightToggle').textContent=on?(advanced?'Luz HDR · ligada':'Luz suave · ligada'):'Luz original';
  $('lighting').value=on?'studio':'classic';
  if(!on){hdr.dispose();glow.dispose();soft.dispose();hdr.userDataChecked=false}
 }
 function change(on){select(on);try{localStorage.setItem('bozo-lighting',on?'studio':'classic')}catch{}}
 $('lightToggle').onclick=()=>change(!current);
 $('lighting').onchange=()=>change($('lighting').value==='studio');
 select($('lighting').value==='studio');
 return {render,select,restoreFinish(){if(current){style(false);current=true}},refreshFinish(){if(current)style(true)}}
}
if(!compatibleMode&&!graphicsUnavailable){
 try{if(localStorage.getItem('bozo-lighting')==='classic')$('lighting').value='classic'}catch{}
 salon.ready?.then(()=>{
  if(compatibleMode||graphicsUnavailable)return;
  lab=createLighting();$('lightToggle').hidden=false;$('lighting').disabled=false
 }).catch(()=>{ren.setRenderTarget(null);ren.toneMapping=T.ACESFilmicToneMapping;dirtyClub()})
}else{$('lighting').parentElement.hidden=true}
