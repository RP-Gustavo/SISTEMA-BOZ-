import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const temp=await mkdtemp(join(tmpdir(),'bozo-physics-'));
try {
 const source=await readFile('bozo-physics.js','utf8');
 await writeFile(join(temp,'worker.mjs'),source.replace('./vendor/rapier-0.17.3.js','./rapier.mjs'));
 await copyFile('node_modules/@dimforge/rapier3d-compat/rapier.es.js',join(temp,'rapier.mjs'));
let resolve;globalThis.self={postMessage:d=>resolve(d)};
await import(pathToFileURL(join(temp,'worker.mjs')));
const slots=n=>n===1?[[0,-.45,0]]:n===2?[[-.405,-.45,0],[.405,-.45,0]]:n===3?[[-.405,-.45,-.405],[.405,-.45,-.405],[0,-.45,.405]]:n===4?[[0,.36,0],...slots(3)]:[[-.405,.36,0],[.405,.36,0],...slots(3)];
const apply=(v,q)=>{const [x,y,z,w]=q,[a,b,c]=v,ix=w*a+y*c-z*b,iy=w*b+z*a-x*c,iz=w*c+x*b-y*a,iw=-x*a-y*b-z*c;return [ix*w+iw*-x+iy*-z-iz*-y,iy*w+iw*-y+iz*-x-ix*-z,iz*w+iw*-z+ix*-y-iy*-x]};
let maxR=0,minY=99,maxY=-99,runs=0,motion=0,maxTime=0;
for(let n=1;n<=5;n++)for(let seed=0;seed<20;seed++){
 const t=performance.now(),promise=new Promise(r=>resolve=r);
 const bodies=slots(n).map((s,i)=>({x:i%2?.65:-.65,y:3.9,z:1.2,vx:i%2?2:-2,vy:.5,vz:-6-i*.2,delay:i*.11,q:{x:0,y:0,z:0,w:1},ax:{x:5,y:5,z:7}}));
 await self.onmessage({data:{id:seed,slots:slots(n),seed:seed*1514+93,bodies,boxes:[{x:0,y:-.25,z:0,w:11,h:.25,d:11}],piles:[]}});
 const d=await promise;assert(!d.error,d.error);assert.equal(d.shake.length,n);assert.equal(d.tracks.length,n);
 maxTime=Math.max(maxTime,performance.now()-t);
 for(const tr of d.shake){
  assert.equal(tr.length,157);
  motion+=Math.hypot(...tr[75].slice(0,3).map((v,i)=>v-tr[0][i]));
  for(const f of tr){assert(f.every(Number.isFinite));for(let i=0;i<8;i++){const p=apply([i&1?.270:-.270,i&2?.270:-.270,i&4?.270:-.270],f.slice(3));maxR=Math.max(maxR,Math.hypot(p[0]+f[0],p[2]+f[2])+.098);minY=Math.min(minY,p[1]+f[1]-.098);maxY=Math.max(maxY,p[1]+f[1]+.098)}}
 }
 for(const tr of d.tracks)assert(tr.at(-1)[4].every(Number.isFinite));runs++;
}
console.log({runs,maxR,minY,maxY,averageMotion:motion/(runs*3),maxTime});assert(maxR<1.22);assert(minY>-.90);assert(maxY<1.01);

} finally {await rm(temp,{recursive:true,force:true})}
