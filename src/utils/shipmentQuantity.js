import {measureCargo,validDimension,validPackageCount,unitFactors,decimalText} from './cargoVolume.js';
import {validTwoDecimalWeight} from './calculateFreight.js';
import {quantityMode,validVolumetricDivisor} from './freightConfig.js';
export const volumeRequired=table=>['volume','volumetric','chargeable'].includes(quantityMode(table));
export const grossRequired=table=>['actual','chargeable'].includes(quantityMode(table));
export function shipmentQuantity(table,form){
 const mode=quantityMode(table), needsVolume=volumeRequired(table);
 const measured=measureCargo(form.groups,form.dimensionUnit||'cm');
 const fromDimensions=needsVolume&&form.volumeMode==='dimensions';
 const volume=fromDimensions?measured.volume:validDimension(form.directVolume??(mode==='volume'?form.quantity:''))?Number(form.directVolume??form.quantity):null;
 const packages=fromDimensions?measured.packages:Number(form.packages);
 const grossInput=form.gross??(mode==='actual'?form.quantity:'');
 const gross=validTwoDecimalWeight(grossInput)&&Number(grossInput)>0?Number(grossInput):null;
 const volumetric=['volumetric','chargeable'].includes(mode)&&volume!=null&&validVolumetricDivisor(table?.volumetricDivisor)?Number((volume*1e6/Number(table.volumetricDivisor)).toPrecision(15)):null;
 const quantity=mode==='volume'?volume:mode==='volumetric'?volumetric:mode==='chargeable'?(gross!=null&&volumetric!=null?Math.max(gross,volumetric):null):mode==='actual'?gross:mode==='verified'&&validTwoDecimalWeight(form.quantity)&&Number(form.quantity)>0?Number(form.quantity):null;
 return {mode,measured,volume,gross,volumetric,quantity,packages,fromDimensions,valid:(fromDimensions?measured.valid:validPackageCount(form.packages))&&quantity!=null&&Number.isFinite(quantity)&&quantity>0};
}
export function switchVolumeMode(form,mode){
 if(mode===form.volumeMode)return form;
 const measured=measureCargo(form.groups,form.dimensionUnit||'cm');
 return {...form,volumeMode:mode,...(mode==='total'?{directVolume:measured.valid?decimalText(measured.volume):'',packages:measured.valid?String(measured.packages):''}:{})};
}
export function changeDimensionUnit(form,unit){
 const factor=unitFactors[unit]/unitFactors[form.dimensionUnit||'cm'];
 if(!Number.isFinite(factor))return form;
 return {...form,dimensionUnit:unit,groups:form.groups.map(g=>({...g,...Object.fromEntries(['length','width','height'].map(k=>[k,validDimension(g[k])?decimalText(Number(g[k])*factor):g[k]]))}))};
}
