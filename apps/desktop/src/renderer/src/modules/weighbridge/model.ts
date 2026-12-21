export const bridges = { WB1: 'Active', WB2: 'Under Repair' } as const;
export type Bridge = keyof typeof bridges;
export const materials = ['20 mm aggregate','M-Sand','40 mm aggregate','Crusher dust','12 mm chips','Boulders'];
export const parties = ['Krishna Ready Mix','Coastal Road Works','Sri Sai Construction','Lakshmi Infra','Durga Traders'];
export const types = ['Tipper','Lorry','Tractor','Pickup','Service vehicle','Other'];
export const empty = {
  vehicle:'', type:'Tipper', driver:'', party:'', material:'', destination:'', purpose:'',
  direction:'Outward', miscellaneous:false, weighing:'Required', charging:'Pending decision',
  amount:'', remarks:'', phone:'', transporter:'', reference:''
};
export type Entry = typeof empty;
export interface Trip extends Entry {
  id:string;
  bridge:Bridge;
  entered:number;
  operator:string;
  first?:number;
  firstAt?:number;
  second?:number;
  secondAt?:number;
  exited?:number;
  cancelled?:string;
}

export const dateKey = (t:number) => new Date(t).toLocaleDateString('sv-SE');
export const stamp = (t?:number) => t ? new Date(t).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
export const kg = (n?:number) => n === undefined ? '—' : n.toLocaleString('en-IN')+' kg';
export const mt = (n:number) => (n/1000).toFixed(3)+' MT';
export const normalize = (s:string) => s.toUpperCase().replace(/[\s-]/g,'');
export function weights(t:Trip) {
  const [gross,tare] = t.direction==='Outward' ? [t.second,t.first] : [t.first,t.second];
  return {gross,tare,net:gross!==undefined && tare!==undefined ? gross-tare : undefined};
}
export function stage(t:Trip) {
  if(t.cancelled) return 'Cancelled';
  if(t.exited) return 'Exited';
  if(t.weighing==='Not required' || t.secondAt) return 'Awaiting exit';
  return t.firstAt ? 'Second' : 'First';
}
export function validate(t:Trip, trips:Trip[]) {
  if(!normalize(t.vehicle) || !t.driver.trim()) return 'Enter a vehicle identifier and driver.';
  if(!t.miscellaneous && !/^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{1,4}$/.test(normalize(t.vehicle))) return 'Use a registration such as AP39AB2456.';
  if(trips.some(x=>!x.exited && !x.cancelled && normalize(x.vehicle)===normalize(t.vehicle))) return 'This vehicle already has an open gate pass.';
  if(t.miscellaneous && (!t.purpose.trim() || !t.weighing)) return 'Enter the purpose and choose a weighing rule.';
  if(!t.miscellaneous && (!t.party.trim() || !t.destination.trim() || t.weighing!=='Required')) return 'Enter the party and route for a regular trip.';
  if(t.weighing==='Required' && (!t.material.trim() || bridges[t.bridge]!=='Active')) return 'Choose an active bridge and material.';
  if(t.charging==='Charge' && !(Number(t.amount)>0 && Number.isFinite(Number(t.amount)))) return 'Enter a positive demo charge.';
  return undefined;
}
export function capture(t:Trip, reading:number, stable:boolean, bridge:Bridge, step:'First'|'Second', now=Date.now()):Trip {
  if(bridge!==t.bridge || bridges[bridge]!=='Active') throw Error('Select the active bridge assigned to this trip.');
  if(stage(t)!==step || !stable || !Number.isSafeInteger(reading) || reading<=0) throw Error('A stable positive reading and the correct weighing stage are required.');
  if(step==='First') return {...t,first:reading,firstAt:now};
  const result={...t,second:reading,secondAt:now};
  if((weights(result).net??0)<=0) throw Error('Gross must exceed tare. Check direction and reading.');
  return result;
}
export function exitTrip(t:Trip):Trip {
  if(stage(t)!=='Awaiting exit' || (t.weighing==='Required' ? !(Number(weights(t).net)>0) : !t.miscellaneous || !t.purpose.trim()))
    throw Error('This pass is not ready for exit.');
  return {...t,exited:Date.now()};
}
export function suggest(t:Trip) {
  const tare=[11250,12100,3250,2150,2450,4500][types.indexOf(t.type)] || 4500;
  const payload=tare>10000 ? 21200 : 2700;
  const gross=(t.direction==='Inward')===!t.firstAt;
  return gross ? (t.first??tare)+payload : t.first ? Math.min(tare,t.first-1) : tare;
}
export function seed(now=Date.now()):Trip[] {
  const trips:Trip[]=[];
  for(let d=0;d<10;d++){
    const count=d?34+(d*13)%21:48;
    const end=new Date(now);
    end.setDate(end.getDate()-d);
    if(d) end.setHours(18,30,0,0);
    const start=new Date(end);
    start.setHours(Math.min(6,end.getHours()),0,0,0);
    for(let i=0;i<count;i++){
      const n=d*60+i, misc=n%7===3, inbound=n%5===1;
      const entered=Math.floor(+start+(+end-+start)*i/count);
      const minute=Math.min(60000,Math.floor((+end-entered)/60));
      const tare=(misc?3200:10600)+n*130%1700;
      const gross=tare+(misc?3600:19000)+n*370%4100;
      const t:Trip={...empty,id:String(n+1).padStart(4,'0'), entered, operator:'Demo operator',
        bridge:d>=5 && i%3===0?'WB2':'WB1', miscellaneous:misc,type:misc?'Tractor':types[n%2],
        purpose:misc?'Local haulage':'',vehicle:'AP39AB'+(2400+n%65),driver:['Ravi','Suresh','Mohan','Kiran','Venu'][n%5],
        direction:inbound?'Inward':'Outward',party:parties[n%5],material:materials[n%6],
        destination:['Guntur','Vijayawada','Tenali'][n%3]};
      if(d || i<45) Object.assign(t,{first:inbound?gross:tare,firstAt:entered+minute*3});
      if(d || i<40) Object.assign(t,{second:inbound?tare:gross,secondAt:entered+minute*(20+n%24)});
      if(d || i<36) t.exited=entered+minute*(26+n%24);
      trips.push(t);
    }
  }
  return trips.sort((a,b)=>b.entered-a.entered);
}

