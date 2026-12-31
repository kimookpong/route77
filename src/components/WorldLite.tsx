import { useEffect, useRef, type RefObject } from 'react';
import type { GameState } from '../game/simulation';
import { roadHeight } from '../game/roadConditions';
import { roadPose, projectedFuel } from '../game/course';

type Point = {x:number;y:number;s:number;depth?:number};
/** Perspective road renderer using ordinary 2D canvas, without an overhead map or WebGL. */
export function WorldLite({game}:{game:RefObject<GameState>}){
  const canvas=useRef<HTMLCanvasElement>(null);
  const fuelZ=projectedFuel().courseZ;
  useEffect(()=>{
    const el=canvas.current;
    if(!el)return;
    const ctx=el.getContext('2d');
    if(!ctx)return;
    let w=1,h=1,raf=0;
    const resize=()=>{
      w=Math.max(1,el.clientWidth);h=Math.max(1,el.clientHeight);
      const dpr=Math.min(window.devicePixelRatio||1,2);
      el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    const obs=new ResizeObserver(resize);obs.observe(el);resize();
    const draw=()=>{
      const {vehicle:v,traffic}=game.current;
      const horizon=h*.39,focal=h*.97,cameraZ=v.z+3.7,cameraY=roadHeight(v.z)+5.4;
      const eye=roadPose(cameraZ,v.x),look=roadPose(v.z-4,v.x);
      const len=Math.hypot(look.x-eye.x,look.z-eye.z)||1,tx=(look.x-eye.x)/len,tz=(look.z-eye.z)/len;
      const project=(x:number,z:number,y=roadHeight(z)):Point=>{
        const p=roadPose(z,x),dx=p.x-eye.x,dz=p.z-eye.z,depth=dx*tx+dz*tz;
        const s=focal/Math.max(1,depth);
        return {x:w/2+(-dx*tz+dz*tx)*s,y:horizon+(cameraY-y)*s,s,depth};
      };
      const poly=(color:string,p:Point[])=>{
        if(p.some(pt=>pt.depth!==undefined&&pt.depth<1))return;
        ctx.fillStyle=color;ctx.beginPath();p.forEach((pt,i)=>i?ctx.lineTo(pt.x,pt.y):ctx.moveTo(pt.x,pt.y));ctx.closePath();ctx.fill();
      };
      const rect=(color:string,x:number,y:number,width:number,height:number)=>{
        ctx.fillStyle=color;ctx.fillRect(x,y,width,height);
      };
      const text=(label:string,x:number,y:number,size:number,color='#fff')=>{
        if(size<4)return;
        ctx.font='700 '+size+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(label,x,y);
      };
      const sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#6eb8e5');sky.addColorStop(1,'#d4eef2');
      ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      for(let i=0;i<9;i++){
        const x=i*w/8-w*.10;
        poly(i%2?'#82a59b':'#9bbbad',[{x:x-w*.18,y:horizon+10,s:0},{x:x+w*.04,y:horizon-h*(.045+i%3*.028),s:0},{x:x+w*.21,y:horizon+10,s:0}]);
      }
      rect('#7eaa68',0,horizon,w,h-horizon);
      for(let depth=92;depth>0;depth-=.5){
        const far=cameraZ-depth,near=far+.5;
        const segment=(a:number,b:number,color:string)=>poly(color,[project(a,far),project(b,far),project(b,near),project(a,near)]);
        segment(-35,35,Math.floor(-far/10)%2?'#7eaa68':'#80ad6b');
        segment(-7.5,7.5,Math.floor(-far/6)%2?'#414a50':'#3b434a');
        segment(-7.38,-7.18,'#e9f0e9');segment(7.18,7.38,'#e9f0e9');
        if(Math.floor(-far/5)%2===0)segment(-.12,.12,'#f1ce68');
        if(far>=-82&&far<=-61)segment(-5.9,-2.5,'#467365');
        if(far>=-190&&far<=-168)segment(2.5,5.9,'#9c793e');
        if(far<-125&&far>-156&&Math.floor(far/4)%2===0)segment(-7,7,'#596066');
      }
      const tree=(x:number,z:number)=>{
        const p=project(x,z),s=p.s;if((p.depth??0)<2)return;
        rect('#765c3c',p.x-.23*s,p.y-2.2*s,.46*s,2.2*s);
        poly('#356d4b',[{x:p.x-1.8*s,y:p.y-1.8*s,s},{x:p.x,y:p.y-5.0*s,s},{x:p.x+1.8*s,y:p.y-1.8*s,s}]);
        poly('#4a8954',[{x:p.x-1.4*s,y:p.y-3.1*s,s},{x:p.x,y:p.y-5.7*s,s},{x:p.x+1.4*s,y:p.y-3.1*s,s}]);
      };
      const sign=(x:number,z:number,label:string,sub:string)=>{
        const p=project(x,z),s=p.s;if((p.depth??0)<2)return;
        rect('#bdcbd0',p.x-.09*s,p.y-4.3*s,.18*s,4.3*s);
        rect('#17734e',p.x-2.55*s,p.y-5.3*s,5.1*s,1.55*s);
        text(label,p.x,p.y-4.85*s,.4*s);text(sub,p.x,p.y-4.25*s,.28*s,'#f8df85');
      };
      const building=(x:number,z:number,label:string,wall:string,roof:string)=>{
        const p=project(x,z),s=p.s;if((p.depth??0)<2)return;
        rect(wall,p.x-3*s,p.y-3.4*s,6*s,3.4*s);
        rect(roof,p.x-3.35*s,p.y-3.8*s,6.7*s,.6*s);
        rect('#293c43',p.x-.9*s,p.y-1.75*s,1.8*s,1.75*s);
        text(label,p.x,p.y-2.5*s,.55*s,'#20343a');
      };
      const car=(x:number,z:number,color:string,oncoming:boolean)=>{
        const p=project(x,z),s=p.s;if((p.depth??0)<2)return;
        rect('#20262b',p.x-1.03*s,p.y-.45*s,2.06*s,.45*s);
        rect(color,p.x-1.03*s,p.y-1.25*s,2.06*s,1.02*s);
        rect('#293b4e',p.x-.79*s,p.y-1.65*s,1.58*s,.62*s);
        for(const side of [-1,1])rect(oncoming?'#ffecc0':'#ff5549',p.x+side*.7*s-.19*s,p.y-.72*s,.38*s,.22*s);
      };
      const objects:{z:number;draw:()=>void}[]=[];
      for(let i=0;i<72;i++){const z=12-i*3.2;for(const x of [-13,13])objects.push({z,draw:()=>tree(x+(i%3)*Math.sign(x),z)});}
      objects.push({z:-24,draw:()=>sign(-10,-24,'เขาสก','ROUTE 401')},
        {z:-49,draw:()=>sign(-10,-49,'ปั๊มน้ำมัน','FUEL • LEFT')},
        {z:fuelZ,draw:()=>building(-11,fuelZ,'FUEL','#f6f3e9','#d75642')},
        {z:-151,draw:()=>sign(10,-151,'จุดส่งพัสดุ','DELIVERY • RIGHT')},
        {z:-178,draw:()=>building(11,-178,'DELIVERY','#e4b86b','#a36d37')});
      for(let i=0;i<5;i++){const z=-98-i*19;objects.push({z,draw:()=>building(i%2?18:-18,z,'','#c2c7c5','#6b8291')});}
      for(const c of traffic)objects.push({z:c.z,draw:()=>car(c.x,c.z,c.color,c.speed<0)});
      objects.filter(o=>cameraZ-o.z>.4&&cameraZ-o.z<92).sort((a,b)=>a.z-b.z).forEach(o=>o.draw());
      const p=project(v.x,v.z),s=p.s;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(v.heading*.25);
      ctx.fillStyle='#29312a66';ctx.beginPath();ctx.ellipse(0,-.05*s,.75*s,.23*s,0,0,Math.PI*2);ctx.fill();
      rect('#21282c',-.22*s,-.8*s,.44*s,.8*s);
      rect('#dce5e5',-.38*s,-1.22*s,.76*s,.7*s);
      rect('#ef8f26',-.43*s,-1.88*s,.86*s,.85*s);
      rect('#202c3d',-.52*s,-1.3*s,.25*s,.74*s);rect('#202c3d',.27*s,-1.3*s,.25*s,.74*s);
      ctx.fillStyle='#f9b536';ctx.beginPath();ctx.arc(0,-2.14*s,.34*s,0,Math.PI*2);ctx.fill();
      rect('#f3a421',-.5*s,-1.65*s,1*s,.68*s);
      rect('#252f39',-.53*s,-1.69*s,1.06*s,.12*s);
      rect('#fff1ce',-.35*s,-1.35*s,.70*s,.10*s);
      rect('#ef4545',-.2*s,-.85*s,.4*s,.12*s);
      ctx.restore();
      raf=requestAnimationFrame(draw);
    };
    draw();
    return()=>{cancelAnimationFrame(raf);obs.disconnect();};
  },[game,fuelZ]);
  return <canvas className="lite-canvas" ref={canvas} aria-label="ฉากขับรถมุมมองด้านหลัง โหมดกราฟิกเบา"/>;
}
