import { freightModes, rateStatus, todayPH } from './freightConfig.js';

export const freightModeLabels = { AIR: 'Air', LAND: 'Land', SEA: 'Sea' };
export const overviewFreightMode = table => freightModes.includes(table.freightMode) ? table.freightMode : 'unknown';
export function filterRateOverview(tables, {type, query = '', client = '', freight = 'all', status = 'all', basis = 'all', service = 'all'} = {}, date = todayPH()) {
  const search = query.trim().toLowerCase();
  return tables.filter(t => t.type === type
    && (type !== 'custom' || !client || t.clientId === client)
    && (!search || [t.chargeCode, t.name].some(v => String(v ?? '').toLowerCase().includes(search)))
    && (freight === 'all' || overviewFreightMode(t) === freight)
    && (status === 'all' || rateStatus(t, date) === status)
    && (basis === 'all' || t.chargeBasis === basis)
    && (service === 'all' || t.serviceMode === service));
}
