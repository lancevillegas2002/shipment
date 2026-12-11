import React,{useState} from 'react';
import {ChoiceSelect} from '@/components/ui/select';
import {Checkbox} from '@/components/ui/checkbox';
import {Table,TableHeader,TableBody,TableRow,TableHead,TableCell} from '@/components/ui/table';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import LocationInput,{useLocations} from './LocationInput';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import {uid,defaultBrackets,defaultRates,validateBrackets,validateTable,validRate} from '../utils/calculateFreight';
import {Plus,Trash2} from 'lucide-react';

export function newTable(type){
  const brackets=defaultBrackets('fixed');
  return {id:uid(),name:'',type,clientId:null,method:'fixed',brackets,routes:[{id:uid(),origin:'',destination:'',originLabel:'',destinationLabel:'',rates:Array(brackets.length).fill(''),breaks:[]}]};
}

export default function RateForm({initial,clients,onSave,onCancel}){
  const [draft,setDraft]=useState(()=>JSON.parse(JSON.stringify(initial)));
  const [error,setError]=useState('');
  const [confirmOpen,setConfirmOpen]=useState(false);
  const [pendingMethod,setPendingMethod]=useState('');
  const api=useLocations();
  const locations=[...new Map([
    ...draft.routes.flatMap(r=>[{value:r.origin,label:r.originLabel||r.origin},{value:r.destination,label:r.destinationLabel||r.destination}]).filter(l=>l.value),
    ...api.locations
  ].map(l=>[l.value,l])).values()].sort((a,b)=>a.label.localeCompare(b.label));

  const update=(key,value)=>{setDraft(d=>({...d,[key]:value}));setError('');};
  const updateBracket=(i,key,value)=>{setDraft(d=>({...d,brackets:d.brackets.map((b,j)=>j===i?{...b,[key]:value}:b)}));setError('');};
  const updateRoute=(id,key,value)=>{setDraft(d=>({...d,routes:d.routes.map(r=>r.id===id?{...r,[key]:value,[key+'Label']:locations.find(l=>l.value===value)?.label||value}:r)}));setError('');};
  const updateRate=(id,i,value)=>{setDraft(d=>({...d,routes:d.routes.map(r=>r.id===id?{...r,rates:r.rates.map((v,j)=>j===i?value:v)}:r)}));setError('');};

  function changeMethod(method){if(method===draft.method)return;setPendingMethod(method);setConfirmOpen(true);}
  function confirmChangeMethod(){setConfirmOpen(false);setDraft(d=>({...d,method:pendingMethod,brackets:defaultBrackets(pendingMethod),routes:d.routes.map(r=>({...r,rates:Array(defaultBrackets(pendingMethod).length).fill(''),breaks:[]}))}));setPendingMethod('');setError('');}
  function cancelChangeMethod(){setConfirmOpen(false);setPendingMethod('');}

  function addRow(){setDraft(d=>({...d,routes:[...d.routes,{id:uid(),origin:'',destination:'',originLabel:'',destinationLabel:'',rates:d.brackets.map(()=>''),breaks:[]}]}));}
  function addRouteBreak(routeId){
    setDraft(d=>({...d,routes:d.routes.map(r=>{
      if(r.id!==routeId)return r;
      const baseMax=Number(d.brackets.at(-1)?.max||0);
      const breakList=r.breaks||[];
      const lastBreak=breakList.at(-1);
      const min=lastBreak?Number(lastBreak.max)+1:baseMax+1;
      return {...r,breaks:[...breakList,{id:uid(),min,max:min+249,rate:'',isFixed:false}]};
    })}));
  }
  function removeRouteBreak(routeId,breakId){setDraft(d=>({...d,routes:d.routes.map(r=>r.id===routeId?{...r,breaks:(r.breaks||[]).filter(b=>b.id!==breakId)}:r)}));}
  function updateRouteBreak(routeId,breakId,key,value){setDraft(d=>({...d,routes:d.routes.map(r=>r.id===routeId?{...r,breaks:(r.breaks||[]).map(b=>b.id===breakId?{...b,[key]:value}:b)}:r)}));setError('');}

  function save(){
    const validation=validateTable(draft,clients);
    if(validation)return setError(validation);
    onSave({...draft,name:draft.name.trim(),clientId:draft.type==='publish'?null:draft.clientId,
      brackets:draft.brackets.map(b=>({...b,min:Number(b.min),max:Number(b.max)})),
      routes:draft.routes.map(r=>({...r,rates:r.rates.map(Number),breaks:(r.breaks||[]).map(b=>({...b,min:Number(b.min),max:Number(b.max),rate:Number(b.rate)}))}))
    });
  }

  return <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-6 space-y-5 min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-lg font-semibold">{initial.name?'Edit Rate Table':'Create Rate Table'}</h2></div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">Rate Name<Input value={draft.name} onChange={e=>update('name',e.target.value)} placeholder="Enter rate name"/></label>
      {draft.type==='custom'&&<label className="flex min-w-0 flex-col gap-2 text-sm font-medium">Client<ChoiceSelect label="Client" value={draft.clientId||''} onChange={v=>update('clientId',v)} placeholder="Select Client" options={clients.map(c=>({value:c.id,label:c.name}))}/></label>}
      <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">Pricing Method<ChoiceSelect label="Pricing Method" value={draft.method} onChange={changeMethod} options={[{value:'fixed',label:'Fixed Bracket Pricing'},{value:'minimum-fixed',label:'Minimum Fixed Bracket Pricing'}]}/></label>
    </div>

    {api.error&&<p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">PSGC locations unavailable. Previously saved locations remain available. Refresh to retry.</p>}

    <div className="overflow-x-auto rounded-md border">
      <Table className="whitespace-nowrap">
        <TableHeader><TableRow>
          <TableHead className="min-w-[180px]">Origin</TableHead>
          <TableHead className="min-w-[180px]">Destination</TableHead>
          {draft.brackets.map((b,i)=><TableHead className="min-w-[160px] align-top py-3" key={b.id}><div className="flex items-center gap-1 [&_input]:h-8 [&_input]:w-14 [&_input]:px-1 [&_input]:text-center"><Input aria-label={`Bracket ${i+1} minimum`} type="number" min="1" step="1" value={b.min} onChange={e=>updateBracket(i,'min',e.target.value)}/><span>–</span><Input aria-label={`Bracket ${i+1} maximum`} type="number" min="1" step="1" value={b.max} onChange={e=>updateBracket(i,'max',e.target.value)}/><span>kg</span></div>{draft.method==='minimum-fixed'&&<label className="mt-2 flex items-center gap-2 text-xs font-normal cursor-pointer"><Checkbox aria-label={`Fixed charge bracket ${i+1}`} checked={b.isFixed} onCheckedChange={v=>updateBracket(i,'isFixed',v===true)}/>Fixed Charge</label>}</TableHead>)}
          <TableHead className="w-16">Actions</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {draft.routes.map((r,routeIndex)=>
            <React.Fragment key={r.id}>
              <TableRow>
                <TableCell><LocationInput value={r.origin} placeholder="Origin" options={locations.filter(l=>l.value!==r.destination)} loading={api.loading} onChange={v=>updateRoute(r.id,'origin',v)}/></TableCell>
                <TableCell><LocationInput value={r.destination} placeholder="Destination" options={locations.filter(l=>l.value!==r.origin)} loading={api.loading} onChange={v=>updateRoute(r.id,'destination',v)}/></TableCell>
                {r.rates.map((v,i)=><TableCell key={draft.brackets[i].id}><div className="relative flex items-center [&>span]:pointer-events-none [&>span]:absolute [&>span]:left-3 [&>span]:text-muted-foreground [&>input]:pl-7"><span>₱</span><Input type="number" aria-label={`Rate ${i+1}`} min="0" step="0.01" value={v} onChange={e=>updateRate(r.id,i,e.target.value)}/></div></TableCell>)}
                <TableCell><div className="flex items-center gap-1"><Button size="sm" variant="outline" onClick={()=>addRouteBreak(r.id)}><Plus className="h-3.5 w-3.5" /> Add break</Button><Button size="icon" className="text-red-600 hover:bg-red-50" aria-label="Remove route" onClick={()=>update('routes',draft.routes.filter(x=>x.id!==r.id))}><Trash2 className="h-4 w-4" /></Button></div></TableCell>
              </TableRow>
              {(r.breaks||[]).length>0&&<TableRow className="bg-teal-50/30"><TableCell colSpan={draft.brackets.length+3}><div className="space-y-3 py-2"><div className="rounded-md border border-teal-100 bg-white px-3 py-2"><p className="text-sm font-semibold text-neutral-900">Route {routeIndex+1} break weights</p><p className="mt-0.5 text-xs text-muted-foreground">These ranges apply only to this origin and destination route.</p></div><div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">{(r.breaks||[]).map((b,i)=><div key={b.id} className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-teal-50 text-xs font-semibold text-teal-700">{i+1}</span><p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">Break weight {i+1}</p></div><Button size="icon" variant="ghost" className="h-8 w-8 text-red-600 hover:bg-red-50" aria-label={`Remove break weight ${i+1}`} onClick={()=>removeRouteBreak(r.id,b.id)}><Trash2 className="h-4 w-4" /></Button></div><div className="grid grid-cols-2 gap-3"><label className="flex flex-col gap-1.5 text-xs font-medium">Minimum (kg)<Input className="h-9" type="number" min="1" step="1" value={b.min} onChange={e=>updateRouteBreak(r.id,b.id,'min',e.target.value)}/></label><label className="flex flex-col gap-1.5 text-xs font-medium">Maximum (kg)<Input className="h-9" type="number" min="1" step="1" value={b.max} onChange={e=>updateRouteBreak(r.id,b.id,'max',e.target.value)}/></label><label className="col-span-2 flex flex-col gap-1.5 text-xs font-medium">Rate for this range<div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₱</span><Input className="h-9 pl-7" type="number" min="0" step="0.01" value={b.rate} onChange={e=>updateRouteBreak(r.id,b.id,'rate',e.target.value)}/></div></label>{draft.method==='minimum-fixed'&&<label className="col-span-2 flex items-center gap-2 text-xs"><Checkbox checked={b.isFixed===true} onCheckedChange={v=>updateRouteBreak(r.id,b.id,'isFixed',v===true)}/>Fixed charge for this range</label>}</div></div>)}</div></div></TableCell></TableRow>}
            </React.Fragment>
          )}
        </TableBody>
      </Table>
    </div>

    <div className="flex flex-wrap items-center justify-between gap-2"><Button onClick={addRow}>+ Add Row</Button></div>
    {error&&<p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 break-words">{error}</p>}
    <div className="flex flex-wrap justify-end gap-2 pt-2"><Button onClick={onCancel}>Cancel</Button><Button variant="default" onClick={save}>Save Rate Table</Button></div>
    <ConfirmDialog open={confirmOpen} onConfirm={confirmChangeMethod} onCancel={cancelChangeMethod} title="Change Pricing Method" description="Are you sure you want to change the pricing method? This will clear existing rates." destructive={false}/>
  </section>;
}
