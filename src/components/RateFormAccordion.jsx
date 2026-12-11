import React,{useEffect,useState} from 'react';
import {ArrowRight,ChevronDown,ChevronUp,MapPin,Plus,Scale,Trash2,CircleDollarSign} from 'lucide-react';
import {ChoiceSelect} from '@/components/ui/select';
import {Checkbox} from '@/components/ui/checkbox';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import LocationInput,{useLocations} from './LocationInput';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import {uid,defaultBrackets,validateTable,validRate,validTwoDecimalWeight,formatWeight} from '../utils/calculateFreight';

function makeBracket(min,max,rate='',isFixed=false){
  return {id:uid(),min,max,rate,isFixed};
}

export function newTable(type){
  const initial=[makeBracket(1,50,'',true),makeBracket(51,100,'',false)];
  return {id:uid(),name:'',type,clientId:null,method:'minimum-fixed',brackets:initial,routes:[{id:uid(),origin:'',destination:'',originLabel:'',destinationLabel:'',brackets:initial.map(b=>({...b,id:uid()})),rates:[]}]};
}

export default function RateForm({initial,clients,onSave,onCancel}){
  const [draft,setDraft]=useState(()=>JSON.parse(JSON.stringify(initial)));
  const [error,setError]=useState('');
  const [confirmOpen,setConfirmOpen]=useState(false);
  const [pendingMethod,setPendingMethod]=useState('');
  const [expanded,setExpanded]=useState(()=>draft.routes[0]?.id||null);
  const api=useLocations();
  const locations=[...new Map([...draft.routes.flatMap(r=>[{value:r.origin,label:r.originLabel||r.origin},{value:r.destination,label:r.destinationLabel||r.destination}]).filter(l=>l.value),...api.locations].map(l=>[l.value,l])).values()].sort((a,b)=>a.label.localeCompare(b.label));

  const update=(key,value)=>{setDraft(d=>({...d,[key]:value}));setError('');};
  const updateRoute=(id,key,value)=>setDraft(d=>({...d,routes:d.routes.map(r=>r.id===id?{...r,[key]:value,[key+'Label']:locations.find(l=>l.value===value)?.label||value}:r)}));

  function routeBrackets(route){
    if(route.brackets?.length)return route.brackets;
    return draft.brackets?.length?draft.brackets.map(b=>({...b,id:uid(),rate:route.rates?.[draft.brackets.findIndex(x=>x.id===b.id)]??''})):[];
  }

  function changeMethod(method){if(method===draft.method)return;setPendingMethod(method);setConfirmOpen(true);}
  function confirmChangeMethod(){setConfirmOpen(false);setDraft(d=>({...d,method:pendingMethod,routes:d.routes.map(r=>({...r,brackets:defaultBrackets(pendingMethod).map(b=>({...b,rate:''}))}))}));setPendingMethod('');setError('');}
  function cancelChangeMethod(){setConfirmOpen(false);setPendingMethod('');}

  function addRoute(){
    const brackets=defaultBrackets('minimum-fixed').map((b,i)=>({...b,id:uid(),rate:'',isFixed:i===0}));
    const route={id:uid(),origin:'',destination:'',originLabel:'',destinationLabel:'',brackets,rates:[]};
    setDraft(d=>({...d,routes:[...d.routes,route]}));
    setExpanded(route.id);
  }

  function updateRouteBracket(routeId,bracketId,key,value){
    setDraft(d=>({...d,routes:d.routes.map(r=>r.id===routeId?{...r,brackets:(r.brackets?.length?r.brackets:routeBrackets(r)).map(b=>b.id===bracketId?{...b,[key]:value}:b)}:r)}));
  }

  function normalizeRouteBracket(routeId,bracketId,key){
    setDraft(d=>({...d,routes:d.routes.map(r=>r.id===routeId?{...r,brackets:(r.brackets?.length?r.brackets:routeBrackets(r)).map(b=>b.id===bracketId&&['min','max'].includes(key)&&b[key]!==''?{...b,[key]:formatWeight(b[key])}:b)}:r)}));
  }

  function addBreakWeight(routeId){
    setDraft(d=>({...d,routes:d.routes.map(r=>{
      if(r.id!==routeId)return r;
      const brackets=r.brackets?.length?r.brackets:routeBrackets(r);
      const last=brackets.at(-1);
      const min=last?Number((Number(last.max)+0.01).toFixed(2)):1;
      const max=Number((min+249.49).toFixed(2));
      return {...r,brackets:[...brackets,makeBracket(min,max,'',false)]};
    })}));
  }

  function removeBreakWeight(routeId,bracketId){setDraft(d=>({...d,routes:d.routes.map(r=>r.id===routeId?{...r,brackets:(r.brackets||routeBrackets(r)).filter(b=>b.id!==bracketId)}:r)}));}

  function save(){
    const normalized={...draft,routes:draft.routes.map(r=>{const brackets=r.brackets?.length?r.brackets:routeBrackets(r);return {...r,brackets:brackets.map(b=>({...b,min:b.min,max:b.max,rate:b.rate}))};})};
    const validation=validateTable(normalized,clients);
    if(validation)return setError(validation);
    onSave(normalized);
  }

  useEffect(()=>{
    const normalized={
      ...draft,
      routes:draft.routes.map(r=>{
        const brackets=r.brackets?.length?r.brackets:routeBrackets(r);
        return {...r,brackets:brackets.map(b=>({...b,min:Number(b.min),max:Number(b.max),rate:Number(b.rate)}))};
      })
    };
    const validation=validateTable(normalized,clients);
    setError(validation);
  },[draft,clients]);

  return <section className="space-y-5 min-w-0">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">Rate Name<Input value={draft.name} onChange={e=>update('name',e.target.value)} placeholder="Enter rate name"/></label>
      {draft.type==='custom'&&<label className="flex min-w-0 flex-col gap-2 text-sm font-medium">Client<ChoiceSelect label="Client" value={draft.clientId||''} onChange={v=>update('clientId',v)} placeholder="Select Client" options={clients.map(c=>({value:c.id,label:c.name}))}/></label>}
      <label className="flex min-w-0 flex-col gap-2 text-sm font-medium">Pricing Method<Input value="Minimum Fixed Bracket Pricing" readOnly className="bg-neutral-50 text-neutral-700"/></label>
    </div>

    {api.error&&<p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">PSGC locations unavailable. Previously saved locations remain available. Refresh to retry.</p>}

    <div>
      <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Rate Table</h2><Button className="bg-teal-500 text-white hover:bg-teal-600" onClick={addRoute}><Plus className="h-4 w-4"/>Add Route</Button></div>
      <div className="min-w-0 overflow-x-auto"><div className="grid min-w-[720px] grid-cols-[minmax(220px,1fr)_28px_minmax(220px,1fr)_minmax(110px,.6fr)_72px] items-center gap-3 border-b border-neutral-200 px-4 pb-3 text-sm font-medium text-neutral-600"><span>Origin</span><span></span><span>Destination</span><span>Break Weights</span><span>Actions</span></div>

      <div className="min-w-[720px] divide-y divide-neutral-200">
        {draft.routes.map(r=>{
          const brackets=r.brackets?.length?r.brackets:routeBrackets(r);
          const isOpen=expanded===r.id;
          return <div key={r.id}>
            <div className="grid grid-cols-[minmax(220px,1fr)_28px_minmax(220px,1fr)_minmax(110px,.6fr)_72px] items-center gap-3 px-4 py-4">
              <div className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-teal-600"/><LocationInput value={r.origin} placeholder="Origin" leadingIcon={<MapPin className="h-4 w-4"/>} options={locations.filter(l=>l.value!==r.destination)} loading={api.loading} onChange={v=>updateRoute(r.id,'origin',v)}/></div>
              <ArrowRight className="mx-auto h-4 w-4 text-neutral-400" aria-hidden="true"/>
              <div><LocationInput value={r.destination} placeholder="Destination" leadingIcon={<MapPin className="h-4 w-4"/>} options={locations.filter(l=>l.value!==r.origin)} loading={api.loading} onChange={v=>updateRoute(r.id,'destination',v)}/></div>
              <button type="button" className="inline-flex items-center gap-2 text-left text-sm font-medium text-neutral-700" onClick={()=>setExpanded(isOpen?null:r.id)}><Scale className="h-4 w-4 text-neutral-400"/>{brackets.length} brackets</button>
              <div className="flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={isOpen?'Collapse route':'Expand route'} onClick={()=>setExpanded(isOpen?null:r.id)}>{isOpen?<ChevronUp className="h-4 w-4"/>:<ChevronDown className="h-4 w-4"/>}</Button><Button size="icon" variant="ghost" className="text-red-600 hover:bg-red-50" aria-label="Remove route" onClick={()=>update('routes',draft.routes.filter(x=>x.id!==r.id))}><Trash2 className="h-4 w-4"/></Button></div>
            </div>

            {isOpen&&<div className="rounded-lg border border-neutral-100 bg-neutral-50/40 px-4 pb-4 pt-3">
              <div className="mb-2 grid grid-cols-[.75fr_.75fr_1.5fr_130px_44px] gap-3 text-xs font-medium text-neutral-600"><span className="flex items-center gap-1.5"><Scale className="h-3.5 w-3.5"/>From (kg)</span><span className="flex items-center gap-1.5"><Scale className="h-3.5 w-3.5"/>To (kg)</span><span className="flex items-center gap-1.5"><CircleDollarSign className="h-3.5 w-3.5"/>Rate (₱)</span><span className="text-center">Fixed Charge</span><span>Action</span></div>
              <div className="space-y-2">
                {brackets.map((b,i)=><div key={b.id} className="grid grid-cols-[.75fr_.75fr_1.5fr_130px_44px] gap-3"><div className="relative"><Scale className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"/><Input className="pl-9" type="number" min="0.50" step="0.01" value={b.min} onChange={e=>updateRouteBracket(r.id,b.id,'min',e.target.value)} onBlur={()=>normalizeRouteBracket(r.id,b.id,'min')}/></div><div className="relative"><Scale className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"/><Input className="pl-9" type="number" min="0.50" step="0.01" value={b.max} onChange={e=>updateRouteBracket(r.id,b.id,'max',e.target.value)} onBlur={()=>normalizeRouteBracket(r.id,b.id,'max')}/></div><div className="relative"><CircleDollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-600"/><Input className="pl-9" type="number" min="0" step="0.01" value={b.rate||''} onChange={e=>updateRouteBracket(r.id,b.id,'rate',e.target.value)}/></div><label className="flex items-center justify-center gap-2 text-xs font-medium"><Checkbox aria-label={`Fixed charge for bracket ${i+1}`} checked={b.isFixed===true} onCheckedChange={value=>updateRouteBracket(r.id,b.id,'isFixed',value===true)}/><span>Fixed Charge</span></label><Button size="icon" variant="ghost" className="text-red-600 hover:bg-red-50" aria-label="Remove bracket" disabled={brackets.length===1} onClick={()=>removeBreakWeight(r.id,b.id)}><Trash2 className="h-4 w-4"/></Button></div>)}
              </div>
              <Button variant="outline" className="mt-4 h-12 w-full border-teal-400 text-teal-600 hover:bg-teal-50" onClick={()=>addBreakWeight(r.id)}><Plus className="h-4 w-4"/>Add Break Weight</Button>
            </div>}
          </div>;
        })}
      </div>
    </div>
    </div>

    {error&&<p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="flex justify-end gap-2"><Button variant="outline" onClick={onCancel}>Cancel</Button><Button onClick={save}>Save Rate Table</Button></div>
    <ConfirmDialog open={confirmOpen} onConfirm={confirmChangeMethod} onCancel={cancelChangeMethod} title="Change Pricing Method" description="Changing the pricing method will clear existing bracket rates." destructive={false}/>
  </section>;
}
