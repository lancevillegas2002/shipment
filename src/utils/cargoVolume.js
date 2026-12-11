// Dimensions default to centimetres; each group contains identical packages.
export const newDimensionGroup = () => ({ count: '1', length: '', width: '', height: '' });
export const validPackageCount = value => /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
export const validDimension = value => /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(String(value).trim()) && Number.isFinite(Number(value)) && Number(value) > 0;
export const decimalText=value=>Number(value).toLocaleString('en-US',{useGrouping:false,maximumSignificantDigits:15});
export const unitFactors={mm:1000,cm:100,m:1};
export function measureCargo(groups,unit='cm') {
  const factor=unitFactors[unit];
  if(!factor)return {valid:false,packages:0,volume:null,errors:{},message:'Select a valid dimension unit.'};
  if (!Array.isArray(groups) || !groups.length) return { valid: false, packages: 0, volume: null, errors: {}, message: 'Add at least one package group.' };
  const errors = {};
  let packages = 0, volume = 0;
  groups.forEach((group, i) => {
    if (!validPackageCount(group.count)) errors[`group-${i}-count`] = 'Enter a positive whole number.';
    for (const key of ['length', 'width', 'height']) {
      if (!validDimension(group[key])) errors[`group-${i}-${key}`] = 'Enter a dimension greater than zero.';
    }
    if (!Object.keys(errors).some(k => k.startsWith(`group-${i}-`))) {
      packages += Number(group.count);
      volume += Number(group.length) / factor * (Number(group.width) / factor) * (Number(group.height) / factor) * Number(group.count);
    }
  });
  const message = !Number.isSafeInteger(packages) ? 'Total package count is too large.' : !Object.keys(errors).length && (!Number.isFinite(volume) || volume <= 0) ? 'Enter dimensions that produce a valid positive volume.' : '';
  const valid = !Object.keys(errors).length && !message;
  return { valid, packages: valid ? packages : 0, volume: valid ? Number(volume.toPrecision(15)) : null, errors, message };
}
// Preserve useful calculated precision rather than displaying every value as 2 decimals.
export const formatVolume = value => Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 12 });
