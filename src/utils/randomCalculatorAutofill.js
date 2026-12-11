import { cargoCatalog, freightModes, matchingRates, matchesCargo, minimumQuantity, quantityMode } from './freightConfig.js';
import { calculateFreight, routeBrackets } from './calculateFreight.js';
import { shipmentQuantity } from './shipmentQuantity.js';
import { measureCargo, newDimensionGroup, decimalText } from './cargoVolume.js';

// Sample existing eligible tariffs only. Never create or modify a tariff.
export function randomCalculatorAutofill(tables, clients, { random = Math.random, date } = {}) {
  const pick = items => items[Math.floor(random() * items.length)];
  const shuffle = items => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const candidates = tables.filter(t => freightModes.includes(t.freightMode) &&
    (t.type === 'publish' || (t.type === 'custom' && clients.some(c => c.id === t.clientId))) &&
    matchingRates([t], t.freightMode, t.type, t.clientId, date).length);
  for (const table of shuffle(candidates)) {
    const cargo = Object.entries(cargoCatalog).flatMap(([category, commodities]) =>
      commodities.filter(commodity => matchesCargo(table, category, commodity)).map(commodity => ({category, commodity})));
    if (!cargo.length) continue;
    const cbm = table.chargeBasis === 'CBM';
    const mode=quantityMode(table), calculated=['volumetric','chargeable'].includes(mode);
    for (const route of shuffle(table.routes || [])) {
      if (!route.origin || !route.destination || route.origin === route.destination) continue;
      for (const bracket of shuffle(routeBrackets(table, route))) {
        const low = Math.ceil(Math.max(minimumQuantity(table.chargeBasis), Number(bracket.min)) * 100 - 1e-8);
        const high = Math.floor(Number(bracket.max) * 100 + 1e-8);
        if (!Number.isSafeInteger(low) || !Number.isSafeInteger(high) || high < low) continue;
        // Try a random interior quantity, then boundaries and a rounded quantity.
        const step = Math.round(Number(table.roundingRule) * 100) || 1;
        const values = [low + Math.floor(random() * (high - low + 1)), Math.ceil(low / step) * step, low, high];
        for (const cents of values) {
          if (cents < low || cents > high) continue;
          const quantity = (cents / 100).toFixed(2);
          try { const estimate = calculateFreight(table, route.origin, route.destination, quantity); if (!Number.isFinite(estimate.price)) continue; } catch { continue; }
          const packages = String(1 + Math.floor(random() * 5));
          const form = {mode:table.freightMode,type:table.type,client:table.type === 'custom' ? table.clientId : '',rateId:table.id,origin:route.origin,destination:route.destination,...pick(cargo),packages,quantity,volumeMode:cbm?'total':'dimensions',groups:[newDimensionGroup()],dimensionUnit:'cm',gross:'',directVolume:'',referenceOpen:false};
          if(mode==='actual')form.gross=quantity;
          if(cbm)form.directVolume=quantity;
          if(calculated){
            const target=Number(quantity);
            const grossWins=mode==='chargeable'&&random()<.5;
            const gross=mode==='chargeable'?(grossWins?target:Math.max(.01,Math.floor(target*50)/100)):null;
            const volume=target*Number(table.volumetricDivisor)/1e6*(grossWins?.5:1);
            const candidate={...form,gross:gross==null?'':String(gross),directVolume:decimalText(volume),quantity:'',volumeMode:'total'};
            const validSample=f=>{const m=shipmentQuantity(table,f);try{return m.valid&&Number.isFinite(calculateFreight(table,route.origin,route.destination,m.quantity).price);}catch{return false;}};
            if(random()<.75){
              const length=pick([50,100,200]),width=100;
              const height=volume*1e6/(Number(packages)*length*width);
              const dimensionSample={...candidate,directVolume:'',volumeMode:'dimensions',groups:[{count:packages,length:String(length),width:String(width),height:decimalText(height)}]};
              if(validSample(dimensionSample))return dimensionSample;
            }
            if(validSample(candidate))return candidate;
            continue;
          }
          if (cbm && random() < .75) {
            // Factor the target volume into plausible centimetre dimensions.
            // A single-package fallback avoids floating point boundary errors.
            for (const count of [Number(packages), 1]) {
              const length = pick([50,100,200]);
              const width = 100;
              const height = Number(quantity) * 1000000 / (count * length * width);
              const group = {count:String(count),length:String(length),width:String(width),height:height.toFixed(8)};
              const measured = measureCargo([group]);
              if (!measured.valid || Math.abs(measured.volume - Number(quantity)) > 1e-8) continue;
              try { const estimate = calculateFreight(table,route.origin,route.destination,measured.volume); if (!Number.isFinite(estimate.price)) continue; } catch { continue; }
              return {...form,packages:String(count),quantity:'',directVolume:'',volumeMode:'dimensions',groups:[group]};
            }
          }
          return form;
        }
      }
    }
  }
  return null;
}
