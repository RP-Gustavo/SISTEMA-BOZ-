// Physics worker: visual simulation only. It never receives or determines scoring faces.
import * as R from './vendor/rapier-0.17.3.js';
const ready=R.init();
const vec=(x,y,z)=>({x,y,z});
const yaw=a=>({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)});
const identity={x:0,y:0,z:0,w:1};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function cup(slots,seed){
 const world=new R.World(vec(0,-17,0)),random=rng(seed);
 try{
  world.timestep=1/120;world.numSolverIterations=7;
  const wall=(x,y,z,hx,hy,hz,rot=identity)=>world.createCollider(R.ColliderDesc.cuboid(hx,hy,hz).setTranslation(x,y,z).setRotation(rot).setFriction(.48).setRestitution(.32));
  // Interior of the leather cup in its own coordinates. A conservative
  // polygonal approximation of the tapered wall keeps every rounded cube inside.
  wall(0,-.907,0,1.25,.065,1.25);
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   for(const [rad,y,h] of [[1.195,-.415,.51],[1.235,.537,.51]])
    wall(rad*Math.cos(a),y,rad*Math.sin(a),.075,h,.174,yaw(-a));
  }
  // During shaking the lip retains the dice. They leave through separate lanes.
  wall(0,1.025,0,1.25,.065,1.25);
  const bodies=slots.map(s=>{
   const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...s).setCcdEnabled(true).setAngularDamping(.65).setLinearDamping(.55));
   world.createCollider(R.ColliderDesc.roundCuboid(.270,.270,.270,.098).setFriction(.44).setRestitution(.34),body);return body
  });
  const tracks=bodies.map(()=>[]);
  for(let k=0;k<=156;k++){
   const t=k/120,amp=Math.min(1,t/.17,(1.3-t)/.22),p=t*20+seed%97;
   if(k){
    world.gravity=vec(amp*(24*Math.sin(p)+8*Math.sin(p*1.91)),-17+amp*31*Math.cos(p*1.36),amp*21*Math.cos(p*.83));
    if(k%14===0)for(const b of bodies)b.applyTorqueImpulse(vec((random()-.5)*.12,(random()-.5)*.12,(random()-.5)*.12),true);
    world.step()
   }
   bodies.forEach((b,i)=>{const p=b.translation(),q=b.rotation();tracks[i].push([p.x,p.y,p.z,q.x,q.y,q.z,q.w])})
  }
  return tracks
 }finally{world.free()}
}
function table(bodies,boxes,piles){
 const world=new R.World(vec(0,-23,0));
 try{
  world.timestep=1/120;world.numSolverIterations=5;
  for(const b of boxes)world.createCollider(R.ColliderDesc.cuboid(b.w,b.h,b.d).setTranslation(b.x,b.y,b.z).setRotation(yaw(b.angle||0)).setFriction(.53).setRestitution(b.elastic??.28));
  for(const {x,z,h,r} of piles)world.createCollider(R.ColliderDesc.cylinder(h/2,r).setTranslation(x,h/2,z).setFriction(.56).setRestitution(.18));
  const tracks=bodies.map(()=>[]),impacts=[],rb=[],prev=[];
  for(let k=0;k<=212;k++){
   if(k)world.step();
   for(let i=0;i<bodies.length;i++){
    const b=bodies[i];
    if(!rb[i]&&k/120>=b.delay){
     const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(b.x,b.y,b.z).setRotation(b.q).setLinvel(b.vx,b.vy,b.vz).setAngvel(b.ax).setCcdEnabled(true).setAngularDamping(1.08).setLinearDamping(.31));
     world.createCollider(R.ColliderDesc.roundCuboid(.41,.41,.41,.15).setFriction(.62).setRestitution(.29),body);rb[i]=body
    }
    if(!rb[i]){tracks[i].push([b.x,b.y,b.z,0]);continue}
    const p=rb[i].translation(),q=rb[i].rotation(),v=rb[i].linvel().y;
    if(prev[i]<-2&&v>prev[i]+2)impacts.push({time:k/120,energy:Math.min(1,-prev[i]/9)});
    prev[i]=v;tracks[i].push([p.x,p.y,p.z,0,[q.x,q.y,q.z,q.w]])
   }
  }
  return {tracks,impacts}
 }finally{world.free()}
}
self.onmessage=async ({data:d})=>{
 try{await ready;const shake=cup(d.slots,d.seed),sim=table(d.bodies,d.boxes,d.piles);self.postMessage({id:d.id,shake,...sim})}
 catch(e){self.postMessage({id:d.id,error:String(e)})}
};
