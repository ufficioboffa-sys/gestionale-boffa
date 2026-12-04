// Boffa Gestionale · Modulo Magazzino noleggio
// Interfaccia: stessa grafica della bozza approvata. Dati: database Supabase (tabelle in /database).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
let ME = { nome: '', email: '', ruolo: '' };

const LOGO='/assets/logo-riga-bianco.svg';
let MAG=[],ALL=[],CAT=[],SIG={},ITEMS=[],MOV=[],CAU=[],CATID={},LUO={},DIS=null;
const STDEF={nol:{nome:'A noleggio',c:'repeating-linear-gradient(45deg,#fff 0 3px,#3A3A3A 3px 6px)'},man:{nome:'In manutenzione',c:'repeating-linear-gradient(45deg,#A8A8A8 0 3px,#3A3A3A 3px 6px)'},sma:{nome:'Smarrito',c:'#e5484d'}};
const TIPO2ST={noleggio:'nol',manutenzione:'man',smarrito:'sma'};
let ST=[];
const isM=id=>MAG.some(m=>m.id===id);
const LV={pezzo:'Codice per pezzo',modello:'Codice per modello',cassa:'A casse o cartoni'};
const CT=it=>it.ct||'cassa',CTP=it=>CT(it)==='cartone'?'cartoni':'casse';
const PAL=['#ffffff','#A8A8A8','#3A3A3A','#6E6E6E','#C9C9C9'];
const S={v:'home',cat:'Tutti',mag:'',q:''};
const app=document.getElementById('app'),ov=document.getElementById('ov');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const M=id=>ALL.find(m=>m.id===id)||(id==='dis'&&DIS)||{nome:'—',c:'#555'};
const I=c=>ITEMS.find(i=>i.c===c);
const fmt=n=>n.toLocaleString('it-IT');
const qIn=(it,m)=>it.t==='pezzo'?it.p.filter(p=>p.mag===m).length:(it.q[m]||0);
const pzIn=(it,m)=>it.t==='cassa'?qIn(it,m)*it.pc:qIn(it,m);
const tot=it=>ALL.reduce((s,m)=>s+pzIn(it,m.id),0);
const magsOf=it=>ALL.filter(m=>qIn(it,m.id)>0);
const qr=code=>{let h=0;for(const ch of code)h=(h*31+ch.charCodeAt(0))>>>0;let r='';const N=21;
 const fin=(x,y)=>`<rect x="${x}" y="${y}" width="7" height="7" fill="#111"/><rect x="${x+1}" y="${y+1}" width="5" height="5" fill="#fff"/><rect x="${x+2}" y="${y+2}" width="3" height="3" fill="#111"/>`;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){if((x<8&&y<8)||(x>12&&y<8)||(x<8&&y>12))continue;h^=h<<13;h^=h>>>17;h^=h<<5;h>>>=0;if(h%2)r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="#111"/>`}
 return `<svg viewBox="-1 -1 23 23" shape-rendering="crispEdges"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/>${fin(0,0)}${fin(14,0)}${fin(0,14)}${r}</svg>`};
const bar=it=>{const t=tot(it)||1;return `<div class="bar">${ALL.map(m=>`<i style="width:${pzIn(it,m.id)/t*100}%;background:${m.c}"></i>`).join('')}</div>`};
const qtyTxt=(it,m)=>it.t==='cassa'?`${qIn(it,m)} ${CTP(it)} · ${fmt(pzIn(it,m))} pz`:`${qIn(it,m)} ${it.t==='pezzo'?(qIn(it,m)===1?'pezzo':'pezzi'):'pz'}`;

function home(){
 const all=ITEMS.reduce((s,i)=>s+tot(i),0),sumIn=id=>ITEMS.reduce((s,i)=>s+pzIn(i,id),0),inM=MAG.reduce((s,m)=>s+sumIn(m.id),0);
 return `<p class="lab">Noleggio attrezzature</p><h1 class="ttl">I tuoi magazzini</h1>${ITEMS.length?'':'<p class="demo">Il magazzino è vuoto. Comincia da Gestione › Nuovo articolo: le quantità iniziali entrano come carico.</p>'}
 <div class="hero"><div><p class="lab">Pezzi in totale</p><div class="big">${fmt(all)}</div><small>${fmt(inM)} in magazzino · ${fmt(all-inM)} fuori</small></div>
 <div class="bar" style="width:110px;height:10px;background:#ddd">${ALL.map(m=>`<i style="width:${ITEMS.reduce((s,i)=>s+pzIn(i,m.id),0)/(all||1)*100}%;background:${m.c==='#ffffff'?'#111':m.c}"></i>`).join('')}</div></div>
 <div class="sec"><span class="lab">Magazzini</span></div>
 <div class="mags">${MAG.map(m=>{const n=ITEMS.reduce((s,i)=>s+pzIn(i,m.id),0),a=ITEMS.filter(i=>qIn(i,m.id)>0).length;
  return `<button class="mag" data-mag="${m.id}"><h3><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${m.c};margin-right:8px;border:1px solid #555"></span>${esc(m.nome)}</h3><div class="n">${fmt(n)}</div><p>${a} articoli</p></button>`}).join('')}</div>
 <div class="sec"><span class="lab">Fuori magazzino</span></div>
 <div class="mags" style="grid-template-columns:repeat(3,minmax(0,1fr))">${ST.map(m=>{const n=sumIn(m.id);return `<button class="mag" data-mag="${m.id}" style="padding:14px"><p style="display:flex;align-items:center;gap:7px"><span style="width:9px;height:9px;border-radius:50%;background:${m.c};flex:none"></span>${esc(m.nome)}</p><div class="n" style="font-size:26px;margin:10px 0 0;${m.id==='sma'&&n?'color:#ff6b6f':''}">${fmt(n)}</div><p style="font-size:12px">pezzi</p></button>`}).join('')}</div>
 <div class="sec"><span class="lab">Ultimi movimenti</span><button data-go="mov">Tutti</button></div>
 <div class="card">${movRows(MOV.slice(0,3))}</div>
 <div class="sec"><span class="lab">Prossimi passi</span></div>
 <div class="card next">Eventi, disponibilità per data, liste di carico e rientro arriveranno nei prossimi passi, uno alla volta.</div>`}

function art(){
 const q=S.q.toLowerCase();
 const list=ITEMS.filter(i=>(S.cat==='Tutti'||i.cat===S.cat)&&(!S.mag||qIn(i,S.mag)>0)&&(!q||(i.n+' '+i.c).toLowerCase().includes(q)));
 return `<p class="lab">Catalogo</p><h1 class="ttl">Articoli</h1>
 <input class="search" id="q" type="search" placeholder="Cerca per nome o codice" value="${esc(S.q)}" autocomplete="off">
 <div class="chips">${['', ...ALL.map(m=>m.id)].map(id=>`<button class="chip ${S.mag===id?'on':''}" data-fm="${id}">${id?esc(M(id).nome):'Ovunque'}</button>`).join('')}</div>
 <div class="chips" style="margin-top:8px">${['Tutti',...CAT].map(c=>`<button class="chip ${S.cat===c?'on':''}" data-fc="${c}">${c}</button>`).join('')}</div>
 <div class="card" style="margin-top:16px;padding-block:4px">${list.length?list.map(i=>{const t=S.mag?pzIn(i,S.mag):tot(i);
  return `<button class="row" data-it="${i.c}"><span class="code">${i.c}</span><div class="main"><b>${esc(i.n)}</b><span>${magsOf(i).map(m=>esc(m.nome)).join(' · ')}</span><br><span class="lv">${i.t==='cassa'?CTP(i)+' da '+i.pc:LV[i.t]}</span>${bar(i)}</div><div class="q">${fmt(t)}<small>pezzi</small></div></button>`}).join(''):'<p class="empty">Nessun articolo trovato.</p>'}</div>`}

function movRows(l){return l.length?l.map(m=>{const it=I(m.it);return `<div class="row"><div class="main"><b>${esc(it.n)}</b><span>${m.k?`<span class="lv" style="color:var(--muted);margin:0 0 3px;display:block">${KN(m.k)}</span>`:''}${m.da?esc(M(m.da).nome)+' → ':'In '}${esc(M(m.a).nome)} · ${esc(m.txt)}</span></div><div class="q" style="font-size:13px;font-family:var(--t);color:var(--soft)">${esc(m.d)}</div></div>`}).join(''):'<p class="empty">Nessun movimento.</p>'}
function mov(){return `<p class="lab">Storico</p><h1 class="ttl">Movimenti</h1><p class="demo">Ogni movimento resta registrato con la sua causale: cosa, quanto, da dove a dove e quando.</p><div class="card">${movRows(MOV)}</div>`}

function cod(){return `<button class="lnk" data-go="ges" style="margin:-10px 0 6px">‹ Gestione</button><p class="lab">Come si codifica</p><h1 class="ttl">Tre livelli</h1><p class="demo">Non tutto va codificato allo stesso modo: più un pezzo vale, più lo seguiamo da vicino.</p>
 <div class="lvl">
 <div class="card"><span class="lab">Livello 1</span><h3>Codice per pezzo</h3><p>Pezzi grandi e di valore. Ognuno ha il suo numero e un'etichetta QR: sai dove sta, se è in manutenzione, a quale evento è andato.</p><div class="ex">${['CUC-OFY-01','CUC-BIN-02','BAN-LGN-03','COP-G44-01'].map(c=>`<span class="code">${c}</span>`).join('')}</div></div>
 <div class="card"><span class="lab">Livello 2</span><h3>Codice per modello</h3><p>Sedie e tavoli. Un codice per tipo, non per pezzo: conta sapere quante ce ne sono e in quale magazzino.</p><div class="ex">${['SED-CHB','SED-CRS','TAV-ROT'].map(c=>`<span class="code">${c}</span>`).join('')}</div></div>
 <div class="card"><span class="lab">Livello 3</span><h3>A casse o cartoni</h3><p>Piatti, bicchieri, posate. Codice per modello e casse o cartoni con un numero fisso di pezzi: si contano le confezioni, non i bicchieri.</p><div class="ex">${['PIA-PIA · 25','BIC-CAL · 25','POS-FOR · 100'].map(c=>`<span class="code">${c}</span>`).join('')}</div></div>
 </div>
 <div class="sec"><span class="lab">Com'è fatto un codice</span></div>
 <div class="card"><p style="color:var(--muted)">Tre lettere per la famiglia, tre per il modello, e un numero solo per i pezzi singoli. Esempio: <b>CUC</b> cucina, <b>OFY</b> Ofyr, <b>01</b> primo pezzo.</p></div>`}

const sig3=t=>(t.toUpperCase().normalize('NFD').replace(/[^A-Z]/g,'')+'XXX').slice(0,3);
const inp=(id,v,ph,extra='')=>`<input type="text" id="${id}" value="${esc(v||'')}" placeholder="${esc(ph||'')}" ${extra}>`;
const G={};
function ges(){
 const sw=(on,attr)=>`<label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;min-height:44px"><input type="checkbox" ${attr} ${on?'checked':''} style="width:22px;height:22px;accent-color:#fff"><span class="lab" style="letter-spacing:.14em">${on?'Attiva':'Spenta'}</span></label>`;
 return `<p class="lab">Impostazioni</p><h1 class="ttl">Gestione</h1><p class="demo">Qui cambi tu anagrafiche e regole, senza passare da nessuno. Tutto viene salvato nel database.</p>
 <div class="sec"><span class="lab">Magazzini</span><button data-add="mag">+ Aggiungi</button></div>
 <div class="card" style="padding-block:2px">${MAG.map(m=>`<div class="mrow"><div><b style="display:flex;align-items:center;gap:8px"><i style="width:8px;height:8px;border-radius:50%;background:${m.c};border:1px solid #555"></i>${esc(m.nome)}</b><em>${ITEMS.filter(i=>qIn(i,m.id)>0).length} articoli</em></div><button class="lnk" data-ren="mag:${m.id}">Rinomina</button></div>`).join('')}</div>
 <div class="sec"><span class="lab">Articoli</span><button data-add="art">+ Nuovo articolo</button></div>
 <div class="card"><p style="color:var(--muted)">${ITEMS.length} articoli in catalogo. Il codice si crea da solo dalla categoria e dal nome, e le quantità iniziali entrano come movimento di carico.</p></div>
 <div class="sec"><span class="lab">Categorie</span><button data-add="cat">+ Aggiungi</button></div>
 <div class="card"><div style="display:flex;flex-wrap:wrap;gap:6px">${CAT.map(c=>`<span class="code">${SIG[c]} · ${esc(c)}</span>`).join('')}</div></div>
 <div class="sec"><span class="lab">Causali di movimento</span></div>
 <div class="card" style="padding-block:2px">${CAU.filter(k=>!k.hidden).map(k=>`<div class="mrow"><div><b>${esc(k.n)}</b><em>${esc(k.h)}</em><button class="lnk" data-ren="cau:${k.id}" style="padding:8px 0 0;min-height:32px">Rinomina</button></div>${sw(k.on!==false,`data-cau="${k.id}"`)}</div>`).join('')}</div>
 <div class="sec"><span class="lab">Dati</span></div>
 <button class="card" data-exp style="display:block;width:100%;text-align:left"><b style="display:block;font-weight:500">Scarica una copia dei dati</b><span style="color:var(--soft);font-size:14px">Una copia completa di tutte le tabelle, da tenere come archivio.</span></button>
 <button class="card" data-go="cod" style="display:block;width:100%;text-align:left"><b style="display:block;font-weight:500">Come si codifica</b><span style="color:var(--soft);font-size:14px">I tre livelli: per pezzo, per modello, a casse o cartoni.</span></button>
 <div class="sec"><span class="lab">Accesso</span></div>
 <div class="card"><div class="mrow"><div><b>${esc(ME.nome)}</b><em>${esc(ME.email)}</em></div><button class="lnk" data-logout>Esci</button></div></div>`}

function renSheet(kind,id){const o=kind==='mag'?M(id):CAU.find(k=>k.id===id);
 sheet(`<div class="shead"><div><p class="lab">${kind==='mag'?'Magazzino':'Causale'}</p><h2 class="ttl" style="font-size:22px">Rinomina</h2></div><button class="x" data-close aria-label="Chiudi">✕</button></div>
 <div class="f"><span class="lab">Nome</span>${inp('rn',kind==='mag'?o.nome:o.n,'')}</div><button class="btn" data-saveren="${kind}:${id}">Salva</button>`)}

function addSheet(kind){
 if(kind==='mag')return sheet(`<div class="shead"><div><p class="lab">Nuovo</p><h2 class="ttl" style="font-size:22px">Magazzino</h2></div><button class="x" data-close aria-label="Chiudi">✕</button></div><div class="f"><span class="lab">Nome</span>${inp('rn','','Es. Agropoli')}</div><button class="btn" data-saveadd="mag">Aggiungi magazzino</button>`);
 if(kind==='cat')return sheet(`<div class="shead"><div><p class="lab">Nuova</p><h2 class="ttl" style="font-size:22px">Categoria</h2></div><button class="x" data-close aria-label="Chiudi">✕</button></div><div class="f"><span class="lab">Nome</span>${inp('rn','','Es. Tovagliato')}</div><div class="f"><span class="lab">Sigla (3 lettere, inizio del codice)</span>${inp('rs','','Es. TOV','maxlength="3" style="text-transform:uppercase"')}</div><button class="btn" data-saveadd="cat">Aggiungi categoria</button>`);
 if(!CAT.length)return toast('Prima aggiungi una categoria');Object.assign(G,{nome:'',cat:CAT[0],sg:'',t:'modello',ct:'cassa',pc:25,q:{}});artSheet()}

const sigN=t=>{const w=t.trim().split(/\s+/);return sig3(w.length>1?w[w.length-1]:w[0]||'')};
function code(){return SIG[G.cat]+'-'+(G.sg||sigN(G.nome))}
function artSheet(){const dup=ITEMS.some(i=>i.c===code());
 sheet(`<div class="shead"><div><p class="lab">Nuovo</p><h2 class="ttl" style="font-size:22px">Articolo</h2></div><button class="x" data-close aria-label="Chiudi">✕</button></div>
 <div class="f"><span class="lab">Nome (come sul sito)</span>${inp('gn',G.nome,'Es. Sedia Tiffany')}</div>
 <div class="f two" style="grid-template-columns:1fr 1fr"><div><span class="lab" style="display:block;margin-bottom:8px">Categoria</span><select id="gc">${CAT.map(c=>`<option ${c===G.cat?'selected':''}>${esc(c)}</option>`).join('')}</select></div><div><span class="lab" style="display:block;margin-bottom:8px">Sigla modello</span>${inp('gs',G.sg,sigN(G.nome),'maxlength="3" style="text-transform:uppercase"')}</div></div>
 <p class="hint">Codice: <b id="gcode" style="color:#fff">${code()}</b> <span id="gdup" style="color:#ff6b6f">${dup?'già usato, cambia la sigla':''}</span></p>
 <div class="f"><span class="lab">Come lo gestiamo</span><div class="chips">${[['pezzo','Per pezzo'],['modello','Per modello'],['cassa','A casse o cartoni']].map(([v,l])=>`<button class="chip ${G.t===v?'on':''}" data-gt="${v}">${l}</button>`).join('')}</div></div>
 ${G.t==='cassa'?`<div class="f two" style="grid-template-columns:1fr 1fr"><div><span class="lab" style="display:block;margin-bottom:8px">Confezione</span><select id="gct"><option value="cassa" ${G.ct==='cassa'?'selected':''}>Cassa</option><option value="cartone" ${G.ct==='cartone'?'selected':''}>Cartone</option></select></div><div><span class="lab" style="display:block;margin-bottom:8px">Pezzi per ${G.ct}</span><input type="number" id="gpc" min="1" value="${G.pc}" inputmode="numeric"></div></div>`:''}
 <div class="f"><span class="lab">Quantità iniziale ${G.t==='cassa'?'('+(G.ct==='cartone'?'cartoni':'casse')+')':'(pezzi)'}</span><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px">${MAG.map(m=>`<div><span class="hint" style="display:block;margin:0 0 6px">${esc(m.nome)}</span><input type="number" min="0" data-gq="${m.id}" value="${G.q[m.id]||0}" inputmode="numeric"></div>`).join('')}</div>${G.t==='pezzo'?'<p class="hint">Ogni pezzo riceve il suo codice: …-01, …-02 e così via.</p>':''}</div>
 <button class="btn" data-saveart>Crea articolo</button>`)}

async function saveArt(){const c=code();if(!G.nome.trim())return toast('Scrivi il nome');if(ITEMS.some(i=>i.c===c))return toast('Codice già usato');
 await salva(async()=>{
  const conf=G.t==='cassa';
  const a=must(await sb.from('articoli').insert({codice:c,nome:G.nome.trim(),categoria_id:CATID[G.cat],gestione:conf?'confezione':G.t,confezione:conf?G.ct:null,pezzi_per_confezione:conf?Math.max(1,+G.pc||1):null}).select().single());
  let k=0;
  for(const m of MAG){const n=G.q[m.id]||0;if(!n)continue;
   let units=[];
   if(G.t==='pezzo'){const rows=[];for(let j=0;j<n;j++){k++;rows.push({articolo_id:a.id,codice:c+'-'+String(k).padStart(2,'0'),luogo_id:m.id})}
    units=must(await sb.from('unita').insert(rows).select('id')).map(u=>u.id)}
   await registra({k:'car',art:a.id,da:null,a:m.id,n,units})}
 },`${G.nome.trim()} creato: ${c}`)}

async function exportSheet(){
 const nomi=['luoghi','categorie','articoli','unita','ubicazioni','causali','movimenti','movimenti_unita'],tabelle={};
 try{for(const t of nomi)tabelle[t]=must(await sb.from(t).select('*'))}catch(e){return toast('Errore: '+e.message)}
 const d={app:'Boffa Gestionale',modulo:'magazzino',esportato_il:new Date().toISOString(),tabelle};
 const blob=new Blob([JSON.stringify(d,null,1)],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='boffa-magazzino-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Copia scaricata')}
function render(){app.innerHTML={home,art,mov,cod,ges}[S.v]();document.querySelectorAll('nav [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===S.v))}
function go(v){S.v=v;render();scrollTo(0,0)}

function sheet(h){ov.innerHTML=`<div class="sheet-bg" id="bg"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${h}</div></div>`}
function close(){ov.innerHTML=''}

function detail(c,editing){const it=I(c);
 let body=`<div class="shead"><div><p class="lab">${it.cat} · ${LV[it.t]}</p><h2 class="ttl" style="font-size:22px">${esc(it.n)}</h2></div><button class="x" data-close aria-label="Chiudi">✕</button></div>
 <div class="tag">${qr(it.c)}<div><b>${it.c}</b><span>${esc(it.n)}${it.t==='cassa'?' · '+CT(it)+' da '+it.pc:''}</span><img src="${LOGO}" alt=""></div></div>
 <p class="hint">${it.t==='pezzo'?'Questa etichetta va su ogni pezzo, col suo numero.':it.t==='cassa'?'Questa etichetta va su ogni '+CT(it)+'.':'Un\'etichetta sulla zona dove stanno, non su ogni pezzo.'}</p>
 <div class="sec"><span class="lab">Dove si trova</span><span class="lab" style="color:#fff">${fmt(tot(it))} pz</span></div>`;
 if(it.t==='pezzo'){body+=`<div class="pz">${it.p.map(p=>`<div><b>${p.n}</b><span style="display:flex;align-items:center;gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:${M(p.mag).c};flex:none"></i>${esc(M(p.mag).nome)}</span><span style="color:var(--soft)">${esc(p.pos)}</span></div>`).join('')}</div>`}
 else body+=`<div class="card" style="padding-block:2px">${magsOf(it).map(m=>`<div class="mrow"><div><b style="display:flex;align-items:center;gap:8px"><i style="width:8px;height:8px;border-radius:50%;background:${m.c};flex:none"></i>${esc(m.nome)}</b>${editing===m.id?`<input type="text" id="pos" value="${esc(it.pos[m.id]||'')}" style="margin-top:6px;width:100%;background:var(--panel2);border:1px solid var(--line2);border-radius:10px;padding:10px;font-size:16px">`:`<em>${esc(it.pos[m.id]||(isM(m.id)?'Posizione da segnare':'Nessuna nota'))}</em>`}</div><div style="text-align:right"><div style="white-space:nowrap">${qtyTxt(it,m.id)}</div>${editing===m.id?`<button class="lnk" data-savepos="${m.id}">Salva</button>`:`<button class="lnk" data-editpos="${m.id}">${isM(m.id)?'Cambia posizione':'Modifica nota'}</button>`}</div></div>`).join('')}</div>`;
 body+=`<button class="btn" data-move="${it.c}">Nuovo movimento</button>`;
 sheet(body);if(editing)document.getElementById('pos')?.focus()}

const FROM={tra:id=>isM(id),nol:id=>isM(id),rie:id=>!isM(id),man:id=>id!=='man'&&id!=='sma',sma:id=>id!=='sma'};
const VISIBILI=['tra','nol','rie','man','sma'];
const KN=id=>(CAU.find(k=>k.id===id)||{n:id}).n;
const F={k:'tra',es:{}};
const D=d=>new Date(d+'T12:00').toLocaleDateString('it-IT',{day:'numeric',month:'short'});
function froms(it){const k=CAU.find(x=>x.id===F.k);return magsOf(it).filter(m=>k.from(m.id))}
function fix(it){const fs=froms(it);if(!fs.some(m=>m.id===F.da))F.da=fs[0]?.id;
 if(F.k==='tra'||F.k==='rie'){if(!isM(F.a)||F.a===F.da)F.a=(MAG.find(m=>m.id!==F.da)||MAG[0]).id}else F.a=F.k;
 const av=F.da?qIn(it,F.da):0;F.n=Math.max(1,Math.min(F.n||1,av));F.dn=Math.min(F.dn||0,F.n);F.mn=Math.min(F.mn||0,F.n-F.dn)}
function move(c,k){
 if(c){F.it=c;F.n=1;F.sel=[];F.es={};F.pos='';F.cl='';F.doc='';F.ret='';F.dn=0;F.mn=0;F.add=false;F.da=null}
 if(k){F.k=k;F.sel=[];F.es={};F.pos=''}
 if(!F.it)F.it=ITEMS[0].c;
 if(CAU.find(x=>x.id===F.k).on===false)F.k=CAU.find(x=>!x.hidden&&x.on!==false).id;
 const it=I(F.it);fix(it);
 const kk=CAU.find(x=>x.id===F.k),unit=it.t==='cassa'?CTP(it):'pezzi',av=F.da?qIn(it,F.da):0;
 const step=(id,v,max,lab)=>`<div class="f"><span class="lab">${lab}</span><div class="step"><button data-st="${id}:-1" aria-label="Meno">−</button><input type="number" id="${id}" min="0" max="${max}" value="${v}" inputmode="numeric"><button data-st="${id}:1" aria-label="Più">+</button></div></div>`;
 let body=`<div class="shead"><div><p class="lab">Nuovo movimento</p><h2 class="ttl" style="font-size:22px">${kk.n}</h2></div><button class="x" data-close aria-label="Chiudi">✕</button></div>
 <div class="chips" style="margin-top:16px">${CAU.filter(x=>!x.hidden&&x.on!==false).map(x=>`<button class="chip ${x.id===F.k?'on':''}" data-k="${x.id}">${x.n}</button>`).join('')}</div>
 <p class="hint">${kk.h}</p>
 <div class="f"><span class="lab">Articolo</span><select id="fit">${CAT.map(ct=>`<optgroup label="${ct}">${ITEMS.filter(i=>i.cat===ct).map(i=>`<option value="${i.c}" ${i.c===F.it?'selected':''}>${i.c} · ${esc(i.n)}</option>`).join('')}</optgroup>`).join('')}</select></div>`;
 if(!F.da){sheet(body+`<p class="empty">Nessun pezzo di questo articolo può fare questo movimento adesso.</p>`);return}
 const aSel=(F.k==='tra'||F.k==='rie')?`<select id="fa">${MAG.filter(m=>m.id!==F.da).map(m=>`<option value="${m.id}" ${m.id===F.a?'selected':''}>${esc(m.nome)}</option>`).join('')}</select>`:`<select disabled><option>${esc(M(F.a).nome)}</option></select>`;
 body+=`<div class="f two"><div><span class="lab" style="display:block;margin-bottom:8px">Da</span><select id="fda">${froms(it).map(m=>`<option value="${m.id}" ${m.id===F.da?'selected':''}>${esc(m.nome)}</option>`).join('')}</select></div><span class="ar">→</span><div><span class="lab" style="display:block;margin-bottom:8px">A</span>${aSel}</div></div>`;
 const note=!isM(F.da)&&it.t!=='pezzo'&&it.pos[F.da]?`<p class="hint">${esc(M(F.da).nome)}: ${esc(it.pos[F.da])}</p>`:'';
 const rieSplit=F.k==='rie'&&F.da==='nol';
 if(it.t==='pezzo'){const ps=it.p.filter(p=>p.mag===F.da);
  if(rieSplit)body+=`<div class="f"><span class="lab">Controllo al rientro</span>${ps.map(p=>`<div class="mrow"><div><b>${p.n}</b><em>${esc(p.pos)}</em></div><select data-es="${p.n}" style="background:var(--panel2);border:1px solid var(--line2);border-radius:10px;padding:10px;min-height:44px">${[['','Resta fuori'],['ok','Integro'],['man','Danneggiato'],['sma','Mancante']].map(([v,l])=>`<option value="${v}" ${(F.es[p.n]||'')===v?'selected':''}>${l}</option>`).join('')}</select></div>`).join('')}</div>`;
  else body+=`<div class="f"><span class="lab">Quali pezzi</span><div class="pz">${ps.map(p=>`<label><input type="checkbox" value="${p.n}" ${F.sel.includes(p.n)?'checked':''} data-pick><b>${p.n}</b>${esc(p.pos)}</label>`).join('')}</div></div>`}
 else{body+=step('n',F.n,av,`${(unit==='casse'?'Quante ':'Quanti ')+unit}${F.k==='rie'?' rientrano':''}`)+`<p class="hint">${isM(F.da)?'Disponibili in '+esc(M(F.da).nome):'Ora '+esc(M(F.da).nome.toLowerCase())}: ${av} ${unit}${it.t==='cassa'?` (${fmt(av*it.pc)} pezzi)`:''}.</p>`+note;
  if(rieSplit){body+=`<div class="card" style="margin-top:16px"><span class="lab">Controllo al rientro</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${step('dn',F.dn,F.n,'Danneggiati')}${step('mn',F.mn,F.n,'Mancanti')}</div><p class="hint" style="color:#fff">Integri che tornano in ${esc(M(F.a).nome)}: <b>${F.n-F.dn-F.mn}</b> ${unit}. I danneggiati vanno in manutenzione, i mancanti tra gli smarriti.</p></div>`}}
 if(F.k==='nol')body+=`<div class="f"><span class="lab">Cliente o evento</span><input type="text" id="fcl" value="${esc(F.cl)}" placeholder="Es. Matrimonio a Paestum"></div>
  <div class="f" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><span class="lab" style="display:block;margin-bottom:8px">Rientro previsto</span><input type="date" id="fret" value="${F.ret}" style="width:100%;background:var(--panel2);border:1px solid var(--line2);border-radius:12px;padding:12px;font-size:16px;min-height:48px;color-scheme:dark"></div><div><span class="lab" style="display:block;margin-bottom:8px">N. documento</span><input type="text" id="fdoc" value="${esc(F.doc)}" placeholder="Facoltativo"></div></div>`;
 else if(F.k==='man')body+=`<div class="f"><span class="lab">Cosa va sistemato</span><input type="text" id="fpos" value="${esc(F.pos)}" placeholder="Es. gamba da saldare"></div>`;
 else if(F.k==='sma')body+=`<div class="f"><span class="lab">Note</span><input type="text" id="fpos" value="${esc(F.pos)}" placeholder="Es. non rientrato dal servizio del 3 dic"></div>${F.da==='nol'?`<label class="mrow" style="cursor:pointer"><span>Da addebitare al cliente</span><input type="checkbox" id="fadd" ${F.add?'checked':''} style="width:22px;height:22px;accent-color:#fff"></label>`:''}`;
 else body+=`<div class="f"><span class="lab">Posizione in ${esc(M(F.a).nome)}</span><input type="text" id="fpos" value="${esc(F.pos)}" placeholder="${esc((it.pos&&it.pos[F.a])||'Es. Corsia A, Scaffale 3')}"></div>`;
 body+=`<button class="btn" id="ok">Conferma ${kk.n.toLowerCase()}</button>`;
 sheet(body);check();const on=ov.querySelector('.chips .chip.on');if(on){const cs=on.parentNode;cs.scrollLeft=on.offsetLeft-cs.clientWidth/2+on.offsetWidth/2}}

function check(){const b=document.getElementById('ok');if(!b)return;const it=I(F.it),av=qIn(it,F.da);let ok;
 if(it.t==='pezzo')ok=F.k==='rie'&&F.da==='nol'?Object.values(F.es).some(Boolean):F.sel.length>0;
 else ok=F.n>=1&&F.n<=av&&F.dn+F.mn<=F.n;
 if(F.k==='nol')ok=ok&&F.cl.trim().length>0;
 b.disabled=!ok}

async function doMove(){const it=I(F.it),pos=F.pos.trim();let note=pos;
 if(F.k==='nol')note=[F.cl.trim(),F.ret?'rientro '+D(F.ret):'',F.doc.trim()?'doc. '+F.doc.trim():''].filter(Boolean).join(' · ');
 if(F.k==='sma'&&F.add)note=(pos?pos+' · ':'')+'da addebitare';
 const extra={cliente:F.k==='nol'?F.cl.trim():null,rientro:F.k==='nol'&&F.ret?F.ret:null,doc:F.k==='nol'&&F.doc.trim()?F.doc.trim():null,add:F.k==='sma'&&F.add,nota:['man','sma'].includes(F.k)&&pos?pos:null};
 const split=F.k==='rie'&&F.da==='nol';
 await salva(async()=>{
  const gruppo=split?crypto.randomUUID():null;
  if(it.t==='pezzo'){
   if(split){const g={ok:[],man:[],sma:[]};it.p.forEach(p=>{const e=F.es[p.n];if(p.mag==='nol'&&e)g[e].push(p)});
    const dest={ok:[F.a,'rie',pos],man:['man','man','Danneggiato al rientro'],sma:['sma','sma','Mancante al rientro']};
    for(const e of ['ok','man','sma']){if(!g[e].length)continue;const[to,k,ub]=dest[e];
     await registra({k,art:it.id,da:'nol',a:to,n:g[e].length,units:g[e].map(p=>p.id),gruppo});
     for(const p of g[e])must(await sb.from('unita').update({luogo_id:LID(to),ubicazione:ub||null}).eq('id',p.id))}}
   else{const ps=it.p.filter(p=>F.sel.includes(p.n));
    await registra({k:F.k,art:it.id,da:F.da,a:F.a,n:ps.length,units:ps.map(p=>p.id),...extra});
    for(const p of ps)must(await sb.from('unita').update({luogo_id:LID(F.a),ubicazione:note||(isM(F.a)&&isM(F.da)?p.pos:'')||null}).eq('id',p.id))}}
  else if(split){const ok=F.n-F.dn-F.mn;
   if(ok){await registra({k:'rie',art:it.id,da:'nol',a:F.a,n:ok,gruppo});if(pos||!it.pos[F.a])await posiziona(it,F.a,pos)}
   if(F.dn){await registra({k:'man',art:it.id,da:'nol',a:'man',n:F.dn,gruppo,nota:'Danneggiati al rientro'});await posiziona(it,'man','Danneggiati al rientro')}
   if(F.mn){await registra({k:'sma',art:it.id,da:'nol',a:'sma',n:F.mn,gruppo,nota:'Mancanti al rientro'});await posiziona(it,'sma','Mancanti al rientro')}}
  else{await registra({k:F.k,art:it.id,da:F.da,a:F.a,n:F.n,...extra});
   if(note||!it.pos[F.a])await posiziona(it,F.a,note||(isM(F.a)&&isM(F.da)?it.pos[F.da]||'':''))}
 },`${KN(F.k)} registrato`)}

function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2400)}

document.addEventListener('click',e=>{const t=e.target.closest('button,[data-close],#bg,label');if(!t)return;
 if(t.id==='bg'&&e.target===t)return close();
 if(t.matches('[data-close]'))return close();
 if(t.dataset.v)return go(t.dataset.v);
 if(t.dataset.go)return go(t.dataset.go);
 if(t.id==='fab'){if(!ITEMS.length)return toast('Prima crea un articolo in Gestione');return move(F.it&&I(F.it)?null:ITEMS[0].c)}
 if(t.dataset.mag){S.mag=t.dataset.mag;S.cat='Tutti';return go('art')}
 if(t.dataset.fm!==undefined){S.mag=t.dataset.fm;return render()}
 if(t.dataset.fc){S.cat=t.dataset.fc;return render()}
 if(t.dataset.it)return detail(t.dataset.it);
 if(t.dataset.editpos)return detail(ov.querySelector('[data-move]').dataset.move,t.dataset.editpos);
 if(t.dataset.savepos){const it=I(ov.querySelector('[data-move]').dataset.move),v=document.getElementById('pos').value.trim(),m=t.dataset.savepos;return salva(()=>posiziona(it,m,v),'Posizione aggiornata',()=>detail(it.c))}
 if(t.dataset.move)return move(t.dataset.move,'tra');
 if(t.dataset.k)return move(null,t.dataset.k);
 if(t.dataset.add)return addSheet(t.dataset.add);
 if(t.dataset.ren){const[k,id]=t.dataset.ren.split(':');return renSheet(k,id)}
 if(t.dataset.saveren){const[k,id]=t.dataset.saveren.split(':'),v=document.getElementById('rn').value.trim();if(!v)return toast('Scrivi un nome');return salva(async()=>{if(k==='mag')must(await sb.from('luoghi').update({nome:v}).eq('id',id));else must(await sb.from('causali').update({nome:v}).eq('id',CAU.find(x=>x.id===id).uuid))},'Salvato')}
 if(t.dataset.saveadd){const v=document.getElementById('rn').value.trim();if(!v)return toast('Scrivi un nome');
  if(t.dataset.saveadd==='mag'){if(MAG.some(m=>m.nome.toLowerCase()===v.toLowerCase()))return toast('Nome già usato');return salva(async()=>must(await sb.from('luoghi').insert({nome:v,tipo:'magazzino',ordine:MAG.length+1})),'Magazzino aggiunto')}
  const sg=(document.getElementById('rs').value.trim().toUpperCase().replace(/[^A-Z]/g,'')||sig3(v)).padEnd(3,'X').slice(0,3);if(CAT.includes(v)||Object.values(SIG).includes(sg))return toast('Nome o sigla già usati');
  return salva(async()=>must(await sb.from('categorie').insert({nome:v,sigla:sg,ordine:CAT.length+1})),'Categoria aggiunta')}
 if(t.dataset.gt){G.t=t.dataset.gt;return artSheet()}
 if(t.dataset.saveart!==undefined)return saveArt();
 if(t.dataset.exp!==undefined)return exportSheet();
 if(t.dataset.logout!==undefined)return sb.auth.signOut();
 if(t.dataset.st){const[id,d]=t.dataset.st.split(':');F[id]=Math.max(id==='n'?1:0,(+F[id]||0)+(+d));return move()}
 if(t.id==='ok'&&!t.disabled){t.disabled=true;return doMove()}
});
document.addEventListener('change',e=>{const t=e.target;
 if(t.id==='fit')return move(t.value);
 if(t.id==='fda'){F.da=t.value;F.sel=[];F.es={};F.dn=0;F.mn=0;return move()}
 if(t.id==='fa'){F.a=t.value;return move()}
 if(['n','dn','mn'].includes(t.id)){F[t.id]=+t.value||0;return move()}
 if(t.matches('[data-pick]')){F.sel=[...ov.querySelectorAll('[data-pick]:checked')].map(x=>x.value);return check()}
 if(t.dataset.es!==undefined){F.es[t.dataset.es]=t.value;return check()}
 if(t.id==='fadd')F.add=t.checked;
 if(t.id==='fret')F.ret=t.value;
 if(t.dataset.cau){const k=CAU.find(x=>x.id===t.dataset.cau),on=t.checked;return salva(async()=>must(await sb.from('causali').update({attiva:on}).eq('id',k.uuid)),on?'Causale attivata':'Causale spenta')}
 if(t.id==='gc'){G.cat=t.value;return artSheet()}
 if(t.id==='gct'){G.ct=t.value;return artSheet()}
});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='q'){S.q=t.value;const p=t.selectionStart;render();const n=document.getElementById('q');n.focus();n.setSelectionRange(p,p)}
 if(['n','dn','mn'].includes(t.id)){F[t.id]=+t.value||0;check()}
 if(t.id==='fpos')F.pos=t.value;
 if(t.id==='fdoc')F.doc=t.value;
 if(t.id==='fcl'){F.cl=t.value;check()}
 if(t.id==='gn'||t.id==='gs'){if(t.id==='gn')G.nome=t.value;else G.sg=t.value.toUpperCase().replace(/[^A-Z]/g,'');const gs=document.getElementById('gs');if(gs)gs.placeholder=sigN(G.nome);document.getElementById('gcode').textContent=code();document.getElementById('gdup').textContent=ITEMS.some(i=>i.c===code())?'già usato, cambia la sigla':''}
 if(t.id==='gpc')G.pc=+t.value||1;
 if(t.dataset.gq)G.q[t.dataset.gq]=Math.max(0,+t.value||0);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

// ---------------- Database ----------------
function must(r){if(r.error)throw new Error(r.error.message);return r.data}
const UID=uuid=>{const l=LUO[uuid];if(!l)return null;if(l.tipo==='magazzino')return l.id;return l.tipo==='dismesso'?'dis':TIPO2ST[l.tipo]};
const LID=ui=>{if(isM(ui))return ui;if(ui==='dis')return DIS&&DIS.uuid;const s=ST.find(x=>x.id===ui);return s&&s.uuid};
const DT=d=>{const x=new Date(d),oggi=new Date();if(x.toDateString()===oggi.toDateString())return 'oggi';return x.toLocaleDateString('it-IT',{day:'numeric',month:'short'})};

async function load(){
 const q=await Promise.all([
  sb.from('luoghi').select('*').order('ordine'),
  sb.from('categorie').select('*').eq('attivo',true).order('ordine').order('nome'),
  sb.from('articoli').select('*').eq('attivo',true).order('codice'),
  sb.from('unita').select('*').eq('attivo',true).order('codice'),
  sb.from('ubicazioni').select('*'),
  sb.from('causali').select('*').order('ordine'),
  sb.from('giacenze').select('*'),
  sb.from('movimenti').select('*,movimenti_unita(unita_id)').order('data',{ascending:false}).limit(300)]);
 const [lu,ca,ar,un,ub,cau,gi,mv]=q.map(must);
 LUO={};lu.forEach(l=>LUO[l.id]=l);
 MAG=lu.filter(l=>l.tipo==='magazzino'&&l.attivo).map((l,i)=>({id:l.id,nome:l.nome,luogo:'Magazzino',c:PAL[i%PAL.length]}));
 ST=lu.filter(l=>TIPO2ST[l.tipo]).map(l=>{const k=TIPO2ST[l.tipo];return {id:k,uuid:l.id,nome:l.nome,c:STDEF[k].c}});
 const d=lu.find(l=>l.tipo==='dismesso');DIS=d?{id:'dis',uuid:d.id,nome:d.nome,c:'#555'}:null;
 ALL=[...MAG,...ST];
 CAT=ca.map(c=>c.nome);SIG={};CATID={};const catN={};ca.forEach(c=>{SIG[c.nome]=c.sigla.trim();CATID[c.nome]=c.id;catN[c.id]=c.nome});
 const U={};
 ITEMS=ar.map(a=>({id:a.id,c:a.codice,n:a.nome,cat:catN[a.categoria_id]||'Altro',t:a.gestione==='confezione'?'cassa':a.gestione,ct:a.confezione,pc:a.pezzi_per_confezione,q:{},pos:{},p:[]}));
 const byId={};ITEMS.forEach(i=>byId[i.id]=i);
 un.forEach(u=>{U[u.id]=u;const it=byId[u.articolo_id],m=UID(u.luogo_id);if(it&&m&&m!=='dis')it.p.push({id:u.id,n:u.codice,mag:m,pos:u.ubicazione||''})});
 gi.forEach(g=>{const it=byId[g.articolo_id],m=UID(g.luogo_id);if(it&&m&&m!=='dis'&&it.t!=='pezzo')it.q[m]=g.quantita});
 ub.forEach(x=>{const it=byId[x.articolo_id],m=UID(x.luogo_id);if(it&&m)it.pos[m]=x.ubicazione||''});
 CAU=cau.map(k=>{const id=k.codice.toLowerCase();return {id,uuid:k.id,n:k.nome,h:k.descrizione||'',on:k.attiva,hidden:!VISIBILI.includes(id),from:FROM[id]||(()=>false)}});
 const artC={};ar.forEach(a=>artC[a.id]=a);
 MOV=mv.map(m=>{const a=artC[m.articolo_id];const conf=a&&a.gestione==='confezione';
  const codici=(m.movimenti_unita||[]).map(x=>U[x.unita_id]&&U[x.unita_id].codice).filter(Boolean);
  const qt=codici.length?codici.join(', '):conf?`${m.quantita} ${a.confezione==='cartone'?'cartoni':'casse'} (${fmt(m.quantita*a.pezzi_per_confezione)} pz)`:`${m.quantita} pezzi`;
  const txt=[qt,m.cliente_evento,m.rientro_previsto?'rientro '+D(m.rientro_previsto):'',m.documento?'doc. '+m.documento:'',m.nota,m.addebito_cliente?'da addebitare':''].filter(Boolean).join(' · ');
  return {d:DT(m.data),k:(CAU.find(k=>k.uuid===m.causale_id)||{}).id,it:a?a.codice:'',da:m.da_luogo_id?UID(m.da_luogo_id):null,a:m.a_luogo_id?UID(m.a_luogo_id):'dis',txt}}).filter(m=>m.it);
}

// Un movimento nel database (con le unità, per gli articoli seguiti pezzo per pezzo)
async function registra({k,art,da,a,n,units=[],gruppo=null,cliente=null,rientro=null,doc=null,add=false,nota=null}){
 const cau=CAU.find(x=>x.id===k);if(!cau)throw new Error('Causale '+k+' mancante');
 const row=must(await sb.from('movimenti').insert({causale_id:cau.uuid,articolo_id:art,da_luogo_id:da?LID(da):null,a_luogo_id:a?LID(a):null,quantita:n,gruppo_id:gruppo,cliente_evento:cliente||null,rientro_previsto:rientro||null,documento:doc||null,addebito_cliente:!!add,nota:nota||null,utente:ME.email}).select('id').single());
 if(units.length)must(await sb.from('movimenti_unita').insert(units.map(u=>({movimento_id:row.id,unita_id:u}))));
}
async function posiziona(it,m,testo){must(await sb.from('ubicazioni').upsert({articolo_id:it.id,luogo_id:LID(m),ubicazione:testo||null},{onConflict:'articolo_id,luogo_id'}))}

// Salva, ricarica i dati e ridisegna. Se qualcosa va storto lo dice, senza perdere nulla.
async function salva(fn,msg,dopo){
 try{await fn();await load();close();render();if(dopo)dopo();toast(msg)}
 catch(e){console.error(e);toast('Non salvato: '+(e.message||'errore'));const b=document.getElementById('ok');if(b)b.disabled=false}
}

// ---------------- Accesso ----------------
function loginView(msg=''){
 document.body.classList.add('out');close();
 app.innerHTML=`<div class="login"><form class="login-in" id="login" autocomplete="on">
  <img class="sym" src="/assets/icon-512.png" alt=""><img class="riga" src="${LOGO}" alt="Boffa Eventi">
  <p class="lab" style="text-align:center">Area riservata</p><h1 class="ttl">Gestionale</h1>
  <div class="f"><span class="lab">Email</span><input type="email" id="le" autocomplete="username" required></div>
  <div class="f"><span class="lab">Password</span><input type="password" id="lp" autocomplete="current-password" required></div>
  <button class="btn" type="submit" id="lb">Entra</button><p class="err" id="lerr">${esc(msg)}</p></form></div>`;
}
document.addEventListener('submit',async e=>{if(e.target.id!=='login')return;e.preventDefault();
 const b=document.getElementById('lb');b.disabled=true;
 const {error}=await sb.auth.signInWithPassword({email:document.getElementById('le').value.trim(),password:document.getElementById('lp').value});
 if(error){b.disabled=false;document.getElementById('lerr').textContent=error.message.includes('Invalid')?'Email o password non corrette.':'Accesso non riuscito: '+error.message}});

let avviato=null;
async function start(session){
 if(!session){avviato=null;return loginView()}
 if(avviato===session.user.id)return;avviato=session.user.id;
 app.innerHTML='<div class="wait"><div class="spin" role="status" aria-label="Caricamento"></div></div>';
 try{
  const p=must(await sb.from('profili').select('*').eq('user_id',session.user.id).maybeSingle());
  if(!p||!p.attivo||!['amministratore','magazzino'].includes(p.ruolo)){avviato=null;await sb.auth.signOut();return loginView('Questo accesso non è abilitato al magazzino.')}
  ME={nome:p.nome,email:session.user.email,ruolo:p.ruolo};
  await load();document.body.classList.remove('out');render();
 }catch(e){console.error(e);avviato=null;app.innerHTML=`<div class="wait"><p>Non riesco a caricare i dati.<br><button class="lnk" onclick="location.reload()">Riprova</button></p></div>`}
}
sb.auth.onAuthStateChange((ev,session)=>{setTimeout(()=>start(session),0)});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
