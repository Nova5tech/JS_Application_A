import {useEffect,useState} from 'react';
import {Camera} from 'lucide-react';
import {Badge,Button,Card} from '../../components/ui';
import {AppLogo} from '../../components/common/AppLogo';
import {Bridge,bridges,empty,Trip,types,parties,materials,kg,mt,weights,stamp,suggest,stage} from './model';
import photo from '../../assets/images/quarry-crusher-sidebar.jpg';

export function Devices({bridge}:{bridge:Bridge}) {
  return <div className="wb-row">{['Indicator','Front camera','Rear camera','Printer','Gate'].map(label=>
    <Badge key={label} variant={bridge==='WB1'?'success':'neutral'}>{label} · {bridge==='WB1'?'Connected':'Offline'}</Badge>)}</div>;
}

export function Entry({save,back,number,operator}:{save:(data:typeof empty,next:boolean)=>void; back:()=>void; number:string; operator:string}) {
  const [data,set]=useState(empty);
  const misc=data.miscellaneous, weighed=data.weighing==='Required';
  function field(key:Exclude<keyof typeof empty,'miscellaneous'>,label:string,required=false,choices?:string[],suggestions?:string[]){
    const props={value:data[key],required,onChange:(e:{target:{value:string}})=>set({...data,[key]:e.target.value})};
    return <label>{label}{required?' *':''}
      {choices?<select {...props}>{!choices.includes('') && <option value="" disabled>Select…</option>}{choices.map(c=><option key={c}>{c}</option>)}</select>:
      <input {...props} list={suggestions?key:undefined} type={key==='amount'?'number':'text'} min="0.01" step="0.01" maxLength={90}/>}
      {suggestions && <datalist id={key}>{suggestions.map(c=><option key={c}>{c}</option>)}</datalist>}
    </label>;
  }
  return <form className="wb-stack" onSubmit={e=>{
    e.preventDefault();
    const next=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='next';
    save({...data,material:weighed?data.material:'',direction:weighed?data.direction:'Non-weighed',
      amount:data.charging==='Charge'?data.amount:''},next);
  }}>
    <Card title={'Gate pass GP-'+number} subtitle={stamp(Date.now())+' · Main gate · '+operator}>
      <div className="wb-row">{['Regular Trip','Miscellaneous Movement'].map((label,i)=>
        <Button key={label} type="button" variant={misc===!!i?'primary':'outline'} onClick={()=>{
          if(misc!==!!i) set({...data,miscellaneous:!!i,weighing:i?'':'Required',charging:'Pending decision',amount:'',purpose:''});
        }}>{label}</Button>)}</div>
      {misc && <><p>Client rules pending. Choose weighing and charging separately for this example. No payment is posted.</p>
      <div className="wb-fields">
        {field('purpose','Purpose',true)}
        {field('weighing','Weighing',true,['Required','Not required'])}
        {field('charging','Demo charge policy',true,['Pending decision','No charge','Charge'])}
        {data.charging==='Charge' && field('amount','Sample charge (₹)',true)}
      </div></>}
      <div className="wb-fields">
        {weighed && <label>Weighbridge<select defaultValue="WB1"><option>WB1</option><option disabled>WB2 · Under Repair</option></select></label>}
        {weighed && field('direction','Direction',true,['Outward','Inward'])}
        {field('reference','Order / trip reference')}
      </div>
    </Card>
    <Card title="Vehicle and driver"><div className="wb-fields">
      {field('vehicle',misc?'Registration or local ID':'Vehicle number',true)}
      {field('type','Vehicle type',true,types)}
      {field('driver','Driver / responsible person',true)}
      {field('phone','Phone')}
      {field('transporter','Transporter')}
    </div></Card>
    <Card title="Movement details"><div className="wb-fields">
      {field('party','Customer / supplier',!misc,undefined,parties)}
      {weighed && field('material','Material',true,undefined,materials)}
      {field('destination','Destination / source',!misc)}
      {field('remarks','Remarks')}
    </div></Card>
    <div className="wb-row sticky bottom-0 bg-white p-3 rounded-xl border shadow-sm">
      <Button type="button" variant="ghost" onClick={back}>Cancel</Button>
      <Button type="button" variant="outline" onClick={()=>set(empty)}>Reset</Button>
      <Button variant="outline" type="submit">Save gate pass</Button>
      {weighed && <Button type="submit" value="next">Save & weigh</Button>}
    </div>
  </form>;
}

export function Weigh({trip:t,bridge,record}:{trip:Trip;bridge:Bridge;record:(n:number,stable:boolean)=>void}) {
  const [value,set]=useState(String(suggest(t)));
  const [stable,settle]=useState(false);
  const online=bridge===t.bridge && bridges[bridge]==='Active';
  useEffect(()=>{
    settle(false);
    const id=setTimeout(()=>settle(true),1100);
    return ()=>clearTimeout(id);
  },[value,bridge]);
  const first=!t.firstAt;
  const gross=(t.direction==='Inward')===first;
  const reading=Number(value);
  const net=weights({...t,second:reading}).net;
  const valid=reading>0 && Number.isSafeInteger(reading) && (first || Number(net)>0);
  return <div className="wb-stack">
    <div className="wb-pair">
      <Card title={bridge+' · Simulated '+(gross?'gross':'tare')}>
        <strong className="wb-digits">{online?kg(stable?reading:reading+10):'Offline'}</strong>
        <Badge variant={online && stable && valid?'success':'warning'}>{!online?'Under Repair':!valid?'Check weight':stable?'Stable':'Settling…'}</Badge>
        <label>Simulator target (kg)<input type="number" min="1" step="1" disabled={!online} value={value} onChange={e=>{if(value!==e.target.value){settle(false);set(e.target.value);}}}/></label>
        {!valid && <p role="alert">Enter whole positive kilograms. Gross must exceed tare.</p>}
        <Button disabled={!stable||!valid||!online} onClick={()=>record(reading,stable)}>Capture {first?'first':'second'} weight</Button>
      </Card>
      <Card title={t.vehicle} subtitle={'GP-'+t.id+' · '+t.direction}>
        <p>{t.driver} · {t.party} · {t.material}</p>
        <p>First weight · {kg(t.first)} · {stamp(t.firstAt)}</p>
        {!first && online && valid && <strong>Net · {kg(net)} / {mt(net!)}</strong>}
        <Devices bridge={bridge}/>
      </Card>
    </div>
    <div className="wb-pair">{['Front','Rear'].map((side,i)=><div className="relative overflow-hidden rounded-xl border border-[#DDE3E8]" key={side}>
      {online && <img alt={`${side} camera illustrative quarry preview`} src={photo} className="w-full h-40 object-cover" style={{objectPosition:i?'center bottom':'center top'}}/>}
      <div className="wb-row bg-white p-3">{<Camera size={18}/>}{side} camera · {online?'Simulated still (illustrative quarry image)':'Offline'}</div>
    </div>)}</div>
  </div>;
}

export function Details({trip:t,mini=false,document=false,company}:{trip:Trip;mini?:boolean;document?:boolean;company:string}) {
  const {gross,tare,net}=weights(t);
  const lines=[
    ['Vehicle',t.vehicle],['Gate pass','GP-'+t.id],['Entry',stamp(t.entered)],
    ['Movement',(t.miscellaneous?'Miscellaneous':'Regular')+' · '+t.direction],
    ['Driver',t.driver],['Party',t.party],['Material',t.material],['Purpose',t.purpose],
    ['Bridge',t.firstAt?t.bridge:undefined],['Ticket',t.secondAt?'WT-'+t.id:undefined],
    ['First',t.firstAt?kg(t.first)+' · '+stamp(t.firstAt):undefined],
    ['Second',t.secondAt?kg(t.second)+' · '+stamp(t.secondAt):undefined],
    ['Gross',kg(gross)],['Tare',kg(tare)],['Net',net?kg(net)+' / '+mt(net):'—'],
    ['Charge',t.miscellaneous?(t.amount?'₹'+t.amount+' (sample only)':t.charging):undefined],
    ['Status',stage(t)],['Exit',t.exited?stamp(t.exited):undefined],['Operator',t.operator],
    ['Destination / source',t.destination],['Reference',t.reference],['Remarks',t.remarks],['Cancellation',t.cancelled]
  ];
  return <article className={'wb-paper '+(document?'wb-print ':'')+(mini?'wb-mini':'')}>
    {document && <header><AppLogo size={42}/><h2>{company}</h2>
      <b>{mini?'Mini gate pass':'Weighment challan · CH-'+t.id}</b>
      <p>SAMPLE · Simulation only · Not valid for dispatch</p></header>}
    {lines.filter(([,v])=>v).map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong></div>)}
    {document && <footer className="mt-10 flex justify-between"><span>Driver</span><span>Security / operator</span></footer>}
  </article>;
}

