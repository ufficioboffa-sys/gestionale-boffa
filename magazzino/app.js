// Boffa Gestionale · Modulo Magazzino noleggio
// Stessa grafica e stessa cornice dello Staffing (ordini/app.css): barra in alto e menu restano fermi,
// a ogni cambio si sostituisce solo il contenuto. Dati: database Supabase (tabelle in /database).
import { sb, accesso, esci, prepara } from '/accesso.js?v=e93631200b';
import qrcode from '/vendor/qrcode.js?v=cef352d78a';

let ME = { nome: '', email: '', ruolo: '' };
const LOGO='/assets/logo-riga-bianco.svg';
let MAG=[],ALL=[],CAT=[],SIG={},ITEMS=[],MOV=[],CAU=[],CATID={},LUO={},DIS=null,EVE=[],CLI=[];
const STDEF={nol:{nome:'A noleggio',c:'repeating-linear-gradient(45deg,#fff 0 3px,#3A3A3A 3px 6px)'},man:{nome:'In manutenzione',c:'repeating-linear-gradient(45deg,#A8A8A8 0 3px,#3A3A3A 3px 6px)'},sma:{nome:'Smarrito',c:'#e5484d'}};
const TIPO2ST={noleggio:'nol',manutenzione:'man',smarrito:'sma'};
let ST=[];
const isM=id=>MAG.some(m=>m.id===id);
const LV={pezzo:'Codice per pezzo',modello:'Codice per modello',cassa:'A casse o cartoni'};
const CT=it=>it.ct||'cassa',CTP=it=>CT(it)==='cartone'?'cartoni':'casse';
const PAL=['#ffffff','#A8A8A8','#3A3A3A','#6E6E6E','#C9C9C9'];
const S={v:'home',cat:'Tutti',mag:'',q:'',giorno:''};
const root=document.getElementById('bop-app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const M=id=>ALL.find(m=>m.id===id)||(id==='dis'&&DIS)||{nome:'—',c:'#555'};
const I=c=>ITEMS.find(i=>i.c===c);
const fmt=n=>n.toLocaleString('it-IT');
const plur=(n,a,b)=>n+' '+(n===1?a:b);
const qIn=(it,m)=>it.t==='pezzo'?it.p.filter(p=>p.mag===m).length:(it.q[m]||0);
const pzIn=(it,m)=>it.t==='cassa'?qIn(it,m)*it.pc:qIn(it,m);
const tot=it=>ALL.reduce((s,m)=>s+pzIn(it,m.id),0);
const magsOf=it=>ALL.filter(m=>qIn(it,m.id)>0);
const sumIn=id=>ITEMS.reduce((s,i)=>s+pzIn(i,id),0);

/* icone: le stesse dello Staffing */
const P={minus:'<path d="M5 12h14"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',next:'<path d="M9 5l7 7-7 7"/>',back:'<path d="M15 5l-7 7 7 7"/>',
 home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
 grid:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',bell:'<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
 box:'<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',sliders:'<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
 swap:'<path d="M4 8h14l-4-4M20 16H6l4 4"/>',alert:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18 14.5a6.5 6.5 0 013.5 5.5"/>',out:'<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'};
const ico=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

const GG=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'],MM=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const oggiISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dayLong=()=>{const d=new Date();return cap(GG[d.getDay()])+' '+d.getDate()+' '+MM[d.getMonth()]};

/* QR vero: inquadrato con la fotocamera del telefono apre direttamente l'articolo (o il pezzo) nel gestionale */
const qrUrl=code=>location.origin+'/magazzino/?a='+encodeURIComponent(code);
const qr=code=>{const q=qrcode(0,'M');q.addData(qrUrl(code));q.make();const n=q.getModuleCount();let d='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;
 return `<svg viewBox="-2 -2 ${n+4} ${n+4}" shape-rendering="crispEdges" role="img" aria-label="QR ${esc(code)}"><rect x="-2" y="-2" width="${n+4}" height="${n+4}" fill="#fff"/><path d="${d}" fill="#111"/></svg>`};
/* un codice letto (articolo o singolo pezzo) -> l'articolo */
const daCodice=c=>{c=String(c||'').trim().toUpperCase();return I(c)||ITEMS.find(i=>i.p.some(p=>p.n.toUpperCase()===c))};
const bar=it=>{const t=tot(it)||1;return `<div class="mz-bar">${ALL.map(m=>`<i style="width:${pzIn(it,m.id)/t*100}%;background:${m.c}"></i>`).join('')}</div>`};
const qtyTxt=(it,m)=>it.t==='cassa'?`${qIn(it,m)} ${CTP(it)} · ${fmt(pzIn(it,m))} pz`:`${qIn(it,m)} ${it.t==='pezzo'?(qIn(it,m)===1?'pezzo':'pezzi'):'pz'}`;
const dot=c=>`<i class="mz-dot" style="background:${c}"></i>`;

/* blocchi comuni, uguali allo Staffing */
const head=(lab,ttl,right='')=>`<div class="bop-head"${right?' style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px"':''}><div><span class="t-label">${lab}</span><h1 class="t-title">${ttl}</h1></div>${right}</div>`;
const sec=(lab,btn='')=>`<div class="bop-sec"><span class="t-label">${lab}</span>${btn}</div>`;
const kpi=(lab,num,small,attr,alert)=>`<button class="bop-kpi${alert?' alert':''}" style="text-align:left" ${attr}><span class="t-label">${lab}</span><span class="t-num">${num}</span><small>${small}</small></button>`;
const empty=(b,t)=>`<div class="bop-empty"><b>${b}</b>${t}</div>`;

/* rientri da noleggio con la data passata e pezzi ancora fuori */
function ritardi(){const t=oggiISO();return MOV.filter(m=>m.k==='nol'&&m.ri&&m.ri<t&&I(m.it)&&qIn(I(m.it),'nol')>0)}

function home(){
 const all=ITEMS.reduce((s,i)=>s+tot(i),0),inM=MAG.reduce((s,m)=>s+sumIn(m.id),0),rit=ritardi();
 const st=id=>ST.find(x=>x.id===id);
 return head('Oggi · '+dayLong(),'Magazzino')+
 (ITEMS.length?'':`<button class="bop-banner" data-go="ges">${ico('box')}<div><b>Aggiungi il primo articolo</b><span>Da Gestione › Nuovo articolo: le quantità iniziali entrano come carico.</span></div>${ico('next')}</button>`)+
 `<div class="bop-hero"><span class="t-label">Noleggio attrezzature</span><div class="mz-hero-top"><div><p class="t-big">${fmt(all)} pezzi</p><p class="meta">${fmt(inM)} in magazzino · ${fmt(all-inM)} fuori</p></div>
 <div class="mz-bar big">${ALL.map(m=>`<i style="width:${sumIn(m.id)/(all||1)*100}%;background:${m.c==='#ffffff'?'#111':m.c}"></i>`).join('')}</div></div>
 <div class="row">${MAG.map(m=>`<button data-mag="${m.id}"><b>${fmt(sumIn(m.id))}</b><span>${esc(m.nome)}</span></button>`).join('')}</div></div>
 <div class="bop-kpis k4" style="margin:22px 0 22px">
 ${kpi('A noleggio',fmt(sumIn('nol')),'pezzi fuori',st('nol')?'data-mag="nol"':'')}
 ${kpi('Rientri',rit.length,rit.length?'in ritardo':'nessun ritardo','data-ritardi',rit.length>0)}
 ${kpi('Da sistemare',fmt(sumIn('man')),'pezzi in manutenzione','data-fix',sumIn('man')>0)}
 ${kpi('Smarriti',fmt(sumIn('sma')),'pezzi',st('sma')?'data-mag="sma"':'',sumIn('sma')>0)}
 </div>`+
 sec('Magazzini','<button data-add="mag">+ Aggiungi</button>')+
 `<div class="bop-list">${MAG.map(m=>{const n=sumIn(m.id),a=ITEMS.filter(i=>qIn(i,m.id)>0).length;
  return `<button class="bop-row" data-mag="${m.id}"><div class="body"><div class="top"><span class="name">${dot(m.c)}${esc(m.nome)}</span></div><span class="sub2">${plur(a,'articolo','articoli')}</span></div><div class="mz-q">${fmt(n)}<small>pezzi</small></div></button>`}).join('')||empty('Nessun magazzino','Aggiungilo da Gestione.')}</div>`+
 (()=>{const p=prossimi().slice(0,3);return sec('Prossimi eventi','<button data-go="eve">Tutti</button>')+(p.length?`<div class="bop-list">${p.map(evRow).join('')}</div>`:empty('Nessun evento in programma','Da Eventi prenoti i pezzi per data, così non li prometti due volte.'))})()+
 sec('Ultimi movimenti','<button data-go="mov">Tutti</button>')+movRows(MOV.slice(0,4))}

function art(){
 const q=S.q.toLowerCase();
 const list=ITEMS.filter(i=>(S.cat==='Tutti'||i.cat===S.cat)&&(!S.mag||qIn(i,S.mag)>0)&&(!q||(i.n+' '+i.c).toLowerCase().includes(q)));
 return head('Catalogo','Articoli',`<button class="btn sm ghost" data-scan>Inquadra</button>`)+
 `<input class="inp" id="q" type="search" placeholder="Cerca per nome o codice" value="${esc(S.q)}" autocomplete="off" style="margin-bottom:14px">
 <div class="bop-chips" style="margin-bottom:8px">${['', ...ALL.map(m=>m.id)].map(id=>`<button class="bop-chip ${S.mag===id?'on':''}" data-fm="${id}">${id?esc(M(id).nome):'Ovunque'}</button>`).join('')}</div>
 <div class="bop-chips">${['Tutti',...CAT].map(c=>`<button class="bop-chip ${S.cat===c?'on':''}" data-fc="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <label class="mz-giorno"><span class="t-label">Liberi il giorno</span><input class="inp" type="date" id="fgiorno" value="${S.giorno}" style="color-scheme:dark">${S.giorno?'<button class="mz-lnk" data-nogiorno>Togli</button>':''}</label>
 <div class="bop-list">${list.length?list.map(i=>{if(S.giorno){const l=liberi(i,S.giorno,S.giorno);return `<button class="bop-row" data-it="${esc(i.c)}"><div class="body"><div class="top"><span class="name">${esc(i.n)}</span></div><span class="sub"><span class="mz-code">${esc(i.c)}</span> ${l<nostri(i)?'prenotati '+(nostri(i)-l)+' su '+nostri(i):'nessuna prenotazione'}</span></div><div class="mz-q${l<=0?' mz-ko':''}">${fmt(Math.max(l,0))}<small>${l===1&&i.t!=='cassa'?'libero':'liberi'}${i.t==='cassa'?' ('+CTP(i)+')':''}</small></div></button>`}const t=S.mag?pzIn(i,S.mag):tot(i);
  return `<button class="bop-row" data-it="${esc(i.c)}"><div class="body"><div class="top"><span class="name">${esc(i.n)}</span></div><span class="sub"><span class="mz-code">${esc(i.c)}</span> ${magsOf(i).map(m=>esc(m.nome)).join(' · ')||'Nessun pezzo'}</span><span class="sub2">${i.t==='cassa'?cap(CTP(i))+' da '+i.pc:LV[i.t]}</span>${bar(i)}</div><div class="mz-q">${fmt(t)}<small>pezzi</small></div></button>`}).join(''):empty('Nessun articolo','Prova a cambiare la ricerca o i filtri.')}</div>`}

function movRows(l){return l.length?`<div class="bop-list">${l.map(m=>{const it=I(m.it);return `<div class="bop-row"><div class="bop-date"><span>${esc(m.d1)}</span><b>${esc(m.d2)}</b></div><div class="body"><div class="top"><span class="name">${esc(it.n)}</span></div>${m.k?`<span class="sub2">${esc(KN(m.k))}</span>`:''}<span class="sub">${m.da?esc(M(m.da).nome)+' → ':'In '}${esc(M(m.a).nome)}</span><span class="sub2">${esc(m.txt)}</span></div></div>`}).join('')}</div>`:empty('Nessun movimento','I movimenti compaiono qui appena li registri.')}
function mov(){return `<button class="mz-lnk" data-go="home" style="margin:-6px 0 8px">‹ Magazzini</button>`+head('Storico','Movimenti')+`<p class="mz-intro">Ogni movimento resta registrato con la sua causale: cosa, quanto, da dove a dove e quando.</p>`+movRows(MOV)}


/* ---------- Eventi del noleggio: ogni evento blocca i pezzi dalla consegna al ritiro ---------- */
// unità come nelle giacenze: pezzi, oppure casse/cartoni per gli articoli a confezione
const UN=it=>it.t==='cassa'?CTP(it):'pezzi';
const nostri=it=>MAG.reduce((s,m)=>s+qIn(it,m.id),0)+qIn(it,'nol'); // in magazzino + fuori a noleggio (rientrano)
const attivo=e=>e.stato==='prenotato'||e.stato==='uscito';
const giorniDi=(dal,al)=>{const o=[];let d=new Date(dal+'T12:00');const f=new Date(al+'T12:00');while(d<=f&&o.length<400){o.push(d.toISOString().slice(0,10));d.setDate(d.getDate()+1)}return o};
// quanti ne restano liberi in tutti i giorni da dal ad al (decide il giorno più pieno), senza contare l'evento "escludi"
function liberi(it,dal,al,escludi){if(!dal)return nostri(it);al=al&&al>=dal?al:dal;let picco=0;
 const ev=EVE.filter(e=>attivo(e)&&e.id!==escludi&&e.al>=dal&&e.dal<=al&&e.righe.some(r=>r.art===it.id));
 if(ev.length)for(const g of giorniDi(dal,al)){let n=0;for(const e of ev)if(e.dal<=g&&e.al>=g)n+=(e.righe.find(r=>r.art===it.id)||{q:0}).q;if(n>picco)picco=n}
 return nostri(it)-picco}
const ITid=id=>ITEMS.find(i=>i.id===id);
const DD=d=>{const x=new Date(d+'T12:00');return x.getDate()+' '+MM[x.getMonth()].slice(0,3)};
const periodo=e=>e.dal===e.al?DD(e.dal):DD(e.dal)+' → '+DD(e.al);
const STE={prenotato:'Prenotato',uscito:'Uscito',rientrato:'Rientrato',annullato:'Annullato'};
function evRow(e){const x=new Date(e.dal+'T12:00'),n=e.righe.filter(r=>r.q>0).length,t=oggiISO(),ora=e.dal<=t&&e.al>=t&&attivo(e);
 return `<button class="bop-row${e.stato==='annullato'?' mz-off':''}" data-ev="${e.id}"><div class="bop-date"><span>${ora?'Oggi':MM[x.getMonth()].slice(0,3)}</span><b>${x.getDate()}</b></div><div class="body"><div class="top"><span class="name">${esc(e.nome)}</span><span class="mz-st${e.stato==='uscito'?' on':''}">${STE[e.stato]}</span></div><span class="sub">${esc(e.luogo||'Luogo da segnare')}</span><span class="sub2">${periodo(e)} · ${plur(n,'articolo','articoli')}</span></div></button>`}
function prossimi(){const t=oggiISO();return EVE.filter(e=>attivo(e)&&e.al>=t).sort((a,b)=>a.dal<b.dal?-1:a.dal>b.dal?1:0)}
function eve(){const t=oggiISO(),pr=prossimi(),pass=EVE.filter(e=>!pr.includes(e)).sort((a,b)=>a.dal<b.dal?1:-1).slice(0,15);
 return head('Noleggio','Eventi',`<button class="btn sm" data-evnew>+ Nuovo</button>`)+
 `<p class="mz-intro">Ogni evento tiene da parte i pezzi dal giorno di consegna al giorno di ritiro: mentre lo prepari vedi subito quanti ne restano liberi per quelle date.</p>`+
 sec('In corso e prossimi')+(pr.length?`<div class="bop-list">${pr.map(evRow).join('')}</div>`:empty('Nessun evento in programma','Tocca + Nuovo per prenotare i pezzi di un evento.'))+
 (pass.length?sec('Passati e annullati')+`<div class="bop-list">${pass.map(evRow).join('')}</div>`:'')}

const E={};
const telLink=t=>'tel:'+String(t||'').replace(/[^\d+]/g,'');
function evApri(id){const e=EVE.find(x=>x.id===id);
 if(e)Object.assign(E,{id:e.id,nome:e.nome,tel:e.tel||'',luogo:e.luogo||'',dal:e.dal,al:e.al,note:e.note||'',stato:e.stato,righe:e.righe.filter(r=>r.q>0).map(r=>({...r})),q:'',ann:false});
 else{const d=new Date();d.setDate(d.getDate()+7);const g=d.toISOString().slice(0,10);Object.assign(E,{id:null,nome:'',tel:'',luogo:'',dal:g,al:g,note:'',stato:'prenotato',righe:[],q:'',ann:false})}
 evSheet()}
const evModifica=()=>E.stato==='prenotato'; // le quantità si cambiano solo finché i pezzi non sono usciti
function evRighe(){if(!E.righe.length)return empty('Nessun articolo','Cercalo qui sotto e aggiungilo.');
 if(!evModifica())return `<div class="bop-card mz-rows">${E.righe.map(r=>{const it=ITid(r.art);return it?`<div class="mz-mrow"><div><b>${esc(it.n)}</b></div><div class="mz-q">${r.q}<small>${UN(it)}</small></div></div>`:''}).join('')}</div>`;
 return `<div class="bop-card" style="padding-block:4px">${E.righe.map((r,i)=>{const it=ITid(r.art);if(!it)return '';const lib=liberi(it,E.dal,E.al,E.id),ko=r.q>lib;
  return `<div class="bop-step"><span class="lab">${esc(it.n)}<small${ko?' class="mz-ko"':''}>${ko?'Non bastano: ':''}liberi ${Math.max(lib,0)} ${UN(it)} in quei giorni${it.t==='cassa'?' · '+it.pc+' pezzi l\'una':''}</small></span><div class="ctl"><button data-eq="${i}:-1" aria-label="Meno">${ico(r.q<=1?'x':'minus')}</button><input class="mz-num" type="number" min="0" value="${r.q}" inputmode="numeric" data-eqi="${i}" aria-label="Quantità"><button data-eq="${i}:1" aria-label="Più">${ico('plus')}</button></div></div>`}).join('')}</div>`}
function evRis(){const q=E.q.trim().toLowerCase();if(!q)return '';
 const l=ITEMS.filter(i=>!E.righe.some(r=>r.art===i.id)&&(i.n+' '+i.c).toLowerCase().includes(q)).slice(0,6);
 return l.length?`<div class="bop-list" style="margin-top:8px">${l.map(i=>`<button class="bop-row" data-eadd="${i.id}"><div class="body"><span class="name">${esc(i.n)}</span><span class="sub2">liberi ${Math.max(liberi(i,E.dal,E.al,E.id),0)} ${UN(i)}</span></div><span class="mz-go">${ico('plus')}</span></button>`).join('')}</div>`:`<p class="mz-hint" style="margin-top:8px">Nessun articolo trovato.</p>`}
// clienti già salvati che iniziano come quello che scrivi
function evCli(){const q=E.nome.trim().toLowerCase();if(q.length<2||E.cliOk)return '';
 const l=CLI.filter(c=>c.nome.toLowerCase().split(/\s+/).some(w=>w.startsWith(q))||c.nome.toLowerCase().startsWith(q)).filter(c=>c.nome.toLowerCase()!==q).slice(0,4);
 return l.length?`<div class="np-sug mz-sugs">${l.map(c=>`<button data-ecli="${c.id}">${esc(c.nome)}${c.tel?` · ${esc(c.tel)}`:''}</button>`).join('')}</div>`:''}
function evStato(){const t=oggiISO();
 if(E.stato==='prenotato')return `<div class="mz-evstato"><div><span class="t-label">Prenotato</span><b>Consegna ${DD(E.dal)}${E.dal===t?' · oggi':''}</b></div><button class="btn sm" data-carico>${ico('box')}Carico e uscita</button></div>`;
 if(E.stato==='uscito')return `<div class="mz-evstato on"><div><span class="t-label">Uscito</span><b>Ritiro ${DD(E.al)}${E.al<t?' · in ritardo':E.al===t?' · oggi':''}</b></div><button class="btn sm" data-rientro>${ico('swap')}Rientro</button></div>`;
 return `<div class="mz-evstato off"><div><span class="t-label">${STE[E.stato]}</span><b>${periodo(E)}</b></div></div>`}
function evSheet(){const nuovo=!E.id,ro=E.stato==='rientrato'||E.stato==='annullato',dt=(id,v)=>`<input class="inp" type="date" id="${id}" value="${v}" style="color-scheme:dark"${ro?' disabled':''}>`;
 const body=(nuovo?'':evStato())+
 fld('Cliente',`<input class="inp" type="text" id="enome" value="${esc(E.nome)}" placeholder="Nome e cognome o azienda" autocomplete="off"${ro?' disabled':''}>`)+`<div id="ecli">${evCli()}</div>`+
 `<div class="bop-two" style="margin-bottom:18px">${fld('Telefono <span class="opt">facoltativo</span>',`<input class="inp" type="tel" id="etel" value="${esc(E.tel)}" inputmode="tel"${ro?' disabled':''}>`)}${E.tel?`<a class="btn ghost mz-chiama" href="${telLink(E.tel)}">Chiama</a>`:'<span></span>'}</div>`+
 fld('Luogo',inp('eluogo',E.luogo,'Es. Tenuta San Salvatore, Paestum',ro?'disabled':''))+
 `<div class="bop-two" style="margin-bottom:18px">${fld('Consegna',dt('edal',E.dal))}${fld('Ritiro',dt('eal',E.al))}</div>`+
 sec('Cosa serve')+`<div id="erighe">${evRighe()}</div>`+
 (evModifica()?`<input class="inp" id="eq" type="search" placeholder="Aggiungi un articolo: cerca per nome o codice" value="${esc(E.q)}" autocomplete="off" style="margin-top:12px"><div id="eris">${evRis()}</div>`:'')+
 `<div style="height:14px"></div>`+fld('Note <span class="opt">facoltativo</span>',inp('enote',E.note,'Es. consegna entro le 10, scarico dal retro',ro?'disabled':''))+
 (E.stato==='prenotato'&&!nuovo?`<button class="mz-lnk mz-annulla" data-eann>${E.ann?'Tocca di nuovo per annullare l\'evento':'Annulla evento'}</button>`:'')+
 (ro?'':`<div class="sh-act"><button class="btn wide" id="esave">${nuovo?'Prenota i pezzi':'Salva'}</button></div>`);
 sheet(nuovo?'Nuovo evento':'Evento · '+periodo(E),nuovo?'Prenota i pezzi':esc(E.nome),body)}
function evAgg(){const a=document.getElementById('erighe');if(a)a.innerHTML=evRighe();const b=document.getElementById('eris');if(b)b.innerHTML=evRis()}
function evDati(stato){return {id:E.id||'',nome:E.nome,telefono:E.tel,luogo:E.luogo,dal:E.dal,al:E.al&&E.al>=E.dal?E.al:E.dal,note:E.note,stato:stato||E.stato,utente:ME.email,
 ...(evModifica()?{righe:E.righe.filter(r=>r.q>0).map(r=>({articolo_id:r.art,quantita:r.q}))}:{})}}
async function evSalva(stato){const ev=evDati(stato);
 if(!ev.nome.trim())return toast('Scrivi il nome del cliente',true);
 if(ev.righe&&!ev.righe.length&&ev.stato!=='annullato')return toast('Aggiungi almeno un articolo',true);
 const b=document.getElementById('esave');if(b)b.disabled=true;
 await salva(async()=>{E.id=must(await sb.rpc('mz_salva_evento',{ev}))},stato==='annullato'?'Evento annullato: pezzi di nuovo liberi':E.id?'Evento salvato':'Pezzi prenotati per '+ev.nome.trim())}

/* ---------- carico: cosa prendere e da dove, con le spunte; poi l'uscita di tutto in un colpo ---------- */
// da quali magazzini prendere q unità: prima dove ce ne sono di più
function alloca(it,q){const out=[];let resta=q;
 for(const m of [...MAG].sort((a,b)=>qIn(it,b.id)-qIn(it,a.id))){if(resta<=0)break;const n=Math.min(qIn(it,m.id),resta);if(n<=0)continue;
  out.push({m:m.id,n,units:it.t==='pezzo'?it.p.filter(p=>p.mag===m.id).slice(0,n):[]});resta-=n}
 return {out,manca:resta}}
const CK=id=>'gx-carico-'+id;
function spunte(){try{return JSON.parse(localStorage.getItem(CK(E.id))||'{}')}catch{return {}}}
function caricoSheet(){if(!E.id)return;const sp=spunte(),righe=E.righe.filter(r=>r.q>0&&ITid(r.art));
 const fatte=righe.filter(r=>sp[r.art]).length,manca=righe.some(r=>alloca(ITid(r.art),r.q).manca>0);
 const body=`<p class="mz-hint" style="margin:0 0 14px">Spunta ogni articolo quando è sul furgone. A fine carico conferma l'uscita: tutti i pezzi passano a noleggio, legati a questo evento.</p>
 <div class="mz-carico">${righe.map(r=>{const it=ITid(r.art),a=alloca(it,r.q),on=!!sp[r.art];
  return `<button class="mz-ck-row${on?' on':''}${a.manca?' ko':''}" data-spunta="${r.art}" aria-pressed="${on}"><span class="mz-ck">${on?ico('check'):''}</span><span class="body"><b>${esc(it.n)}</b>
  ${a.out.map(x=>`<span class="sub">${esc(M(x.m).nome)} · ${x.n} ${UN(it)}${it.t==='cassa'?' ('+fmt(x.n*it.pc)+' pz)':''}${it.t==='pezzo'?' · '+x.units.map(p=>esc(p.n)).join(', '):''}${it.t!=='pezzo'&&it.pos[x.m]?' · '+esc(it.pos[x.m]):''}</span>`).join('')}
  ${a.manca?`<span class="sub mz-ko">In magazzino ne mancano ${a.manca}: sono fuori o in manutenzione</span>`:''}</span><span class="mz-q">${r.q}<small>${UN(it)}</small></span></button>`}).join('')}</div>`+
 `<div class="sh-act"><button class="btn ghost sm" data-stampa-carico>Stampa</button><button class="btn wide" id="esci-ok"${manca?' disabled':''}>${manca?'Mancano pezzi in magazzino':fatte<righe.length?`Conferma uscita · ${fatte} di ${righe.length} spuntati`:'Conferma uscita'}</button></div>`;
 sheet('Carico · consegna '+DD(E.dal),esc(E.nome),body)}
function stampaCarico(){const righe=E.righe.filter(r=>r.q>0&&ITid(r.art));const w=window.open('','_blank');if(!w)return toast('Consenti le finestre per stampare',true);
 w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Carico ${esc(E.nome)}</title><style>body{font-family:Jost,Arial,sans-serif;color:#111;margin:14mm}h1{font:600 20pt 'Josefin Sans',Arial;letter-spacing:.04em;margin:0}p{margin:4px 0 14px}table{width:100%;border-collapse:collapse}td,th{border-bottom:.3mm solid #999;padding:7px 4px;text-align:left;vertical-align:top;font-size:11pt}th{font-size:8pt;letter-spacing:.2em;text-transform:uppercase}td.c{width:9mm}td.c i{display:inline-block;width:5mm;height:5mm;border:.4mm solid #111}</style></head><body>
 <h1>${esc(E.nome)}</h1><p>${esc(E.luogo||'')} · consegna ${DD(E.dal)} · ritiro ${DD(E.al)}${E.tel?' · '+esc(E.tel):''}</p><table><tr><th></th><th>Articolo</th><th>Quanti</th><th>Da dove</th></tr>${
 righe.map(r=>{const it=ITid(r.art),a=alloca(it,r.q);return `<tr><td class="c"><i></i></td><td>${esc(it.n)}<br><small>${esc(it.c)}</small></td><td>${r.q} ${UN(it)}</td><td>${a.out.map(x=>esc(M(x.m).nome)+' · '+x.n+(it.pos[x.m]?' · '+esc(it.pos[x.m]):'')+(x.units.length?' · '+x.units.map(p=>esc(p.n)).join(', '):'')).join('<br>')}${a.manca?'<br><b>Mancano '+a.manca+'</b>':''}</td></tr>`}).join('')}</table>
 <script>onload=()=>print()<\/script></body></html>`);w.document.close()}
async function confermaUscita(){const righe=E.righe.filter(r=>r.q>0&&ITid(r.art)),eid=E.id;
 await salva(async()=>{BATCH=[];try{
  for(const r of righe){const it=ITid(r.art),a=alloca(it,r.q);if(a.manca)throw new Error(it.n+': in magazzino ne mancano '+a.manca);
   for(const x of a.out){await registra({k:'nol',art:it.id,da:x.m,a:'nol',n:x.n,units:x.units.map(p=>p.id),gruppo:eid,cliente:E.nome,rientro:E.al});
    for(const p of x.units)spostaUnita(p.id,LID('nol'),E.nome)}}
  const ops=BATCH;BATCH=null;must(await sb.rpc('mz_esegui',{ops}));
 }finally{BATCH=null}
  must(await sb.rpc('mz_salva_evento',{ev:evDati('uscito')}));E.stato='uscito';try{localStorage.removeItem(CK(eid))}catch{}
 },'Uscita registrata: '+E.nome)}

/* ---------- rientro: tutto quello che è uscito con l'evento torna insieme, con il controllo ---------- */
const R={};
async function rientroSheet(){if(!E.id)return;sheet('Rientro · '+esc(E.nome),'Un momento…','<i class="sk row"></i>');
 let mv;try{mv=must(await sb.from('movimenti').select('articolo_id,quantita,causale_id,da_luogo_id,movimenti_unita(unita_id)').eq('gruppo_id',E.id))}catch(e){return toast('Non riesco a leggere l\'uscita: '+e.message,true)}
 const k=id=>(CAU.find(c=>c.uuid===id)||{}).id,per={};
 for(const m of mv){const it=ITid(m.articolo_id);if(!it)continue;const x=per[it.id]||(per[it.id]={it,fuori:0,units:new Set(),da:null});
  const us=(m.movimenti_unita||[]).map(u=>u.unita_id);
  if(k(m.causale_id)==='nol'){x.fuori+=m.quantita;us.forEach(u=>x.units.add(u));if(!x.da)x.da=UID(m.da_luogo_id)}
  else{x.fuori-=m.quantita;us.forEach(u=>x.units.delete(u))}}
 R.righe=Object.values(per).filter(x=>x.fuori>0).map(x=>({...x,units:x.it.t==='pezzo'?x.it.p.filter(p=>x.units.has(p.id)&&p.mag==='nol'):[],dn:0,mn:0,es:{}}));
 R.dest=(R.righe[0]&&isM(R.righe[0].da)?R.righe[0].da:MAG[0]?.id);rientroDraw()}
function rientroDraw(){const st=(i,f,v,max,lab)=>`<div class="bop-step"><span class="lab">${lab}</span><div class="ctl"><button data-rq="${i}:${f}:-1" aria-label="Meno" ${v<=0?'disabled':''}>${ico('minus')}</button><span class="mz-num">${v}</span><button data-rq="${i}:${f}:1" aria-label="Più" ${v>=max?'disabled':''}>${ico('plus')}</button></div></div>`;
 const body=!R.righe.length?empty('Niente da far rientrare','Tutto quello che era uscito con questo evento è già tornato.')+`<div class="sh-act"><button class="btn wide" data-rfine>Segna l'evento come rientrato</button></div>`:
 fld('Tornano in',`<select class="inp" id="rdest">${MAG.map(m=>`<option value="${m.id}" ${m.id===R.dest?'selected':''}>${esc(m.nome)}</option>`).join('')}</select>`)+
 `<p class="mz-hint" style="margin:-6px 0 16px">Di base torna tutto integro: segna solo i pezzi danneggiati (vanno in manutenzione) o mancanti.</p>`+
 R.righe.map((x,i)=>{const it=x.it;
  if(it.t==='pezzo')return `<div class="bop-card mz-rows" style="margin-bottom:12px"><div class="mz-mrow"><b>${esc(it.n)}</b></div>${x.units.map(p=>`<div class="mz-mrow"><div><b>${esc(p.n)}</b></div><select class="inp" data-rpz="${i}:${p.id}" style="width:auto;min-height:44px">${[['ok','Integro'],['man','Danneggiato'],['sma','Mancante']].map(([v,l])=>`<option value="${v}" ${(x.es[p.id]||'ok')===v?'selected':''}>${l}</option>`).join('')}</select></div>`).join('')}</div>`;
  const ok=x.fuori-x.dn-x.mn;
  return `<div class="bop-card" style="padding-block:4px;margin-bottom:12px"><div class="mz-mrow" style="padding:12px 0 4px"><b>${esc(it.n)}</b><span class="mz-q">${ok}<small>integri su ${x.fuori}</small></span></div>${st(i,'dn',x.dn,x.fuori-x.mn,'Danneggiati')}${st(i,'mn',x.mn,x.fuori-x.dn,'Mancanti')}</div>`}).join('')+
 `<div class="sh-act"><button class="btn wide" id="rok">Conferma rientro</button></div>`;
 sheet('Rientro · ritiro '+DD(E.al),esc(E.nome),body)}
async function confermaRientro(){const eid=E.id,dest=R.dest;
 await salva(async()=>{BATCH=[];try{const g=eid;
  for(const x of R.righe){const it=x.it;
   if(it.t==='pezzo'){const gr={ok:[],man:[],sma:[]};x.units.forEach(p=>gr[x.es[p.id]||'ok'].push(p));
    const to={ok:[dest,'rie',''],man:['man','man','Danneggiato al rientro'],sma:['sma','sma','Mancante al rientro']};
    for(const e of ['ok','man','sma']){if(!gr[e].length)continue;const[a,k,ub]=to[e];
     await registra({k,art:it.id,da:'nol',a,n:gr[e].length,units:gr[e].map(p=>p.id),gruppo:g,nota:e==='ok'?null:ub+' · '+E.nome});for(const p of gr[e])spostaUnita(p.id,LID(a),ub)}}
   else{const ok=x.fuori-x.dn-x.mn;
    if(ok)await registra({k:'rie',art:it.id,da:'nol',a:dest,n:ok,gruppo:g});
    if(x.dn){await registra({k:'man',art:it.id,da:'nol',a:'man',n:x.dn,gruppo:g,nota:'Danneggiati al rientro · '+E.nome});await posiziona(it,'man','Danneggiati al rientro · '+E.nome)}
    if(x.mn){await registra({k:'sma',art:it.id,da:'nol',a:'sma',n:x.mn,gruppo:g,nota:'Mancanti al rientro · '+E.nome});await posiziona(it,'sma','Mancanti al rientro · '+E.nome)}}}
  const ops=BATCH;BATCH=null;if(ops.length)must(await sb.rpc('mz_esegui',{ops}));
 }finally{BATCH=null}
  must(await sb.rpc('mz_salva_evento',{ev:evDati('rientrato')}));E.stato='rientrato';
 },'Rientro registrato: '+E.nome)}

/* ---------- da sistemare: i pezzi in manutenzione, uno alla volta ---------- */
const FX={dest:null,n:{}};
function fixSheet(){const l=ITEMS.filter(i=>qIn(i,'man')>0);if(!FX.dest||!isM(FX.dest))FX.dest=MAG[0]?.id;
 const body=!l.length?empty('Niente da sistemare','Quando un pezzo torna danneggiato compare qui.'):
 fld('Quando sono a posto tornano in',`<select class="inp" id="fxdest">${MAG.map(m=>`<option value="${m.id}" ${m.id===FX.dest?'selected':''}>${esc(m.nome)}</option>`).join('')}</select>`)+
 `<div class="bop-list">${l.map(it=>{
  if(it.t==='pezzo')return it.p.filter(p=>p.mag==='man').map(p=>`<div class="bop-row mz-fix"><div class="body"><span class="name">${esc(it.n)} · ${esc(p.n)}</span><span class="sub2">${esc(p.pos||'Cosa va fatto non è segnato')}</span><div class="mz-fix-act"><button class="btn sm" data-fx="ok:${it.c}:${p.id}">Sistemato</button><button class="btn sm ghost" data-fx="dis:${it.c}:${p.id}">Da buttare</button></div></div></div>`).join('');
  const tot=qIn(it,'man'),n=Math.min(FX.n[it.c]||tot,tot);
  return `<div class="bop-row mz-fix"><div class="body"><span class="name">${esc(it.n)}</span><span class="sub2">${esc(it.pos.man||'Cosa va fatto non è segnato')}</span>
  <div class="mz-fix-act"><div class="ctl mz-mini"><button data-fxn="${it.c}:-1" aria-label="Meno" ${n<=1?'disabled':''}>${ico('minus')}</button><span class="mz-num">${n}</span><button data-fxn="${it.c}:1" aria-label="Più" ${n>=tot?'disabled':''}>${ico('plus')}</button></div><span class="mz-hint">su ${tot} ${UN(it)}</span></div>
  <div class="mz-fix-act"><button class="btn sm" data-fx="ok:${it.c}:">Sistemati</button><button class="btn sm ghost" data-fx="dis:${it.c}:">Da buttare</button></div></div></div>`}).join('')}</div>`;
 sheet('Manutenzione','Da sistemare',body)}
async function fixFatto(cosa,c,uid){const it=I(c);if(!it)return;const pz=it.t==='pezzo',n=pz?1:Math.min(FX.n[c]||qIn(it,'man'),qIn(it,'man'));
 if(cosa==='dis'&&!DIS)return toast('Manca il luogo "Dismessi" nel database',true);
 const a=cosa==='ok'?FX.dest:'dis',k=cosa==='ok'?'rie':'dis';
 await salva(async()=>{BATCH=[];try{
  await registra({k,art:it.id,da:'man',a,n,units:pz?[uid]:[],nota:cosa==='ok'?'Sistemato':'Non recuperabile'});
  if(pz)spostaUnita(uid,LID(a),'');
  const ops=BATCH;BATCH=null;must(await sb.rpc('mz_esegui',{ops}))}finally{BATCH=null}
  delete FX.n[c]},cosa==='ok'?`${it.n}: di nuovo in ${M(FX.dest).nome}`:`${it.n}: tolto dall'inventario`,fixSheet)}

/* ---------- clienti del noleggio ---------- */
const CE={};
function cliSheet(id){const c=CLI.find(x=>x.id===id);if(!c)return;Object.assign(CE,{id:c.id,nome:c.nome,tel:c.tel||'',ind:c.ind||'',note:c.note||''});
 const ev=EVE.filter(e=>e.cliente===c.id).sort((a,b)=>a.dal<b.dal?1:-1);
 sheet('Cliente',esc(c.nome),fld('Nome',inp('cnome',CE.nome,''))+`<div class="bop-two" style="margin-bottom:18px">${fld('Telefono',`<input class="inp" type="tel" id="ctel" value="${esc(CE.tel)}" inputmode="tel">`)}${CE.tel?`<a class="btn ghost mz-chiama" href="${telLink(CE.tel)}">Chiama</a>`:'<span></span>'}</div>`+
  fld('Indirizzo',inp('cind',CE.ind,'Es. Via del Mare 1, Paestum'))+fld('Note <span class="opt">facoltativo</span>',inp('cnote',CE.note,''))+
  (ev.length?sec('Eventi')+`<div class="bop-list">${ev.map(evRow).join('')}</div>`:'')+
  `<div class="sh-act"><button class="btn ghost sm" data-cev="${c.id}">+ Evento</button><button class="btn wide" data-csave>Salva</button></div>`)}

function cod(){return `<button class="mz-lnk" data-go="ges" style="margin:-6px 0 8px">‹ Gestione</button>`+head('Come si codifica','Tre livelli')+`<p class="mz-intro">Non tutto va codificato allo stesso modo: più un pezzo vale, più lo seguiamo da vicino.</p>
 <div class="mz-lvl">
 <div class="bop-card"><span class="t-label">Livello 1</span><h3>Codice per pezzo</h3><p>Pezzi grandi e di valore. Ognuno ha il suo numero e un'etichetta QR: sai dove sta, se è in manutenzione, a quale evento è andato.</p><div class="ex">${['CUC-OFY-01','CUC-BIN-02','BAN-LGN-03','COP-G44-01'].map(c=>`<span class="mz-code">${c}</span>`).join('')}</div></div>
 <div class="bop-card"><span class="t-label">Livello 2</span><h3>Codice per modello</h3><p>Sedie e tavoli. Un codice per tipo, non per pezzo: conta sapere quante ce ne sono e in quale magazzino.</p><div class="ex">${['SED-CHB','SED-CRS','TAV-ROT'].map(c=>`<span class="mz-code">${c}</span>`).join('')}</div></div>
 <div class="bop-card"><span class="t-label">Livello 3</span><h3>A casse o cartoni</h3><p>Piatti, bicchieri, posate. Codice per modello e casse o cartoni con un numero fisso di pezzi: si contano le confezioni, non i bicchieri.</p><div class="ex">${['PIA-PIA · 25','BIC-CAL · 25','POS-FOR · 100'].map(c=>`<span class="mz-code">${c}</span>`).join('')}</div></div>
 </div>`+sec("Com'è fatto un codice")+
 `<div class="bop-card"><p class="muted">Tre lettere per la famiglia, tre per il modello, e un numero solo per i pezzi singoli. Esempio: <b>CUC</b> cucina, <b>OFY</b> Ofyr, <b>01</b> primo pezzo.</p></div>`}

const sig3=t=>(t.toUpperCase().normalize('NFD').replace(/[^A-Z]/g,'')+'XXX').slice(0,3);
const inp=(id,v,ph,extra='')=>`<input class="inp" type="text" id="${id}" value="${esc(v||'')}" placeholder="${esc(ph||'')}" ${extra}>`;
const fld=(lab,html,extra='')=>`<label class="bop-field"${extra}><span class="t-label">${lab}</span>${html}</label>`;
const G={};
function ges(){
 const sw=(on,attr)=>`<label class="mz-sw"><input type="checkbox" ${attr} ${on?'checked':''}><span class="t-label">${on?'Attiva':'Spenta'}</span></label>`;
 return head('Impostazioni','Gestione')+`<p class="mz-intro">Qui cambi tu anagrafiche e regole, senza passare da nessuno. Tutto viene salvato nel database.</p>`+
 sec('Magazzini','<button data-add="mag">+ Aggiungi</button>')+
 `<div class="bop-card mz-rows">${MAG.map(m=>`<div class="mz-mrow"><div><b>${dot(m.c)}${esc(m.nome)}</b><em>${plur(ITEMS.filter(i=>qIn(i,m.id)>0).length,'articolo','articoli')}</em></div><button class="btn sm ghost" data-ren="mag:${m.id}">Rinomina</button></div>`).join('')}</div>`+
 sec('Articoli','<button data-add="art">+ Nuovo articolo</button>')+
 `<div class="bop-card"><p class="muted">${plur(ITEMS.length,'articolo','articoli')} in catalogo. Il codice si crea da solo dalla categoria e dal nome, e le quantità iniziali entrano come movimento di carico.</p></div>`+
 sec('Clienti del noleggio')+(CLI.length?`<div class="bop-list">${CLI.map(c=>{const n=EVE.filter(e=>e.cliente===c.id).length;return `<button class="bop-row" data-cli="${c.id}"><div class="body"><span class="name">${esc(c.nome)}</span><span class="sub2">${[c.tel,c.ind].filter(Boolean).map(esc).join(' · ')||'Nessun recapito'}</span></div><div class="mz-q">${n}<small>${n===1?'evento':'eventi'}</small></div></button>`}).join('')}</div>`:`<div class="bop-card"><p class="muted">Si salvano da soli quando prepari un evento: la volta dopo basta scrivere le prime lettere.</p></div>`)+
 sec('Categorie','<button data-add="cat">+ Aggiungi</button>')+
 `<div class="bop-card"><div class="mz-ex">${CAT.map(c=>`<span class="mz-code">${esc(SIG[c])} · ${esc(c)}</span>`).join('')}</div></div>`+
 sec('Causali di movimento')+
 `<div class="bop-card mz-rows">${CAU.filter(k=>!k.hidden).map(k=>`<div class="mz-mrow"><div><b>${esc(k.n)}</b><em>${esc(k.h)}</em><button class="mz-lnk" data-ren="cau:${k.id}">Rinomina</button></div>${sw(k.on!==false,`data-cau="${k.id}"`)}</div>`).join('')}</div>`+
 sec('Dati')+
 `<div class="bop-list"><button class="bop-row" data-exp><div class="body"><span class="name">Scarica una copia dei dati</span><span class="sub2">Una copia completa di tutte le tabelle, da tenere come archivio.</span></div><span class="mz-go">${ico('next')}</span></button>
 <button class="bop-row" data-go="cod"><div class="body"><span class="name">Come si codifica</span><span class="sub2">I tre livelli: per pezzo, per modello, a casse o cartoni.</span></div><span class="mz-go">${ico('next')}</span></button></div>`+
 sec('Accesso')+
 `<div class="bop-card mz-rows"><div class="mz-mrow"><div><b>${esc(ME.nome||'Il tuo accesso')}</b><em>${esc(ME.email)}</em></div><button class="btn sm ghost" data-logout>Esci dal gestionale</button></div></div>`}

/* ---------- finestre (stesse dello Staffing) ---------- */
function sheet(lab,ttl,body){
 const top=`<div style="min-width:0"><span class="t-label">${lab}</span><h2 class="t-title" style="margin-top:8px">${ttl}</h2></div><button class="x" data-close aria-label="Chiudi">${ico('x')}</button>`;
 let bg=root.querySelector('.bop-sheet-bg');
 if(bg){const b=bg.querySelector('.sh-body'),k=b.scrollTop;bg.querySelector('.sh-top').innerHTML=top;b.innerHTML=body;b.scrollTop=k;return}
 root.insertAdjacentHTML('beforeend',`<div class="bop-sheet-bg" id="bg"><div class="bop-sheet" role="dialog" aria-modal="true"><div class="grab"></div><div class="sh-top">${top}</div><div class="sh-body">${body}</div></div></div>`);
 document.documentElement.style.overflow='hidden'}
function close(){if(scanStop)scanStop();const b=root.querySelector('.bop-sheet-bg');if(b)b.remove();document.documentElement.style.overflow=''}
const ovq=s=>root.querySelector('.bop-sheet-bg '+s);

function renSheet(kind,id){const o=kind==='mag'?M(id):CAU.find(k=>k.id===id);
 sheet(kind==='mag'?'Magazzino':'Causale','Rinomina',fld('Nome',inp('rn',kind==='mag'?o.nome:o.n,''))+`<button class="btn wide" data-saveren="${kind}:${id}">Salva</button>`)}

function addSheet(kind){
 if(kind==='mag')return sheet('Nuovo','Magazzino',fld('Nome',inp('rn','','Es. Agropoli'))+`<button class="btn wide" data-saveadd="mag">Aggiungi magazzino</button>`);
 if(kind==='cat')return sheet('Nuova','Categoria',fld('Nome',inp('rn','','Es. Tovagliato'))+fld('Sigla (3 lettere, inizio del codice)',inp('rs','','Es. TOV','maxlength="3" style="text-transform:uppercase"'))+`<button class="btn wide" data-saveadd="cat">Aggiungi categoria</button>`);
 if(!CAT.length)return toast('Prima aggiungi una categoria',true);Object.assign(G,{nome:'',cat:CAT[0],sg:'',t:'modello',ct:'cassa',pc:25,q:{}});artSheet()}

const sigN=t=>{const w=t.trim().split(/\s+/);return sig3(w.length>1?w[w.length-1]:w[0]||'')};
function code(){return SIG[G.cat]+'-'+(G.sg||sigN(G.nome))}
function artSheet(){const dup=ITEMS.some(i=>i.c===code());
 sheet('Nuovo','Articolo',
 fld('Nome (come sul sito)',inp('gn',G.nome,'Es. Sedia Tiffany'))+
 `<div class="bop-two" style="margin-bottom:10px">${fld('Categoria',`<select class="inp" id="gc">${CAT.map(c=>`<option ${c===G.cat?'selected':''}>${esc(c)}</option>`).join('')}</select>`)}${fld('Sigla modello',inp('gs',G.sg,sigN(G.nome),'maxlength="3" style="text-transform:uppercase"'))}</div>
 <p class="mz-hint" style="margin:0 0 18px">Codice: <b id="gcode" style="color:#fff">${code()}</b> <span id="gdup" style="color:#ff6b6f">${dup?'già usato, cambia la sigla':''}</span></p>
 <div class="bop-field"><span class="t-label">Come lo gestiamo</span><div class="bop-chips" style="margin-bottom:0">${[['pezzo','Per pezzo'],['modello','Per modello'],['cassa','A casse o cartoni']].map(([v,l])=>`<button class="bop-chip ${G.t===v?'on':''}" data-gt="${v}">${l}</button>`).join('')}</div></div>
 ${G.t==='cassa'?`<div class="bop-two" style="margin-bottom:18px">${fld('Confezione',`<select class="inp" id="gct"><option value="cassa" ${G.ct==='cassa'?'selected':''}>Cassa</option><option value="cartone" ${G.ct==='cartone'?'selected':''}>Cartone</option></select>`)}${fld('Pezzi per '+G.ct,`<input class="inp" type="number" id="gpc" min="1" value="${G.pc}" inputmode="numeric">`)}</div>`:''}
 <div class="bop-field"><span class="t-label">Quantità iniziale ${G.t==='cassa'?'('+(G.ct==='cartone'?'cartoni':'casse')+')':'(pezzi)'}</span><div class="mz-qgrid">${MAG.map(m=>`<label><span class="mz-hint">${esc(m.nome)}</span><input class="inp" type="number" min="0" data-gq="${m.id}" value="${G.q[m.id]||0}" inputmode="numeric"></label>`).join('')}</div>${G.t==='pezzo'?'<p class="mz-hint">Ogni pezzo riceve il suo codice: …-01, …-02 e così via.</p>':''}</div>
 <button class="btn wide" data-saveart>Crea articolo</button>`)}

async function saveArt(){const c=code();if(!G.nome.trim())return toast('Scrivi il nome',true);if(ITEMS.some(i=>i.c===c))return toast('Codice già usato',true);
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
 const nomi=['luoghi','categorie','articoli','unita','ubicazioni','causali','movimenti','movimenti_unita','mz_eventi','mz_eventi_righe','mz_clienti'],tabelle={};
 try{for(const t of nomi)tabelle[t]=must(await sb.from(t).select('*'))}catch(e){return toast('Errore: '+e.message,true)}
 const d={app:'Boffa Gestionale',modulo:'magazzino',esportato_il:new Date().toISOString(),tabelle};
 const blob=new Blob([JSON.stringify(d,null,1)],{type:'application/json'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='boffa-magazzino-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Copia scaricata')}

function ritardiSheet(){const l=ritardi();
 sheet('Avvisi','Rientri in ritardo',l.length?`<div class="bop-list">${l.map(m=>`<button class="bop-row flag" data-it="${esc(m.it)}"><div class="bop-date"><span>${esc(m.d1)}</span><b>${esc(m.d2)}</b></div><div class="body"><div class="top"><span class="name">${esc(I(m.it).n)}</span></div><span class="sub">${esc(m.cl||'Cliente non indicato')}</span><span class="sub2">Rientro previsto ${esc(D(m.ri))} · ${esc(m.txt)}</span></div></button>`).join('')}</div>`:empty('Tutto in regola','Nessun noleggio ha superato la data di rientro.'))}

/* etichette da stampare: una per articolo, o una per ogni pezzo se è seguito pezzo per pezzo */
function stampa(c){const it=I(c);if(!it)return;
 const tags=(it.t==='pezzo'&&it.p.length?it.p.map(p=>[p.n,it.n]):[[it.c,it.n+(it.t==='cassa'?' · '+CT(it)+' da '+it.pc:'')]]);
 const w=window.open('','_blank');if(!w)return toast('Consenti le finestre per stampare',true);
 w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Etichette ${esc(it.c)}</title><style>
 @page{margin:8mm}body{margin:0;font-family:Jost,Arial,sans-serif;color:#111}.g{display:flex;flex-wrap:wrap;gap:4mm}
 .t{width:62mm;height:29mm;border:0.3mm solid #111;border-radius:2mm;display:flex;align-items:center;gap:3mm;padding:2mm;box-sizing:border-box;break-inside:avoid}
 .t svg{width:25mm;height:25mm;flex:0 0 auto}.t b{display:block;font:600 13pt/1.1 'Josefin Sans',Arial,sans-serif;letter-spacing:.04em}.t span{display:block;font-size:8.5pt;margin-top:1.5mm}
 .t i{display:block;font-style:normal;font-size:6.5pt;letter-spacing:.3em;margin-top:2mm;text-transform:uppercase}</style></head><body><div class="g">${
 tags.map(([c,n])=>`<div class="t">${qr(c)}<div><b>${esc(c)}</b><span>${esc(n)}</span><i>Boffa Eventi</i></div></div>`).join('')}</div>
 <script>onload=()=>{print()}<\/script></body></html>`);w.document.close()}

/* inquadra un QR dall'app (dove il telefono lo permette); altrimenti basta la fotocamera del telefono */
let scanStop=null;
async function scan(){
 if(!('BarcodeDetector' in window)||!navigator.mediaDevices?.getUserMedia){
  return sheet('Etichette','Inquadra',`<p class="muted">Apri la <b>fotocamera</b> del telefono e inquadra l'etichetta: compare un avviso, toccalo e si apre la scheda dell'articolo nel gestionale.</p>`)}
 let det;try{const f=await BarcodeDetector.getSupportedFormats();if(!f.includes('qr_code'))throw 0;det=new BarcodeDetector({formats:['qr_code']})}catch{return toast('Questo telefono non legge i QR dall\'app: usa la fotocamera',true)}
 sheet('Etichette','Inquadra',`<video id="scv" playsinline muted style="width:100%;border-radius:14px;background:#000;aspect-ratio:3/4;object-fit:cover"></video><p class="mz-hint" style="margin-top:12px">Tieni l'etichetta ferma nel riquadro.</p>`);
 let stream;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})}catch{close();return toast('Fotocamera non disponibile',true)}
 const v=document.getElementById('scv');if(!v){stream.getTracks().forEach(t=>t.stop());return}
 v.srcObject=stream;await v.play().catch(()=>{});let on=true;
 scanStop=()=>{on=false;stream.getTracks().forEach(t=>t.stop());scanStop=null};
 const giro=async()=>{if(!on||!document.getElementById('scv'))return scanStop&&scanStop();
  try{const r=await det.detect(v);if(r.length){let c=r[0].rawValue;try{c=new URL(c).searchParams.get('a')||c}catch{}
   const it=daCodice(c);if(it){scanStop();close();return detail(it.c)}toast('Codice non trovato: '+c,true)}}catch{}
  setTimeout(giro,250)};giro()}

function detail(c,editing){const it=I(c);
 let body=`<div class="mz-tag">${qr(it.c)}<div><b>${esc(it.c)}</b><span>${esc(it.n)}${it.t==='cassa'?' · '+CT(it)+' da '+it.pc:''}</span><img src="${LOGO}" alt=""></div></div>
 <p class="mz-hint">${it.t==='pezzo'?'Questa etichetta va su ogni pezzo, col suo numero.':it.t==='cassa'?'Questa etichetta va su ogni '+CT(it)+'.':'Un\'etichetta sulla zona dove stanno, non su ogni pezzo.'} Inquadrandola con la fotocamera del telefono si apre questa scheda.</p>
 <button class="btn sm ghost" data-print="${esc(it.c)}" style="margin:2px 0 6px">Stampa ${it.t==='pezzo'&&it.p.length?'le '+it.p.length+' etichette':'l\'etichetta'}</button>`+
 sec('Dove si trova',`<span class="t-label" style="color:#fff">${fmt(tot(it))} pz</span>`);
 if(it.t==='pezzo'){body+=`<div class="mz-pz">${it.p.map(p=>`<div><b>${esc(p.n)}</b><span>${dot(M(p.mag).c)}${esc(M(p.mag).nome)}</span><span class="soft">${esc(p.pos)}</span></div>`).join('')}</div>`}
 else body+=`<div class="bop-card mz-rows">${magsOf(it).map(m=>`<div class="mz-mrow"><div style="flex:1"><b>${dot(m.c)}${esc(m.nome)}</b>${editing===m.id?`<input class="inp" type="text" id="pos" value="${esc(it.pos[m.id]||'')}" style="margin-top:8px">`:`<em>${esc(it.pos[m.id]||(isM(m.id)?'Posizione da segnare':'Nessuna nota'))}</em>`}</div><div style="text-align:right"><div style="white-space:nowrap">${qtyTxt(it,m.id)}</div>${editing===m.id?`<button class="mz-lnk" data-savepos="${m.id}">Salva</button>`:`<button class="mz-lnk" data-editpos="${m.id}">${isM(m.id)?'Cambia posizione':'Modifica nota'}</button>`}</div></div>`).join('')||'<p class="mz-hint">Nessun pezzo al momento.</p>'}</div>`;
 {const t=oggiISO(),pe=EVE.filter(e=>attivo(e)&&e.al>=t&&e.righe.some(r=>r.art===it.id&&r.q>0)).sort((a,b)=>a.dal<b.dal?-1:1);
  if(pe.length)body+=sec('Prenotati per eventi')+`<div class="bop-list">${pe.map(e=>`<button class="bop-row" data-ev="${e.id}"><div class="body"><span class="name">${esc(e.nome)}</span><span class="sub2">${periodo(e)}</span></div><div class="mz-q">${e.righe.find(r=>r.art===it.id).q}<small>${UN(it)}</small></div></button>`).join('')}</div>`}
 body+=`<button class="btn wide" style="margin-top:22px" data-move="${esc(it.c)}">${ico('swap')}Nuovo movimento</button>`;
 sheet(esc(it.cat)+' · '+LV[it.t],esc(it.n),body);if(editing)document.getElementById('pos')?.focus()}

const FROM={tra:id=>isM(id),nol:id=>isM(id),rie:id=>!isM(id),man:id=>id!=='man'&&id!=='sma',sma:id=>id!=='sma'};
const VISIBILI=['tra','rie','man','sma']; // l'uscita a noleggio si fa dall'evento (Eventi › Carico e uscita)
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
 const step=(id,v,max,lab)=>`<div class="bop-step"><span class="lab">${lab}</span><div class="ctl"><button data-st="${id}:-1" aria-label="Meno" ${v<=(id==='n'?1:0)?'disabled':''}>${ico('minus')}</button><input class="mz-num" type="number" id="${id}" min="0" max="${max}" value="${v}" inputmode="numeric" aria-label="Quantità"><button data-st="${id}:1" aria-label="Più" ${v>=max?'disabled':''}>${ico('plus')}</button></div></div>`;
 let body=`<div class="bop-chips">${CAU.filter(x=>!x.hidden&&x.on!==false).map(x=>`<button class="bop-chip ${x.id===F.k?'on':''}" data-k="${x.id}">${esc(x.n)}</button>`).join('')}</div>
 <p class="mz-hint" style="margin:-4px 0 18px">${esc(kk.h)}</p>`+
 fld('Articolo',`<select class="inp" id="fit">${CAT.map(ct=>`<optgroup label="${esc(ct)}">${ITEMS.filter(i=>i.cat===ct).map(i=>`<option value="${esc(i.c)}" ${i.c===F.it?'selected':''}>${esc(i.c)} · ${esc(i.n)}</option>`).join('')}</optgroup>`).join('')}</select>`);
 if(!F.da){sheet('Nuovo movimento',esc(kk.n),body+empty('Non disponibile','Nessun pezzo di questo articolo può fare questo movimento adesso.'));return}
 const aSel=(F.k==='tra'||F.k==='rie')?`<select class="inp" id="fa">${MAG.filter(m=>m.id!==F.da).map(m=>`<option value="${m.id}" ${m.id===F.a?'selected':''}>${esc(m.nome)}</option>`).join('')}</select>`:`<select class="inp" disabled><option>${esc(M(F.a).nome)}</option></select>`;
 body+=`<div class="mz-two">${fld('Da',`<select class="inp" id="fda">${froms(it).map(m=>`<option value="${m.id}" ${m.id===F.da?'selected':''}>${esc(m.nome)}</option>`).join('')}</select>`)}<span class="ar">→</span>${fld('A',aSel)}</div>`;
 const note=!isM(F.da)&&it.t!=='pezzo'&&it.pos[F.da]?`<p class="mz-hint">${esc(M(F.da).nome)}: ${esc(it.pos[F.da])}</p>`:'';
 const rieSplit=F.k==='rie'&&F.da==='nol';
 if(it.t==='pezzo'){const ps=it.p.filter(p=>p.mag===F.da);
  if(rieSplit)body+=`<div class="bop-field"><span class="t-label">Controllo al rientro</span><div class="bop-card mz-rows">${ps.map(p=>`<div class="mz-mrow"><div><b>${esc(p.n)}</b><em>${esc(p.pos)}</em></div><select class="inp" data-es="${esc(p.n)}" style="width:auto;min-height:44px">${[['','Resta fuori'],['ok','Integro'],['man','Danneggiato'],['sma','Mancante']].map(([v,l])=>`<option value="${v}" ${(F.es[p.n]||'')===v?'selected':''}>${l}</option>`).join('')}</select></div>`).join('')}</div></div>`;
  else body+=`<div class="bop-field"><span class="t-label">Quali pezzi</span><div class="mz-pz">${ps.map(p=>`<label><input type="checkbox" value="${esc(p.n)}" ${F.sel.includes(p.n)?'checked':''} data-pick><b>${esc(p.n)}</b>${esc(p.pos)}</label>`).join('')}</div></div>`}
 else{body+=`<div class="bop-card" style="padding-block:4px">${step('n',F.n,av,`${(unit==='casse'?'Quante ':'Quanti ')+unit}${F.k==='rie'?' rientrano':''}<small>${isM(F.da)?'Disponibili in '+esc(M(F.da).nome):'Ora '+esc(M(F.da).nome.toLowerCase())}: ${av} ${unit}${it.t==='cassa'?` (${fmt(av*it.pc)} pezzi)`:''}</small>`)}
  ${rieSplit?step('dn',F.dn,F.n-F.mn,'Danneggiati<small>Vanno in manutenzione</small>')+step('mn',F.mn,F.n-F.dn,'Mancanti<small>Vanno tra gli smarriti</small>'):''}</div>`+note;
  if(rieSplit)body+=`<p class="mz-hint" style="color:#fff">Integri che tornano in ${esc(M(F.a).nome)}: <b>${F.n-F.dn-F.mn}</b> ${unit}.</p>`;
  body+='<div style="height:18px"></div>'}
 if(F.k==='nol')body+=fld('Cliente o evento',`<input class="inp" type="text" id="fcl" value="${esc(F.cl)}" placeholder="Es. Matrimonio a Paestum">`)+
  `<div class="bop-two" style="margin-bottom:18px">${fld('Rientro previsto',`<input class="inp" type="date" id="fret" value="${F.ret}" style="color-scheme:dark">`)}${fld('N. documento <span class="opt">facoltativo</span>',`<input class="inp" type="text" id="fdoc" value="${esc(F.doc)}">`)}</div>`;
 else if(F.k==='man')body+=fld('Cosa va sistemato',`<input class="inp" type="text" id="fpos" value="${esc(F.pos)}" placeholder="Es. gamba da saldare">`);
 else if(F.k==='sma')body+=fld('Note',`<input class="inp" type="text" id="fpos" value="${esc(F.pos)}" placeholder="Es. non rientrato dal servizio del 3 dic">`)+(F.da==='nol'?`<label class="mz-mrow" style="cursor:pointer"><span>Da addebitare al cliente</span><input type="checkbox" id="fadd" ${F.add?'checked':''} class="mz-ck"></label>`:'');
 else body+=fld('Posizione in '+esc(M(F.a).nome),`<input class="inp" type="text" id="fpos" value="${esc(F.pos)}" placeholder="${esc((it.pos&&it.pos[F.a])||'Es. Corsia A, Scaffale 3')}">`);
 body+=`<button class="btn wide" id="ok" style="margin-top:8px">Conferma ${esc(kk.n.toLowerCase())}</button>`;
 sheet('Nuovo movimento',esc(kk.n),body);check();const on=ovq('.bop-chips .bop-chip.on');if(on){const cs=on.parentNode;cs.scrollLeft=on.offsetLeft-cs.clientWidth/2+on.offsetWidth/2}}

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
  BATCH=[]; // tutto il movimento parte in un colpo solo: o si salva tutto o niente
  try{
  const gruppo=split?crypto.randomUUID():null;
  if(it.t==='pezzo'){
   if(split){const g={ok:[],man:[],sma:[]};it.p.forEach(p=>{const e=F.es[p.n];if(p.mag==='nol'&&e)g[e].push(p)});
    const dest={ok:[F.a,'rie',pos],man:['man','man','Danneggiato al rientro'],sma:['sma','sma','Mancante al rientro']};
    for(const e of ['ok','man','sma']){if(!g[e].length)continue;const[to,k,ub]=dest[e];
     await registra({k,art:it.id,da:'nol',a:to,n:g[e].length,units:g[e].map(p=>p.id),gruppo});
     for(const p of g[e])spostaUnita(p.id,LID(to),ub)}}
   else{const ps=it.p.filter(p=>F.sel.includes(p.n));
    await registra({k:F.k,art:it.id,da:F.da,a:F.a,n:ps.length,units:ps.map(p=>p.id),...extra});
    for(const p of ps)spostaUnita(p.id,LID(F.a),note||(isM(F.a)&&isM(F.da)?p.pos:''))}}
  else if(split){const ok=F.n-F.dn-F.mn;
   if(ok){await registra({k:'rie',art:it.id,da:'nol',a:F.a,n:ok,gruppo});if(pos||!it.pos[F.a])await posiziona(it,F.a,pos)}
   if(F.dn){await registra({k:'man',art:it.id,da:'nol',a:'man',n:F.dn,gruppo,nota:'Danneggiati al rientro'});await posiziona(it,'man','Danneggiati al rientro')}
   if(F.mn){await registra({k:'sma',art:it.id,da:'nol',a:'sma',n:F.mn,gruppo,nota:'Mancanti al rientro'});await posiziona(it,'sma','Mancanti al rientro')}}
  else{await registra({k:F.k,art:it.id,da:F.da,a:F.a,n:F.n,...extra});
   if(note||!it.pos[F.a])await posiziona(it,F.a,note||(isM(F.a)&&isM(F.da)?it.pos[F.da]||'':''))}
  const ops=BATCH;BATCH=null;must(await sb.rpc('mz_esegui',{ops}));
  }finally{BATCH=null}
 },`${KN(F.k)} registrato`)}


let toastT;
function toast(msg,err){const o=document.querySelector('.bop-toast');if(o)o.remove();
 const t=document.createElement('div');t.className='bop-toast'+(err?' err':'');t.setAttribute('role','status');
 t.innerHTML=(err?'':'<svg class="tk" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>')+`<span>${esc(msg)}</span>`;
 root.appendChild(t);clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),3200)}

/* ---------- cornice: la barra in alto e il menu sono già nella pagina e restano fermi ---------- */
const MODULI=[{id:'staffing',nome:'Staffing',sub:'Ordini delle strutture',ico:'list',url:'/'},{id:'persone',nome:'Persone',sub:'Chi lavora con noi',ico:'users',url:'/#persone'},{id:'magazzino',nome:'Magazzino',sub:'Noleggio attrezzature',ico:'grid',url:'/magazzino/'}];
const voceEsci=()=>`<button class="mod-it mod-out" role="menuitem" data-logout>${ico('out')}<span><b>Esci</b><small>${esc(ME.nome||ME.email)}</small></span></button>`;
const NAV=[['home','Magazzini','home'],['art','Articoli','box'],['eve','Eventi','cal'],['ges','Gestione','sliders']];
const voce=m=>{const cur=m.id==='magazzino';return `<button class="mod-it${cur?' on':''}" role="menuitem" data-mod="${m.url}">${ico(m.ico)}<span><b>${m.nome}</b><small>${cur?'Aperto ora':m.sub}</small></span>${cur?ico('check'):''}</button>`};
const navBtn=n=>`<button data-v="${n[0]}" class="${S.v===n[0]?'on':''}">${ico(n[2])}${n[1]}</button>`;
function cornice(){
 const r=root.querySelector('.bop-top .top-r'),rit=ritardi().length;
 r.innerHTML=`<button class="who mod-btn" aria-haspopup="menu" aria-label="Cambia sezione" data-moduli><b>${esc(ME.nome||'Gestionale')}</b><span>Magazzino${ico('next')}</span></button>`+
  `<button class="bop-bell${rit?' has':''}" aria-label="${rit?plur(rit,'rientro in ritardo','rientri in ritardo'):'Avvisi'}" data-ritardi>${ico('bell')}${rit?`<i>${rit>9?'9+':rit}</i>`:''}</button>`;
 root.querySelector('.bop-nav-in').innerHTML=`<div class="nav-mod"><div class="mod-lab">Gestionale</div>${MODULI.map(voce).join('')}${voceEsci()}</div>`+
  NAV.slice(0,2).map(navBtn).join('')+`<button class="fab" id="fab" aria-label="Nuovo movimento"><i>${ico('plus')}</i>Nuovo</button>`+NAV.slice(2).map(navBtn).join('')}
function menuModuli(btn){
 const old=root.querySelector('.bop-mod-menu');if(old)return old.remove();
 const b=btn.getBoundingClientRect();
 root.insertAdjacentHTML('beforeend',`<div class="bop-mod-menu" role="menu" style="top:${Math.round(b.bottom+10)}px;right:${Math.max(12,Math.round(innerWidth-b.right))}px"><div class="mod-lab">Gestionale Boffa Eventi</div>${MODULI.map(voce).join('')}${voceEsci()}</div>`)}
function scheletro(){const r=c=>`<i class="sk ${c}"></i>`;
 swapMain(`<main class="bop-main bop-skel" aria-busy="true" aria-label="Caricamento">${r('l1')}${r('t1')}${r('hero')}<div class="sk-row">${r('k')}${r('k')}</div>${r('l1')}${r('row')}${r('row')}${r('row')}</main>`)}
function swapMain(html){const t=document.createElement('template');t.innerHTML=html;const n=t.content.firstElementChild,o=root.querySelector(':scope > .bop-main');o?o.replaceWith(n):root.querySelector('.bop-top').after(n);return n}
let anim=true;
function render(){
 swapMain(`<main class="bop-main${anim?' enter':''}"><div>${{home,art,mov,eve,cod,ges}[S.v]()}</div></main>`);anim=false;
 const nv=S.v==='cod'?'ges':S.v==='mov'?'home':S.v;root.querySelectorAll('.bop-nav [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===nv));
 const rit=ritardi().length,bell=root.querySelector('.bop-bell');
 if(bell&&bell.classList.contains('has')!==!!rit)cornice()}
function go(v){S.v=v;anim=true;render();scrollTo(0,0)}

document.addEventListener('click',e=>{
 const mm=root.querySelector('.bop-mod-menu');if(mm&&!e.target.closest('.bop-mod-menu,[data-moduli]'))mm.remove();
 const t=e.target.closest('button,[data-close],#bg,label');if(!t)return;
 if(t.id==='bg'&&e.target===t)return close();
 if(t.matches('[data-close]'))return close();
 if(t.dataset.moduli!==undefined)return menuModuli(t);
 if(t.dataset.mod){if(t.dataset.mod==='/magazzino/'){if(mm)mm.remove();return}if(mm)mm.remove();root.classList.add('gx-esce');return location.href=t.dataset.mod}
 if(t.dataset.ritardi!==undefined)return ritardiSheet();
 if(t.dataset.v)return go(t.dataset.v);
 if(t.dataset.go){close();return go(t.dataset.go)}
 if(t.id==='fab'){if(!ITEMS.length)return toast('Prima crea un articolo in Gestione',true);return move(F.it&&I(F.it)?null:ITEMS[0].c)}
 if(t.dataset.mag){close();S.mag=t.dataset.mag;S.cat='Tutti';return go('art')}
 if(t.dataset.fm!==undefined){S.mag=t.dataset.fm;return render()}
 if(t.dataset.fc){S.cat=t.dataset.fc;return render()}
 if(t.dataset.it){close();return detail(t.dataset.it)}
 if(t.dataset.print)return stampa(t.dataset.print);
 if(t.hasAttribute('data-evnew'))return evApri(null);
 if(t.dataset.ev){close();return evApri(t.dataset.ev)}
 if(t.dataset.eq){const[i,d]=t.dataset.eq.split(':').map(Number);const r=E.righe[i];r.q=Math.max(0,r.q+d);if(!r.q)E.righe.splice(i,1);return evAgg()}
 if(t.dataset.eadd){E.righe.push({art:t.dataset.eadd,q:1});E.q='';const q=document.getElementById('eq');if(q)q.value='';return evAgg()}
 if(t.id==='esave'&&!t.disabled)return evSalva();
 if(t.hasAttribute('data-eann')){if(!E.ann){E.ann=true;return evSheet()}return evSalva('annullato')}
 if(t.dataset.ecli){const c=CLI.find(x=>x.id===t.dataset.ecli);if(c){E.nome=c.nome;if(c.tel)E.tel=c.tel;if(!E.luogo&&c.ind)E.luogo=c.ind;E.cliOk=true;evSheet();E.cliOk=false}return}
 if(t.hasAttribute('data-carico'))return caricoSheet();
 if(t.dataset.spunta){const sp=spunte();sp[t.dataset.spunta]=!sp[t.dataset.spunta];try{localStorage.setItem(CK(E.id),JSON.stringify(sp))}catch{}return caricoSheet()}
 if(t.hasAttribute('data-stampa-carico'))return stampaCarico();
 if(t.id==='esci-ok'&&!t.disabled){const sp=spunte(),tutte=E.righe.filter(r=>r.q>0).every(r=>sp[r.art]);if(!tutte&&!t.dataset.sicuro){t.dataset.sicuro='1';t.textContent='Non hai spuntato tutto: tocca di nuovo per confermare';return}t.disabled=true;return confermaUscita()}
 if(t.hasAttribute('data-rientro'))return rientroSheet();
 if(t.dataset.rq){const[i,f,d]=t.dataset.rq.split(':');const x=R.righe[+i];x[f]=Math.max(0,x[f]+(+d));return rientroDraw()}
 if(t.id==='rok'&&!t.disabled){t.disabled=true;return confermaRientro()}
 if(t.hasAttribute('data-rfine'))return salva(async()=>{must(await sb.rpc('mz_salva_evento',{ev:evDati('rientrato')}))},'Evento chiuso');
 if(t.hasAttribute('data-fix'))return fixSheet();
 if(t.dataset.fxn){const[c,d]=t.dataset.fxn.split(':');const it=I(c),tot=qIn(it,'man');FX.n[c]=Math.max(1,Math.min(tot,(FX.n[c]||tot)+(+d)));return fixSheet()}
 if(t.dataset.fx){t.disabled=true;const[a,c,u]=t.dataset.fx.split(':');return fixFatto(a,c,u)}
 if(t.dataset.cli)return cliSheet(t.dataset.cli);
 if(t.dataset.cev){const c=CLI.find(x=>x.id===t.dataset.cev);close();evApri(null);Object.assign(E,{nome:c.nome,tel:c.tel,luogo:c.ind});return evSheet()}
 if(t.hasAttribute('data-csave')){if(!CE.nome.trim())return toast('Scrivi il nome',true);return salva(async()=>must(await sb.from('mz_clienti').update({nome:CE.nome.trim(),telefono:CE.tel.trim()||null,indirizzo:CE.ind.trim()||null,note:CE.note.trim()||null}).eq('id',CE.id)),'Cliente salvato')}
 if(t.hasAttribute('data-nogiorno')){S.giorno='';return render()}
 if(t.hasAttribute('data-scan'))return scan();
 if(t.dataset.editpos)return detail(ovq('[data-move]').dataset.move,t.dataset.editpos);
 if(t.dataset.savepos){const it=I(ovq('[data-move]').dataset.move),v=document.getElementById('pos').value.trim(),m=t.dataset.savepos;return salva(()=>posiziona(it,m,v),'Posizione aggiornata',()=>detail(it.c))}
 if(t.dataset.move)return move(t.dataset.move,'tra');
 if(t.dataset.k)return move(null,t.dataset.k);
 if(t.dataset.add)return addSheet(t.dataset.add);
 if(t.dataset.ren){const[k,id]=t.dataset.ren.split(':');return renSheet(k,id)}
 if(t.dataset.saveren){const[k,id]=t.dataset.saveren.split(':'),v=document.getElementById('rn').value.trim();if(!v)return toast('Scrivi un nome',true);return salva(async()=>{if(k==='mag')must(await sb.from('luoghi').update({nome:v}).eq('id',id));else must(await sb.from('causali').update({nome:v}).eq('id',CAU.find(x=>x.id===id).uuid))},'Salvato')}
 if(t.dataset.saveadd){const v=document.getElementById('rn').value.trim();if(!v)return toast('Scrivi un nome',true);
  if(t.dataset.saveadd==='mag'){if(MAG.some(m=>m.nome.toLowerCase()===v.toLowerCase()))return toast('Nome già usato',true);return salva(async()=>must(await sb.from('luoghi').insert({nome:v,tipo:'magazzino',ordine:MAG.length+1})),'Magazzino aggiunto')}
  const sg=(document.getElementById('rs').value.trim().toUpperCase().replace(/[^A-Z]/g,'')||sig3(v)).padEnd(3,'X').slice(0,3);if(CAT.includes(v)||Object.values(SIG).includes(sg))return toast('Nome o sigla già usati',true);
  return salva(async()=>must(await sb.from('categorie').insert({nome:v,sigla:sg,ordine:CAT.length+1})),'Categoria aggiunta')}
 if(t.dataset.gt){G.t=t.dataset.gt;return artSheet()}
 if(t.dataset.saveart!==undefined)return saveArt();
 if(t.dataset.exp!==undefined)return exportSheet();
 if(t.dataset.logout!==undefined)return esci();
 if(t.dataset.st){const[id,d]=t.dataset.st.split(':');F[id]=Math.max(id==='n'?1:0,(+F[id]||0)+(+d));return move()}
 if(t.id==='ok'&&!t.disabled){t.disabled=true;return doMove()}
});
document.addEventListener('change',e=>{const t=e.target;
 if(t.id==='fit')return move(t.value);
 if(t.id==='fda'){F.da=t.value;F.sel=[];F.es={};F.dn=0;F.mn=0;return move()}
 if(t.id==='fa'){F.a=t.value;return move()}
 if(['n','dn','mn'].includes(t.id)){F[t.id]=+t.value||0;return move()}
 if(t.matches('[data-pick]')){F.sel=[...root.querySelectorAll('[data-pick]:checked')].map(x=>x.value);return check()}
 if(t.dataset.es!==undefined){F.es[t.dataset.es]=t.value;return check()}
 if(t.id==='fadd')F.add=t.checked;
 if(t.id==='fret')F.ret=t.value;
 if(t.id==='edal'||t.id==='eal'){E[t.id.slice(1)]=t.value;if(t.id==='edal'&&(!E.al||E.al<E.dal)){E.al=E.dal;const a=document.getElementById('eal');if(a)a.value=E.al}return setTimeout(evAgg,0)}
 if(t.dataset.eqi!==undefined){const r=E.righe[+t.dataset.eqi];r.q=Math.max(0,+t.value||0);if(!r.q)E.righe.splice(+t.dataset.eqi,1);return setTimeout(evAgg,0)}
 if(t.id==='fgiorno'){S.giorno=t.value;return render()}
 if(t.id==='rdest')R.dest=t.value;
 if(t.dataset.rpz){const[i,u]=t.dataset.rpz.split(':');R.righe[+i].es[u]=t.value}
 if(t.id==='fxdest')FX.dest=t.value;
 if(t.dataset.cau){const k=CAU.find(x=>x.id===t.dataset.cau),on=t.checked;return salva(async()=>must(await sb.from('causali').update({attiva:on}).eq('id',k.uuid)),on?'Causale attivata':'Causale spenta')}
 if(t.id==='gc'){G.cat=t.value;return artSheet()}
 if(t.id==='gct'){G.ct=t.value;return artSheet()}
});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='q'){S.q=t.value;const p=t.selectionStart;render();const n=document.getElementById('q');n.focus();n.setSelectionRange(p,p)}
 if(['n','dn','mn'].includes(t.id)){F[t.id]=+t.value||0;check()}
 if(t.id==='fpos')F.pos=t.value;
 if(t.id==='fdoc')F.doc=t.value;
 if(t.id==='enome'){E.nome=t.value;const b=document.getElementById('ecli');if(b)b.innerHTML=evCli()}
 if(t.id==='etel')E.tel=t.value;
 if(t.id==='cnome')CE.nome=t.value;if(t.id==='ctel')CE.tel=t.value;if(t.id==='cind')CE.ind=t.value;if(t.id==='cnote')CE.note=t.value;if(t.id==='eluogo')E.luogo=t.value;if(t.id==='enote')E.note=t.value;
 if(t.id==='eq'){E.q=t.value;const b=document.getElementById('eris');if(b)b.innerHTML=evRis()}
 if(t.id==='fcl'){F.cl=t.value;check()}
 if(t.id==='gn'||t.id==='gs'){if(t.id==='gn')G.nome=t.value;else G.sg=t.value.toUpperCase().replace(/[^A-Z]/g,'');const gs=document.getElementById('gs');if(gs)gs.placeholder=sigN(G.nome);document.getElementById('gcode').textContent=code();document.getElementById('gdup').textContent=ITEMS.some(i=>i.c===code())?'già usato, cambia la sigla':''}
 if(t.id==='gpc')G.pc=+t.value||1;
 if(t.dataset.gq)G.q[t.dataset.gq]=Math.max(0,+t.value||0);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();const mm=root.querySelector('.bop-mod-menu');if(mm)mm.remove()}});

// ---------------- Database ----------------
function must(r){if(r.error)throw new Error(r.error.message);return r.data}
const UID=uuid=>{const l=LUO[uuid];if(!l)return null;if(l.tipo==='magazzino')return l.id;return l.tipo==='dismesso'?'dis':TIPO2ST[l.tipo]};
const LID=ui=>{if(isM(ui))return ui;if(ui==='dis')return DIS&&DIS.uuid;const s=ST.find(x=>x.id===ui);return s&&s.uuid};
const DT=d=>{const x=new Date(d),oggi=new Date();if(x.toDateString()===oggi.toDateString())return 'oggi';return x.toLocaleDateString('it-IT',{day:'numeric',month:'short'})};

const MK='gx-cache-magazzino';
async function load(){
 const q=await Promise.all([
  sb.from('luoghi').select('*').order('ordine'),
  sb.from('categorie').select('*').eq('attivo',true).order('ordine').order('nome'),
  sb.from('articoli').select('*').eq('attivo',true).order('codice'),
  sb.from('unita').select('*').eq('attivo',true).order('codice'),
  sb.from('ubicazioni').select('*'),
  sb.from('causali').select('*').order('ordine'),
  sb.from('giacenze').select('*'),
  sb.from('movimenti').select('*,movimenti_unita(unita_id)').order('data',{ascending:false}).limit(300),
  sb.from('mz_eventi').select('*,mz_eventi_righe(articolo_id,quantita)').gte('al',new Date(Date.now()-90*864e5).toISOString().slice(0,10)).order('dal'),
  sb.from('mz_clienti').select('*').order('nome')]);
 const raw=q.map(must),js=JSON.stringify(raw);load.t=Date.now();
 if(js===load.ultimo)return false; // niente di nuovo: non si ridisegna
 load.ultimo=js;try{localStorage.setItem(MK,js)}catch{}
 build(raw);return true}
/* l'ultima copia salvata su questo dispositivo: la pagina si apre subito e poi si aggiorna */
function daCopia(){try{const js=localStorage.getItem(MK);if(!js)return false;load.ultimo=js;build(JSON.parse(js));return true}catch{return false}}
function build(raw){
 const [lu,ca,ar,un,ub,cau,gi,mv,ev=[],cl=[]]=raw;
 CLI=cl.map(c=>({id:c.id,nome:c.nome,tel:c.telefono||'',ind:c.indirizzo||'',note:c.note||''}));
 EVE=ev.map(e=>({id:e.id,nome:e.nome,luogo:e.luogo,dal:e.dal,al:e.al,note:e.note,stato:e.stato,tel:e.telefono||'',cliente:e.cliente_id,righe:(e.mz_eventi_righe||[]).map(r=>({art:r.articolo_id,q:r.quantita}))}));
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
  const dd=new Date(m.data);return {d:DT(m.data),d1:dd.toDateString()===new Date().toDateString()?'Oggi':MM[dd.getMonth()].slice(0,3),d2:String(dd.getDate()),ri:m.rientro_previsto,cl:m.cliente_evento,k:(CAU.find(k=>k.uuid===m.causale_id)||{}).id,it:a?a.codice:'',da:m.da_luogo_id?UID(m.da_luogo_id):null,a:m.a_luogo_id?UID(m.a_luogo_id):'dis',txt}}).filter(m=>m.it);
}

// Un movimento nel database (con le unità, per gli articoli seguiti pezzo per pezzo).
// Durante un movimento le operazioni si raccolgono in BATCH e partono insieme (funzione mz_esegui del database).
let BATCH=null;
function spostaUnita(id,luogo,ub){BATCH.push({tipo:'unita',id,luogo_id:luogo,ubicazione:ub||''})}
async function registra({k,art,da,a,n,units=[],gruppo=null,cliente=null,rientro=null,doc=null,add=false,nota=null}){
 const cau=CAU.find(x=>x.id===k);if(!cau)throw new Error('Causale '+k+' mancante');
 if(BATCH){BATCH.push({tipo:'mov',causale_id:cau.uuid,articolo_id:art,da_luogo_id:da?LID(da):'',a_luogo_id:a?LID(a):'',quantita:n,gruppo_id:gruppo||'',cliente_evento:cliente||'',rientro_previsto:rientro||'',documento:doc||'',addebito_cliente:!!add,nota:nota||'',utente:ME.email,unita:units});return}
 const row=must(await sb.from('movimenti').insert({causale_id:cau.uuid,articolo_id:art,da_luogo_id:da?LID(da):null,a_luogo_id:a?LID(a):null,quantita:n,gruppo_id:gruppo,cliente_evento:cliente||null,rientro_previsto:rientro||null,documento:doc||null,addebito_cliente:!!add,nota:nota||null,utente:ME.email}).select('id').single());
 if(units.length)must(await sb.from('movimenti_unita').insert(units.map(u=>({movimento_id:row.id,unita_id:u}))));
}
async function posiziona(it,m,testo){if(BATCH){BATCH.push({tipo:'pos',articolo_id:it.id,luogo_id:LID(m),ubicazione:testo||''});return}must(await sb.from('ubicazioni').upsert({articolo_id:it.id,luogo_id:LID(m),ubicazione:testo||null},{onConflict:'articolo_id,luogo_id'}))}

// Salva, ricarica i dati e ridisegna. Se qualcosa va storto lo dice, senza perdere nulla.
async function salva(fn,msg,dopo){
 try{await fn();await load();close();render();if(dopo)dopo();toast(msg)}
 catch(e){console.error(e);toast('Non salvato: '+(e.message||'errore'),true);const b=document.getElementById('ok');if(b)b.disabled=false}
}


// ---------------- Accesso (comune a tutto il gestionale) ----------------
function splashOut(){const sp=document.getElementById('bop-splash');if(!sp||sp.dataset.out)return;sp.dataset.out='1';
 setTimeout(()=>{sp.classList.add('out');setTimeout(()=>sp.remove(),600)},Math.max(0,(+sp.dataset.t0||0)+3100-performance.now()))}
accesso({ruoli:['amministratore','magazzino'],vai:{struttura:'/area/',ordini:'/'},pronto:async({session,profilo})=>{
 ME={nome:profilo.nome,email:session.user.email,ruolo:profilo.ruolo};
 const copia=daCopia();
 cornice();if(copia){render();splashOut()}else scheletro();
 try{if(await load()||!copia){cornice();render()}}
 catch(e){console.error(e);if(!copia)swapMain(`<main class="bop-main"><div class="bop-gate" style="padding-top:12vh"><h1>Non disponibile</h1><p>Non riesco a caricare i dati.</p><div style="margin-top:24px"><button class="btn ghost" onclick="location.reload()">Riprova</button></div></div></main>`);else toast('Senza rete: stai vedendo gli ultimi dati',true)}
 splashOut();prepara(['/','/ordini/app.min.js?v=8cd8069f50']);
 // aperto da un'etichetta: si va subito all'articolo
 const qe=new URLSearchParams(location.search).get('ev');if(qe){history.replaceState(null,'',location.pathname);S.v='eve';render();if(EVE.some(e=>e.id===qe))evApri(qe)}
 const qa=new URLSearchParams(location.search).get('a');if(qa){history.replaceState(null,'',location.pathname);const it=daCodice(qa);if(it)detail(it.c);else toast('Codice non trovato: '+qa,true)}
 // tornando sulla pagina dopo un po', i dati si aggiornano da soli
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-(load.t||0)>30000&&!root.querySelector('.bop-sheet-bg'))load().then(n=>{if(n){cornice();render()}}).catch(()=>{})})}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
