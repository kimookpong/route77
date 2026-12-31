import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {DrivingHud} from './DrivingHud';
import {initialTelemetry} from '../game/telemetry';
const noop=()=>{};
describe('rider HUD',()=>{
 it('shows live dashboard values and the destination without rendering navigation',()=>{
   const data={...initialTelemetry(),speed:47,fuel:19,damage:23,remaining:89,distance:132,money:220};
   const html=renderToStaticMarkup(<DrivingHud data={data} destination="ที่ทำการอุทยานฯ เขาสก" area="ต.คลองศก อ.พนม" routeLabel="ทล. 401" riderView onPause={noop} onCamera={noop} onRestart={noop} onGraphics={noop} graphicsLabel="LITE" running/>);
   expect(html).toContain('1:29');
   expect(html).toContain('47');
   expect(html).toContain('19%');
   expect(html).toContain('77%');
   expect(html).toContain('132');
   expect(html).toContain('฿220');
   expect(html).toContain('hud-speed instrument');
   expect(html).toContain('ที่ทำการอุทยานฯ เขาสก');
   expect(html).not.toContain('GPS');
   expect(html).not.toContain('minimap');
 });
 it('uses the compact chase gauge and prevents pause outside running play',()=>{
   const html=renderToStaticMarkup(<DrivingHud data={initialTelemetry()} destination="ฝึกขับ" area="พนม" routeLabel="401" riderView={false} onPause={noop} onCamera={noop} onRestart={noop} onGraphics={noop} graphicsLabel="3D" running={false}/>);
   expect(html).not.toContain('hud-speed instrument');
   expect(html).toContain('disabled=""');
 });
});
