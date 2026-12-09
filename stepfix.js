// v6.9: starter recipes whose steps mention an ingredient that isn't in their list get a small standard amount of it,
// so the numbers match the steps. Added items are marked fx:1 (shown as part of the starting estimate).
(function(){const R=window.STARTER_RECIPES||[];const I=Object.fromEntries((window.SEED_INGREDIENTS||[]).map(i=>[i.id,i.name.toLowerCase()]));
 const W=[['garlic','G011',5],['ginger','G014',5],['onion','G017',60],['tomato','D075',80],['lemon','E033',5],['curd','X_CURD',50],['yogurt','X_CURD',50],['ghee','T013',5],['butter','X_BUTTER',5],['sugar','X_SUGAR',5],['jaggery','I001',10]];
 for(const r of R){if(!r.items||!r.steps)continue;const st=r.steps.join(' ').toLowerCase();const nm=r.items.map(i=>I[i[0]]||'').join(' ');
  for(const [w,id,g] of W){if(new RegExp('\\b'+w).test(st)&&!nm.includes(w==='yogurt'?'curd':w)&&!r.items.some(i=>i[0]===id)){r.items.push([id,g]);if(r.cookedG)r.cookedG+=g;r.fx=1}}
  if(/\b(heat|add) (the )?oil\b|\bin oil\b/.test(st)&&!/oil|ghee|butter/.test(nm)){r.items.push(['T012',5]);r.fx=1}}})();
