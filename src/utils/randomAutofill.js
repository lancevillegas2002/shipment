import {freightModes,services,cargoCatalog,roundingOptions,todayPH,chargeCode,nextMinimum} from './freightConfig.js';
import {uid} from './calculateFreight.js';
const pick=(items,rng)=>items[Math.floor(rng()*items.length)];
const int=(min,max,rng)=>min+Math.floor(rng()*(max-min+1));
export function randomRateConfig(config,{tables=[],type='publish',clientId=null,tableId=null,lockedBasis=false,pricingMode="mixed",rng=Math.random}={}){
  const freightMode=pick(freightModes,rng),serviceMode=pick(Object.keys(services),rng);
  const chargeBasis=lockedBasis?config.chargeBasis:pick(['KG','CBM'],rng);
  const commoditySpecific=rng()<.5;
  const cargoCategory=commoditySpecific?pick(Object.keys(cargoCatalog),rng):'';
  const commodity=commoditySpecific?pick(['all',...cargoCatalog[cargoCategory]],rng):'';
  const used=new Set(tables.filter(t=>t.id!==tableId&&t.type===type&&(type!=='custom'||t.clientId===clientId)).flatMap(t=>[t.chargeCode,t.name]).filter(Boolean).map(v=>String(v).toUpperCase()));
  const prefix=`SAMPLE_${int(1000,9999,rng)}`;let identifier=prefix,n=2;
  while(used.has(chargeCode(freightMode,serviceMode,identifier))||chargeCode(freightMode,serviceMode,identifier)===chargeCode(config.freightMode,config.serviceMode,config.identifier))identifier=`${prefix}_${n++}`;
  const effectiveDate=todayPH();const expires=new Date(`${effectiveDate}T00:00:00Z`);expires.setUTCDate(expires.getUTCDate()+int(30,365,rng));
  const quantityRule=chargeBasis==='CBM'?'actual':pick(['actual','verified','volumetric','chargeable'],rng);
  return {...config,freightMode,serviceMode,chargeBasis,commoditySpecific,cargoCategory,commodity,identifier,defaultPricing:pricingMode==='mixed'?pick(['fixed','minimum-fixed'],rng):pricingMode,quantityRule,volumetricDivisor:['volumetric','chargeable'].includes(quantityRule)?String(pick([4000,5000,6000],rng)):'',roundingRule:pick(roundingOptions(chargeBasis),rng),currency:'PHP',shipmentScope:'DOMESTIC',effectiveDate,expirationDate:rng()<.5?'':expires.toISOString().slice(0,10),description:`Sample ${freightMode.toLowerCase()} rate for testing only. ${commoditySpecific?cargoCategory+' / '+(commodity==='all'?'All commodities':commodity):'General pricing'}. Not an approved tariff.`};
}
export function randomDraftRoutes({table,rows,locations,editing=false,pricingMode=table.defaultPricing||'fixed',rng=Math.random,makeId=uid}){
  const firstMethod=pick(['fixed','minimum-fixed'],rng);
  const methodAt=i=>pricingMode==='mixed'?(i%2===0?firstMethod:firstMethod==='fixed'?'minimum-fixed':'fixed'):pricingMode;
  const price=(b,i,method)=>({...b,isFixed:method==='minimum-fixed'&&i===0,rate:method==='minimum-fixed'&&i===0?int(1000,9000,rng):table.chargeBasis==='CBM'?int(500,3500,rng):int(40,350,rng)});
  if(editing)return rows.map((r,j)=>({...r,brackets:r.brackets.map((b,i)=>price(b,i,methodAt(j)))}));
  const available=[...new Map(locations.filter(l=>l.value).map(l=>[l.value,l])).values()];
  if(available.length<2)throw Error('At least two available locations are required for Autofill.');
  const used=new Set(table.routes.map(r=>JSON.stringify([r.origin,r.destination])));
  const count=rows.length<=1?int(3,5,rng):rows.length;
  const brackets=[];let min=table.chargeBasis==='CBM'?.01:1;
  for(let i=0;i<6;i++){const max=table.chargeBasis==='CBM'?Number((min+int(50,250,rng)/100-.01).toFixed(2)):min+int(20,80,rng)-1;brackets.push({min,max});min=nextMinimum(max,table.chargeBasis);}
  const result=[];
  // Different route lengths, using contiguous prefixes of a randomized shared range pool.
  let previousCount;
  const n=available.length,total=n*n;
  const append=(a,b)=>{
    const key=JSON.stringify([a.value,b.value]);if(a.value===b.value||used.has(key))return;used.add(key);
    const choices=[3,4,5,6].filter(v=>v!==previousCount);
    const bracketCount=pick(choices,rng);previousCount=bracketCount;
    result.push({id:rows[result.length]?.id||makeId(),origin:a.value,originLabel:a.label,destination:b.value,destinationLabel:b.label,brackets:brackets.slice(0,bracketCount).map((br,i)=>price({...br,id:makeId()},i,methodAt(result.length)))});
  };
  // Independently randomize origin and destination; a bounded fallback prevents collision loops.
  for(let k=0;k<count*12&&result.length<count;k++)append(pick(available,rng),pick(available,rng));
  const start=int(0,total-1,rng);
  for(let k=0;k<total&&result.length<count;k++){
    const index=(start+k)%total;append(available[Math.floor(index/n)],available[index%n]);
  }
  if(!result.length)throw Error('No unused route pairs are available.');
  if(result.length<rows.length)throw Error('Not enough unused route pairs to fill every draft row.');
  return result;
}
