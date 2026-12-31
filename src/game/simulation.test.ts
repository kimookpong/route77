import { describe, expect, it } from 'vitest';
import { createGame, stepGame, type GameState } from './simulation';
const go = { accelerate: true, brake: false, steer: 0 };
const stop = { accelerate: false, brake: true, steer: 0 };
describe('shared simulation', () => {
  it('consumes fuel and counts down only when stepped', () => {
    const start = createGame();
    const end = stepGame(start,go,.05);
    expect(end.telemetry.fuel).toBeLessThan(start.telemetry.fuel);
    expect(end.telemetry.remaining).toBeLessThan(start.telemetry.remaining);
    expect(start.vehicle.z).toBe(5);
  });
  it('requires a fuel stop to finish the training course', () => {
    let game: GameState = { ...createGame(), traffic: [] };
    for(let i=0;i<2000&&!game.telemetry.failed;i++) game=stepGame(game,go,.05);
    expect(game.telemetry.failed).toBe(true);
    expect(game.telemetry.fuel).toBe(0);
    expect(game.vehicle.z).toBeGreaterThan(-168);
  });
  it('refuels once and charges the specified price', () => {
    let game = createGame();
    game.vehicle={x:-4,z:-65,speed:0,heading:0};
    game=stepGame(game,stop,.05);
    expect(game.telemetry.fuel).toBe(100);
    expect(game.telemetry.money).toBe(-120);
    game=stepGame(game,stop,.05);
    expect(game.telemetry.money).toBe(-120);
  });
  it('applies collision penalties and then respects cooldown', () => {
    let game=createGame();
    game.traffic=[{id:1,x:game.vehicle.x,z:game.vehicle.z,speed:0,color:'#fff'}];
    game=stepGame(game,go,.05);
    expect(game.telemetry.damage).toBe(18);
    expect(game.telemetry.remaining).toBeCloseTo(171.95);
    game=stepGame(game,go,.05);
    expect(game.telemetry.damage).toBe(18);
  });
  it('drives through the complete course, refuels and parks without teleporting', () => {
    let game: GameState = { ...createGame(), traffic: [] };
    // Approach the fuel bay slowly; the left starting lane is correctly aligned.
    for(let i=0;i<2400 && game.vehicle.z>-65;i++) game=stepGame(game,game.vehicle.speed<8?go:stop,.05);
    for(let i=0;i<80&&!game.refueled;i++) game=stepGame(game,stop,.05);
    expect(game.refueled).toBe(true);
    // Cross the road once stationary at the pump, then proceed to delivery.
    for(let i=0;i<240&&game.vehicle.x<3.2;i++) game=stepGame(game,{...go,steer:1},.05);
    for(let i=0;i<3000&&game.vehicle.z>-171;i++) game=stepGame(game,game.vehicle.speed<8?go:stop,.05);
    for(let i=0;i<80&&!game.telemetry.delivered;i++) game=stepGame(game,stop,.05);
    expect(game.telemetry.delivered).toBe(true);
    expect(game.telemetry.fuel).toBeGreaterThan(0);
  });
  it('completes a refueled trip and does not award twice', () => {
    let game=createGame();
    game.vehicle={x:-4,z:-68,speed:0,heading:0};
    game=stepGame(game,stop,.05);
    game.vehicle={x:4,z:-175,speed:0,heading:0};
    game=stepGame(game,stop,.05);
    expect(game.telemetry.delivered).toBe(true);
    expect(game.telemetry.money).toBeGreaterThan(0);
    expect(stepGame(game,go,.05)).toBe(game);
  });
});
