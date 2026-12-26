// Encontra o versículo a partir da referência, por exemplo "Jo 3:16" ou "1 Coríntios 13:4-7"
window.Biblia=(()=>{
const N=`GEN Gênesis gn|EXO Êxodo ex|LEV Levítico lv|NUM Números nm|DEU Deuteronômio dt|JOS Josué js|JDG Juízes jz|RUT Rute rt|1SA 1 Samuel 1sm|2SA 2 Samuel 2sm|1KI 1 Reis 1rs|2KI 2 Reis 2rs|1CH 1 Crônicas 1cr|2CH 2 Crônicas 2cr|EZR Esdras ed|NEH Neemias ne|EST Ester et|JOB Jó |PSA Salmo sl,salmos,ps|PRO Provérbios pv,prov|ECC Eclesiastes ec|SNG Cânticos ct,cantares,canticodoscanticos,canticosdoscanticos|ISA Isaías is|JER Jeremias jr|LAM Lamentações lm|EZK Ezequiel ez|DAN Daniel dn|HOS Oseias os|JOL Joel jl|AMO Amós am|OBA Obadias ob|JON Jonas jn|MIC Miqueias mq|NAM Naum na|HAB Habacuque hc|ZEP Sofonias sf|HAG Ageu ag|ZEC Zacarias zc|MAL Malaquias ml|MAT Mateus mt|MRK Marcos mc|LUK Lucas lc|JHN João jo|ACT Atos at,atosdosapostolos|ROM Romanos rm|1CO 1 Coríntios 1co|2CO 2 Coríntios 2co|GAL Gálatas gl|EPH Efésios ef|PHP Filipenses fp|COL Colossenses cl|1TH 1 Tessalonicenses 1ts|2TH 2 Tessalonicenses 2ts|1TI 1 Timóteo 1tm|2TI 2 Timóteo 2tm|TIT Tito tt|PHM Filemom fm,filemon|HEB Hebreus hb|JAS Tiago tg|1PE 1 Pedro 1pe|2PE 2 Pedro 2pe|1JN 1 João 1jo|2JN 2 João 2jo|3JN 3 João 3jo|JUD Judas jd|REV Apocalipse ap`;
const chave=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^(iii|ii|i)(?=(sam|reis|rs|sm|cr|cor|co|tes|ts|tim|tm|ped|pe|jo))/,m=>m.length);
const livros=N.split('|').map(l=>{const m=l.match(/^(\S+) ((?:\d )?\S+) ?(.*)$/);return{id:m[1],nome:m[2],k:[chave(m[2]),...m[3].split(',').filter(Boolean)]}});
const so1=['OBA','PHM','2JN','3JN','JUD'],cache={};
const acha=t=>{if(/^j[óÓ]\.?$/i.test(t.trim().normalize('NFC')))return livros.find(l=>l.id==='JOB');const k=chave(t);
 const e=livros.find(l=>l.id!=='JOB'&&l.k.includes(k));if(e)return e;
 if(k.replace(/^\d/,'').length<2)return null;const p=livros.filter(l=>l.k[0].startsWith(k));return p.length===1?p[0]:null};
const erro=m=>{throw Object.assign(new Error(m),{aviso:m})};
const le=async(v,id)=>cache[v+id]||(cache[v+id]=fetch(`biblia/${v}/${id}.json`).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).catch(e=>{delete cache[v+id];throw e}));
const busca=async(ref,v)=>{
 const s=ref.trim().replace(/[–—]/g,'-').replace(/\s+/g,' ');
 let m=s.match(/^((?:\d ?|i{1,3} )?[^\d:]+?)\.? ?(\d+)(?: ?[:.,] ?(\d[\d ,.\-e:]*)|( ?- ?\d+))?$/i);if(!m)return null;
 let l=acha(m[1]);if(!l)erro('Não reconheci o livro. Escreva, por exemplo, Josué 1:9.');
 let c=+m[2],vs=m[3];if(!vs){if(!so1.includes(l.id))return null;vs=m[2]+(m[4]||'');c=1}
 if(l.id==='JHN'&&c>21&&/^jo$/i.test(m[1].trim()))l=livros.find(x=>x.id==='JOB');
 vs=vs.trim().replace(/[ ,.\-:e]+$/,'');if(vs.includes(':'))erro('Use versículos de um capítulo só, como Salmo 23:1-3.');
 const ns=[],partes=vs.split(/ ?(?:,|\.| e ) ?/).map(p=>p.replace(/ /g,''));
 for(const p of partes){const x=p.match(/^(\d+)(?:-(\d+))?$/);if(!x)return null;const a=+x[1],b=+(x[2]||a);if(b<a||b-a>40)erro('Confira os números dos versículos.');for(let i=a;i<=b;i++)ns.push(i)}
 const livro=await le(v,l.id),cap=livro[c-1];
 if(!cap)erro(`${l.nome} tem ${livro.length} capítulo${livro.length>1?'s':''}.`);
 const fora=ns.find(n=>n<1||n>cap.length);if(fora!==undefined)erro(`${l.nome} ${c} tem ${cap.length} versículos.`);
 const texto=ns.map(n=>cap[n-1]).filter(Boolean).join(' ');if(!texto)erro('Esta tradução não traz esse versículo. Experimente a outra.');
 return{ref:`${l.nome} ${c}:${partes.join(',')}`,texto}};
return{busca}})();
