// BR-010/015 FR-SOC-01 RULE-01/04/05
import { copyFor } from './campaign-copy.js';

// Epoch half-hours alternate service families. Each business gets an
// independent full-cycle permutation of its six four-way scene choices.
const series = ['gym','bakery','salon','fashion'] as const;
export function campaign(slot:number) {
  if (!Number.isSafeInteger(slot) || slot < 0) throw Error('Invalid campaign slot');
  const n = Math.floor(slot / 4);
  const code = series[slot % 4];
  let permutation = ((n % 4096) * 1741 + (slot % 4) * 953) % 4096;
  const variants = Array.from({length:6},()=>{
    const v = permutation % 4;
    permutation = Math.floor(permutation / 4);
    return v;
  });
  const parts = variants.map((variant,i)=>code+'-'+i+'-'+variant);
  return {code, parts, bed:(n+slot%4+Math.floor(n/4096))%4, copy:copyFor(code, variants)};
}
