// Mojo Studios: Compose assignments: the built-in composing challenges (goals, progress, Bux), the chooser gate and checklist panel.
import { Cmp } from '../../app/cmp.js';

  Cmp.ASSIGNMENTS=[
    {id:'waltz', title:'Waltz in 3/4', emoji:'💃', bonus:50,
     prompt:'Write a gentle waltz — 3/4 time, count 1‑2‑3, 1‑2‑3.',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'m6',    label:'Make it at least 6 measures', reward:10, t:'minMeasures', a:6},
      {id:'ts34',  label:'Use 3/4 time', reward:10, t:'timeSig', a:[3,4]},
      {id:'keyG',  label:'Write it in G major', reward:10, t:'key', a:'G'},
      {id:'n8',    label:'Add at least 8 notes', reward:10, t:'minNotes', a:8},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'p5',    label:'Use at least 5 different pitches', reward:10, t:'distinctPitches', a:5},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'march', title:'March in B♭', emoji:'🥁', bonus:50,
     prompt:'Compose a bold march in B‑flat major and common time (4/4).',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts44',  label:'Use 4/4 time', reward:10, t:'timeSig', a:[4,4]},
      {id:'keyBb', label:'Write it in B♭ major', reward:10, t:'key', a:'B♭'},
      {id:'m8',    label:'Make it exactly 8 measures', reward:10, t:'exactMeasures', a:8},
      {id:'n12',   label:'Add at least 12 notes', reward:10, t:'minNotes', a:12},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'s16',   label:'Use a sixteenth note', reward:10, t:'value', a:16},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'p6',    label:'Use at least 6 different pitches', reward:10, t:'distinctPitches', a:6},
      {id:'tempo', label:'Set a brisk tempo (100+)', reward:10, t:'tempoMin', a:100},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'duet', title:'Two‑Part Duet in 6/4', emoji:'🎻', bonus:50,
     prompt:'Write a duet — two parts that play together — in 6/4 time and F major.',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts64',  label:'Use 6/4 time', reward:10, t:'timeSig', a:[6,4]},
      {id:'m4',    label:'Make it at least 4 measures', reward:10, t:'minMeasures', a:4},
      {id:'parts2',label:'Add a second part', reward:10, t:'minParts', a:2},
      {id:'keyF',  label:'Write it in F major', reward:10, t:'key', a:'F'},
      {id:'n14',   label:'Add at least 14 notes in all', reward:10, t:'minNotes', a:14},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'trip',  label:'Use a triplet', reward:10, t:'triplet'},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'p7',    label:'Use at least 7 different pitches', reward:10, t:'distinctPitches', a:7},
      {id:'tie',   label:'Use a tie', reward:10, t:'tie'}
     ]},
    {id:'spooky', title:'Spooky Sonata', emoji:'🎃', bonus:50,
     prompt:'Write something eerie and slow — perfect for a haunted house.',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts44',  label:'Use 4/4 time', reward:10, t:'timeSig', a:[4,4]},
      {id:'keyDb', label:'Write it in D♭ major (dark & mysterious)', reward:10, t:'key', a:'D♭'},
      {id:'m8',    label:'Make it at least 8 measures', reward:10, t:'minMeasures', a:8},
      {id:'n14',   label:'Add at least 14 notes', reward:10, t:'minNotes', a:14},
      {id:'slow',  label:'Set a slow, creepy tempo (80 or less)', reward:10, t:'tempoMax', a:80},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'rest',  label:'Use a rest (spooky silence!)', reward:10, t:'rest'},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'tie',   label:'Use a tie (let it ring…)', reward:10, t:'tie'},
      {id:'p7',    label:'Use at least 7 different pitches', reward:10, t:'distinctPitches', a:7}
     ]},
    {id:'rocket', title:'Rocket Rondo', emoji:'🚀', bonus:50,
     prompt:'Blast off with a fast, zippy tune full of quick notes!',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts24',  label:'Use 2/4 time', reward:10, t:'timeSig', a:[2,4]},
      {id:'keyA',  label:'Write it in A major', reward:10, t:'key', a:'A'},
      {id:'m6',    label:'Make it at least 6 measures', reward:10, t:'minMeasures', a:6},
      {id:'n16',   label:'Add at least 16 notes', reward:10, t:'minNotes', a:16},
      {id:'fast',  label:'Set a blazing tempo (130+)', reward:10, t:'tempoMin', a:130},
      {id:'s16',   label:'Use a sixteenth note (zoom!)', reward:10, t:'value', a:16},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'p6',    label:'Use at least 6 different pitches', reward:10, t:'distinctPitches', a:6},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'jazz', title:'Jazzy Jamboree', emoji:'🎷', bonus:50,
     prompt:'Get swingin\'! Use triplets and ties for that cool jazz feel.',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts44',  label:'Use 4/4 time', reward:10, t:'timeSig', a:[4,4]},
      {id:'keyBb', label:'Write it in B♭ major', reward:10, t:'key', a:'B♭'},
      {id:'m8',    label:'Make it at least 8 measures', reward:10, t:'minMeasures', a:8},
      {id:'n15',   label:'Add at least 15 notes', reward:10, t:'minNotes', a:15},
      {id:'trip',  label:'Use a triplet (that swing!)', reward:10, t:'triplet'},
      {id:'tie',   label:'Use a tie', reward:10, t:'tie'},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'p7',    label:'Use at least 7 different pitches', reward:10, t:'distinctPitches', a:7},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'anthem', title:'Epic Anthem', emoji:'🏔️', bonus:50,
     prompt:'A grand, powerful anthem in two parts. Make it soar!',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts44',  label:'Use 4/4 time', reward:10, t:'timeSig', a:[4,4]},
      {id:'keyEb', label:'Write it in E♭ major (heroic!)', reward:10, t:'key', a:'E♭'},
      {id:'m8',    label:'Make it exactly 8 measures', reward:10, t:'exactMeasures', a:8},
      {id:'parts2',label:'Add a second part (harmony!)', reward:10, t:'minParts', a:2},
      {id:'n18',   label:'Add at least 18 notes in all', reward:10, t:'minNotes', a:18},
      {id:'w',     label:'Use a whole note (big & bold)', reward:10, t:'value', a:1},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'p8',    label:'Use at least 8 different pitches', reward:10, t:'distinctPitches', a:8},
      {id:'tempo', label:'Set a strong tempo (100+)', reward:10, t:'tempoMin', a:100},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'lullaby', title:'Lullaby Lagoon', emoji:'🌙', bonus:50,
     prompt:'A soft, gentle lullaby to drift off to. Keep it calm and slow.',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts34',  label:'Use 3/4 time (rocking feel)', reward:10, t:'timeSig', a:[3,4]},
      {id:'keyF',  label:'Write it in F major', reward:10, t:'key', a:'F'},
      {id:'m6',    label:'Make it at least 6 measures', reward:10, t:'minMeasures', a:6},
      {id:'n12',   label:'Add at least 12 notes', reward:10, t:'minNotes', a:12},
      {id:'slow',  label:'Set a sleepy tempo (90 or less)', reward:10, t:'tempoMax', a:90},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'p5',    label:'Use at least 5 different pitches', reward:10, t:'distinctPitches', a:5},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'pixel', title:'Pixel Parade', emoji:'🎮', bonus:50,
     prompt:'A bouncy video-game march full of peppy quick notes.',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts24',  label:'Use 2/4 time', reward:10, t:'timeSig', a:[2,4]},
      {id:'keyG',  label:'Write it in G major', reward:10, t:'key', a:'G'},
      {id:'m8',    label:'Make it at least 8 measures', reward:10, t:'minMeasures', a:8},
      {id:'n16',   label:'Add at least 16 notes', reward:10, t:'minNotes', a:16},
      {id:'s16',   label:'Use a sixteenth note', reward:10, t:'value', a:16},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'brisk', label:'Set a peppy tempo (120+)', reward:10, t:'tempoMin', a:120},
      {id:'p6',    label:'Use at least 6 different pitches', reward:10, t:'distinctPitches', a:6},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'blues', title:'Blues Boogie', emoji:'🎸', bonus:50,
     prompt:'Lay down a bluesy groove with swinging triplets and ties.',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts44',  label:'Use 4/4 time', reward:10, t:'timeSig', a:[4,4]},
      {id:'keyEb', label:'Write it in E♭ major', reward:10, t:'key', a:'E♭'},
      {id:'m8',    label:'Make it at least 8 measures', reward:10, t:'minMeasures', a:8},
      {id:'n15',   label:'Add at least 15 notes', reward:10, t:'minNotes', a:15},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'trip',  label:'Use a triplet (bluesy swing!)', reward:10, t:'triplet'},
      {id:'tie',   label:'Use a tie', reward:10, t:'tie'},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'p7',    label:'Use at least 7 different pitches', reward:10, t:'distinctPitches', a:7},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'galaxy', title:'Galactic Groove', emoji:'🛸', bonus:50,
     prompt:'Explore odd meter! Write in 5/4 — count 1‑2‑3‑4‑5.',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts54',  label:'Use 5/4 time (spacey odd meter!)', reward:10, t:'timeSig', a:[5,4]},
      {id:'keyA',  label:'Write it in A major', reward:10, t:'key', a:'A'},
      {id:'m5',    label:'Make it at least 5 measures', reward:10, t:'minMeasures', a:5},
      {id:'n12',   label:'Add at least 12 notes', reward:10, t:'minNotes', a:12},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'p6',    label:'Use at least 6 different pitches', reward:10, t:'distinctPitches', a:6},
      {id:'brisk', label:'Set a driving tempo (110+)', reward:10, t:'tempoMin', a:110},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'tiny', title:'Tiny Treble', emoji:'🐭', bonus:50,
     prompt:'A short and sweet beginner tune. Small but mighty!',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts24',  label:'Use 2/4 time', reward:10, t:'timeSig', a:[2,4]},
      {id:'keyC',  label:'Write it in C major', reward:10, t:'key', a:'C'},
      {id:'m4',    label:'Make it exactly 4 measures', reward:10, t:'exactMeasures', a:4},
      {id:'n6',    label:'Add at least 6 notes', reward:10, t:'minNotes', a:6},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'p4',    label:'Use at least 4 different pitches', reward:10, t:'distinctPitches', a:4},
      {id:'slow',  label:'Keep a gentle tempo (100 or less)', reward:10, t:'tempoMax', a:100},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'fanfare', title:'Royal Fanfare', emoji:'👑', bonus:50,
     prompt:'A regal two-part fanfare fit for a king. Make it majestic!',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts44',  label:'Use 4/4 time', reward:10, t:'timeSig', a:[4,4]},
      {id:'keyD',  label:'Write it in D major', reward:10, t:'key', a:'D'},
      {id:'m8',    label:'Make it exactly 8 measures', reward:10, t:'exactMeasures', a:8},
      {id:'parts2',label:'Add a second part', reward:10, t:'minParts', a:2},
      {id:'n16',   label:'Add at least 16 notes in all', reward:10, t:'minNotes', a:16},
      {id:'w',     label:'Use a whole note (grand & bold)', reward:10, t:'value', a:1},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'p7',    label:'Use at least 7 different pitches', reward:10, t:'distinctPitches', a:7},
      {id:'brisk', label:'Set a proud tempo (100+)', reward:10, t:'tempoMin', a:100}
     ]},
    {id:'jig', title:'Jig Jamboree', emoji:'🍀', bonus:50,
     prompt:'A bouncy Irish jig in compound 6/8 time. Get those toes tapping!',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts68',  label:'Use 6/8 time (compound meter!)', reward:10, t:'timeSig', a:[6,8]},
      {id:'keyG',  label:'Write it in G major', reward:10, t:'key', a:'G'},
      {id:'m6',    label:'Make it at least 6 measures', reward:10, t:'minMeasures', a:6},
      {id:'n14',   label:'Add at least 14 notes', reward:10, t:'minNotes', a:14},
      {id:'e',     label:'Use an eighth note', reward:10, t:'value', a:8},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'q',     label:'Use a quarter note', reward:10, t:'value', a:4},
      {id:'rest',  label:'Use a rest', reward:10, t:'rest'},
      {id:'p6',    label:'Use at least 6 different pitches', reward:10, t:'distinctPitches', a:6},
      {id:'brisk', label:'Set a lively tempo (100+)', reward:10, t:'tempoMin', a:100},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]},
    {id:'mystery', title:'Midnight Mystery', emoji:'🕵️', bonus:50,
     prompt:'A slow, suspenseful detective theme. Keep them guessing…',
     reqs:[
      {id:'title', label:'Give your piece a title', reward:10, t:'title'},
      {id:'ts34',  label:'Use 3/4 time', reward:10, t:'timeSig', a:[3,4]},
      {id:'keyBb', label:'Write it in B♭ major', reward:10, t:'key', a:'B♭'},
      {id:'m8',    label:'Make it at least 8 measures', reward:10, t:'minMeasures', a:8},
      {id:'n12',   label:'Add at least 12 notes', reward:10, t:'minNotes', a:12},
      {id:'slow',  label:'Set a slow, sneaky tempo (76 or less)', reward:10, t:'tempoMax', a:76},
      {id:'tie',   label:'Use a tie', reward:10, t:'tie'},
      {id:'dot',   label:'Use a dotted note', reward:10, t:'dotted'},
      {id:'rest',  label:'Use a rest (dramatic pause!)', reward:10, t:'rest'},
      {id:'h',     label:'Use a half note', reward:10, t:'value', a:2},
      {id:'p6',    label:'Use at least 6 different pitches', reward:10, t:'distinctPitches', a:6},
      {id:'fill',  label:'Fill every measure (no empty ones)', reward:10, t:'noEmptyMeasures'}
     ]}
  ];
  Cmp._normKey=function(s){ return String(s||'').replace(/b/g,'♭').replace(/#/g,'♯').trim(); };
  Cmp._composeCtx=function(){
    const parts=this.parts||[]; let all=[]; parts.forEach(p=>{ (p.notes||[]).forEach(n=>all.push(n)); });
    const pitched=all.filter(n=>!(n.rest||n.p==='REST'));
    const ts=this.ts||{}; const titleEl=document.getElementById('c-title'); const title=((titleEl&&titleEl.value)||'').trim();
    return {parts, all, pitched, ts, cap:ts.cap||8, key:this._legacyKeysig||{}, measures:this.totalMeasures||0, tempo:this.tempo||0, title};
  };
  Cmp._reqMet=function(r,c){
    switch(r.t){
      case 'title': return !!c.title && !/^untitled/i.test(c.title);
      case 'minMeasures': return c.measures>=r.a;
      case 'exactMeasures': return c.measures===r.a;
      case 'timeSig': return c.ts.b===r.a[0] && c.ts.v===r.a[1];
      case 'key': return this._normKey(c.key.name)===this._normKey(r.a);
      case 'minNotes': return c.pitched.length>=r.a;
      case 'value': return c.pitched.some(n=>n.d===r.a);
      case 'rest': return c.all.some(n=>n.rest||n.p==='REST');
      case 'dotted': return c.all.some(n=>n.dot===true);
      case 'triplet': return c.all.some(n=>n.triplet===true);
      case 'tie': return c.all.some(n=>n.tied===true);
      case 'minParts': return c.parts.length>=r.a;
      case 'tempoMin': return c.tempo>=r.a;
      case 'tempoMax': return c.tempo<=r.a;
      case 'distinctPitches': { const s={}; c.pitched.forEach(n=>{ if(n.p)s[n.p]=1; }); return Object.keys(s).length>=r.a; }
      case 'noEmptyMeasures': { if(!c.measures) return false; const seen={}; c.pitched.forEach(n=>{ seen[Math.floor((n.startBeat8||0)/(c.cap||8))]=1; }); for(let m=0;m<c.measures;m++){ if(!seen[m]) return false; } return true; }
      default: return false;
    }
  };
  Cmp._asgnById=function(id){ return this.ASSIGNMENTS.filter(a=>a.id===id)[0]||null; };
  Cmp._activeAsgnId=function(){ try{ return localStorage.getItem('melodia:asgnActive')||''; }catch(e){ return ''; } };
  Cmp._asgnClaim=function(){ try{ return JSON.parse(localStorage.getItem('melodia:asgnClaim')||'{}')||{}; }catch(e){ return {}; } };
  Cmp._saveAsgnClaim=function(o){ try{ localStorage.setItem('melodia:asgnClaim',JSON.stringify(o)); }catch(e){} };
  Cmp._asgnProgress=function(a){ const ac=this._asgnClaim()[a.id]||{}; let done=0; a.reqs.forEach(r=>{ if(ac[r.id])done++; }); return {done,total:a.reqs.length,all:!!ac._all}; };
  Cmp._checkAssignment=function(){
    const id=this._activeAsgnId(); if(!id) return;
    const a=this._asgnById(id); if(!a) return;
    const c=this._composeCtx(); const claim=this._asgnClaim(); const ac=claim[id]||(claim[id]={});
    let paid=0, names=[];
    a.reqs.forEach(r=>{ if(this._reqMet(r,c) && !ac[r.id]){ ac[r.id]=1; paid+=r.reward; names.push(r.label); } });
    let bonus=0;
    if(a.reqs.every(r=>ac[r.id]) && !ac._all){ ac._all=1; bonus=a.bonus; }
    this._saveAsgnClaim(claim);
    if(paid>0) this.addBux(paid,'📋 '+a.title,{ic:'📋',title:'+'+paid+' Bux!',sub:names.length>1?(names.length+' goals done!'):names[0]});
    if(bonus>0) this.addBux(bonus,'🏆 '+a.title,{ic:'🏆',title:'+'+bonus+' Bonus Bux!',sub:'Every goal complete — amazing work!'});
    this._renderAsgnPanel();
  };
  Cmp._openComposeGate=function(){
    const gate=document.getElementById('asgn-gate'); if(!gate) return;
    if(gate.parentElement!==document.body) document.body.appendChild(gate);
    const body=document.getElementById('asgn-gate-body'); if(!body) return;
    const active=this._activeAsgnId();
    let h=`<button class="gate-card${active===''?' on':''}" onclick="Cmp.chooseFree()"><span class="gate-ic">🎨</span><span class="gate-body"><span class="gate-t">Free Compose</span><span class="gate-s">Create anything you imagine. Saving still earns Bux!</span></span></button>`;
    h+=`<div class="gate-sub">Assignments · earn Bux for each goal you finish</div>`;
    this.ASSIGNMENTS.forEach(a=>{ const pr=this._asgnProgress(a); const tot=a.reqs.reduce((s,r)=>s+r.reward,0)+a.bonus;
      h+=`<button class="gate-card asgn${active===a.id?' on':''}" onclick="Cmp.chooseAssignment('${a.id}')"><span class="gate-ic">${a.emoji}</span><span class="gate-body"><span class="gate-t">${a.title}${pr.all?' ✅':''}</span><span class="gate-s">${a.prompt}</span><span class="gate-meta">${pr.done}/${pr.total} goals · up to <i class="coin"></i> ${tot}</span></span></button>`; });
    body.innerHTML=h; gate.classList.add('on');
  };
  Cmp.closeAsgnGate=function(){ document.getElementById('asgn-gate')?.classList.remove('on'); };
  Cmp.chooseFree=function(){ try{localStorage.setItem('melodia:asgnActive','');}catch(e){} this.closeAsgnGate(); this._renderAsgnPanel(); };
  Cmp.chooseAssignment=function(id){ try{localStorage.setItem('melodia:asgnActive',id);}catch(e){} this.closeAsgnGate(); this._renderAsgnPanel(); this._checkAssignment(); };
  Cmp._renderAsgnPanel=function(){
    const view=document.getElementById('view-compose'); if(!view) return;
    let panel=document.getElementById('asgn-panel');
    const id=this._activeAsgnId(); const a=id?this._asgnById(id):null;
    if(!a){ if(panel)panel.remove(); return; }
    if(!panel){ panel=document.createElement('div'); panel.id='asgn-panel'; view.insertBefore(panel, view.firstChild); }
    const c=this._composeCtx(); const ac=this._asgnClaim()[id]||{}; const collapsed=this._asgnPanelCollapsed;
    let earned=0; a.reqs.forEach(r=>{ if(ac[r.id])earned+=r.reward; }); if(ac._all)earned+=a.bonus;
    const rows=a.reqs.map(r=>{ const met=!!ac[r.id]; const live=this._reqMet(r,c); const cls=met?'done':(live?'live':''); const mark=(met||live)?'✓':'○';
      return `<div class="ap-req ${cls}"><span class="ap-mark">${mark}</span><span class="ap-lbl">${r.label}</span><span class="ap-rew"><i class="coin"></i> ${r.reward}</span></div>`; }).join('');
    const pr=this._asgnProgress(a);
    panel.innerHTML=`<div class="ap-head" onclick="Cmp.toggleAsgnPanel()"><span class="ap-emoji">${a.emoji}</span><span class="ap-title">${a.title}</span><span class="ap-prog">${pr.done}/${pr.total}${pr.all?' 🏆':''}</span><span class="ap-caret">${collapsed?'▸':'▾'}</span></div>`
      +(collapsed?'':`<div class="ap-prompt">${a.prompt}</div><div class="ap-reqs">${rows}</div><div class="ap-foot"><span>Earned <i class="coin"></i> ${earned}</span><span class="ap-bonus">All‑done bonus <i class="coin"></i> ${a.bonus}</span></div><div class="ap-actions"><button class="ap-check" onclick="Cmp._checkAssignment()">Check my work</button><button class="ap-switch" onclick="Cmp._openComposeGate()">Switch</button></div>`);
  };
  Cmp.toggleAsgnPanel=function(){ this._asgnPanelCollapsed=!this._asgnPanelCollapsed; this._renderAsgnPanel(); };
