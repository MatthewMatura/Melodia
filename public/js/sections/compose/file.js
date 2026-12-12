// Mojo Studios: Compose: tap tempo, repeat, save, load, song title, submit.
// Methods of the main app object (Cmp); `this` is Cmp.
import { S, U } from '../../core/storage.js';
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  tapTempo(){
    const now=performance.now();
    if(!this._tapTimes||now-this._tapTimes[this._tapTimes.length-1]>2000){this._tapTimes=[];}
    this._tapTimes.push(now);
    // Keep only last 6 taps for rolling average
    if(this._tapTimes.length>6)this._tapTimes.shift();
    if(this._tapTimes.length<2){
      Toast.show({ic:'👆',title:'Keep tapping',sub:'Need at least 2 taps for a tempo.'});
      return;
    }
    const intervals=[];
    for(let i=1;i<this._tapTimes.length;i++)intervals.push(this._tapTimes[i]-this._tapTimes[i-1]);
    const avgMs=intervals.reduce((a,b)=>a+b,0)/intervals.length;
    const bpm=Math.round(60000/avgMs);
    const clamped=Math.min(280,Math.max(40,bpm));
    this.tempo=clamped;
    this._updTempoDisp();
    Toast.show({ic:'⏱',title:`♩ = ${clamped}`,sub:`From ${this._tapTimes.length} taps.`});
  },

  toggleRepeat(){
    this.repeatOn=!this.repeatOn;
    document.getElementById('cmp-repeat-btn')?.classList.toggle('on',this.repeatOn);
    let loopWasOn=false;
    if(this.repeatOn){
      // Mutually exclusive with Loop (different semantics: repeat=play twice once, loop=infinite)
      if(this.loopOn){
        this.loopOn=false;
        loopWasOn=true;
        document.getElementById('cmp-loop-btn')?.classList.remove('on');
        this.selectedMeasure=null;this.selectedMeasureEnd=null;
      }
    }
    if(this.repeatOn){
      Toast.show({ic:'𝄇',title:loopWasOn?'Repeat On<br>Loop Off':'Repeat On',sub:''});
    } else {
      Toast.show({ic:'𝄇',title:'Repeat Off',sub:''});
    }
    this.render();
  },

  save(){
    if(!this.notes.length){Toast.show({ic:'⚠',title:'Nothing to save',sub:'Compose something first.',type:'e'});return;}
    const titleEl=document.getElementById('c-title');
    let title=(titleEl?.value||'').trim();
    if(!title){title=`Untitled ${new Date().toLocaleDateString()}`;}
    let saves={};
    try{saves=JSON.parse(localStorage.getItem('melodia:saves')||'{}');}catch(e){saves={};}
    const id=this._currentSaveId||Date.now().toString(36);
    this._currentSaveId=id;
    saves[id]={title,ts:this.ts,totalMeasures:this.totalMeasures,tempo:this.tempo,tone:this.tone,_clef:this._legacyClef,_keysig:this._legacyKeysig,_tab:this._tab,_melodyFlow:this._melodyFlow,parts:this.parts.map(p=>({notes:p.notes.map(n=>({...n,current:false})),mute:!!p.mute,solo:!!p.solo,tone:p.tone||"piano",clef:p.clef||null,keysig:p.keysig||null})),_activePart:this._activePart,savedAt:Date.now()};
    try{localStorage.setItem('melodia:saves',JSON.stringify(saves));}
    catch(e){Toast.show({ic:'⚠',title:'Save failed',sub:'Browser storage may be full.',type:'e'});return;}
    // Reward composing: +5 Bux for saving a real change (title/timestamp don't count, and
    // re-saving identical content pays nothing — the signature must differ from last reward).
    let earned=false;
    try{
      const sigObj=Object.assign({},saves[id]); delete sigObj.title; delete sigObj.savedAt;
      const raw=JSON.stringify(sigObj); let sig=0;
      for(let i=0;i<raw.length;i++){ sig=(sig*31+raw.charCodeAt(i))|0; }
      let rmap={}; try{rmap=JSON.parse(localStorage.getItem('melodia:saveReward')||'{}');}catch(e){rmap={};}
      if(rmap[id]!==sig){ rmap[id]=sig; try{localStorage.setItem('melodia:saveReward',JSON.stringify(rmap));}catch(e){} this.addBux(5,'💾 Saved a change',{ic:'💾',title:'Saved · +5 Bux!',sub:'Nice work composing — keep it up!'}); earned=true; }
    }catch(e){}
    if(!earned) Toast.show({ic:'💾',title:'Saved',sub:`"${title}" stored on this device.`});
    try{ this._checkAssignment&&this._checkAssignment(); }catch(e){}
  },

  openLoadModal(){
    this._renderSaves();
    document.getElementById('cmp-saves-modal')?.classList.add('on');
  },

  closeLoadModal(){
    document.getElementById('cmp-saves-modal')?.classList.remove('on');
  },

  _renderSaves(){
    const listEl=document.getElementById('cmp-saves-list');
    if(!listEl)return;
    let saves={};
    try{saves=JSON.parse(localStorage.getItem('melodia:saves')||'{}');}catch(e){saves={};}
    const ids=Object.keys(saves).sort((a,b)=>(saves[b].savedAt||0)-(saves[a].savedAt||0));
    if(!ids.length){listEl.innerHTML='<div class="cmp-saves-empty">No saved compositions yet. Save one to see it here.</div>';return;}
    const esc=s=>String(s||'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
    listEl.innerHTML=ids.map(id=>{
      const s=saves[id];
      const date=s.savedAt?new Date(s.savedAt).toLocaleString():'';
      const ts=s.ts?`${s.ts.b}/${s.ts.v}`:'';
      return `<div class="cmp-save-item" onclick="Cmp._loadSavedComp('${id}')"><div class="cmp-save-meta"><div class="cmp-save-title">${esc(s.title||'Untitled')}</div><div class="cmp-save-sub">${ts} · ♩=${s.tempo||100} · ${esc(date)}</div></div><button class="cmp-save-del" onclick="event.stopPropagation();Cmp._deleteSave('${id}')">Delete</button></div>`;
    }).join('');
  },

  _loadSavedComp(id){
    let saves={};
    try{saves=JSON.parse(localStorage.getItem('melodia:saves')||'{}');}catch(e){return;}
    const s=saves[id];if(!s)return;
    this._currentSaveId=id;
    this._undoStack=[];
    this._surpriseBlockCount=0;this._showAddMore(false);
    this.stop();
    this.ts=s.ts;
    this.totalMeasures=s.totalMeasures||4;
    this.tempo=s.tempo||100;
    if(s.tone){this.tone=s.tone;const sel=document.getElementById('cmp-tone');if(sel)sel.value=s.tone;}
    // Phase 9A: parts schema, with legacy fallback (old saves had top-level notes only)
    if(Array.isArray(s.parts)&&s.parts.length){
      this.parts=s.parts.map(p=>({notes:(p.notes||[]).map(n=>({...n,current:false})),mute:!!p.mute,solo:!!p.solo,tone:p.tone||"piano",clef:p.clef||s._clef||null,keysig:p.keysig||s._keysig||null}));
      this._activePart=Math.min(s._activePart||0,this.parts.length-1);
    } else {
      this.parts=[{notes:(s.notes||[]).map(n=>({...n,current:false})),clef:s._clef||null,keysig:s._keysig||null}];
      this._activePart=0;
    }
    if(this.notes.length)this.notes[this.notes.length-1].current=true;
    this._selectedIdx=null;this.selectedMeasure=null;this.selectedMeasureEnd=null;
    this._tg={base:0,count:0,accum:0};this.tripletMode=false;
    document.getElementById('cmp-triplet-btn')?.classList.remove('on');
    const titleEl=document.getElementById('c-title');if(titleEl)titleEl.value=s.title||'';
    if(typeof this._updTempoDisp==='function')this._updTempoDisp();
    // Per-part clef/keysig loaded above; legacy globals retained as fallback only.
    // Phase 6B: _tab is the source of truth. Backward-compat: old saves used _pitchMode.
    this._melodyFlow=!!s._melodyFlow;
    const wantMelody=(s._tab==='melody')||(!!s._pitchMode);
    document.getElementById('cmp-s3')?.classList.remove('pitch-mode');
    if(wantMelody&&this._clef&&this._keysig){
      this.setTab('melody');
    } else {
      this.setTab('rhythm');
      this.render();
    }
    this.closeLoadModal();
    Toast.show({ic:'📂',title:'Loaded',sub:`"${s.title||'Untitled'}"`});
  },

  _deleteSave(id){
    let saves={};
    try{saves=JSON.parse(localStorage.getItem('melodia:saves')||'{}');}catch(e){return;}
    if(!saves[id])return;
    delete saves[id];
    try{localStorage.setItem('melodia:saves',JSON.stringify(saves));}catch(e){}
    this._renderSaves();
  },

  titleAutosize(inp){
    const len = (inp.value||'').length;
    inp.size = Math.max(11, len+1);
  },
  titleFocus(inp){
    const wrap=inp.closest('.cmp-songtitle-wrap');
    if(wrap)wrap.classList.add('editing');
  },
  titleBlur(inp){
    const wrap=inp.closest('.cmp-songtitle-wrap');
    if(wrap)setTimeout(()=>wrap.classList.remove('editing'),120);
  },
  titleConfirm(){
    const inp=document.getElementById('c-title');
    if(inp){this.titleAutosize(inp);inp.blur();}
  },

  // Pitch → frequency. Rhythm-only (no clef/keysig or no staffPos) → constant D4.
  // In pitch mode: derive (letter, octave) from staffPos+clef, alteration from n.acc (override) or key sig default.
  submit(){
    const title=document.getElementById('c-title')?.value.trim();
    if(!title){Toast.show({ic:'✏️',title:'Add a title',sub:'Give your song a name first.',type:'e'});return;}
    if(this.notes.filter(n=>!n.rest).length<4){Toast.show({ic:'🎵',title:'Too short',sub:'Add at least 4 notes.',type:'e'});return;}
    const u=U.get();
    const songs=S.get('user-songs',[]);
    songs.push({
      id:'u-'+Date.now(),title,
      composer:u.username||'Student',
      diff:2,tempo:this.tempo,
      ts:{b:this.ts.b,v:this.ts.v},ks:0,
      notes:this.notes.map(n=>({p:n.p,d:n.d,dot:!!n.dot})),
      userMade:true,stats:{plays:0,fails:0}
    });
    S.set('user-songs',songs);
    U.badge('composer');
    // Phase 6B: also persist to Load modal so user can re-open and edit submitted piece.
    // Mirrors save() but silent (no extra toast — submit's toast is enough).
    let saves={};
    try{saves=JSON.parse(localStorage.getItem('melodia:saves')||'{}');}catch(e){saves={};}
    const sid=Date.now().toString(36);
    saves[sid]={title,ts:this.ts,totalMeasures:this.totalMeasures,tempo:this.tempo,tone:this.tone,_clef:this._legacyClef,_keysig:this._legacyKeysig,_tab:this._tab,_melodyFlow:this._melodyFlow,parts:this.parts.map(p=>({notes:p.notes.map(n=>({...n,current:false})),mute:!!p.mute,solo:!!p.solo,tone:p.tone||"piano",clef:p.clef||null,keysig:p.keysig||null})),_activePart:this._activePart,savedAt:Date.now(),submitted:true};
    try{localStorage.setItem('melodia:saves',JSON.stringify(saves));}catch(e){}
    Toast.show({ic:'📤',title:'Submitted!',sub:`"${title}" is now in the library!`,type:'s'});
    this.notes=[];
    document.getElementById('c-title').value='';
    this.render();
    this._showStep('compose'); // Phase 6A: was 'timesig' — s1+s2 stashed for later
  },
});
