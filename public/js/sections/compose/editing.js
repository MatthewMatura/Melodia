// Mojo Studios: Compose editing: tempo, adding notes, undo, select, replace, delete.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { CmpSheet } from '../../notation/sheet.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  goBack(){
    this.stop();
    // Phase 6C: compose has no Back button anymore. Only clef/key pickers navigate back.
    if(this.step==='clef'){
      // Cancel melody-tab clef picker — return to compose with rhythm tab active.
      this.setTab('rhythm');
      this._showStep('compose');
    }
    else if(this.step==='key') this._showStep('clef');
    // Stashed-for-later case (only reachable if s2 is restored)
    else if(this.step==='timesig') this._showStep('entry');
  },

  // FEATURE 1 — hold-to-accelerate tempo
  _holdDir:0, _holdTimer:null, _holdInterval:null, _holdMs:0,
  startHold(dir){
    if(this._holdTimer)return;
    this._holdMs=0;
    this._stepTempo(dir); // immediate single tap
    this._holdTimer=setTimeout(()=>{
      this._holdInterval=setInterval(()=>{
        this._holdMs+=60;
        const rate=this._holdMs<800?1:this._holdMs<2000?2:5;
        this._stepTempo(dir*rate);
      },60);
    },400);
  },
  endHold(){
    clearTimeout(this._holdTimer);clearInterval(this._holdInterval);
    this._holdTimer=null;this._holdInterval=null;this._holdMs=0;
  },
  _stepTempo(delta){
    this.tempo=Math.min(280,Math.max(40,this.tempo+delta));
    this._updTempoDisp();
    this._laNudge();
  },
  slower(){this._stepTempo(-1);},
  faster(){this._stepTempo(1);},
  _updTempoDisp(){
    const el=document.getElementById('cmp-tempo-disp');
    if(el) el.textContent=`♩ = ${this.tempo}`;
    const sl=document.getElementById('cmp-tempo-range');
    if(sl && +sl.value!==this.tempo) sl.value=this.tempo;
    document.querySelectorAll('.cmp-tempo-preset').forEach(b=>b.classList.toggle('on',+b.dataset.bpm===this.tempo));
  },
  setTempoSlider(v){
    this.tempo=Math.min(280,Math.max(40,parseInt(v,10)||100));
    this._updTempoDisp(); this._laNudge&&this._laNudge();
  },

  _dur8(d,dot){const base={1:8,2:4,4:2,8:1,16:0.5}[d]||2;return dot?base*1.5:base;},
  _totalCap(){return this.totalMeasures*(this.ts?.cap||8);},
  _filled(){return this.notes.reduce((a,n)=>a+n.dur8,0);},

  // BUG 3 — explicit triplet group tracking
  _tg:{base:0,count:0,accum:0}, // triplet group state
  _undoStack:[],
  _currentSaveId:null,

  _pushUndo(){
    this._undoStack.push({
      parts:this.parts.map(p=>({...p,notes:p.notes.map(n=>({...n}))})),
      _activePart:this._activePart,
      totalMeasures:this.totalMeasures,
      _tg:{...this._tg},
      _harmonies:(this._harmonies||[]).map(h=>({...h}))
    });
    if(this._undoStack.length>60)this._undoStack.shift();
  },

  // Shift the selected note — or every pitch in the highlighted measures — up/down one octave.
  // dir:+1 up, -1 down. Mirrors the edit flow: a single selected note moves alone; highlighted
  // measures move all their pitches (across every highlighted part). Rests are skipped.
  octaveShift(dir){
    if(!this.ts)return;
    if(!this._clef){ Toast.show({ic:'🎼',title:'Pick a clef first',sub:'Octave shifts need real pitches — choose a clef, then add notes.',farLeft:true}); return; }
    const STEP=7*dir, CLAMP=35;
    let eligible=0, moved=0;
    const bump=(n)=>{
      if(!n||n.rest||n.tied||typeof n.staffPos!=='number')return;
      eligible++;
      let sp=n.staffPos+STEP;
      if(sp>CLAMP)sp=CLAMP; if(sp<-CLAMP)sp=-CLAMP;
      if(sp===n.staffPos)return;
      n.staffPos=sp;
      if(typeof n.p==='string'){ const m=n.p.match(/^([A-Ga-g][#b]?)(-?\d+)$/); if(m)n.p=m[1]+(parseInt(m[2],10)+dir); }
      moved++;
    };
    const singleSel=(this._selectedIdx!==null && this.notes[this._selectedIdx] && !this.notes[this._selectedIdx].rest);
    let targets=[];
    if(!singleSel){
      targets=this._allHighlightedTargets();
      if(!targets.length){ const hl=this._highlightedMeasures(); targets=hl.map(m=>({part:this._activePart,measure:m})); }
      if(!targets.length){
        Toast.show({ic:'🎯',title:'Pick notes first',sub:'Tap a single note, or tap measure numbers to highlight, then press 8va.',farLeft:true});
        return;
      }
    }
    this._pushUndo();
    if(singleSel){ bump(this.notes[this._selectedIdx]); }
    else {
      const cap=this.ts.cap;
      targets.forEach(({part,measure})=>{
        const po=this.parts[part]; if(!po||!Array.isArray(po.notes))return;
        let cum=0;
        for(let i=0;i<po.notes.length;i++){
          const m=Math.floor((cum+0.001)/cap);
          if(m===measure)bump(po.notes[i]);
          else if(m>measure)break;
          cum+=po.notes[i].dur8;
        }
      });
    }
    if(!eligible){ this._undoStack.pop(); Toast.show({ic:'🎵',title:'No pitches to move',sub:'Those measures hold only rests. Add a note, then shift its octave.',farLeft:true}); return; }
    if(!moved){ this._undoStack.pop(); Toast.show({ic:dir>0?'⬆️':'⬇️',title:`Already as ${dir>0?'high':'low'} as it goes`,sub:`These pitches can't move ${dir>0?'higher':'lower'} on the staff.`,farLeft:true}); return; }
    const noun=moved===1?'Pitch':'Pitches';
    Toast.show({ic:dir>0?'⬆️':'⬇️',title:`${noun} moved ${dir>0?'up':'down'} an octave`,sub:`${moved} ${moved===1?'note':'notes'} shifted a full octave ${dir>0?'higher':'lower'}.`,farLeft:true});
    this.render();
  },

  addEntry(pitch,d,dot,isRest){
    if(!this.ts)return;
    if(this._selectedIdx!==null){return this.replaceSelected(pitch,d,dot,isRest);}
    // Two or more highlighted measures (any parts) → write into all of them at once.
    const _mt=this._allHighlightedTargets();
    if(_mt.length>=2){ return this._multiFillEntry(pitch,d,dot,isRest,_mt); }
    // Direct entry into a highlighted measure, so notes land where you selected (not measure 1).
    let _undone=false;
    const _hlEntry=this._highlightedMeasures();
    if(_hlEntry.length){
      const cap=this.ts.cap, tmi=_hlEntry[0];
      let cum=0, firstIdx=-1;
      for(let i=0;i<this.notes.length;i++){ const sm=Math.floor((cum+0.001)/cap); if(sm>=tmi){firstIdx=i;break;} cum+=this.notes[i].dur8; }
      this._loopSel=[]; if(this._partSel)delete this._partSel[this._activePart];
      if(firstIdx>=0){ this.selectNote(firstIdx,true); return this.replaceSelected(pitch,d,dot,isRest); }
      this._pushUndo(); _undone=true;
      if(this.totalMeasures<tmi+1)this.totalMeasures=tmi+1;
      let total=this.notes.reduce((a,n)=>a+n.dur8,0); const targetStart=tmi*cap;
      while(total<targetStart-0.001){ const fill=Math.min(cap-(total%cap||0),targetStart-total); this.notes.push({p:'REST',d:1,dot:false,dur8:fill,rest:true,triplet:false,tripletPos:null,tied:false,current:false}); total+=fill; }
    }
    if(!_undone)this._pushUndo();
    let totalCap=this._totalCap();
    const filled=this._filled();

    // Only grow staff when incoming note actually overflows total cap
    if(filled+this._dur8(d,dot)>totalCap+0.001){
      this.totalMeasures++;
      totalCap=this._totalCap();
    }

    const baseDur8=this._dur8(d,dot);
    let dur8;
    let isTriplet=false, tripletPos=null;

    if(this.tripletMode){
      // BUG 3 — group-aware triplet math (mixed-duration support)
      if(this._tg.count===0){this._tg.base=baseDur8;this._tg.accum=0;}
      const targetGroup=this._tg.base*2; // "next value up" total duration
      const candidate=parseFloat((baseDur8*2/3).toFixed(6));
      const newAccum=parseFloat((this._tg.accum+candidate).toFixed(6));
      if(newAccum>targetGroup+0.001){
        Toast.show({ic:'⚠',title:'Too long for triplet',sub:'That note would overflow the group. Pick a shorter value.',type:'e'});
        return;
      }
      isTriplet=true;
      tripletPos=this._tg.count; // 0,1,2,3… — captured BEFORE increment
      dur8=candidate;
      this._tg.accum=newAccum;
      this._tg.count++;
      if(Math.abs(targetGroup-this._tg.accum)<0.001){
        this._tg={base:0,count:0,accum:0};
        this.tripletMode=false;
        document.getElementById('cmp-triplet-btn')?.classList.remove('on');
      }
    } else {
      dur8=baseDur8;
    }

    const curMi=Math.floor(filled/this.ts.cap);
    // Snap near-bar filled to exact bar boundary (kills triplet rounding drift)
    const nearBar=Math.round(filled/this.ts.cap)*this.ts.cap;
    const filledS=Math.abs(filled-nearBar)<0.01?nearBar:filled;
    const beatInMeasure=parseFloat((filledS-Math.floor(filledS/this.ts.cap)*this.ts.cap).toFixed(6));
    const remaining=parseFloat((this.ts.cap-beatInMeasure).toFixed(6));

    if(this.notes.length) this.notes[this.notes.length-1].current=false;

    if(dur8<=remaining+0.001){
      const actualDur8=Math.min(dur8,remaining); // BUG 2 — never exceed remaining
      this.notes.push({p:isRest?'REST':pitch,d,dot,dur8:actualDur8,rest:isRest,triplet:isTriplet,tripletPos:tripletPos,tied:false,current:true});
    } else {
      // Split with tie — first half fills measure, second goes to next
      const d1=this._closestDur(remaining);
      const part2=parseFloat((dur8-remaining).toFixed(6));
      this.notes.push({p:isRest?'REST':pitch,d:d1.d,dot:d1.dot,dur8:remaining,rest:isRest,triplet:false,tripletPos:null,tied:false,current:false});
      const newFilled=parseFloat((filled+remaining).toFixed(6));
      // Greedy fill: part2 may be non-standard; use largestFitting loop so d/dot always match dur8
      if(newFilled<totalCap-0.001){
        let rem2=Math.min(part2,parseFloat((totalCap-newFilled).toFixed(6)));
        while(rem2>0.001){
          const r2=this._largestFitting(rem2);
          const isLast=rem2-r2.dur8<=0.001;
          this.notes.push({p:isRest?'REST':pitch,d:r2.d,dot:r2.dot,dur8:r2.dur8,rest:isRest,triplet:false,tripletPos:null,tied:true,current:isLast});
          rem2=parseFloat((rem2-r2.dur8).toFixed(6));
        }
      }
    }

    this.render();
  },

  _curTripletPos(){let c=0;for(let i=this.notes.length-1;i>=0;i--){if(this.notes[i].triplet)c++;else break;}return c%3;},

  _closestDur(dur8){
    const opts=[
      {d:1,dot:false,dur8:8},{d:2,dot:true,dur8:6},{d:2,dot:false,dur8:4},
      {d:4,dot:true,dur8:3},{d:4,dot:false,dur8:2},{d:8,dot:true,dur8:1.5},{d:8,dot:false,dur8:1},{d:16,dot:false,dur8:0.5}
    ];
    return opts.reduce((best,o)=>Math.abs(o.dur8-dur8)<Math.abs(best.dur8-dur8)?o:best);
  },

  // Largest standard duration that fits within dur8 (greedy fill helper)
  _largestFitting(dur8){
    const opts=[
      {d:1,dot:false,dur8:8},{d:2,dot:true,dur8:6},{d:2,dot:false,dur8:4},
      {d:4,dot:true,dur8:3},{d:4,dot:false,dur8:2},{d:8,dot:true,dur8:1.5},{d:8,dot:false,dur8:1},{d:16,dot:false,dur8:0.5}
    ];
    return opts.find(o=>o.dur8<=dur8+0.001)||opts[opts.length-1];
  },

  undo(){
    if(!this._undoStack.length){Toast.show({ic:'↩',title:'Nothing to undo',sub:'No actions to undo.',type:'e'});return;}
    const snap=this._undoStack.pop();
    this.parts=snap.parts;
    this._activePart=snap._activePart;
    this.totalMeasures=snap.totalMeasures;
    this._tg=snap._tg;
    if(snap._harmonies)this._harmonies=snap._harmonies;
    this._selectedIdx=null;
    if(this.notes.length)this.notes[this.notes.length-1].current=true;
    this.render();
  },

  trash(){
    if(!this.notes.length)return;
    this._pushUndo();
    const n=this.notes[this.notes.length-1];
    n.p='REST';n.rest=true;this.render();
  },

  _selectedIdx:null,

  selectNote(idx,silent=false){
    if(idx==null||idx<0||idx>=this.notes.length)return;
    this.notes.forEach(n=>n.current=false);
    this.notes[idx].current=true;
    this._selectedIdx=idx;
    // Audio preview of tapped note (pitched, non-rest, with clef set)
    // Skip when called programmatically (silent=true) — e.g. from setPitch's auto-advance,
    // so the user only hears the pitch they just assigned, not the next pre-pitched note.
    const _n=this.notes[idx];
    if(!silent&&_n&&!_n.rest&&typeof _n.staffPos==='number'&&this._clef){
      const f=this._pitchToFreq(_n,this._clef,this._keysig);
      this._playPreview(f);
    }
    this.render();
    // Move playhead to selected symbol's logical x (only when not actively playing)
    if(!this.playing&&this.ts){
      const svgEl=document.getElementById('cmp-svg');
      if(svgEl){
        const vp=document.querySelector('.cmp-staff-wrap')?.clientWidth||svgEl.parentElement?.clientWidth||600;
        const mW=Math.max(80,(vp-68)/4);
        let cum=0;for(let i=0;i<idx;i++)cum+=this.notes[i].dur8;
        const mi=Math.floor(cum/this.ts.cap);
        const b8=cum-mi*this.ts.cap;
        const px=68+mi*mW+(b8/this.ts.cap)*mW+10;
        const ph=document.getElementById('cmp-playhead');
        if(ph)ph.setAttribute('transform',`translate(${px},0)`);
        const _phB=document.getElementById('cmp-playhead-bar');
        if(_phB)_phB.style.transform=`translateX(${px}px)`;
      }
    }
  },

  deselectNote(){
    if(this._selectedIdx===null)return;
    this._selectedIdx=null;
    this.notes.forEach(n=>n.current=false);
    if(this.notes.length) this.notes[this.notes.length-1].current=true;
    this.render();
  },

  replaceSelected(pitch,d,dot,isRest){
    const idx=this._selectedIdx;
    if(idx===null||idx>=this.notes.length)return;
    this._pushUndo();
    const orig=this.notes[idx];
    // Remove any existing tied continuations that belong to this note
    while(this.notes[idx+1]?.tied)this.notes.splice(idx+1,1);
    const newDur8=this._dur8(d,dot);
    const diff=parseFloat((newDur8-orig.dur8).toFixed(6));
    if(diff>0.001){
      // Grow staff until everything fits
      while(this._filled()+diff>this._totalCap()+0.001){this.totalMeasures++;}
      // Compute measure-remaining at this note's position
      let pos=0;for(let i=0;i<idx;i++)pos+=this.notes[i].dur8;
      const snapPos=Math.round(pos/this.ts.cap)*this.ts.cap;
      const posS=Math.abs(pos-snapPos)<0.01?snapPos:pos;
      const beatInMeasure=posS-Math.floor(posS/this.ts.cap)*this.ts.cap;
      const remaining=parseFloat((this.ts.cap-beatInMeasure).toFixed(6));
      if(newDur8>remaining+0.001){
        // Split: fill to bar line, tie over remainder
        const d1=this._closestDur(remaining);
        const part2=parseFloat((newDur8-remaining).toFixed(6));
        const d2=this._closestDur(part2);
        orig.p=isRest?'REST':pitch;orig.d=d1.d;orig.dot=d1.dot;orig.dur8=remaining;orig.rest=isRest;orig.tied=false;
        this.notes.splice(idx+1,0,{p:isRest?'REST':pitch,d:d2.d,dot:d2.dot,dur8:part2,rest:isRest,triplet:false,tripletPos:null,tied:true,current:false});
        this._advanceSelection(idx+1);
      } else {
        orig.p=isRest?'REST':pitch;orig.d=d;orig.dot=dot;orig.rest=isRest;orig.tied=false;orig.dur8=newDur8;
        this._advanceSelection(idx);
      }
      this.render();
      return;
    }
    orig.p=isRest?'REST':pitch;orig.d=d;orig.dot=dot;orig.rest=isRest;orig.tied=false;
    const gap=parseFloat((orig.dur8-newDur8).toFixed(6));
    orig.dur8=newDur8;
    if(gap>0.001){
      // Greedy fill: gap may be non-standard; use largestFitting so d/dot always match dur8
      let rem=gap, insertAt=idx+1;
      while(rem>0.001){
        const r=this._largestFitting(rem);
        this.notes.splice(insertAt,0,{p:'REST',d:r.d,dot:r.dot,dur8:r.dur8,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
        insertAt++;
        rem=parseFloat((rem-r.dur8).toFixed(6));
      }
    }
    this._advanceSelection(idx);
    this.render();
  },

  _advanceSelection(fromIdx){
    const nextIdx=fromIdx+1;
    if(nextIdx<this.notes.length){
      this.selectNote(nextIdx,true);
    } else {
      // At tail — deselect so next addEntry appends rather than replaces
      this.notes.forEach(n=>n.current=false);
      this._selectedIdx=null;
    }
  },

  // FEATURE 2 — nuke entire composition
  nuke(){
    this.stop();this.notes=[];this.totalMeasures=4;this._tg={base:0,count:0,accum:0};
    this._selectedIdx=null;this.selectedMeasure=null;this.selectedMeasureEnd=null;
    this.tripletMode=false;this._currentSaveId=null;this._undoStack=[];
    this._surpriseBlockCount=0;this._showAddMore(false);
    this._harmonies=[]; // clear placed chords too
    if(Array.isArray(this.parts)){this.parts.forEach(p=>{p.notes=[];});this.parts=[this.parts[0]||{notes:[],tone:'piano',clef:'treble',keysig:{acc:0},mute:false,solo:false}];this._activePart=0;}
    this.tempo=100;this._updTempoDisp();
    document.getElementById('cmp-triplet-btn')?.classList.remove('on');
    Toast.show({ic:'💣',title:'Nuked.',sub:'Staff cleared. Start over, champion.'});
    this.render();
    document.getElementById('cmp-svg').parentElement.scrollLeft=0;
  },

  // Delete: turn the selected note into a rest; once a measure holds only rests, collapse it
  // to a single full-measure rest (its default). With a measure number highlighted, clear the
  // whole measure to that default in one tap.
  deleteSelected(){
    if(!this.ts)return;
    const cap=this.ts.cap;
    const fullRest=()=>({p:'REST',d:1,dot:false,dur8:cap,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
    const measureRange=(mi)=>{
      let cum=0,start=-1,end=-1;
      for(let i=0;i<this.notes.length;i++){
        const sm=Math.floor((cum+0.001)/cap);
        if(sm===mi){if(start<0)start=i;end=i;}
        else if(sm>mi)break;
        cum+=this.notes[i].dur8;
      }
      return {start,end};
    };
    // Measure number(s) highlighted (not a loop range) → reset those measures to default rest
    const hlMeas=this._highlightedMeasures();
    if(hlMeas.length&&!(this.loopOn&&this.selectedMeasureEnd!=null)){
      this._pushUndo();
      [...hlMeas].sort((a,b)=>b-a).forEach(m=>{
        const {start,end}=measureRange(m);
        if(start>=0)this.notes.splice(start,end-start+1,fullRest());
      });
      this._selectedIdx=null;this.selectedMeasure=null;this.selectedMeasureEnd=null;this._surpriseMeasures=[];this._loopSel=[];if(this._partSel)delete this._partSel[this._activePart];
      this.notes.forEach(n=>n.current=false);
      if(this.notes.length)this.notes[this.notes.length-1].current=true;
      this.render();
      Toast.show({ic:'🗑',title:hlMeas.length>1?'Measures cleared':'Measure cleared',sub:''});
      return;
    }
    const idx=this._selectedIdx;
    if(idx==null||idx<0||idx>=this.notes.length){
      Toast.show({ic:'👆',title:'Nothing selected',sub:'Tap a note or a measure number first.',type:'e'});
      return;
    }
    this._pushUndo();
    const n=this.notes[idx];
    while(this.notes[idx+1]?.tied)this.notes.splice(idx+1,1);
    this.notes[idx]={p:'REST',d:n.d,dot:n.dot,dur8:n.dur8,rest:true,triplet:n.triplet,tripletPos:n.tripletPos,tied:false,current:true};
    let cum=0;for(let i=0;i<idx;i++)cum+=this.notes[i].dur8;
    const mi=Math.floor((cum+0.001)/cap);
    const {start,end}=measureRange(mi);
    let allRest=start>=0;
    for(let i=start;i<=end&&i>=0;i++){if(!this.notes[i].rest){allRest=false;break;}}
    if(start>=0&&allRest){
      this.notes.splice(start,end-start+1,fullRest());
      this.notes.forEach(x=>x.current=false);
      this._selectedIdx=start;
      if(this.notes[start])this.notes[start].current=true;
    } else {
      this._selectedIdx=idx;
    }
    this.render();
  },

  // Re-place a note in a new clef: keep its pitch class (letter + accidental) but choose the
  // octave that sits closest to the staff center, minimizing ledger lines.
  _remapNoteToClef(n,srcClef,srcKey,tgtClef,tgtKey){
    const letter=CmpSheet._letterForStaffPos(n.staffPos,srcClef);
    const effAcc=(typeof n.acc==='number')?n.acc:CmpSheet._keyAccForLetter(letter,srcKey);
    let best=null;
    for(let oct=0;oct<=8;oct++){
      const sp=CmpSheet._staffPosForLetter(letter,oct,tgtClef);
      if(best===null||Math.abs(sp)<Math.abs(best))best=sp;
    }
    n.staffPos=best;
    const tgtKeyAcc=CmpSheet._keyAccForLetter(letter,tgtKey);
    n.acc=(effAcc===tgtKeyAcc)?null:effAcc;
    return n;
  },
});
