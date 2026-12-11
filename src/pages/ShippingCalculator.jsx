import FreightModeSelector from '../components/FreightModeSelector';
import {useState} from 'react';
import {Calculator,ReceiptText,Copy,RotateCcw,Plus,Trash2,WandSparkles,Ruler,ChevronDown,ChevronUp} from 'lucide-react';
import {ChoiceSelect} from '@/components/ui/select';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import {randomCalculatorAutofill} from '../utils/randomCalculatorAutofill';
import FieldError,{errorProps,focusInvalid} from '../components/FieldError';
import {useData} from '../context/DataContext';
import {calculateFreight,money,methodName,formatWeight,routeMethod,validTwoDecimalWeight} from '../utils/calculateFreight';
import {cargoCatalog,services,unit,matchingRates,matchesCargo,configured,quantityLabels,quantityMode,validVolumetricDivisor} from '../utils/freightConfig';
import {newDimensionGroup,measureCargo,validPackageCount,validDimension,formatVolume} from '../utils/cargoVolume';
import {shipmentQuantity,volumeRequired,grossRequired,switchVolumeMode,changeDimensionUnit} from '../utils/shipmentQuantity';
const options=items=>items.map(value=>({value,label:value}));
const empty=()=>({mode:'',type:'publish',client:'',rateId:'',origin:'',destination:'',category:'',commodity:'',packages:'1',quantity:'',gross:'',directVolume:'',volumeMode:'dimensions',dimensionUnit:'cm',groups:[newDimensionGroup()],referenceOpen:false,cbmGrossOpen:false});
const fmt=n=>`₱${money(n)}`;
const fmtQuantity=(n,u)=>u==='CBM'?formatVolume(n):Number.isInteger(Number(n)*100)?formatWeight(n):formatVolume(n);
function Choice({label,value,options,onChange,disabled=false,error,onBlur}){
 const id=`calc-${label.replace(/\s+/g,'-').toLowerCase()}-error`;
 return <div className="flex min-w-0 flex-col gap-1.5"><span className="text-sm font-medium">{label}</span><ChoiceSelect label={label} value={value} disabled={disabled} onChange={onChange} placeholder={`Select ${label.toLowerCase()}`} options={options} invalid={Boolean(error)} describedBy={error?id:undefined} onBlur={onBlur}/><FieldError id={id} message={error}/></div>;
}
function Measurement({id,label,value,onChange,onBlur,error,integer=false,readOnly=false,placeholder='0.00'}){
 return <div className="flex min-w-0 flex-col gap-1.5"><label className="text-sm font-medium" htmlFor={id}>{label}</label><Input id={id} inputMode={integer?'numeric':'decimal'} pattern={integer?'[0-9]+':undefined} value={value??''} placeholder={integer?'1':placeholder} readOnly={readOnly} onChange={readOnly?undefined:e=>onChange(e.target.value)} onBlur={onBlur} {...errorProps(`${id}-error`,error)}/><FieldError id={`${id}-error`} message={error}/></div>;
}
export default function ShippingCalculator(){
 const {clients,tables}=useData();
 const [form,setForm]=useState(empty);const [touched,setTouched]=useState({});const [result,setResult]=useState(null);const [error,setError]=useState('');const [copyStatus,setCopyStatus]=useState('');const [confirmAutofill,setConfirmAutofill]=useState(false);const [autofillStatus,setAutofillStatus]=useState('');
 const {mode,type,client,rateId,origin,destination,category,commodity,packages}=form;
 const rates=matchingRates(tables,mode,type,client);const table=rates.find(t=>t.id===rateId);const basis=unit(table);const rule=quantityMode(table);
 const needsVolume=Boolean(table)&&volumeRequired(table),needsGross=Boolean(table)&&grossRequired(table),calculatedKG=['volumetric','chargeable'].includes(rule);
 const optionalGrossError=touched['optional-gross']&&form.gross&&(!validTwoDecimalWeight(form.gross)||Number(form.gross)<=0)?'Enter a positive weight with up to 2 decimals.':'';
 const m=shipmentQuantity(table,form),dimensions=needsVolume&&form.volumeMode==='dimensions';
 const origins=[...new Map((table?.routes||[]).map(r=>[r.origin,{value:r.origin,label:r.originLabel||r.origin}])).values()];
 const destinations=[...new Map((table?.routes||[]).filter(r=>r.origin===origin).map(r=>[r.destination,{value:r.destination,label:r.destinationLabel||r.destination}])).values()];
 const route=table?.routes.find(r=>r.origin===origin&&r.destination===destination);
 const restricted=table&&(table.commoditySpecific??Boolean(table.cargoCategory));
 const categories=restricted?[table.cargoCategory]:Object.keys(cargoCatalog);
 const commodities=restricted&&table.commodity!=='all'?(cargoCatalog[category]?.includes(table.commodity)?[table.commodity]:[]):cargoCatalog[category]||[];
 const errors={mode:!mode?'Select a freight mode.':'',client:type==='custom'&&!clients.some(c=>c.id===client)?'Select a client.':'',rateId:!table?'Select an applicable charge code.':'',origin:!origins.some(o=>o.value===origin)?'Select an origin.':'',destination:!destinations.some(d=>d.value===destination)?'Select a destination.':'',category:!categories.includes(category)?'Select a cargo category.':'',commodity:!commodities.includes(commodity)?'Select a commodity.':table&&!matchesCargo(table,category,commodity)?'The selected charge code does not cover this commodity.':'',packages:!dimensions&&!validPackageCount(packages)?'Enter a positive whole number.':'',gross:needsGross&&(!validTwoDecimalWeight(form.gross)||Number(form.gross)<=0)?'Enter a positive gross weight with up to 2 decimals.':'',quantity:table&&rule==='verified'&&(!validTwoDecimalWeight(form.quantity)||Number(form.quantity)<=0)?'Enter a positive verified weight with up to 2 decimals.':'',directVolume:needsVolume&&!dimensions&&!validDimension(form.directVolume)?'Enter a total volume greater than zero.':'',computed:'',...(dimensions?m.measured.errors:{})};
 if(dimensions&&!m.measured.valid&&m.measured.message)errors.computed=m.measured.message;
 if(calculatedKG&&!validVolumetricDivisor(table?.volumetricDivisor))errors.computed='The rate has no valid volumetric divisor.';
 // Validate the calculated billable quantity against the same tariff engine used at submit.
 if(table&&route&&m.valid&&!Object.values(errors).some(Boolean)){try{calculateFreight(table,origin,destination,m.quantity);}catch(e){errors[rule==='actual'?'gross':rule==='verified'?'quantity':rule==='volume'&&!dimensions?'directVolume':'computed']=e.message;}}
 const mark=k=>setTouched(t=>({...t,[k]:true}));const fieldError=k=>touched[k]||k==='computed'&&touched.submit?errors[k]:'';
 function invalidate(){setResult(null);setError('');setCopyStatus('');setAutofillStatus('');}
 function fillSample(){const sample=randomCalculatorAutofill(tables,clients);setConfirmAutofill(false);if(!sample){setAutofillStatus('No eligible rate with a calculable route is available. Configure an active rate first.');return;}invalidate();setForm({...empty(),...sample});setTouched({});setAutofillStatus('Sample shipment details filled. Review them before calculating freight.');}
 function change(key,value){
  if(key!=='referenceOpen')invalidate();
  let next={...form,[key]:value};
  if(['mode','type','client','rateId'].includes(key)){
   Object.assign(next,{origin:'',destination:'',gross:'',quantity:'',directVolume:'',groups:[newDimensionGroup()],dimensionUnit:'cm',volumeMode:'dimensions',referenceOpen:false,cbmGrossOpen:false});
   if(key!=='rateId')next.rateId='';
   const selected=key==='rateId'?rates.find(t=>t.id===value):null;
   const locked=selected&&(selected.commoditySpecific??Boolean(selected.cargoCategory));
   if(locked){next.category=selected.cargoCategory;next.commodity=selected.commodity==='all'?(cargoCatalog[next.category]?.includes(commodity)?commodity:''):selected.commodity;}
   setTouched({});
  }
  if(key==='origin'){next.destination='';setTouched(t=>({...t,destination:false}));}
  if(key==='category'){next.commodity=restricted&&table.commodity!=='all'?table.commodity:'';setTouched(t=>({...t,commodity:false}));}
  if(key==='volumeMode'){next=switchVolumeMode(form,value);setTouched(t=>Object.fromEntries(Object.entries(t).filter(([k])=>!k.startsWith('group-')&&!['directVolume','computed','packages','submit'].includes(k))));}
  if(key==='dimensionUnit')next=changeDimensionUnit(form,value);
  if(key==='referenceOpen'&&value&&form.groups.length===1&&!form.groups[0].length&&!form.groups[0].width&&!form.groups[0].height)next.groups=[{...newDimensionGroup(),count:validPackageCount(packages)?packages:'1'}];
  setForm(next);
 }
 function updateGroup(index,key,value){invalidate();setForm(f=>({...f,groups:f.groups.map((g,i)=>i===index?{...g,[key]:value}:g)}));}
 function resizeGroups(index){invalidate();setForm(f=>({...f,groups:index==null?[...f.groups,newDimensionGroup()]:f.groups.filter((_,i)=>i!==index)}));setTouched(t=>Object.fromEntries(Object.entries(t).filter(([k])=>!k.startsWith('group-')&&k!=='computed')));}
 function calculate(e){
  e.preventDefault();invalidate();setTouched({...Object.fromEntries(Object.keys(errors).map(k=>[k,true])),submit:true});
  if(Object.values(errors).some(Boolean)||!m.valid){if(!Object.values(errors).some(Boolean))setError('Complete the required shipment measurements.');focusInvalid(e.currentTarget);return;}
  try{
   const r=calculateFreight(table,origin,destination,m.quantity);
   const reference=!needsVolume&&m.measured.valid&&m.measured.packages===m.packages?m.measured.volume:null;
   setResult({...r,method:methodName(routeMethod(table,route)),code:table.chargeCode,unit:basis,route:`${origins.find(o=>o.value===origin).label} → ${destinations.find(d=>d.value===destination).label}`,commodity,packages:m.packages,service:services[table.serviceMode],quantityRule:rule,volume:needsVolume?m.volume:reference,gross:basis==='CBM'&&!form.cbmGrossOpen?null:m.gross,volumetric:m.volumetric,divisor:calculatedKG?Number(table.volumetricDivisor):null,fromDimensions:dimensions,reference:!needsVolume,roundingRule:table.roundingRule||'none'});
  }catch(e){setError(e.message);}
 }
 const choice=(key,label,opts,disabled=false)=><Choice label={label} value={form[key]} options={opts} disabled={disabled} onChange={v=>change(key,v)} error={fieldError(key)} onBlur={()=>mark(key)}/>;
 const input=(key,label,integer=false)=><Measurement id={`calc-${key}`} label={label} value={form[key]} onChange={v=>{change(key,v);if(integer)mark(key);}} onBlur={()=>mark(key)} error={fieldError(key)} integer={integer}/>;
 const dimensionEditor=referenceOnly=><div className="calculator-dimension-editor">
  <div className="calculator-dimension-heading"><span className="text-sm font-medium">Package dimensions</span><ChoiceSelect label="Dimension unit" value={form.dimensionUnit} options={[{value:'cm',label:'Centimeters (cm)'},{value:'mm',label:'Millimeters (mm)'},{value:'m',label:'Meters (m)'}]} onChange={v=>change('dimensionUnit',v)}/></div>
  <p className="subtext">Dimensions are per package. Add a group for packages of a different size.</p>
  {form.groups.map((group,i)=><fieldset key={i} className="calculator-dimension-group"><legend className="px-1 text-xs font-medium">Package group {i+1}</legend><div className="calculator-dimension-fields">{[['count','Packages'],['length',`Length (${form.dimensionUnit})`],['width',`Width (${form.dimensionUnit})`],['height',`Height (${form.dimensionUnit})`]].map(([key,label])=>{const k=`group-${i}-${key}`;const optionalError=referenceOnly&&touched[k]&&m.measured.errors[k]&&String(group[key]).trim()?m.measured.errors[k]:'';return <Measurement key={key} id={`calc-${k}`} label={label} value={group[key]} integer={key==='count'} onChange={v=>{updateGroup(i,key,v);if(key==='count')mark(k);}} onBlur={()=>mark(k)} error={referenceOnly?optionalError:fieldError(k)}/>;})}</div><div className="calculator-dimension-summary"><span className="subtext">Group volume: {measureCargo([group],form.dimensionUnit).valid?`${formatVolume(measureCargo([group],form.dimensionUnit).volume)} CBM`:'—'}</span>{form.groups.length>1&&<Button type="button" variant="ghost" onClick={()=>resizeGroups(i)} aria-label={`Remove package group ${i+1}`}><Trash2 size={14}/>Remove</Button>}</div></fieldset>)}
  <div><Button type="button" variant="ghost" onClick={()=>resizeGroups()}><Plus size={14}/>Add package group</Button></div>
  <div className="calculator-volume-summary" tabIndex={!referenceOnly&&rule==='volume'?-1:undefined} aria-invalid={!referenceOnly&&rule==='volume'&&Boolean(fieldError('computed'))} aria-describedby={!referenceOnly&&rule==='volume'&&fieldError('computed')?'calc-computed-error':undefined}><span>Total volume{referenceOnly?' (reference only)':''}</span><strong aria-live="polite">{m.measured.valid?`${formatVolume(m.measured.volume)} CBM`:'—'}</strong><span className="subtext">{m.measured.valid?`${m.measured.packages} packages`:'Complete dimensions to calculate volume.'}</span></div>
  {!referenceOnly&&rule==='volume'&&<FieldError id="calc-computed-error" message={fieldError('computed')}/>}
  {referenceOnly&&m.measured.valid&&m.measured.packages!==Number(packages)&&<p className="subtext" role="status">Dimension group counts differ from the shipment package count. Reference volume will not be included in the estimate.</p>}
  {referenceOnly&&<p className="subtext">Optional dimensions do not affect freight charges.</p>}
 </div>;
 const resultRows=result?[['Charge code',result.code],['Service mode',result.service],['Route',result.route],['Commodity',result.commodity],['No. of packages',result.packages],['Charge basis',result.unit==='CBM'?'Cubic meter (CBM)':'Kilogram (kg)'],['Quantity determination',quantityLabels[result.quantityRule]],...(result.gross!=null&&['chargeable','volumetric','volume'].includes(result.quantityRule)?[[result.quantityRule==='chargeable'?'Total gross weight':'Gross weight (reference only)',`${fmtQuantity(result.gross,'kg')} kg`]]:[]),...(result.volume!=null&&result.quantityRule!=='volume'?[[result.reference?'Cargo volume (reference only)':'Total volume',`${formatVolume(result.volume)} CBM`]]:[]),...(result.volumetric!=null&&result.quantityRule==='chargeable'?[['Volumetric weight',`${fmtQuantity(result.volumetric,'kg')} kg`]]:[]),[result.quantityRule==='volume'?(result.fromDimensions?'Calculated volume':'Entered volume'):quantityLabels[result.quantityRule],`${fmtQuantity(result.actualWeight,result.unit)} ${result.unit}`],[result.unit==='CBM'?'Chargeable volume':'Rated weight',`${fmtQuantity(result.chargeWeight,result.unit)} ${result.unit}`],['Applied bracket',`${result.bracket.min}–${result.bracket.max} ${result.unit}`],['Pricing method',result.method],['Rounding rule',result.roundingRule==='none'?'No rounding':`Round up to ${result.roundingRule} ${result.unit}`],['Applicable rate',`${fmt(result.rate)}${result.isFixed?' fixed':` / ${result.unit}`}`]]:[];
 async function copy(){try{await navigator.clipboard.writeText(`${resultRows.map(([k,v])=>`${k}: ${v}`).join('\n')}\nEstimated base freight: ${fmt(result.price)} PHP\nSurcharges not calculated; taxes not determined.`);setCopyStatus('Estimate copied.');}catch{setCopyStatus('Unable to copy. Select and copy the estimate manually.');}}
 return <section className="shipment-page calculator-page">
  <div className="page-heading"><div><h1>Shipping Calculator</h1><p className="subtext">Estimate freight charges for your shipment.</p></div><div className="heading-actions"><Button type="button" onClick={()=>{if(JSON.stringify(form)!==JSON.stringify(empty())||result)setConfirmAutofill(true);else fillSample();}}><WandSparkles size={16}/>Autofill</Button></div></div>
  {autofillStatus&&<p className="subtext" role="status">{autofillStatus}</p>}
  <form noValidate onSubmit={calculate}><FreightModeSelector value={mode} onChange={v=>change('mode',v)} error={fieldError('mode')} required/>
   <div className="calculator-layout"><div className="calculator-input-panel">
    <section><h2>Rate information</h2><fieldset className="calculator-rate-type"><legend>Rate type</legend>{[['publish','Publish'],['custom','Custom']].map(([v,l])=><label key={v}><input type="radio" name="rate-type" checked={type===v} onChange={()=>change('type',v)}/>{l}</label>)}</fieldset>
    {type==='custom'&&choice('client','Client',clients.map(c=>({value:c.id,label:c.name})))}{choice('rateId','Charge code',rates.map(t=>({value:t.id,label:t.chargeCode})),!mode||type==='custom'&&!client)}
    {mode&&!rates.length&&<p className="subtext">No matching rates. {tables.some(t=>!configured(t))?'Configure existing rate details to make them available.':'Select another freight mode or configure a rate.'}</p>}
    {table&&<dl className="calculator-meta"><div><dt>Service mode</dt><dd>{services[table.serviceMode]}</dd></div><div><dt>Charge basis</dt><dd>{basis==='CBM'?'Cubic meter (CBM)':'Kilogram (kg)'}</dd></div><div><dt>Quantity determination</dt><dd>{quantityLabels[rule]}</dd></div></dl>}</section>
    <section><h2>Route information</h2><div className="calculator-field-pair">{choice('origin',['P2P','P2D'].includes(table?.serviceMode)?'Origin terminal':'Origin',origins,!table)}{choice('destination',['P2P','D2P'].includes(table?.serviceMode)?'Destination terminal':'Destination',destinations,!origin)}</div></section>
    <section><h2>Cargo information</h2><div className="calculator-field-pair">{choice('category','Cargo category',options(categories),Boolean(restricted))}{choice('commodity','Commodity',options(commodities),!category||Boolean(restricted&&table.commodity!=='all'))}</div>
    {!table?<p className="subtext">Select a charge code to show the applicable cargo measurements.</p>:<>
     <div className="calculator-measurements">{!dimensions&&input('packages','No. of packages *',true)}{needsGross&&input('gross','Total gross weight (kg) *')}{rule==='verified'&&input('quantity','Verified chargeable weight (kg) *')}{needsVolume&&!needsGross&&basis!=='CBM'&&<Measurement id="calc-optional-gross" label="Gross weight (kg, optional)" value={form.gross} onChange={v=>change('gross',v)} onBlur={()=>mark('optional-gross')} error={optionalGrossError}/>}</div>
     {basis==='CBM'&&<div className="calculator-reference-dimensions">
      <button type="button" className="calculator-reference-toggle" aria-expanded={form.cbmGrossOpen} aria-controls="calculator-cbm-gross" onClick={()=>change('cbmGrossOpen',!form.cbmGrossOpen)}>
       <span>Gross weight (optional)<small>For cargo information only</small></span>
       {form.cbmGrossOpen?<ChevronUp size={16} aria-hidden="true"/>:<ChevronDown size={16} aria-hidden="true"/>}
      </button>
      <div id="calculator-cbm-gross" hidden={!form.cbmGrossOpen}>
       <Measurement id="calc-optional-gross" label="Gross weight (kg, optional)" value={form.gross} onChange={v=>change('gross',v)} onBlur={()=>mark('optional-gross')} error={optionalGrossError}/>
      </div>
     </div>}
     {rule==='verified'&&<p className="subtext">Enter the externally verified chargeable weight. Optional dimensions do not affect pricing.</p>}
     {needsVolume?<><fieldset className="calculator-rate-type"><legend>Volume input method</legend>{[['dimensions','Calculate from dimensions'],['total','Enter total CBM']].map(([v,l])=><label key={v}><input type="radio" name="volume-mode" checked={form.volumeMode===v} onChange={()=>change('volumeMode',v)}/>{l}</label>)}</fieldset>
       {dimensions?dimensionEditor(false):<>{input('directVolume','Total volume (CBM) *')}<p className="subtext">Combined volume of all packages. Calculated volume carries over when switching from dimensions.</p></>}
       {calculatedKG&&<><div className="calculator-volume-summary" tabIndex={-1} aria-invalid={Boolean(fieldError('computed'))} aria-describedby={fieldError('computed')?'calc-computed-error':undefined}><span>Volumetric weight</span><strong>{m.volumetric!=null?`${fmtQuantity(m.volumetric,'kg')} kg`:'—'}</strong>{rule==='chargeable'&&<><span>Calculated chargeable weight</span><strong>{m.quantity!=null?`${fmtQuantity(m.quantity,'kg')} kg`:'—'}</strong><span className="subtext">Higher of total gross weight and volumetric weight.</span></>}</div><FieldError id="calc-computed-error" message={fieldError('computed')}/></>}
     </>:<div className="calculator-reference-dimensions"><button type="button" className="calculator-reference-toggle" aria-expanded={form.referenceOpen} aria-controls="calculator-reference-content" onClick={()=>change('referenceOpen',!form.referenceOpen)}><Ruler size={17}/><span>Package dimensions (optional)<small>For cargo information only</small></span>{form.referenceOpen?<ChevronUp size={16}/>:<ChevronDown size={16}/>}</button>{form.referenceOpen&&<div id="calculator-reference-content">{dimensionEditor(true)}</div>}</div>}
    </>}</section>
    {error&&<p role="alert" className="matrix-error">{error}</p>}
    <div className="calculator-actions"><Button type="submit" variant="default"><Calculator size={16}/>Calculate freight</Button><Button type="button" onClick={()=>{setForm(empty());setTouched({});invalidate();}}><RotateCcw size={14}/>Reset</Button></div>
   </div><aside className="calculator-result" aria-live="polite"><div className="flex items-center justify-between"><h2>Freight estimate</h2><ReceiptText size={19}/></div>{!result?<div className="calculator-empty"><div><Calculator size={30}/></div><strong>No estimate yet</strong><p className="subtext">Complete your shipment details to calculate freight charges.</p></div>:<><div className="calculator-total"><span>Estimated base freight</span><strong>{fmt(result.price)}</strong><span>PHP</span></div><dl className="calculator-summary">{resultRows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><div className="calculator-breakdown"><h3>Charge breakdown</h3><dl className="calculator-summary"><div><dt>Base freight</dt><dd>{fmt(result.price)}</dd></div><div><dt>Surcharges</dt><dd>Not calculated</dd></div><div><dt>Taxes</dt><dd>Not determined</dd></div></dl><details><summary>Calculation details</summary>{result.divisor&&<p>{formatVolume(result.volume)} CBM × 1,000,000 ÷ {result.divisor.toLocaleString('en-PH')} = {fmtQuantity(result.volumetric,'kg')} kg volumetric weight.</p>}{result.quantityRule==='chargeable'&&<p>Higher of gross and volumetric weight = {fmtQuantity(result.actualWeight,'kg')} kg.</p>}{result.bracketWeight!==result.chargeWeight&&<p>Bracket lookup quantity: {fmtQuantity(result.bracketWeight,result.unit)} {result.unit}. Rated quantity: {fmtQuantity(result.chargeWeight,result.unit)} {result.unit}.</p>}<p>{result.isFixed?`Fixed charge: ${fmt(result.rate)}`:`${fmtQuantity(result.chargeWeight,result.unit)} ${result.unit} × ${fmt(result.rate)} = ${fmt(result.price)}`}</p></details></div><Button type="button" onClick={copy}><Copy size={15}/>Copy estimate</Button>{copyStatus&&<p role="status" className="subtext">{copyStatus}</p>}</>}</aside></div>
  </form><ConfirmDialog open={confirmAutofill} title="Replace shipment details with sample data?" description="Autofill replaces your current calculator entries and clears the previous estimate. Saved rates and client records will not change." confirmLabel="Autofill" destructive={false} onCancel={()=>setConfirmAutofill(false)} onConfirm={fillSample}/>
 </section>;
}
