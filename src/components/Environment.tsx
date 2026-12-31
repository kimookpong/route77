import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { courseBounds, groundAt, roadPose, nearestRoad, BRANCH_START_Z } from '../game/course';

function rng(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function useSurfaceTexture(kind:'asphalt'|'grass'){
  const texture=useMemo(()=>{
    const size=128,data=new Uint8Array(size*size*4),random=rng(kind==='grass'?66:49);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*4,n=random(),large=Math.sin(x*.13)*Math.cos(y*.15)*.5+.5;
      const bump=kind==='asphalt'?50+Math.floor(n*32+large*12):50+Math.floor(n*37+large*21);
      data[i]=kind==='asphalt'?bump:Math.round(bump*.79);
      data[i+1]=kind==='asphalt'?bump+2:Math.round(bump*1.22);
      data[i+2]=kind==='asphalt'?bump+4:Math.round(bump*.57);data[i+3]=255;
    }
    const t=new THREE.DataTexture(data,size,size);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
  },[kind]);
  useEffect(()=>()=>texture.dispose(),[texture]);return texture;
}
export function Terrain(){
  const map=useSurfaceTexture('grass');
  const geometry=useMemo(()=>{
    const b=courseBounds(),width=b.maxX-b.minX,depth=b.maxZ-b.minZ;
    const geo=new THREE.PlaneGeometry(width,depth,Math.ceil(width/3),Math.ceil(depth/3));
    geo.rotateX(-Math.PI/2);geo.translate((b.minX+b.maxX)/2,0,(b.minZ+b.maxZ)/2);
    const p=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,groundAt(x,z)-.05);uv.setXY(i,x/6,z/6);}
    geo.computeVertexNormals();return geo;
  },[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial map={map} color="#d5e0b9" roughness={1}/></mesh>;
}
type Plant={x:number;y:number;z:number;scale:number;kind:number;rotate:number};
export function Forest(){
  const trunk=useRef<THREE.InstancedMesh>(null),crown=useRef<THREE.InstancedMesh>(null),bush=useRef<THREE.InstancedMesh>(null);
  const plants=useMemo(()=>{
    const r=rng(77),data:Plant[]=[];
    for(let z=15;z>-218;z-=1.1){
      for(const side of [-1,1])for(let lane=0;lane<3;lane++){
        const offset=side*(13+lane*9+r()*6);
        if((z>-85&&z<-59&&side===-1)||(z>-192&&z<-164&&side===1))continue;
        const p=roadPose(z+r()*.8,offset);
        if(nearestRoad(p.x,p.z).distance<11)continue;
        data.push({x:p.x,y:groundAt(p.x,p.z),z:p.z,scale:.65+r()*.9,kind:Math.floor(r()*3),rotate:r()*6.28});
      }
    }
    return data;
  },[]);
  useEffect(()=>{
    const dummy=new THREE.Object3D(),color=new THREE.Color();
    plants.forEach((p,i)=>{
      dummy.rotation.set(0,p.rotate,0);dummy.position.set(p.x,p.y+p.scale*2.1,p.z);dummy.scale.set(p.scale*.19,p.scale*4.2,p.scale*.19);dummy.updateMatrix();
      trunk.current?.setMatrixAt(i,dummy.matrix);
      dummy.position.set(p.x,p.y+p.scale*4.5,p.z);dummy.scale.set(p.scale*(p.kind===1?2.8:2),p.scale*(p.kind===2?3.1:1.8),p.scale*2.1);dummy.updateMatrix();
      crown.current?.setMatrixAt(i,dummy.matrix);
      color.set(p.kind===0?'#3c6e32':p.kind===1?'#5b8245':'#2c623e');crown.current?.setColorAt(i,color);
      dummy.position.set(p.x+.9*p.scale,p.y+p.scale*.35,p.z+.6);dummy.scale.set(p.scale*1.1,p.scale*.55,p.scale*.9);dummy.updateMatrix();bush.current?.setMatrixAt(i,dummy.matrix);
      color.set(p.kind===0?'#537a32':'#436a39');bush.current?.setColorAt(i,color);
    });
    for(const m of [trunk.current,crown.current,bush.current])if(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();}
  },[plants]);
  return <>
    <instancedMesh ref={trunk} args={[undefined,undefined,plants.length]}><cylinderGeometry args={[.5,.75,1,6]}/><meshStandardMaterial color="#6e5941" roughness={1}/></instancedMesh>
    <instancedMesh ref={crown} args={[undefined,undefined,plants.length]} castShadow><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#ffffff" roughness={1}/></instancedMesh>
    <instancedMesh ref={bush} args={[undefined,undefined,plants.length]}><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color="#ffffff" roughness={1}/></instancedMesh>
  </>;
}
export function RoadProps(){
  const posts=useRef<THREE.InstancedMesh>(null),rails=useRef<THREE.InstancedMesh>(null);
  const pieces=useMemo(()=>Array.from({length:122},(_,i)=>18-i*1.9).flatMap(z=>[-1,1].filter(side=>!((z>-87&&z<-58&&side===-1)||(z>-195&&z<-165&&side===1)||(Math.abs(z-BRANCH_START_Z)<10&&side===1))).map(side=>({z,side}))),[]);
  useEffect(()=>{
    const o=new THREE.Object3D();
    pieces.forEach(({z,side},i)=>{
      const p=roadPose(z,side*8.6);
      o.position.set(p.x,p.y+.48,p.z);o.rotation.set(0,p.yaw,0);o.scale.set(.15,.96,.15);o.updateMatrix();posts.current?.setMatrixAt(i,o.matrix);
      const a=roadPose(z-.95,side*8.6),b=roadPose(z+.95,side*8.6);
      o.position.set((a.x+b.x)/2,(a.y+b.y)/2+.8,(a.z+b.z)/2);o.rotation.set(0,Math.atan2(a.x-b.x,a.z-b.z),0);o.scale.set(.14,.24,Math.hypot(a.x-b.x,a.z-b.z));o.updateMatrix();rails.current?.setMatrixAt(i,o.matrix);
    });
    for(const m of [posts.current,rails.current])if(m){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();}
  },[pieces]);
  return <>
    <instancedMesh ref={posts} args={[undefined,undefined,pieces.length]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#dfe3df" metalness={.25}/></instancedMesh>
    <instancedMesh ref={rails} args={[undefined,undefined,pieces.length]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#abb4b5" metalness={.45} roughness={.4}/></instancedMesh>
  </>;
}

/** Original procedural tropical details: palms and low roadside grass. */
export function TropicalDetails(){
  const stems=useRef<THREE.InstancedMesh>(null),fronds=useRef<THREE.InstancedMesh>(null),grass=useRef<THREE.InstancedMesh>(null);
  const palms=useMemo(()=>{
    const random=rng(171),list:{x:number;y:number;z:number;height:number;angle:number}[]=[];
    for(let z=16;z>-213;z-=3.5)for(const side of [-1,1]){
      if(z>-85&&z<-57||z>-194&&z<-163)continue;
      const p=roadPose(z,side*(12+random()*5));
      if(nearestRoad(p.x,p.z).distance<11)continue;
      list.push({x:p.x,y:groundAt(p.x,p.z),z:p.z,height:4+random()*4.5,angle:random()*Math.PI*2});
    }
    return list;
  },[]);
  const blade=useMemo(()=>{
    const v=new Float32Array([0,0,0, .22,.48,-.06, .05,.88,0, -.15,.45,.08, 0,0,0, .05,.88,0]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(v,3));g.computeVertexNormals();return g;
  },[]);
  const leaf=useMemo(()=>{
    const vertices:number[]=[],indices:number[]=[];
    for(let i=0;i<=10;i++){
      const t=i/10,w=Math.sin(t*Math.PI)*.36,y=Math.sin(t*Math.PI)*.5-t*.9;
      vertices.push(-w,y,t*2.7,0,y+.075,t*2.7,w,y,t*2.7);
      if(i<10){const n=i*3;indices.push(n,n+3,n+1,n+1,n+3,n+4,n+1,n+4,n+2,n+2,n+4,n+5);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
  },[]);
  const grasses=useMemo(()=>{
    const r=rng(381),out:{x:number;y:number;z:number;angle:number;size:number}[]=[];
    for(let z=15;z>-222;z-=.32)for(const side of [-1,1]){
      if(z>-85&&z<-57||z>-194&&z<-163)continue;
      const p=roadPose(z,side*(9.3+r()*5));
      if(nearestRoad(p.x,p.z).distance<8.5)continue;
      out.push({x:p.x,y:groundAt(p.x,p.z),z:p.z,angle:r()*Math.PI*2,size:.15+r()*.4});
    }return out;
  },[]);
  useEffect(()=>{
    const o=new THREE.Object3D(),color=new THREE.Color();
    palms.forEach((p,i)=>{
      o.position.set(p.x,p.y+p.height/2,p.z);o.rotation.set(0,0,.055*Math.sin(p.angle));o.scale.set(.23,p.height,.23);o.updateMatrix();stems.current?.setMatrixAt(i,o.matrix);
      for(let k=0;k<8;k++){
        o.position.set(p.x-p.height*.025*Math.sin(p.angle),p.y+p.height,p.z);o.rotation.set(.07,p.angle+k*Math.PI/4,0);o.scale.setScalar(.7+p.height*.05);o.updateMatrix();fronds.current?.setMatrixAt(i*8+k,o.matrix);
        color.set(k%3===0?'#8a9f4e':'#517942');fronds.current?.setColorAt(i*8+k,color);
      }
    });
    grasses.forEach((p,i)=>{
      o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.angle,0);o.scale.setScalar(p.size);o.updateMatrix();grass.current?.setMatrixAt(i,o.matrix);
      color.set(i%4===0?'#a6aa61':'#7a984f');grass.current?.setColorAt(i,color);
    });
    for(const m of [stems.current,fronds.current,grass.current])if(m){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();}
  },[palms,grasses]);
  useEffect(()=>()=>{blade.dispose();leaf.dispose();},[blade,leaf]);
  return <>
    <instancedMesh ref={stems} args={[undefined,undefined,palms.length]}><cylinderGeometry args={[.35,.52,1,8]}/><meshStandardMaterial color="#9e9675" roughness={1}/></instancedMesh>
    <instancedMesh ref={fronds} args={[leaf,undefined,palms.length*8]}><meshStandardMaterial color="#fff" roughness={.85} side={THREE.DoubleSide}/></instancedMesh>
    <instancedMesh ref={grass} args={[blade,undefined,grasses.length]}><meshStandardMaterial color="#fff" roughness={1} side={THREE.DoubleSide}/></instancedMesh>
  </>;
}
