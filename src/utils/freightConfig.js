export const freightModes=['AIR','LAND','SEA'];
export const services={D2D:'Door to Door',P2P:'Port to Port',D2P:'Door to Port',P2D:'Port to Door'};
export const cargoCatalog={
  'General Cargo':['Garments','Documents','Furniture','Household Goods','Spare Parts'],
  'Human Remains':['Cadaver','Cremated Remains','Human Bones'],
  'Medical and Biological Cargo':['Blood','Human Organs','Laboratory Specimens','Medical Supplies'],
  'Pharmaceuticals':['Medicines','Vaccines'],
  'Perishable Cargo':['Fresh Fish','Frozen Seafood','Meat','Fruits','Vegetables','Fresh Flowers'],
  'Live Animals':['Dogs','Cats','Poultry','Livestock','Live Fish'],
  'Dangerous Goods':['Lithium Batteries','Flammable Liquids','Compressed Gases','Regulated Chemicals'],
  'Valuable Cargo':['Jewelry','Precious Metals','Valuable Documents'],
  'Industrial Cargo':['Machinery','Automotive Parts','Construction Materials']
};
export const unit=t=>t?.chargeBasis==='CBM'?'CBM':'kg';
export const cleanIdentifier=v=>String(v??'').trim().toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_+|_+$/g,'');
export const chargeCode=(m,s,n)=>[m,s,cleanIdentifier(n)].filter(Boolean).join('_');
export const todayPH=()=>{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));return `${parts.year}-${parts.month}-${parts.day}`;};
export const roundingOptions=basis=>basis==='CBM'?['none','0.01']:['none','0.5','1'];
export const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export const quantityLabels={actual:'Gross weight',verified:'Verified chargeable weight',volumetric:'Calculated volumetric weight',chargeable:'Calculated chargeable weight',volume:'Total volume'};
export const quantityMode=t=>t?.chargeBasis==='CBM'?'volume':t?.quantityRule||'actual';
export const needsVolumetric=t=>['volumetric','chargeable'].includes(quantityMode(t));
export const validVolumetricDivisor=v=>/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(String(v??'').trim())&&Number.isFinite(Number(v))&&Number(v)>0&&Number.isFinite(1e6/Number(v));
export const initialConfig=t=>({freightMode:t?.freightMode||'',serviceMode:t?.serviceMode||'',chargeBasis:t?.chargeBasis||'KG',cargoCategory:t?.cargoCategory||'',commodity:t?.commodity||'',commoditySpecific:t?.commoditySpecific??Boolean(t?.cargoCategory),defaultPricing:t?.defaultPricing||'fixed',quantityRule:t?.chargeBasis==='CBM'?'actual':t?.quantityRule||'actual',volumetricDivisor:t?.volumetricDivisor??'',identifier:t?.identifier||t?.name||'',roundingRule:t?.roundingRule||'none',currency:'PHP',shipmentScope:'DOMESTIC',description:t?.description||'',effectiveDate:t?.effectiveDate||todayPH(),expirationDate:t?.expirationDate||'',inactive:t?.inactive===true});
export function configErrors(c){return {freightMode:!freightModes.includes(c.freightMode)?'Select a freight mode.':'',serviceMode:!services[c.serviceMode]?'Select a service mode.':'',chargeBasis:!['KG','CBM'].includes(c.chargeBasis)?'Select a charge basis.':'',cargoCategory:c.commoditySpecific&&!cargoCatalog[c.cargoCategory]?'Select a cargo category.':'',commodity:c.commoditySpecific&&c.commodity!=='all'&&!cargoCatalog[c.cargoCategory]?.includes(c.commodity)?'Select a commodity.':'',identifier:!cleanIdentifier(c.identifier)?'Enter a rate identifier.':'',defaultPricing:!['fixed','minimum-fixed'].includes(c.defaultPricing)?'Select a pricing option.':'',quantityRule:!['actual','verified','volumetric','chargeable'].includes(c.quantityRule)?'Select a quantity rule.':'',volumetricDivisor:needsVolumetric(c)&&!validVolumetricDivisor(c.volumetricDivisor)?'Enter a positive volumetric divisor (cm³/kg).':'',roundingRule:!roundingOptions(c.chargeBasis).includes(c.roundingRule)?'Select a rounding rule.':'',effectiveDate:!validDate(c.effectiveDate)?'Select a valid effective date.':'',expirationDate:c.expirationDate&&(!validDate(c.expirationDate)||c.expirationDate<c.effectiveDate)?'Expiration must be on or after the effective date.':''};}
export const configured=t=>Boolean(freightModes.includes(t?.freightMode)&&Object.hasOwn(services,t?.serviceMode)&&typeof t?.chargeCode==='string'&&t.chargeCode.trim()&&['KG','CBM'].includes(t.chargeBasis)&&Array.isArray(t.routes)&&t.routes.length>0&&roundingOptions(t.chargeBasis).includes(t.roundingRule??'none')&&(!t.effectiveDate||validDate(t.effectiveDate))&&(!t.expirationDate||validDate(t.expirationDate))&&(!t.effectiveDate||!t.expirationDate||t.expirationDate>=t.effectiveDate)&&(t.chargeBasis==='CBM'||['actual','verified','volumetric','chargeable'].includes(quantityMode(t)))&&(!needsVolumetric(t)||validVolumetricDivisor(t.volumetricDivisor))&&(!(t.commoditySpecific??Boolean(t.cargoCategory))||(cargoCatalog[t.cargoCategory]&&(t.commodity==='all'||cargoCatalog[t.cargoCategory].includes(t.commodity)))));
export const matchesCargo=(t,cat,commodity)=>Boolean(cargoCatalog[cat]?.includes(commodity))&&(!(t?.commoditySpecific??Boolean(t?.cargoCategory))||(t.cargoCategory===cat&&(t.commodity==='all'||t.commodity===commodity)));
export function rateStatus(t,date=todayPH()){if(t.inactive)return 'Inactive';if(!configured(t))return 'Draft';if(t.effectiveDate&&t.effectiveDate>date)return 'Scheduled';if(t.expirationDate&&t.expirationDate<date)return 'Expired';return 'Active';}
export function matchingRates(tables,mode,type,client,date=todayPH()){return tables.filter(t=>rateStatus(t,date)==='Active'&&t.freightMode===mode&&t.type===type&&(type==='publish'||Boolean(client)&&t.clientId===client));}
export const nextMinimum=(max,basis)=>Number((Number(max)+(basis==='CBM'?.01:Number.isInteger(Number(max))?1:.01)).toFixed(2));
export const minimumQuantity=basis=>basis==='CBM'?.01:.5;
export const validStart=(min,basis)=>basis==='CBM'?Number(min)===.01:Number(min)===.5||Number(min)===1;

// Fill missing configuration only; never infer a client, commodity restriction or expiry.
export function autofillRateConfig(config, {tables=[],type='publish',clientId=null,tableId=null,lockedBasis=false}={}) {
  const next={...config};
  const fill=(key,value)=>{if(next[key]==null||String(next[key]).trim()==='')next[key]=value;};
  fill('freightMode','AIR');
  fill('serviceMode','D2D');
  if(!lockedBasis)fill('chargeBasis','KG');
  fill('defaultPricing','fixed');
  fill('quantityRule','actual');
  fill('roundingRule','none');
  fill('currency','PHP');
  fill('effectiveDate',todayPH());
  if(!cleanIdentifier(next.identifier)){
    const used=new Set(tables.filter(t=>t.id!==tableId&&t.type===type&&(type!=='custom'||t.clientId===clientId)).map(t=>String(t.chargeCode||t.name||'').trim().toUpperCase()));
    let suffix='STANDARD', n=2;
    while(used.has(chargeCode(next.freightMode,next.serviceMode,suffix)))suffix=`STANDARD_${n++}`;
    next.identifier=suffix;
  }
  return next;
}
