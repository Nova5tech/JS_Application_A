import {useEffect,useState} from 'react';
import {Badge,Button,Card,Modal} from '../../components/ui';
import {useAuth} from '../../context/AuthContext';
import {useCompany} from '../../context/CompanyContext';
import {Bridge,bridges,capture,dateKey,empty,exitTrip,kg,mt,seed,stage,stamp,Trip,validate,weights} from './model';
import {Details,Devices,Entry,Weigh} from './Panels';
import './weighbridge.css';

const tabs=['Overview','Gate Pass Entry','First Weighment','Second Weighment','Pending Vehicles','Completed Trips','Gate Exit','Print Centre','Reports','Devices'] as const;
type Page=typeof tabs[number] | 'Trip details' | 'Challan' | 'Mini gate pass';

export function WeighbridgeView(){
  const {user,hasPermission}=useAuth();
  const {company}=useCompany();
  if(!user || !hasPermission('vehicles:view')) return null;
  if(!company) return <p>Select a company to open the demo.</p>;
  const storageKey='quarrybooks.weighbridge.demo.v1:'+company.id+':'+user.id;
  return <Workspace key={storageKey} storageKey={storageKey} company={company.name} operator={user.fullName}/>;
}

function Charts({rows}:{rows:Trip[]}) {
  const total=rows.reduce((n,t)=>n+(weights(t).net||0),0);
  const done=rows.filter(t=>t.secondAt);
  const out=rows.filter(t=>t.exited);
  const cards=[
    ['Entries',rows.length],['First pending',rows.filter(t=>stage(t)==='First').length],
    ['Second pending',rows.filter(t=>stage(t)==='Second').length],['Weighed',done.length],
    ['Awaiting exit',rows.filter(t=>stage(t)==='Awaiting exit').length],['Exited',out.length],
    ['Net material',mt(total)],['Avg. turnaround',out.length?Math.round(out.reduce((s,t)=>s+t.exited!-t.entered,0)/out.length/60000)+' min':'—']
  ];
  const groups=(list:Trip[],key:(t:Trip)=>string,measure:(t:Trip)=>number)=>{
    const result=new Map<string,number>();
    for(const t of list) result.set(key(t),(result.get(key(t))||0)+measure(t));
    return [...result];
  };
  function bars(title:string,groups:[string,number][],tonnes=false){
    const max=Math.max(1,...groups.map(([,n])=>n));
    return <Card title={title}>{!groups.length && <p>No matching activity</p>}
      {groups.map(([label,n])=><div className="wb-bar" key={label}><span>{label}</span>
        <div><i style={{width:(100*n/max)+'%'}}/></div><b>{tonnes?mt(n):n}</b></div>)}</Card>;
  }
  return <>
    <div className="wb-fields">{cards.map(([name,n])=><div className="wb-stat" key={name}><span>{name}</span><h2>{n}</h2></div>)}</div>
    <div className="wb-pair">
      {bars('Gate entries by hour',groups(rows,t=>String(new Date(t.entered).getHours()).padStart(2,'0')+':00',()=>1).sort())}
      {bars('Net weight by material',groups(done,t=>t.material,t=>weights(t).net!),true)}
    </div>
  </>;
}

function Workspace({storageKey,company,operator}:{storageKey:string;company:string;operator:string}){
  const {hasPermission,isReadOnly}=useAuth();
  const edit=!isReadOnly && hasPermission('vehicles:add');
  const print=hasPermission('vehicles:print');
  const [trips,setTrips]=useState<Trip[]>(()=>{
    try {
      const raw=localStorage.getItem(storageKey);
      if(raw) return JSON.parse(raw);
    } catch { /* The save action reports blocked storage. */ }
    return seed();
  });
  const [page,setPage]=useState<Page>('Overview');
  const [id,select]=useState('');
  const [bridge,choose]=useState<Bridge>('WB1');
  const [query,search]=useState('');
  const [mode,filter]=useState('All movements');
  const [location,locate]=useState('All bridges');
  const [status,setStatus]=useState('All stages');
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [error,warn]=useState('');
  const [showResetModal,setShowResetModal]=useState(false);
  const [showCancelModal,setShowCancelModal]=useState(false);
  const [cancelReason,setCancelReason]=useState('');
  const today=dateKey(Date.now());
  const current=trips.find(t=>t.id===id);
  const next=String(Math.max(0,...trips.map(t=>Number(t.id)))+1).padStart(4,'0');
  const weighing=page==='First Weighment'||page==='Second Weighment';
  const preview=page==='Challan'||page==='Mini gate pass';
  function clear(){search('');filter('All movements');locate('All bridges');setStatus('All stages');setFrom('');setTo('');}
  function go(p:Page,t?:Trip){
    clear();warn('');setPage(p);select(t?.id||'');choose(t?.bridge||'WB1');
  }
  useEffect(()=>{document.querySelector('.wb-workspace')?.closest('main')?.scrollTo(0,0);},[id,page]);
  function persist(rows:Trip[],p:Page,t?:Trip){
    if(!edit) return;
    try {
      localStorage.setItem(storageKey,JSON.stringify(rows));
      setTrips(rows);go(p,t);
    } catch {warn('Demo storage unavailable. This change was not saved.');}
  }
  function save(data:typeof empty,weigh:boolean){
    const t:Trip={...data,vehicle:data.vehicle.trim().toUpperCase(),id:next,entered:Date.now(),operator,bridge:'WB1'};
    const issue=validate(t,trips);
    if(issue){warn(issue);return;}
    persist([t,...trips],weigh?'First Weighment':'Trip details',t);
  }
  function change(fn:(t:Trip)=>Trip,p:Page){
    if(!current || !edit) return;
    try{
      const updated=fn(current);
      persist(trips.map(t=>t.id===updated.id?updated:t),p,updated);
    }catch(err){warn((err as Error).message);}
  }
  function actions(t:Trip){
    const s=stage(t);
    return <div className="wb-row">
      {page!=='Trip details' && <Button size="sm" variant="outline" onClick={()=>go('Trip details',t)}>Details</Button>}
      {edit && (s==='First'||s==='Second') && <Button size="sm" onClick={()=>go(s==='First'?'First Weighment':'Second Weighment',t)}>{s} weight</Button>}
      {t.secondAt && page!=='Challan' && <Button variant="outline" size="sm" onClick={()=>go('Challan',t)}>Challan</Button>}
      {!t.cancelled && page!=='Mini gate pass' && <Button variant="outline" size="sm" onClick={()=>go('Mini gate pass',t)}>Mini gate pass</Button>}
      {edit && s==='Awaiting exit' && page!=='Gate Exit' && <Button size="sm" onClick={()=>go('Gate Exit',t)}>Gate exit</Button>}
    </div>;
  }
  const rows=trips.filter(t=>{
    const s=stage(t),day=dateKey(t.entered);
    if(page==='Overview' && (day!==today || t.cancelled)) return false;
    if(weighing && s!==(page==='First Weighment'?'First':'Second')) return false;
    if(page==='Pending Vehicles' && s!=='First' && s!=='Second') return false;
    if(page==='Gate Exit' && s!=='Awaiting exit') return false;
    if(page==='Completed Trips' && !t.secondAt && !t.exited) return false;
    if(page==='Print Centre' && t.cancelled) return false;
    return (!from||day>=from) && (!to||day<=to) && (location==='All bridges'||location===t.bridge) &&
      (mode==='All movements'||(mode==='Miscellaneous')===t.miscellaneous) && (status==='All stages'||status===s) &&
      ('GP-'+t.id+' WT-'+t.id+' '+[t.vehicle,t.party,t.material,t.driver,t.direction].join(' ')).toLowerCase().includes(query.trim().toLowerCase());
  });
  function picker(value:string,set:(s:string)=>void,options:string[]){
    return <select aria-label={options[0]} value={value} onChange={e=>set(e.target.value)}>{options.map(o=><option key={o}>{o}</option>)}</select>;
  }
  function exportReport(){
    const csvCell=(cell:string)=>{
      const safe=/^\s*[=+@-]/.test(cell)?"'"+cell:cell;
      return '"'+safe.replace(/"/g,'""')+'"';
    };
    const lines=[['Sample pass','Entry','Vehicle','Bridge','Direction','Material','Gross kg','Tare kg','Net kg','Stage'],
      ...rows.map(t=>{
        const {gross,tare,net}=weights(t);
        return ['DEMO GP-'+t.id,stamp(t.entered),t.vehicle,t.bridge,t.direction,t.material,
          String(gross??''),String(tare??''),String(net??''),stage(t)];
      })];
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([lines.map(line=>line.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    link.download='sample-weighbridge-'+today+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  const overview=page==='Overview';
  const report=page==='Reports';
  const list=!current && page!=='Gate Pass Entry' && page!=='Devices';
  return <section className="wb-workspace wb-stack">
    <div className="wb-row justify-between"><h2>Weighbridge · {page}</h2><Badge variant="warning">Demo · Simulated devices & readings</Badge></div>
    <nav className="wb-row" aria-label="Weighbridge">
      {tabs.filter(p=> (edit || !['Gate Pass Entry','First Weighment','Second Weighment'].includes(p)) && (p!=='Reports'||hasPermission('reports:view'))).map(p=>
        <Button key={p} size="sm" variant={page===p?'primary':'outline'} onClick={()=>go(p)}>{p}</Button>)}
    </nav>
    {error && <p className="sticky top-0 z-10 p-3 bg-white text-red-700" role="alert">{error}</p>}
    {(overview||page==='Devices') && <div className="wb-pair">
      {(Object.keys(bridges) as Bridge[]).map(b=><Card key={b} title={b+' · '+(b==='WB1'?'Main gate':'Secondary gate')}>
        <Badge variant={b==='WB1'?'success':'danger'}>{bridges[b]}</Badge>
        <strong className="wb-digits">{b==='WB1'?'32,450 kg':'Offline'}</strong>
        <Devices bridge={b}/>
        <p>{b==='WB1'?'Simulated indicator · Stable':'Capture disabled during repair'}</p>
      </Card>)}
    </div>}
    {page==='Devices' && edit && <Button variant="outline" onClick={()=>setShowResetModal(true)}>Reset demo data</Button>}
    <Modal isOpen={showResetModal} onClose={()=>setShowResetModal(false)} title="Reset Weighbridge Demo Data" subtitle="Local simulated records only" maxWidth="sm">
      <div className="space-y-4">
        <p className="text-[14.5px] text-[#526071]">
          This will clear only your local simulated weighbridge demo trips for this company and user, and restore fresh sample trips. Production business records are not affected.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={()=>setShowResetModal(false)}>Cancel</Button>
          <Button variant="danger" size="sm" onClick={()=>{setShowResetModal(false);persist(seed(),'Overview');}}>Confirm Reset</Button>
        </div>
      </div>
    </Modal>
    {page==='Gate Pass Entry' && edit && <Entry save={save} number={next} operator={operator} back={()=>go('Overview')}/>}
    {current && weighing && edit && <>
      <label>Simulated bridge<select value={bridge} onChange={e=>choose(e.target.value as Bridge)}><option>WB1</option><option value="WB2">WB2 · Under Repair</option></select></label>
      <Weigh trip={current} bridge={bridge} record={(n,stable)=>change(t=>capture(t,n,stable,bridge,page==='First Weighment'?'First':'Second'),page==='First Weighment'?'Pending Vehicles':'Challan')}/>
    </>}
    {current && !weighing && <>
      {actions(current)}
      <Details trip={current} company={company} document={preview} mini={page==='Mini gate pass'}/>
      {preview && <Button disabled={!print} onClick={()=>window.print()}>{print?'Print sample':'Print permission required'}</Button>}
      {edit && page==='Gate Exit' && <Button onClick={()=>change(exitTrip,'Trip details')}>Confirm simulated gate exit</Button>}
      {page==='Trip details' && edit && hasPermission('vehicles:delete') && ['First','Second'].includes(stage(current)) &&
        <Button variant="outline" onClick={()=>{setCancelReason('');setShowCancelModal(true);}}>Cancel pending trip</Button>}
      <Modal isOpen={showCancelModal} onClose={()=>setShowCancelModal(false)} title="Cancel Pending Gate Pass" subtitle={current?`GP-${current.id} · ${current.vehicle}`:undefined} maxWidth="sm">
        <form className="space-y-4" onSubmit={e=>{
          e.preventDefault();
          const reason=cancelReason.trim();
          if(!reason){warn('Please enter a reason for cancellation.');return;}
          setShowCancelModal(false);
          change(t=>({...t,cancelled:reason}),'Trip details');
        }}>
          <label className="block text-[14.5px] font-semibold text-[#101828]">
            Reason for cancellation <span className="text-[#DC2626]">*</span>
            <input type="text" required value={cancelReason} onChange={e=>setCancelReason(e.target.value)} placeholder="e.g. Driver returned / wrong material" className="mt-1.5 w-full px-3 py-2 border border-[#DDE3E8] rounded-[8px] text-[15px] font-normal"/>
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={()=>setShowCancelModal(false)}>Back</Button>
            <Button type="submit" variant="danger" size="sm">Confirm Cancellation</Button>
          </div>
        </form>
      </Modal>
    </>}
    {list && <>
      <div className="wb-filters">
        <input type="search" aria-label="Search trips" placeholder="Vehicle, pass, material, party…" value={query} onChange={e=>search(e.target.value)}/>
        {picker(location,locate,['All bridges','WB1','WB2'])}
        {picker(mode,filter,['All movements','Regular','Miscellaneous'])}
        {!weighing && picker(status,setStatus,['All stages','First','Second','Awaiting exit','Exited','Cancelled'])}
        {!overview && <><label>From<input type="date" value={from} max={to||today} onChange={e=>setFrom(e.target.value)}/></label>
          <label>To<input type="date" value={to} min={from} max={today} onChange={e=>setTo(e.target.value)}/></label></>}
        <Button variant="ghost" size="sm" onClick={clear}>Clear filters</Button>
      </div>
      {report && hasPermission('vehicles:export') && <div className="wb-row"><Button disabled={!rows.length} variant="outline" onClick={exportReport}>Export sample CSV</Button></div>}
      {(overview||report) && <><h2>{overview?'Today · '+today:'Filtered activity'}</h2><Charts rows={rows}/></>}
      <Card title={overview?'Recent movements':'Trip register · '+rows.length}>
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead><tr>{['Pass / Entry','Vehicle','Movement','Stage','First','Second','Net','Actions'].map(k=><th key={k}>{k}</th>)}</tr></thead>
            <tbody>{(overview?rows.slice(0,8):rows).map(t=><tr key={t.id}>
              <td>GP-{t.id}<small>{stamp(t.entered)}</small></td><td><b>{t.vehicle}</b><small>{t.bridge} · {t.type}</small></td>
              <td>{t.miscellaneous?'Misc.':'Regular'} · {t.direction}<small>{t.material||t.purpose}</small></td>
              <td><Badge variant={t.exited?'success':t.cancelled?'danger':'warning'}>{stage(t)}</Badge>
              {!t.exited&&!t.cancelled && <small>{Math.floor((Date.now()-t.entered)/60000)} min inside</small>}</td>
              <td>{kg(t.first)}</td><td>{kg(t.second)}</td><td>{kg(weights(t).net)}</td><td>{actions(t)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {!rows.length && <p>No matching trips. Clear the filters or choose a different register.</p>}
      </Card>
    </>}
  </section>;
}

