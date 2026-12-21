import {capture, dateKey, empty, exitTrip, mt, seed, stage, Trip, validate, weights} from '../src/renderer/src/modules/weighbridge/model';

const base: Trip={...empty,id:'1',bridge:'WB1',entered:1,operator:'Demo',driver:'Ravi',vehicle:'AP39AB2456',party:'Test',destination:'Guntur',material:'Dust'};

test.each(['Inward','Outward'])('weighs %s with kg precision', direction=>{
  const a=capture({...base,direction},direction==='Inward'?32345:11110,true,'WB1','First');
  expect(stage(a)).toBe('Second');
  expect(()=>exitTrip(a)).toThrow();
  const b=capture(a,direction==='Inward'?11110:32345,true,'WB1','Second');
  expect(weights(b).net).toBe(21235);
  const exited=exitTrip(b);
  expect(stage(exited)).toBe('Exited');
  expect(()=>exitTrip(exited)).toThrow();
});
test('calculates exact Tare 11,250 kg / Gross 32,450 kg / Net 21,200 kg = 21.200 MT',()=>{
  const first=capture({...base,direction:'Outward'},11250,true,'WB1','First');
  const second=capture(first,32450,true,'WB1','Second');
  const w=weights(second);
  expect(w.tare).toBe(11250);
  expect(w.gross).toBe(32450);
  expect(w.net).toBe(21200);
  expect(mt(w.net!)).toBe('21.200 MT');
});
test('rejects offline, unstable, repeated and inverted captures',()=>{
  expect(()=>capture({...base,bridge:'WB2'},20,true,'WB2','First')).toThrow();
  expect(()=>capture(base,20,false,'WB1','First')).toThrow();
  const a=capture(base,20,true,'WB1','First');
  expect(()=>capture(a,21,true,'WB1','First')).toThrow();
  expect(()=>capture(a,19,true,'WB1','Second')).toThrow();
});
test('tractor policy and charges are explicit',()=>{
  const t={...base,miscellaneous:true,type:'Tractor',purpose:'Visit'};
  expect(stage(t)).toBe('First');
  expect(validate({...t,weighing:''},[])).toBeTruthy();
  expect(validate({...t,charging:'Charge'},[])).toBeTruthy();
  expect(validate(t,[base])).toBeTruthy();
  expect(stage(exitTrip({...t,weighing:'Not required'}))).toBe('Exited');
});
test('sample dashboard counts reconcile',()=>{
  const now=new Date(2026,11,18,15).getTime();
  const today=seed(now).filter(t=>dateKey(t.entered)===dateKey(now));
  expect(today).toHaveLength(48);
  expect(today.filter(t=>t.secondAt)).toHaveLength(40);
  expect(today.filter(t=>t.exited)).toHaveLength(36);
});
