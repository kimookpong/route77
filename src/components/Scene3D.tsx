import { Canvas } from '@react-three/fiber';
import type { RefObject } from 'react';
import type { GameState } from '../game/simulation';
import { World3D } from './World3D';
import { WorldLite } from './WorldLite';

export default function Scene3D({game,onUnavailable,cameraMode}:{game:RefObject<GameState>;onUnavailable:()=>void;cameraMode:"chase"|"rider"}){
  return <Canvas fallback={<WorldLite game={game} cameraMode={cameraMode}/>} shadows dpr={[1,1.5]} camera={{position:[-3.6,5.4,11],fov:62}} onCreated={({gl})=>{
    gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();onUnavailable();},{once:true});
  }}><World3D game={game} cameraMode={cameraMode}/></Canvas>;
}
