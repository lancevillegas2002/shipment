// Fictional test data only. No real contact details are intended.
export function randomClientAutofill(clients=[],currentName='',rng=Math.random){
  const pick=items=>items[Math.floor(rng()*items.length)];
  const number=Math.floor(1000+rng()*9000);
  const base=`Sample ${pick(['Northstar','Blue Harbor','Silver Pine','Cedar Point','Sunrise'])} ${pick(['Trading','Logistics','Distribution','Enterprises'])} ${number}`;
  const used=new Set([...clients.map(c=>c.name),currentName].map(n=>String(n??'').trim().toLowerCase()));
  let name=base;let suffix=2;
  while(used.has(name.toLowerCase()))name=`${base} ${suffix++}`;
  const contact=`${pick(['Alex','Jamie','Taylor','Morgan','Casey'])} ${pick(['Sample','Demo','Example','Test'])}`;
  return {name,contact,phone:`0900${String(Math.floor(rng()*10000000)).padStart(7,'0')}`,email:`${name.toLowerCase().replace(/[^a-z0-9]+/g,'.')}@example.com`,address:`${Math.floor(1+rng()*99)} Sample Street\n${pick(['Naga','Manila','Cebu','Davao','Iloilo'])}, Philippines (test address)`};
}
