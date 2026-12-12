// Mojo Studios: Learn: topics, rounds, quizzes, lessons, records, rewards.
// Methods of the main app object (Cmp); `this` is Cmp.
import { LEARN_DATA } from '../../data/learn-data.js';
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  openModule(topic){
    const m=document.getElementById('learn-modules-'+topic);
    if(m) m.classList.add('open');
  },
  closeModule(){
    document.querySelectorAll('.learn-modules.open').forEach(m=>m.classList.remove('open'));
    this.closeLesson();
  },

  openRoundPicker(moduleId){
    const mod=LEARN_DATA[moduleId]; if(!mod||!mod.rounds) return;
    const picker=document.getElementById('lm-round-picker'); if(!picker) return;
    // Find the parent topic to inherit color theme
    let theme={c1:'#3b82f6',c2:'#1e40af',emoji:mod.title?'🎼':'🎯',title:mod.title||'Choose a round'};
    Object.keys(this._topicMap).forEach(tid=>{
      const t=this._topicMap[tid];
      if(t.modules && t.modules.some(m=>m.id===moduleId)){
        theme.c1=t.c1; theme.c2=t.c2;
        const found=t.modules.find(m=>m.id===moduleId);
        if(found && found.emoji) theme.emoji=found.emoji;
        if(found && found.title) theme.title=found.title;
      }
    });
    const panel=picker.querySelector('#lm-picker-panel');
    if(panel){ panel.style.setProperty('--c1',theme.c1); panel.style.setProperty('--c2',theme.c2); }
    const emoji=picker.querySelector('#lm-picker-emoji');
    const title=picker.querySelector('#lm-picker-title');
    if(emoji) emoji.textContent=theme.emoji;
    if(title) title.textContent=theme.title;
    const grid=picker.querySelector('#lm-picker-grid');
    const esc=(s)=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    let html='';
    const mb=(this._missedBank()||{})[moduleId]||[];
    if(mb.length){
      const n=Math.min(10,mb.length), rb=Math.min(5,n);
      html+=`<button class="lh-mod-card" style="border-color:#f5c518" onclick="Cmp.openMissedReview('${moduleId}')">
        <div class="lh-mod-emoji">🔁</div>
        <div class="lh-mod-text">
          <div class="lh-mod-title">Missed Review</div>
          <div style="font-size:11px;opacity:.75">${mb.length} question${mb.length===1?'':'s'} to master · earn up to +${rb} <i class="coin"></i></div>
        </div>
        <div class="lh-mod-arrow">▸</div>
      </button>`;
    }
    Object.keys(mod.rounds).forEach(rid=>{
      if(rid==='__missed')return;
      const r=mod.rounds[rid];
      const rec=this._getRecord(moduleId,rid);
      const recHTML = rec!=null ? `<div class="lm-record-badge">🏅 ${this._fmtTime(rec)}</div>` : '';
      html+=`<button class="lh-mod-card" onclick="Cmp.openLesson('${moduleId}','${rid}')">
        <div class="lh-mod-emoji">${esc(r.emoji||'🎯')}</div>
        <div class="lh-mod-text">
          <div class="lh-mod-title">${esc(r.title)}</div>
        </div>
        ${recHTML}
        <div class="lh-mod-arrow">▸</div>
      </button>`;
    });
    grid.innerHTML=html;
    picker.classList.add('open');
  },
  closeRoundPicker(){
    document.getElementById('lm-round-picker')?.classList.remove('open');
  },

  _topicMap: {
    theory: { title:'Theory', emoji:'🎼', c1:'#3b82f6', c2:'#1e40af',
      modules:[
        {id:'keysig', title:'Key Signature', emoji:'🎼', sub:'Identify, count, order'},
        {id:'scales', title:'Scales', emoji:'🎹', sub:'Major, minor, modes'},
        {id:'intervals', title:'Intervals', emoji:'📏', sub:'Distance between notes'},
        {id:'chords', title:'Chords', emoji:'🎶', sub:'Triads and 7ths'},
      ]
    },
    pitch: { title:'Pitch', emoji:'🎵', c1:'#a855f7', c2:'#6b21a8',
      modules:[
        {id:'notes', title:'Note Reading', emoji:'🎵', sub:'Treble, bass, grand staff'},
        {id:'ledger', title:'Ledger Lines', emoji:'📐', sub:'Notes above and below'},
      ]
    },
    rhythm: { title:'Rhythm', emoji:'🥁', c1:'#f59e0b', c2:'#b45309',
      modules:[
        {id:'notevals', title:'Note Values', emoji:'♩', sub:'Values, rests, math'},
        {id:'meter', title:'Meter & Time', emoji:'🕒', sub:'4/4, 3/4, 6/8...'},
        {id:'tuplets', title:'Tuplets', emoji:'➗', sub:'Triplets and beyond'},
      ]
    },
    dynamics: { title:'Dynamics', emoji:'📢', c1:'#ef4444', c2:'#991b1b',
      modules:[
        {id:'dynmarks', title:'Dynamic Markings', emoji:'🔊', sub:'pp to ff'},
        {id:'dynchanges', title:'Dynamic Changes', emoji:'📈', sub:'Crescendo, diminuendo'},
      ]
    },
    articulation: { title:'Articulation', emoji:'✏️', c1:'#22c55e', c2:'#15803d',
      modules:[
        {id:'artmarks', title:'Articulation Marks', emoji:'🎯', sub:'Staccato, accent, tenuto'},
        {id:'slurs', title:'Slurs & Ties', emoji:'⌒', sub:'Connecting notes'},
      ]
    },
    instrumentation: { title:'Instrumentation', emoji:'🎻', c1:'#ec4899', c2:'#9d174d',
      modules:[
        {id:'families', title:'Instrument Families', emoji:'🎼', sub:'Strings, winds, brass, perc.'},
        {id:'ranges', title:'Ranges', emoji:'📊', sub:'Low note to high note'},
        {id:'transpose', title:'Transposing Instruments', emoji:'🔄', sub:'B♭, E♭, F instruments'},
      ]
    }
  },
  openTopic(topicId){
    const t=this._topicMap[topicId]; if(!t) return;
    const sheet=document.getElementById('lh-topic-sheet'); if(!sheet) return;
    const panel=document.getElementById('lh-topic-panel');
    if(panel){ panel.style.setProperty('--c1',t.c1); panel.style.setProperty('--c2',t.c2); }
    const emoji=document.getElementById('lh-topic-emoji');
    const title=document.getElementById('lh-topic-title');
    const body=document.getElementById('lh-topic-body');
    if(emoji) emoji.textContent=t.emoji;
    if(title) title.textContent=t.title;
    const esc=(s)=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    let html='';
    t.modules.forEach(m=>{
      if(m.soon){
        html+=`<button class="lh-mod-card lh-mod-soon" disabled>
          <div class="lh-mod-emoji">${esc(m.emoji)}</div>
          <div class="lh-mod-text">
            <div class="lh-mod-title">${esc(m.title)}</div>
            </div>
          <div class="lh-mod-soontag">SOON</div>
        </button>`;
      } else {
        const mbn=((this._missedBank()||{})[m.id]||[]).length;
        const badge=mbn?`<div style="background:#f5c518;color:#1a1400;font-size:11px;font-weight:700;border-radius:10px;padding:2px 7px;flex-shrink:0">🔁 ${mbn}</div>`:'';
        html+=`<button class="lh-mod-card" onclick="Cmp.openRoundPicker('${m.id}')">
          <div class="lh-mod-emoji">${esc(m.emoji)}</div>
          <div class="lh-mod-text">
            <div class="lh-mod-title">${esc(m.title)}</div>
            </div>
          ${badge}
          <div class="lh-mod-arrow">▸</div>
        </button>`;
      }
    });
    if(body) body.innerHTML=html;
    sheet.classList.add('open');
  },
  closeTopic(){
    document.getElementById('lh-topic-sheet')?.classList.remove('open');
  },

  _clefNotes:{
    treble:{staff:['E4','F4','G4','A4','B4','C5','D5','E5','F5'],below:['D4','C4','B3','A3','G3'],above:['G5','A5','B5','C6','D6']},
    bass:{staff:['G2','A2','B2','C3','D3','E3','F3','G3','A3'],below:['F2','E2','D2','C2'],above:['B3','C4','D4','E4','F4']},
    alto:{staff:['F3','G3','A3','B3','C4','D4','E4','F4','G4'],below:['E3','D3','C3','B2','A2'],above:['A4','B4','C5','D5','E5']},
    tenor:{staff:['D3','E3','F3','G3','A3','B3','C4','D4','E4'],below:['C3','B2','A2','G2'],above:['F4','G4','A4','B4','C5']}
  },
  // Words spellable with only the musical alphabet (A-G), grouped by length.
  _pitchWords:{
    3:['ACE','ADD','AGE','BAD','BAG','BED','BEE','BEG','CAB','DAD','EGG','FED','FEE','GAB','EBB','FAD','DAB','CAD'],
    4:['BEAD','BEEF','CAFE','CAGE','DEAF','EDGE','FACE','FADE','FEED','AGED','DEED','ACED','BADE'],
    5:['BADGE','DECAF','CAGED','FADED','ADDED','EDGED','FACED','CEDED'],
    6:['DECADE','FACADE','DEFACE','BAGGED','BEADED','CABBED'],
    7:['CABBAGE','BAGGAGE']
  },
  _bankLetters(word){
    const extras='ABCDEFG'.split('').filter(l=>word.indexOf(l)<0).sort(()=>Math.random()-0.5).slice(0,2);
    return word.split('').concat(extras).sort(()=>Math.random()-0.5);
  },
  // Builds "these notes spell a word" questions — half multiple choice, half tap-the-letters.
  _genWordQs(clefs,n,ledger){
    const pools=this._clefNotes, W=this._pitchWords;
    const pick=a=>a[Math.floor(Math.random()*a.length)];
    const lenBag=ledger?[3,3,3,4,4,3]:[3,3,3,4,4,4,5,5,6,7];
    const nat=p=>/^[A-G]\d$/.test(p);
    const out=[]; const used={}; let guard=0;
    while(out.length<n && guard<n*60){
      guard++;
      const len=pick(lenBag); const list=W[len]||[]; if(!list.length)continue;
      const word=pick(list); if(used[word])continue;
      const clef=pick(clefs);
      const pc=pools[clef]||pools.treble;
      const staff=(pc.staff||[]).filter(nat);
      const led=[].concat(pc.below||[],pc.above||[]).filter(nat);
      const notes=[]; let ok=true, usedLedger=false;
      for(const ch of word){
        const lc=led.filter(p=>p[0]===ch), sc=staff.filter(p=>p[0]===ch);
        let cands;
        if(ledger && lc.length && (!sc.length || Math.random()<0.75)) cands=lc;
        else cands = sc.length?sc:lc;
        if(!cands.length){ ok=false; break; }
        const chosen=pick(cands);
        if(led.indexOf(chosen)>=0) usedLedger=true;
        notes.push(chosen);
      }
      if(!ok) continue;
      if(ledger && !usedLedger) continue;
      used[word]=1;
      const vis='vis-word-'+notes.join('-')+'-'+clef;
      const explain='Those notes spell '+word+' in the '+clef+' clef.';
      if(out.length%2===1){
        out.push({type:'bank', q:'Tap the letters to spell what these notes say.', vis, answer:word, bank:this._bankLetters(word), explain});
      } else {
        const others=list.filter(w=>w!==word).sort(()=>Math.random()-0.5).slice(0,3);
        while(others.length<3){
          const alt=pick(W[pick(lenBag)]||[]);
          if(alt&&alt!==word&&others.indexOf(alt)<0)others.push(alt);
        }
        out.push({type:'mc', q:'What word do these notes spell?', vis, opts:[word].concat(others), correct:0, explain});
      }
    }
    return out;
  },
  _genPitchRound(moduleId, roundId, clefs){
    const pools=this._clefNotes;
    const ledgerMode=(moduleId==='ledger');
    const count=ledgerMode?9:10;
    const pick=(a)=>a[Math.floor(Math.random()*a.length)];
    const letters=['C','D','E','F','G','A','B'];
    const qs=[]; let lastKey=''; let guard=0;
    while(qs.length<count && guard<count*25){
      guard++;
      const clef=pick(clefs);
      const pool=pools[clef]||pools.treble;
      let zone;
      if(ledgerMode){
        if(roundId==='below') zone=pool.below;
        else if(roundId==='above') zone=pool.above;
        else zone = Math.random()<0.5?pool.below:pool.above;
      }
      else { zone = Math.random()<0.78?pool.staff:(Math.random()<0.5?pool.below.slice(0,2):pool.above.slice(0,2)); }
      const pitch=pick(zone);
      const key=clef+pitch; if(key===lastKey) continue; lastKey=key;
      const L=pitch[0];
      const distract=letters.filter(x=>x!==L).sort(()=>Math.random()-0.5).slice(0,3);
      qs.push({type:'mc', q:'Name this note.', vis:'vis-note-'+pitch+'-'+clef, opts:[L].concat(distract), correct:0, explain:'That note is '+L+' in the '+clef+' clef.'});
    }
    // Note-reading rounds also get "these notes spell a word" questions (mixed MC + letter bank).
    if(!ledgerMode){ this._genWordQs(clefs,4).forEach(w=>qs.push(w)); }
    else { this._genWordQs(clefs,3,true).forEach(w=>qs.push(w)); }
    const mod=LEARN_DATA[moduleId];
    const orig = mod&&mod.rounds ? mod.rounds[roundId] : null;
    const cap=(s)=>s.charAt(0).toUpperCase()+s.slice(1);
    const clefLabel = clefs.length===1 ? cap(clefs[0]) : clefs.length+' Clefs';
    const baseTitle = (orig&&orig.title) ? orig.title : (ledgerMode?'📐 Ledger Lines':'🎵 Note Reading');
    return { title: ledgerMode ? baseTitle+' · '+clefLabel : baseTitle, emoji:(orig&&orig.emoji)||(ledgerMode?'📐':'🎵'), hearts:5, questions:qs };
  },
  _openQuizClefPicker(moduleId, roundId){
    this._quizClefCtx={moduleId, roundId};
    this._quizClefSel=new Set(['treble']);
    const m=document.getElementById('lm-clef-modal');
    if(m && m.parentElement!==document.body) document.body.appendChild(m);
    const grid=document.getElementById('lm-clef-grid');
    if(grid) grid.querySelectorAll('.cmp-clef-btn').forEach(b=>b.classList.toggle('sel', this._quizClefSel.has(b.getAttribute('data-clef'))));
    this._updateQuizClefStart();
    document.getElementById('lm-clef-modal')?.classList.add('on');
  },
  closeQuizClefPicker(){ document.getElementById('lm-clef-modal')?.classList.remove('on'); },
  _toggleQuizClef(c){
    if(!this._quizClefSel) this._quizClefSel=new Set();
    if(this._quizClefSel.has(c)) this._quizClefSel.delete(c); else this._quizClefSel.add(c);
    const grid=document.getElementById('lm-clef-grid');
    const btn=grid&&grid.querySelector('.cmp-clef-btn[data-clef="'+c+'"]');
    if(btn) btn.classList.toggle('sel', this._quizClefSel.has(c));
    this._updateQuizClefStart();
  },
  _updateQuizClefStart(){
    const b=document.getElementById('lm-clef-start');
    if(b) b.disabled = !(this._quizClefSel && this._quizClefSel.size>0);
  },
  quizClefStart(){
    const sel=this._quizClefSel?Array.from(this._quizClefSel):[];
    if(!sel.length) return;
    const ctx=this._quizClefCtx||{};
    this.closeQuizClefPicker();
    this.openLesson(ctx.moduleId, ctx.roundId, sel);
  },
  quizClefSurprise(){
    const all=['treble','alto','bass','tenor'];
    const k=1+Math.floor(Math.random()*4);
    const shuffled=all.slice().sort(()=>Math.random()-0.5).slice(0,k);
    const ctx=this._quizClefCtx||{};
    this._quizClefSel=new Set(shuffled);
    const grid=document.getElementById('lm-clef-grid');
    if(grid) grid.querySelectorAll('.cmp-clef-btn').forEach(b=>b.classList.toggle('sel', this._quizClefSel.has(b.getAttribute('data-clef'))));
    this._updateQuizClefStart();
    setTimeout(()=>{ Cmp.closeQuizClefPicker(); Cmp.openLesson(ctx.moduleId, ctx.roundId, shuffled); }, 430);
  },
  _todayStr(){ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); },
  _retryBonusAvail(){
    const q=this._lastQuiz||{}; if(!q.moduleId) return false;
    try{ const m=JSON.parse(localStorage.getItem('melodia:retrybonus')||'{}'); return m[q.moduleId+':'+q.roundId]!==this._todayStr(); }catch(e){ return true; }
  },
  _markRetryBonus(){
    const q=this._lastQuiz||{}; if(!q.moduleId) return;
    try{ const m=JSON.parse(localStorage.getItem('melodia:retrybonus')||'{}'); m[q.moduleId+':'+q.roundId]=this._todayStr(); localStorage.setItem('melodia:retrybonus',JSON.stringify(m)); }catch(e){}
  },
  retryQuiz(){
    const q=this._lastQuiz||{}; if(!q.moduleId) return;
    if(this._retryBonusAvail()){
      this._markRetryBonus();
      this.addBux(2,'Grit bonus — tried again',{ic:'💪',title:'+2 💵 for not giving up!',sub:'Grit pays. Try again.'});
    }
    this.openLesson(q.moduleId, q.roundId, q.clefs);
  },
  _missedBank(){ try{return JSON.parse(localStorage.getItem('melodia:missedbank')||'{}');}catch(e){return{};} },
  _saveMissedBank(b){ try{localStorage.setItem('melodia:missedbank',JSON.stringify(b));}catch(e){} },
  _bankMissed(st){
    if(!st || st.missedBanked) return; st.missedBanked=true;
    const missed=Array.from(st.wrongFirstTry||[]).map(i=>st.lesson.questions[i]).filter(Boolean);
    const bank=this._missedBank();
    const mid=st.missedReview?st.srcModuleId:st.moduleId;
    let list=bank[mid]||[];
    if(st.missedReview){
      // Remove questions they saw and got right first-try; keep unseen + still-missed
      const stillMissed=new Set(missed.map(q=>q.q));
      const seen=new Set(Array.from(st.seenIdx||[]).map(i=>(st.lesson.questions[i]||{}).q));
      const mids = mid==='__all' ? Object.keys(bank) : [mid];
      mids.forEach(k=>{
        let l=(bank[k]||[]).filter(q=>!seen.has(q.q)||stillMissed.has(q.q));
        if(l.length) bank[k]=l; else delete bank[k];
      });
      this._saveMissedBank(bank);
      return;
    } else {
      missed.forEach(q=>{ if(!list.some(x=>x.q===q.q)) list.push(JSON.parse(JSON.stringify(q))); });
      if(list.length>20) list=list.slice(list.length-20);
    }
    if(list.length) bank[mid]=list; else delete bank[mid];
    this._saveMissedBank(bank);
  },
  openMissedReview(moduleId){
    const bank=this._missedBank(); const list=bank[moduleId]||[];
    if(!list.length) return;
    const shuffle=(arr)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
    const qs=shuffle(list).slice(0,10);
    const round={title:'Missed Review',emoji:'🔁',subtitle:'Master your misses',hearts:5,questions:qs};
    if(!LEARN_DATA[moduleId])return;
    LEARN_DATA[moduleId].rounds=LEARN_DATA[moduleId].rounds||{};
    LEARN_DATA[moduleId].rounds.__missed=round;
    this.openLesson(moduleId,'__missed');
    if(this._lessonState){ this._lessonState.missedReview=true; this._lessonState.srcModuleId=moduleId; }
  },
  openAllMissedReview(){
    const bank=this._missedBank();
    let all=[]; Object.keys(bank).forEach(mid=>{ if(LEARN_DATA[mid]) all=all.concat(bank[mid]); });
    if(!all.length) return;
    const shuffle=(arr)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
    const qs=shuffle(all).slice(0,10);
    const host=Object.keys(bank).find(mid=>LEARN_DATA[mid]); if(!host) return;
    const round={title:"Today's Review",emoji:'🔁',subtitle:'All topics',hearts:5,questions:qs};
    LEARN_DATA[host].rounds=LEARN_DATA[host].rounds||{};
    LEARN_DATA[host].rounds.__missed=round;
    this.openLesson(host,'__missed');
    if(this._lessonState){ this._lessonState.missedReview=true; this._lessonState.srcModuleId='__all'; }
  },
  _renderLearnReviewCard(){
    const hero=document.querySelector('#view-learn .lh-hero'); if(!hero) return;
    let card=document.getElementById('lh-review-card');
    const bank=this._missedBank();
    let n=0; Object.keys(bank).forEach(mid=>{ if(LEARN_DATA[mid]) n+=bank[mid].length; });
    if(!n){ if(card)card.remove(); return; }
    if(!card){ card=document.createElement('div'); card.id='lh-review-card'; hero.parentNode.insertBefore(card,hero.nextSibling); }
    const rb=Math.min(5,Math.min(10,n));
    card.innerHTML=`<button class="lh-mod-card" style="border:2px solid #f5c518;margin:4px 16px 0;width:calc(100% - 32px);max-width:648px;display:flex" onclick="Cmp.openAllMissedReview()">
      <div class="lh-mod-emoji" style="background:#f5c518;color:#1a1400">🔁</div>
      <div class="lh-mod-text">
        <div class="lh-mod-title">Today's Review</div>
        <div style="font-size:11px;opacity:.75">${n} missed question${n===1?'':'s'} across your topics · earn up to +${rb} <i class="coin"></i></div>
      </div>
      <div class="lh-mod-arrow">▸</div>
    </button>`;
  },
  openLesson(moduleId, roundId, clefs){
    if(moduleId==='ledger' && !clefs){
      this._openQuizClefPicker(moduleId, roundId); return;
    }
    if(moduleId==='notes' && roundId==='allclefs' && !clefs){ clefs=['treble','alto','bass','tenor']; }
    const mod=LEARN_DATA[moduleId]; if(!mod) return;
    let round = mod.rounds ? mod.rounds[roundId] : (mod.lessons && mod.lessons[roundId]);
    if(clefs && clefs.length){ round = this._genPitchRound(moduleId, roundId, clefs); }
    this._lastQuiz={moduleId, roundId, clefs:(clefs&&clefs.length)?clefs:null};
    if(!round||!round.questions) return;
    const maxHearts = round.hearts || 5;
    // Build shuffled per-session questions with shuffled answer options
    const shuffle=(arr)=>{ const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
    const sessionQuestions = shuffle(round.questions).map(q=>{
      if(q.type==='tf'||q.type==='bank') return Object.assign({},q);
      const indices = q.opts.map((_,i)=>i);
      const order = shuffle(indices);
      const newOpts = order.map(i=>q.opts[i]);
      const newCorrect = order.indexOf(q.correct);
      return Object.assign({},q,{opts:newOpts, correct:newCorrect});
    });
    const sessionLesson = Object.assign({},round,{questions:sessionQuestions});
    this._lessonState={
      moduleId, lessonId: roundId, lesson: sessionLesson,
      queue: sessionQuestions.map((_,i)=>i),
      passed: new Set(),
      wrongFirstTry: new Set(),
      seenIdx: new Set(),
      hearts: maxHearts,
      maxHearts: maxHearts,
      currentIdx: null,
      answered: false,
      reviewMode: false,
      reviewQueue: [],
      lastPicked: null,
      startTime: Date.now(),
      tickInterval: null,
      finalTime: null,
      buxQuestions: new Set(),
      buxAwarded: false,
      buxResult: null
    };
    let panel=document.getElementById('learn-modules-'+moduleId);
    if(!panel){
      const tpl=document.getElementById('learn-modules-keysig');
      panel=document.createElement('div');
      panel.id='learn-modules-'+moduleId;
      panel.className='learn-modules';
      panel.setAttribute('aria-hidden','true');
      panel.innerHTML='<div class="lm-content"><div class="lm-lesson"></div></div>';
      (tpl&&tpl.parentNode?tpl.parentNode:document.body).appendChild(panel);
    }
    panel.setAttribute('data-mode','lesson');
    panel.classList.add('open');
    this.closeRoundPicker();
    this._renderQuestion();
    this._startTimer();
  },
  closeLesson(){
    this._stopTimer();
    if(this._lessonState && this._lessonState.advanceTimer){ clearTimeout(this._lessonState.advanceTimer); }
    this._lessonState=null;
    this._renderLearnReviewCard&&this._renderLearnReviewCard();
    document.querySelectorAll('.learn-modules').forEach(p=>{
      p.classList.remove('open');
      p.removeAttribute('data-mode');
      const lc=p.querySelector('.lm-lesson'); if(lc) lc.innerHTML='';
    });
  },
  _fmtTime(s){ s=Math.max(0,s|0); const m=Math.floor(s/60); const ss=s%60; return m+':'+String(ss).padStart(2,'0'); },
  _startTimer(){
    const st=this._lessonState; if(!st) return;
    if(st.tickInterval) clearInterval(st.tickInterval);
    st.tickInterval = setInterval(()=>{
      const s=this._lessonState; if(!s||!s.startTime) return;
      const panel=document.getElementById('learn-modules-'+s.moduleId);
      const t=panel?.querySelector('#lm-timer');
      if(t){
        const el=Math.floor((Date.now()-s.startTime)/1000);
        t.textContent=this._fmtTime(el);
      }
    }, 500);
  },
  _stopTimer(){
    const st=this._lessonState; if(!st) return;
    if(st.tickInterval){ clearInterval(st.tickInterval); st.tickInterval=null; }
  },
  _recordKey(moduleId, roundId){ return `melodia.rec.${moduleId}.${roundId}`; },
  _getRecord(moduleId, roundId){
    try{ const v=localStorage.getItem(this._recordKey(moduleId,roundId)); return v?parseInt(v,10):null; }catch(e){return null;}
  },
  _setRecord(moduleId, roundId, seconds){
    try{
      const cur=this._getRecord(moduleId,roundId);
      if(cur==null||seconds<cur){ localStorage.setItem(this._recordKey(moduleId,roundId), String(seconds)); return true; }
    }catch(e){}
    return false;
  },
  _wiseQuote(){
    const q=[
      'Time doesn\'t count when you stumble on the path. — Master Oogway',
      'A perfect run cannot be hurried. Master accuracy first.',
      'The clock cares not for sloppy answers.',
      'There is no record without a flawless round.',
      'Speed without precision is just noise.',
      'Get them right first. Speed will follow.',
      'A clock means nothing when your form is broken.',
      'True mastery: zero wrong, then chase the clock.',
      'The stopwatch waits for those who answer true.',
      'A scribe doesn\'t race through what they must redo.',
      'Time chases the precise, not the lucky.',
      'You finished — but the path had detours. No record today.',
      'A flawless five minutes beats a flawed five seconds.',
      'The mountain isn\'t climbed by the fastest — but by the surest.',
      'Aim for zero wrong. Speed is the prize, not the goal.',
      'Hurry made the mistake. Patience will erase it.',
      'The bamboo bends, the rushed branch breaks.'
    ];
    return q[Math.floor(Math.random()*q.length)];
  },
  _heartsHTML(){
    const st=this._lessonState; if(!st) return '';
    return '❤️'.repeat(Math.max(0,st.hearts))+'🤍'.repeat(Math.max(0,st.maxHearts-st.hearts));
  },
  _progressHTML(pct){
    return `<div class="lm-progress"><div class="lm-progress-fill" style="width:${pct}%"></div></div>`;
  },
  _topbarHTML(pct){
    const st=this._lessonState;
    const elapsed = st && st.startTime ? Math.floor((Date.now()-st.startTime)/1000) : 0;
    return `<div class="lm-lesson-top">
        <button class="lm-lesson-back" onclick="Cmp.closeLesson()" aria-label="Back to modules">←</button>
        ${this._progressHTML(pct)}
        <div class="lm-timer" id="lm-timer">${this._fmtTime(elapsed)}</div>
        <div class="lm-buxtally" id="lm-buxtally" title="Bux earned this round"><span class="lm-buxtally-ic"><i class="coin"></i></span><span class="lm-buxtally-n">${st&&st.buxQuestions?st.buxQuestions.size:0}</span></div>
        <div class="lm-hearts">${this._heartsHTML()}</div>
      </div>`;
  },
  _svgMascot(c){
    const gi=`<path d="M22 70 L18 110 Q18 116 24 116 L56 116 Q62 116 62 110 L58 70 Z" fill="#ffffff" stroke="#212127" stroke-width="2"/>
      <path d="M22 70 L40 78 L58 70 L52 92 L40 86 L28 92 Z" fill="#ffffff" stroke="#212127" stroke-width="2" stroke-linejoin="round"/>`;
    if(c==='tiger'){
      return `<svg viewBox="0 0 80 130" xmlns="http://www.w3.org/2000/svg">${gi}
        <rect x="34" y="100" width="12" height="6" fill="#dc2626" rx="1"/>
        <ellipse cx="18" cy="82" rx="6" ry="10" fill="#f59e0b" stroke="#212127" stroke-width="2"/>
        <ellipse cx="62" cy="82" rx="6" ry="10" fill="#f59e0b" stroke="#212127" stroke-width="2"/>
        <ellipse cx="40" cy="40" rx="28" ry="26" fill="#f59e0b" stroke="#212127" stroke-width="2"/>
        <path d="M16 22 L20 8 L30 18 Z" fill="#f59e0b" stroke="#212127" stroke-width="2" stroke-linejoin="round"/>
        <path d="M64 22 L60 8 L50 18 Z" fill="#f59e0b" stroke="#212127" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="22" cy="14" r="3" fill="#212127"/><circle cx="58" cy="14" r="3" fill="#212127"/>
        <path d="M18 30 Q24 32 26 38" stroke="#212127" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M62 30 Q56 32 54 38" stroke="#212127" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M40 18 Q38 24 38 28" stroke="#212127" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M40 18 Q42 24 42 28" stroke="#212127" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="40" cy="50" rx="12" ry="9" fill="#fde68a"/>
        <circle cx="30" cy="40" r="4" fill="#fff"/><circle cx="50" cy="40" r="4" fill="#fff"/>
        <circle cx="30" cy="40" r="2.2" fill="#212127" class="lm-eye"/><circle cx="50" cy="40" r="2.2" fill="#212127" class="lm-eye"/>
        <path d="M37 47 L43 47 L40 51 Z" fill="#212127"/>
        <path d="M40 51 L40 55 M40 55 Q35 58 32 55 M40 55 Q45 58 48 55" stroke="#212127" stroke-width="2" fill="none" stroke-linecap="round"/>
        <rect x="12" y="24" width="56" height="6" fill="#dc2626" stroke="#212127" stroke-width="1.5"/>
        <circle cx="40" cy="27" r="2.5" fill="#fff"/></svg>`;
    }
    if(c==='panda'){
      return `<svg viewBox="0 0 80 130" xmlns="http://www.w3.org/2000/svg">${gi}
        <rect x="34" y="100" width="12" height="6" fill="#212127" rx="1"/>
        <ellipse cx="18" cy="82" rx="6" ry="10" fill="#212127" stroke="#212127" stroke-width="2"/>
        <ellipse cx="62" cy="82" rx="6" ry="10" fill="#212127" stroke="#212127" stroke-width="2"/>
        <ellipse cx="40" cy="40" rx="28" ry="26" fill="#ffffff" stroke="#212127" stroke-width="2"/>
        <circle cx="18" cy="18" r="9" fill="#212127"/><circle cx="62" cy="18" r="9" fill="#212127"/>
        <ellipse cx="29" cy="40" rx="7" ry="9" fill="#212127" transform="rotate(-15 29 40)"/>
        <ellipse cx="51" cy="40" rx="7" ry="9" fill="#212127" transform="rotate(15 51 40)"/>
        <circle cx="30" cy="42" r="3" fill="#fff"/><circle cx="50" cy="42" r="3" fill="#fff"/>
        <circle cx="30" cy="42" r="1.8" fill="#212127" class="lm-eye"/><circle cx="50" cy="42" r="1.8" fill="#212127" class="lm-eye"/>
        <ellipse cx="40" cy="52" rx="3" ry="2" fill="#212127"/>
        <path d="M40 54 L40 58 M40 58 Q36 60 34 57 M40 58 Q44 60 46 57" stroke="#212127" stroke-width="2" fill="none" stroke-linecap="round"/>
        <rect x="12" y="26" width="56" height="6" fill="#3b82f6" stroke="#212127" stroke-width="1.5"/>
        <circle cx="40" cy="29" r="2.5" fill="#fff"/></svg>`;
    }
    if(c==='monkey'){
      return `<svg viewBox="0 0 80 130" xmlns="http://www.w3.org/2000/svg">${gi}
        <rect x="34" y="100" width="12" height="6" fill="#22c55e" rx="1"/>
        <ellipse cx="18" cy="82" rx="6" ry="10" fill="#7c3a16" stroke="#212127" stroke-width="2"/>
        <ellipse cx="62" cy="82" rx="6" ry="10" fill="#7c3a16" stroke="#212127" stroke-width="2"/>
        <circle cx="12" cy="36" r="7" fill="#7c3a16" stroke="#212127" stroke-width="2"/>
        <circle cx="68" cy="36" r="7" fill="#7c3a16" stroke="#212127" stroke-width="2"/>
        <circle cx="12" cy="36" r="3.5" fill="#d4a574"/><circle cx="68" cy="36" r="3.5" fill="#d4a574"/>
        <ellipse cx="40" cy="40" rx="26" ry="25" fill="#7c3a16" stroke="#212127" stroke-width="2"/>
        <ellipse cx="40" cy="46" rx="17" ry="16" fill="#f5d4a8"/>
        <path d="M28 18 Q34 8 40 16 Q46 8 52 18 Q40 14 28 18 Z" fill="#5a2810" stroke="#212127" stroke-width="1.5" stroke-linejoin="round"/>
        <circle cx="32" cy="40" r="4" fill="#fff"/><circle cx="48" cy="40" r="4" fill="#fff"/>
        <circle cx="32" cy="40" r="2.2" fill="#212127" class="lm-eye"/><circle cx="48" cy="40" r="2.2" fill="#212127" class="lm-eye"/>
        <path d="M26 34 L36 32" stroke="#212127" stroke-width="2" stroke-linecap="round"/>
        <path d="M44 32 L54 34" stroke="#212127" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="36" cy="50" rx="1.3" ry="1" fill="#212127"/><ellipse cx="44" cy="50" rx="1.3" ry="1" fill="#212127"/>
        <path d="M32 56 Q40 60 48 56" stroke="#212127" stroke-width="2" fill="none" stroke-linecap="round"/>
        <rect x="12" y="26" width="56" height="6" fill="#22c55e" stroke="#212127" stroke-width="1.5"/>
        <circle cx="40" cy="29" r="2.5" fill="#fff"/></svg>`;
    }
    return `<svg viewBox="0 0 80 130" xmlns="http://www.w3.org/2000/svg">${gi}
      <rect x="34" y="100" width="12" height="6" fill="#f5c518" rx="1"/>
      <ellipse cx="18" cy="82" rx="6" ry="10" fill="#22c55e" stroke="#212127" stroke-width="2"/>
      <ellipse cx="62" cy="82" rx="6" ry="10" fill="#22c55e" stroke="#212127" stroke-width="2"/>
      <path d="M22 14 L26 4 L30 14 Z" fill="#f5c518" stroke="#212127" stroke-width="2" stroke-linejoin="round"/>
      <path d="M58 14 L54 4 L50 14 Z" fill="#f5c518" stroke="#212127" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="40" cy="40" rx="28" ry="26" fill="#22c55e" stroke="#212127" stroke-width="2"/>
      <path d="M32 14 L36 22 L40 14 L44 22 L48 14" fill="none" stroke="#16a34a" stroke-width="2.5" stroke-linejoin="round"/>
      <ellipse cx="40" cy="52" rx="14" ry="10" fill="#4ade80"/>
      <circle cx="30" cy="38" r="5" fill="#fff"/><circle cx="50" cy="38" r="5" fill="#fff"/>
      <circle cx="30" cy="38" r="2.5" fill="#212127" class="lm-eye"/><circle cx="50" cy="38" r="2.5" fill="#212127" class="lm-eye"/>
      <circle cx="36" cy="50" r="1.2" fill="#212127"/><circle cx="44" cy="50" r="1.2" fill="#212127"/>
      <path d="M32 58 Q40 62 48 58" stroke="#212127" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M36 58 L36 62 M44 58 L44 62" stroke="#fff" stroke-width="1.5"/>
      <rect x="12" y="26" width="56" height="6" fill="#dc2626" stroke="#212127" stroke-width="1.5"/>
      <circle cx="40" cy="29" r="2.5" fill="#fff"/></svg>`;
  },
  _renderQuestion(){
    const st=this._lessonState; if(!st) return;
    if(st.queue.length===0){ this._renderComplete(); return; }
    st.currentIdx=st.queue.shift();
    st.answered=false;
    const q=st.lesson.questions[st.currentIdx];
    const panel=document.getElementById('learn-modules-'+st.moduleId);
    const container=panel?.querySelector('.lm-lesson'); if(!container) return;
    const denom = st.reviewMode ? st.wrongFirstTry.size : st.lesson.questions.length;
    const pct = denom>0 ? Math.round((st.passed.size/denom)*100) : 0;
    const esc=(s)=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    const isBank = q.type==='bank';
    const opts = q.type==='tf' ? ['True','False'] : (isBank?[]:q.opts);
    const correctIdx = q.type==='tf' ? (q.correct?0:1) : (isBank?0:q.correct);
    if(isBank) st._bankSel=[];
    st._wordMs=0; this._clearWordTimers();
    const mascotSVG=(c)=>Cmp._svgMascot(c);
    const mas=(c)=>`<div class="lm-mascot" data-char="${c}">${mascotSVG(c)}</div>`;
    let html=this._topbarHTML(pct);
    html+='<div class="lm-screen lm-screen-q" data-mascot-state="idle">';
    html+=`<div class="lm-mascots-side left">${mas('tiger')}${mas('monkey')}</div>`;
    html+='<div class="lm-screen-main">';
    html+='<div class="lm-scroll">';
    if(q.vis){ html+=`<div class="lm-vis">${this._diagramSVG(q.vis)}</div>`; }
    html+=`<div class="lm-question">${esc(q.q)}</div>`;
    if(q.diagram){ html+=`<div class="lm-diagram-slot" id="lm-diagram-slot" hidden></div>`; }
    if(isBank){ html+=this._bankHTML(q); }
    else{
      html+='<div class="lm-options">';
      opts.forEach((opt,i)=>{
        html+=`<button class="lm-option" data-idx="${i}" onclick="this.blur();Cmp._lessonAnswer(${i},${correctIdx})">${esc(opt)}</button>`;
      });
      html+='</div>';
    }
    html+='</div>'; // /lm-scroll
    html+=`<div class="lm-footer"><div class="lm-feedback" id="lm-feedback"></div><div class="lm-countdown" id="lm-countdown" hidden><div class="lm-countdown-bar"></div></div></div>`;
    html+='</div>'; // /lm-screen-main
    html+=`<div class="lm-mascots-side right">${mas('panda')}${mas('dragon')}</div>`;
    html+='</div>'; // /lm-screen-q
    container.innerHTML=html;
    const scroll=container.querySelector('.lm-scroll'); if(scroll) scroll.scrollTop=0;
    // Restore streak-based muscle size from previous correct answers
    const qscreen=container.querySelector('.lm-screen-q');
    if(qscreen&&st._streak>0){
      qscreen.setAttribute('data-streak',st._streak>=10?'max':String(st._streak));
    }
  },
  // On a correct word answer: play the notes left to right, lighting each notehead and its
  // letter together so the letter name and the sounding pitch connect. Returns total ms (0 if N/A).
  _playWord(q){
    const m=(q.vis||'').match(/^vis-word-(.+)-(treble|bass|alto|tenor)$/); if(!m) return 0;
    const notes=m[1].split('-');
    const st=this._lessonState; if(!st) return 0;
    const panel=document.getElementById('learn-modules-'+st.moduleId); if(!panel) return 0;
    this._clearWordTimers();
    const word=(q.type==='bank')?q.answer:(q.opts?q.opts[q.correct]:'');
    let letterEls=[];
    if(q.type==='bank'){ letterEls=Array.prototype.slice.call(panel.querySelectorAll('.lm-bank-slot')); }
    else {
      const vis=panel.querySelector('.lm-vis');
      if(vis){
        let row=panel.querySelector('.lm-wordrow');
        if(!row){
          row=document.createElement('div'); row.className='lm-wordrow';
          row.innerHTML=word.split('').map(ch=>`<span class="lm-wordrow-l">${ch}</span>`).join('');
          vis.insertAdjacentElement('afterend',row);
        }
        letterEls=Array.prototype.slice.call(row.querySelectorAll('.lm-wordrow-l'));
      }
    }
    const noteEls=Array.prototype.slice.call(panel.querySelectorAll('.vw-n'));
    let ctx=null;
    try{
      if(!this._audioCtx){ const AC=window.AudioContext||window.webkitAudioContext; if(AC) this._audioCtx=new AC(); }
      ctx=this._audioCtx;
      if(ctx&&ctx.state==='suspended') ctx.resume();
    }catch(e){ ctx=null; }
    const SEM={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
    const step=0.46, dur=0.42, now=ctx?ctx.currentTime:0;
    const clear=()=>{ noteEls.forEach(el=>el.classList.remove('lit')); letterEls.forEach(el=>el.classList.remove('lit')); };
    notes.forEach((t,i)=>{
      const mm=t.match(/^([A-G])([sb]?)(\d)$/);
      if(mm&&ctx){
        try{
          const acc=mm[2]==='s'?1:mm[2]==='b'?-1:0;
          const midi=(parseInt(mm[3],10)+1)*12+SEM[mm[1]]+acc;
          const f=440*Math.pow(2,(midi-69)/12);
          const o=ctx.createOscillator(), g=ctx.createGain();
          o.type='triangle'; o.frequency.value=f;
          const t0=now+i*step;
          g.gain.setValueAtTime(0.0001,t0);
          g.gain.exponentialRampToValueAtTime(0.22,t0+0.02);
          g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
          o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0+dur+0.06);
        }catch(e){}
      }
      this._wordTimers.push(setTimeout(()=>{
        clear();
        if(noteEls[i]) noteEls[i].classList.add('lit');
        if(letterEls[i]) letterEls[i].classList.add('lit');
      }, Math.round(i*step*1000)));
    });
    this._wordTimers.push(setTimeout(clear, Math.round(notes.length*step*1000)+300));
    return Math.round(notes.length*step*1000)+620;
  },
  _clearWordTimers(){
    (this._wordTimers||[]).forEach(t=>clearTimeout(t));
    this._wordTimers=[];
  },
  _bankHTML(q){
    const slots=q.answer.split('').map((_,i)=>`<button class="lm-bank-slot" data-i="${i}" onclick="this.blur();Cmp._bankRemove(${i})"></button>`).join('');
    const chips=q.bank.map((ch,i)=>`<button class="lm-bank-chip" data-i="${i}" onclick="this.blur();Cmp._bankTap(${i})">${ch}</button>`).join('');
    return `<div class="lm-bank"><div class="lm-bank-line">${slots}</div><div class="lm-bank-pool">${chips}</div>`
      +`<button class="lm-bank-check" id="lm-bank-check" disabled onclick="this.blur();Cmp._bankCheck()">Check</button></div>`;
  },
  _bankCtx(){
    const st=this._lessonState; if(!st) return null;
    const q=st.lesson.questions[st.currentIdx];
    if(!q||q.type!=='bank') return null;
    const panel=document.getElementById('learn-modules-'+st.moduleId);
    if(!panel) return null;
    return {st,q,panel};
  },
  _bankPaint(){
    const c=this._bankCtx(); if(!c) return;
    const sel=c.st._bankSel||[];
    c.panel.querySelectorAll('.lm-bank-slot').forEach((el,i)=>{
      const bi=sel[i];
      el.textContent = (bi==null)?'':c.q.bank[bi];
      el.classList.toggle('filled', bi!=null);
    });
    c.panel.querySelectorAll('.lm-bank-chip').forEach((el,i)=>{
      const used=sel.indexOf(i)>=0;
      el.classList.toggle('used', used);
      el.disabled = used || c.st.answered;
    });
    const btn=c.panel.querySelector('#lm-bank-check');
    if(btn) btn.disabled = sel.length<c.q.answer.length || c.st.answered;
  },
  _bankTap(i){
    const c=this._bankCtx(); if(!c||c.st.answered) return;
    const sel=c.st._bankSel||(c.st._bankSel=[]);
    if(sel.indexOf(i)>=0 || sel.length>=c.q.answer.length) return;
    sel.push(i); this._bankPaint();
  },
  _bankRemove(slot){
    const c=this._bankCtx(); if(!c||c.st.answered) return;
    const sel=c.st._bankSel||(c.st._bankSel=[]);
    if(slot>=sel.length) return;
    sel.splice(slot,1); this._bankPaint();
  },
  _bankCheck(){
    const c=this._bankCtx(); if(!c||c.st.answered) return;
    const sel=c.st._bankSel||[];
    if(sel.length<c.q.answer.length) return;
    const ok = sel.map(i=>c.q.bank[i]).join('')===c.q.answer;
    c.panel.querySelectorAll('.lm-bank-slot').forEach(el=>el.classList.add(ok?'correct':'wrong'));
    c.panel.querySelectorAll('.lm-bank-chip').forEach(el=>{el.disabled=true;});
    const btn=c.panel.querySelector('#lm-bank-check'); if(btn) btn.disabled=true;
    this._lessonAnswer(ok?0:1, 0);
  },
  _lessonAnswer(picked, correct){
    const st=this._lessonState; if(!st || st.answered) return;
    st.answered=true;
    st.lastPicked=picked;
    const firstSeen = !st.seenIdx.has(st.currentIdx);
    st.seenIdx.add(st.currentIdx);
    const panel=document.getElementById('learn-modules-'+st.moduleId);
    const opts=panel.querySelectorAll('.lm-option');
    const feedback=panel.querySelector('#lm-feedback');
    const q=st.lesson.questions[st.currentIdx];
    const esc=(s)=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    opts.forEach((b,i)=>{
      b.disabled=true;
      if(i===correct) b.classList.add('correct');
      if(i===picked && picked!==correct) b.classList.add('wrong');
    });
    const screen=panel.querySelector('.lm-screen-q');
    if(screen) screen.setAttribute('data-mascot-state', picked===correct?'flex':'sad');
    if(picked===correct){
      st._streak=(st._streak||0)+1;
    } else {
      st._streak=0;
    }
    if(screen){
      const s=st._streak;
      screen.setAttribute('data-streak', s>=10?'max':s>0?String(s):'0');
    }
    const explainHTML = q.explain ? `<div class="lm-fb-explain">${esc(q.explain)}</div>` : '';
    if(picked===correct){
      st.passed.add(st.currentIdx);
      if(st.buxQuestions && !st.buxQuestions.has(st.currentIdx)) st.buxQuestions.add(st.currentIdx);
      const cheers=['🎉 Nailed it!','✨ Correct!','🔥 Yes!','✅ Got it!','💯 Right on!'];
      const msg=cheers[Math.floor(Math.random()*cheers.length)];
      feedback.innerHTML=`<div class="lm-fb-line">${msg}</div>${explainHTML}`;
      feedback.className='lm-feedback correct';
      if(q.diagram) this._showDiagram(q.diagram);
      this._burstConfetti();
      const _wordMs=this._playWord(q);
      st._wordMs=_wordMs;
      if(!_wordMs) this._playCorrectChord();
      this._refreshTopbar();
    } else {
      if(firstSeen) st.wrongFirstTry.add(st.currentIdx);
      st.hearts--;
      const insertAt=Math.min(2+Math.floor(Math.random()*3), st.queue.length);
      st.queue.splice(insertAt, 0, st.currentIdx);
      const banter=this._pickSage('quizWrong')||"Not quite — you'll see this one again.";
      feedback.innerHTML=`<div class="lm-fb-line">${esc(banter)}</div>${explainHTML}`;
      feedback.className='lm-feedback wrong';
      try{ Toast._speak(banter, q.explain||''); }catch(e){}
      if(q.diagram) this._showDiagram(q.diagram);
      this._refreshTopbar();
    }
    if(st.advanceTimer) clearTimeout(st.advanceTimer);
    if(picked===correct){
      st.advanceTimer=setTimeout(()=>{ Cmp._lessonContinue(); }, Math.max(450, st._wordMs||0));
    } else {
      const countdown=panel.querySelector('#lm-countdown');
      if(countdown){
        countdown.hidden=false;
        const bar=countdown.querySelector('.lm-countdown-bar');
        if(bar){ bar.style.animation='none'; void bar.offsetWidth; bar.style.animation='lm-countdown-shrink 4s linear forwards'; }
      }
      st.advanceTimer=setTimeout(()=>{ Cmp._lessonContinue(); }, 4000);
    }
  },
  _playCorrectChord(){
    try{
      if(!this._audioCtx){
        const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
        this._audioCtx=new AC();
      }
      const ctx=this._audioCtx;
      if(ctx.state==='suspended') ctx.resume();
      // Pick a random major chord root + voicing style
      const roots=[261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88]; // C4..B4
      const root=roots[Math.floor(Math.random()*roots.length)];
      const maj=[1, Math.pow(2,4/12), Math.pow(2,7/12), 2]; // root, M3, P5, octave
      const freqs=maj.map(r=>root*r);
      const styles=['block','arpUp','arpDown','staccato','rolled','sparkle'];
      const style=styles[Math.floor(Math.random()*styles.length)];
      const now=ctx.currentTime;
      const playNote=(f,start,dur,gain=0.18,type='triangle')=>{
        const o=ctx.createOscillator();
        const g=ctx.createGain();
        o.type=type; o.frequency.value=f;
        g.gain.setValueAtTime(0.0001, now+start);
        g.gain.exponentialRampToValueAtTime(gain, now+start+0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now+start+dur);
        o.connect(g).connect(ctx.destination);
        o.start(now+start); o.stop(now+start+dur+0.05);
      };
      if(style==='block'){
        freqs.forEach(f=>playNote(f,0,0.55,0.13,'triangle'));
      } else if(style==='arpUp'){
        freqs.forEach((f,i)=>playNote(f,i*0.085,0.32,0.16,'triangle'));
      } else if(style==='arpDown'){
        freqs.slice().reverse().forEach((f,i)=>playNote(f,i*0.085,0.32,0.16,'triangle'));
      } else if(style==='staccato'){
        freqs.forEach((f,i)=>playNote(f,i*0.08,0.09,0.18,'square'));
        playNote(freqs[0],0.45,0.18,0.14,'triangle');
      } else if(style==='rolled'){
        freqs.forEach((f,i)=>playNote(f,i*0.04,0.6,0.14,'sine'));
      } else { // sparkle
        freqs.forEach(f=>playNote(f,0,0.45,0.11,'triangle'));
        playNote(freqs[3]*2,0.08,0.25,0.08,'sine');
        playNote(freqs[2]*2,0.18,0.22,0.07,'sine');
      }
    }catch(e){}
  },
  _burstConfetti(){
    const panel=document.querySelector('.learn-modules.open');
    const main=panel?.querySelector('.lm-screen-main') || panel?.querySelector('.lm-screen-record') || panel?.querySelector('.lm-lesson');
    if(!main) return;
    const layer=document.createElement('div'); layer.className='lm-confetti';
    const colors=['#f5c518','#22c55e','#3b82f6','#ef4444','#a855f7','#f97316','#ec4899'];
    const isRecord = !!panel.querySelector('.lm-screen-record');
    const count = isRecord ? 36 : 14;
    for(let i=0;i<count;i++){
      const p=document.createElement('span');
      p.style.background=colors[Math.floor(Math.random()*colors.length)];
      p.style.left=(Math.random()*100)+'%';
      p.style.animationDelay=(Math.random()*.4)+'s';
      p.style.animationDuration=(1.0+Math.random()*1.2)+'s';
      p.style.transform=`rotate(${Math.random()*360}deg)`;
      if(isRecord){ p.style.width=(6+Math.random()*8)+'px'; p.style.height=(10+Math.random()*8)+'px'; }
      layer.appendChild(p);
    }
    main.appendChild(layer);
    setTimeout(()=>layer.remove(), 2400);
  },
  _showDiagram(key){
    const slot=document.getElementById('lm-diagram-slot'); if(!slot) return;
    const svg=this._diagramSVG(key);
    if(!svg){ slot.hidden=true; slot.innerHTML=''; return; }
    slot.innerHTML=svg;
    slot.hidden=false;
    // scroll diagram into view so it's the first thing the user sees post-answer
    const scroll=slot.closest('.lm-scroll');
    if(scroll){
      const slotTop=slot.offsetTop;
      scroll.scrollTo({top: Math.max(0, slotTop-12), behavior:'smooth'});
    }
  },
  _refreshTopbar(){
    const st=this._lessonState; if(!st) return;
    const panel=document.getElementById('learn-modules-'+st.moduleId);
    const hearts=panel?.querySelector('.lm-hearts');
    const fill=panel?.querySelector('.lm-progress-fill');
    if(hearts) hearts.textContent=this._heartsHTML().replace(/<[^>]+>/g,'');
    const denom = st.reviewMode ? st.wrongFirstTry.size : st.lesson.questions.length;
    if(fill) fill.style.width=(denom>0?Math.round((st.passed.size/denom)*100):0)+'%';
    const btn=panel?.querySelector('#lm-buxtally .lm-buxtally-n');
    if(btn){ const n=st.buxQuestions?st.buxQuestions.size:0; if(btn.textContent!==String(n)){ btn.textContent=n; const chip=panel.querySelector('#lm-buxtally'); if(chip){ chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop'); } } }
  },
  _lessonContinue(){
    const st=this._lessonState; if(!st) return;
    if(st.advanceTimer){ clearTimeout(st.advanceTimer); st.advanceTimer=null; }
    if(st.hearts<=0){ this._renderFail(); return; }
    this._renderQuestion();
  },
  _awardQuizBux(isPerfect){
    const st=this._lessonState; if(!st) return {base:0,bonus:0,total:0};
    if(st.buxAwarded) return st.buxResult||{base:0,bonus:0,total:0};
    const base = st.buxQuestions ? st.buxQuestions.size : 0;
    const bonus = (isPerfect && base>0) ? 10 : 0;
    const review = st.reviewDone ? Math.min(5, st.wrongFirstTry.size) : 0;
    const total = base+bonus+review;
    st.buxAwarded = true;
    st.buxResult = {base,bonus,review,total};
    if(total>0) this.addBux(total,(st.lesson&&st.lesson.title?st.lesson.title:'Quiz')+' quiz',{silent:true});
    return st.buxResult;
  },
  _buxRewardHTML(award){
    if(!award || award.total<=0) return '';
    const bonus = award.bonus>0 ? `<div class="lm-bux-line bonus">⭐ Perfect bonus<span>+${award.bonus} <i class="coin"></i></span></div>` : '';
    const review = award.review>0 ? `<div class="lm-bux-line bonus">📝 Review bonus<span>+${award.review} <i class="coin"></i></span></div>` : '';
    return `<div class="lm-bux-reward">
        <div class="lm-bux-reward-label"><i class="coin"></i> Bux Earned</div>
        <div class="lm-bux-reward-total"><span class="lm-bux-reward-num" data-to="${award.total}">0</span></div>
        <div class="lm-bux-lines">
          <div class="lm-bux-line">✅ ${award.base} correct<span>+${award.base} <i class="coin"></i></span></div>
          ${bonus}
          ${review}
        </div>
      </div>`;
  },
  _animateBuxNum(scope){
    const el=scope && scope.querySelector('.lm-bux-reward-num'); if(!el) return;
    const to=parseInt(el.getAttribute('data-to'),10)||0;
    if(to<=0){ el.textContent='0'; return; }
    const dur=900, t0=performance.now();
    const step=(t)=>{ const k=Math.min(1,(t-t0)/dur); const e=1-Math.pow(1-k,3); el.textContent=Math.round(e*to); if(k<1){ requestAnimationFrame(step); } else { el.textContent=to; el.classList.add('done'); } };
    requestAnimationFrame(step);
  },
  _renderComplete(){
    const st=this._lessonState; if(!st) return;
    const panel=document.getElementById('learn-modules-'+st.moduleId);
    const container=panel?.querySelector('.lm-lesson'); if(!container) return;

    // If just finished initial run and there are wrong-on-first-try questions, offer review
    if(!st.reviewMode && !st.skipReview && st.wrongFirstTry.size>0){
      const missed = Array.from(st.wrongFirstTry);
      const total = st.lesson.questions.length;
      const perfect = total - missed.length;
      const earned = st.buxQuestions ? st.buxQuestions.size : 0;
      const rb = Math.min(5, missed.length);
      container.innerHTML=`${this._topbarHTML(100)}
        <div class="lm-screen lm-screen-result">
          <div class="lm-scroll">
            <div class="lm-emoji big">📝</div>
            <div class="lm-heading">Round done!</div>
            <div class="lm-stats">
              <div class="lm-stat"><div class="lm-stat-num">${perfect}/${total}</div><div class="lm-stat-lbl">First try</div></div>
              <div class="lm-stat lm-stat-warn"><div class="lm-stat-num">${missed.length}</div><div class="lm-stat-lbl">To review</div></div>
            </div>
            <div class="lm-body">Run through the ones you missed to earn <b style="color:#f5c518">+${rb} <i class="coin"></i></b> (1 per question, up to 5) — or cash out now.</div>
          </div>
          <div class="lm-footer" style="display:flex;flex-direction:column;gap:8px">
            <button class="lm-cta" onclick="Cmp._startReview()">Start Review · +${rb} <i class="coin"></i> bonus</button>
            <button class="lm-cta" style="background:transparent;border:1px solid rgba(244,244,246,.35);color:rgba(244,244,246,.85)" onclick="Cmp._endWithoutReview()">End Session · collect ${earned} <i class="coin"></i></button>
          </div>
        </div>`;
      return;
    }
    if(st.reviewMode) st.reviewDone = true;
    this._bankMissed(st);

    // Either no wrongs (perfect) or just finished review
    const total = st.lesson.questions.length;
    const perfectFirstTry = total - st.wrongFirstTry.size;
    const isPerfect = st.wrongFirstTry.size === 0;
    const award = this._awardQuizBux(isPerfect);
    if(st.finalTime==null) st.finalTime = Math.floor((Date.now()-st.startTime)/1000);
    this._stopTimer();
    const timeStr = this._fmtTime(st.finalTime);
    let newRecord = false;
    let prevRecord = this._getRecord(st.moduleId, st.lessonId);
    if(isPerfect){
      newRecord = this._setRecord(st.moduleId, st.lessonId, st.finalTime);
    }

    // EPIC NEW RECORD SCREEN
    if(isPerfect && newRecord){
      const prevStr = prevRecord!=null ? this._fmtTime(prevRecord) : null;
      const diff = prevRecord!=null ? prevRecord - st.finalTime : null;
      const diffStr = diff!=null && diff>0 ? `−${this._fmtTime(diff)} faster!` : null;
      const masSVG=(c)=>`<div class="lm-record-mascot" data-char="${c}">${this._mascotForCelebration(c)}</div>`;
      container.innerHTML=`
        <div class="lm-screen lm-screen-record">
          <div class="lm-record-bg"></div>
          <div class="lm-record-rays"></div>
          <div class="lm-record-content">
            <div class="lm-record-banner">🏅 NEW RECORD 🏅</div>
            <div class="lm-record-time">${timeStr}</div>
            ${diffStr ? `<div class="lm-record-diff">${diffStr}</div>` : ''}
            ${prevStr ? `<div class="lm-record-prev">previous: ${prevStr}</div>` : '<div class="lm-record-prev">first flawless run!</div>'}
            <div class="lm-record-sub">${perfectFirstTry}/${total} on the first try</div>
            ${this._buxRewardHTML(award)}
            <div class="lm-record-mascots">
              ${masSVG('tiger')}${masSVG('monkey')}${masSVG('panda')}${masSVG('dragon')}
            </div>
            <button class="lm-record-cta" onclick="Cmp.closeLesson()">Onward 🥋</button>
          </div>
        </div>`;
      this._animateBuxNum(container);
      // Multi-burst confetti
      this._burstConfetti();
      setTimeout(()=>this._burstConfetti(), 350);
      setTimeout(()=>this._burstConfetti(), 750);
      setTimeout(()=>this._burstConfetti(), 1200);
      return;
    }

    const wiseHTML = isPerfect
      ? `<div class="lm-body">A solid run — but your record stands: ${this._fmtTime(prevRecord)}</div>`
      : `<div class="lm-quote">"${this._wiseQuote()}"</div>`;
    const skipHTML = st.skipReview ? `<div class="lm-body" style="opacity:.7;font-size:13px">Review skipped — those questions are waiting in 🔁 Missed Review when you're ready to master them.</div>` : '';
    container.innerHTML=`${this._topbarHTML(100)}
      <div class="lm-screen lm-screen-result">
        <div class="lm-scroll">
          <div class="lm-emoji big">${isPerfect?'🏆':'🥋'}</div>
          <div class="lm-heading">${isPerfect?'Flawless Victory!':'Round Complete'}</div>
          <div class="lm-stats">
            <div class="lm-stat"><div class="lm-stat-num">${perfectFirstTry}/${total}</div><div class="lm-stat-lbl">First try</div></div>
            <div class="lm-stat ${isPerfect?'':'lm-stat-warn'}"><div class="lm-stat-num">⏱ ${timeStr}</div><div class="lm-stat-lbl">${isPerfect?'Your time':'Time (no record)'}</div></div>
          </div>
          ${wiseHTML}
          ${skipHTML}
          ${this._buxRewardHTML(award)}
        </div>
        <div class="lm-footer"><button class="lm-cta" onclick="Cmp.closeLesson()">Done</button></div>
      </div>`;
    this._animateBuxNum(container);
    if(isPerfect) this._burstConfetti();
  },
  _mascotForCelebration(c){
    // Mascots doing kung fu poses — reuses mascotSVG via _renderQuestion's inline,
    // but we need a standalone version. Render the same body via the existing pattern.
    // We can reuse by extracting it; simplest: hold a static reference.
    return Cmp._svgMascot ? Cmp._svgMascot(c) : '';
  },
  _endWithoutReview(){
    const st=this._lessonState; if(!st) return;
    st.skipReview = true;
    this._renderComplete();
  },
  _startReview(){
    const st=this._lessonState; if(!st) return;
    st.reviewMode = true;
    st.queue = Array.from(st.wrongFirstTry);
    // Don't reset wrongFirstTry — keeps "first try" stat accurate at the end
    st.passed = new Set();
    st.seenIdx = new Set(st.wrongFirstTry); // already seen, won't add to wrongFirstTry again
    st.hearts = st.maxHearts;
    st.answered = false;
    this._renderQuestion();
  },
  _renderFail(){
    const st=this._lessonState; if(!st) return;
    const panel=document.getElementById('learn-modules-'+st.moduleId);
    const container=panel?.querySelector('.lm-lesson'); if(!container) return;
    const pct=Math.round((st.passed.size/st.lesson.questions.length)*100);
    const mId=st.moduleId, lId=st.lessonId;
    const award=this._awardQuizBux(false);
    this._bankMissed(st);
    container.innerHTML=`${this._topbarHTML(pct)}
      <div class="lm-screen lm-screen-q">
        <div class="lm-scroll">
          <div class="lm-emoji big">💔</div>
          <div class="lm-heading">Out of hearts!</div>
          <div class="lm-body">No worries — getting things wrong is how you actually learn. Give it another shot.</div>
          ${this._buxRewardHTML(award)}
        </div>
        <div class="lm-footer"><button class="lm-cta" onclick="Cmp.retryQuiz()">Try again${this._retryBonusAvail()?' · +2 <i class="coin"></i>':''}</button></div>
      </div>`;
    this._animateBuxNum(container);
  },
});
