// Mojo Studios: Compose: measure selection, copy and paste.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  _toggleMeasure(pi,mi){
    if(this.loopOn){
      if(!Array.isArray(this._loopSel))this._loopSel=[];
      const k=this._loopSel.indexOf(mi);
      if(k>=0)this._loopSel.splice(k,1); else this._loopSel.push(mi);
    } else {
      if(!this._partSel)this._partSel={};
      const arr=this._partSel[pi]||[];
      const k=arr.indexOf(mi);
      if(k>=0)arr.splice(k,1); else arr.push(mi);
      if(arr.length)this._partSel[pi]=arr; else delete this._partSel[pi];
    }
  },
  // Draw/update the gold selection highlight as a separate SVG layer per part, WITHOUT
  // re-rendering notes. Called on measure taps (cheap) and at the end of every full render.
  _refreshSelectionHighlight(){
    const cont=document.getElementById('cmp-staves-container');
    if(!cont)return;
    const NS='http://www.w3.org/2000/svg', ST=32, SB=64;
    this.parts.forEach((p,i)=>{
      const svg=cont.querySelector(`svg[data-part-idx="${i}"]`);
      if(!svg)return;
      const old=svg.querySelector('.cmp-sel-layer'); if(old)old.remove();
      const sel=this._selMeasuresFor(i);
      if(!sel||!sel.length)return;
      const W=parseFloat(svg.style.width)||0; if(!W)return;
      const ks=p.keysig||this._legacyKeysig;
      const numAcc=(ks&&typeof ks.acc==='number')?ks.acc:0;
      const clef=p.clef||this._legacyClef;
      const mLeft=clef?(66+numAcc*8):68;
      const mW=(W-mLeft)/Math.max(1,this.totalMeasures);
      const g=document.createElementNS(NS,'g'); g.setAttribute('class','cmp-sel-layer');
      const rect=(x,w,fill)=>{const r=document.createElementNS(NS,'rect');r.setAttribute('x',x);r.setAttribute('y',ST-14);r.setAttribute('width',w);r.setAttribute('height',SB-ST+18);r.setAttribute('fill',fill);g.appendChild(r);};
      sel.forEach(mi=>{
        const mx=mLeft+mi*mW;
        rect(mx,mW,'color-mix(in oklch,var(--cur) 16%,transparent)');
        rect(mx,2.5,'var(--cur)');
        rect(mx+mW-2.5,2.5,'var(--cur)');
      });
      svg.insertBefore(g, svg.firstChild);
    });
  },

  // Measures to highlight for a given part index (used by render).
  _selMeasuresFor(pi){
    if(this.loopOn)return Array.isArray(this._loopSel)?this._loopSel:[];
    return (this._partSel&&this._partSel[pi])||[];
  },

  // Sorted list of highlighted measures for the ACTIVE part (used by copy/paste/delete/surprise).
  _highlightedMeasures(){
    const a=this.loopOn?(this._loopSel||[]):((this._partSel&&this._partSel[this._activePart])||[]);
    return [...a].sort((x,y)=>x-y);
  },

  // Clear the active part's editing selection plus any loop selection.
  _clearActiveSel(){
    if(this._partSel)delete this._partSel[this._activePart];
    this._loopSel=[];
    this.selectedMeasure=null;this.selectedMeasureEnd=null;
  },

  // Every highlighted (part,measure) target across all parts (editing mode).
  _allHighlightedTargets(){
    const t=[];
    if(this._partSel){ for(const p in this._partSel){ (this._partSel[p]||[]).forEach(m=>t.push({part:+p,measure:m})); } }
    return t;
  },

  // Write a pattern of entered notes into one measure of one part, overwriting prior content
  // and padding the remainder with rests so the measure stays full.
  _writePatternToMeasure(part,measure,pattern,cap){
    const partObj=this.parts[part]; if(!partObj)return;
    if(!Array.isArray(partObj.notes))partObj.notes=[];
    const notes=partObj.notes;
    const content=pattern.map(n=>({...n,current:false}));
    let rem=parseFloat((cap-content.reduce((a,n)=>a+n.dur8,0)).toFixed(6));
    let g=0;
    while(rem>0.001&&g++<64){
      const r=this._largestFitting(rem); const dd=Math.min(r.dur8,rem);
      const ro=(dd===r.dur8)?r:this._closestDur(dd);
      content.push({p:'REST',d:ro.d,dot:ro.dot,dur8:dd,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
      rem=parseFloat((rem-dd).toFixed(6));
    }
    if(this.totalMeasures<measure+1)this.totalMeasures=measure+1;
    let cum=0,start=-1,end=-1;
    for(let i=0;i<notes.length;i++){ const m=Math.floor((cum+0.001)/cap); if(m===measure){ if(start<0)start=i; end=i; } else if(m>measure)break; cum+=notes[i].dur8; }
    if(start>=0){ notes.splice(start,end-start+1,...content); }
    else {
      let total=notes.reduce((a,n)=>a+n.dur8,0); const targetStart=measure*cap; let g2=0;
      while(total<targetStart-0.001&&g2++<256){ const fill=Math.min(cap-(total%cap||0),targetStart-total); notes.push({p:'REST',d:1,dot:false,dur8:fill,rest:true,triplet:false,tripletPos:null,tied:false,current:false}); total+=fill; }
      notes.push(...content);
    }
  },

  // Enter a note into ALL highlighted measures at once (overwriting). Keeps the highlight so
  // successive entries keep filling every target measure in parallel until they're full.
  _multiFillEntry(pitch,d,dot,isRest,targets){
    const cap=this.ts.cap;
    const sig=targets.map(t=>t.part+':'+t.measure).sort().join(',');
    if(!this._multiFill||this._multiFill.sig!==sig){ this._multiFill={sig,pattern:[]}; this._tg={base:0,count:0,accum:0}; }
    const baseDur8=this._dur8(d,dot);
    let dur8,isTriplet=false,tripletPos=null;
    if(this.tripletMode){
      if(this._tg.count===0){this._tg.base=baseDur8;this._tg.accum=0;}
      const targetGroup=this._tg.base*2;
      const candidate=parseFloat((baseDur8*2/3).toFixed(6));
      const newAccum=parseFloat((this._tg.accum+candidate).toFixed(6));
      if(newAccum>targetGroup+0.001){ Toast.show({ic:'⚠',title:'Too long for triplet',sub:'Pick a shorter value.',type:'e'}); return; }
      isTriplet=true; tripletPos=this._tg.count; dur8=candidate; this._tg.accum=newAccum; this._tg.count++;
      if(Math.abs(targetGroup-this._tg.accum)<0.001){ this._tg={base:0,count:0,accum:0}; this.tripletMode=false; document.getElementById('cmp-triplet-btn')?.classList.remove('on'); }
    } else { dur8=baseDur8; }
    const used=this._multiFill.pattern.reduce((a,n)=>a+n.dur8,0);
    if(used>=cap-0.001){ Toast.show({ic:'🚫',title:'Measures full',sub:'The highlighted measures are full.',type:'e'}); return; }
    const fitDur=Math.min(dur8,parseFloat((cap-used).toFixed(6)));
    this._multiFill.pattern.push({p:isRest?'REST':pitch,d,dot,dur8:fitDur,rest:isRest,triplet:isTriplet,tripletPos:tripletPos,tied:false,current:false});
    this._pushUndo();
    targets.forEach(t=>this._writePatternToMeasure(t.part,t.measure,this._multiFill.pattern,cap));
    this.render();
  },

  // Split a flat note array into per-measure arrays (by each note's START measure).
  _notesToMeasures(notes,cap){
    const out=[]; let cum=0;
    notes.forEach(n=>{ const mi=Math.floor((cum+0.001)/cap); (out[mi]||(out[mi]=[])).push(n); cum+=n.dur8; });
    return out;
  },
  // Flatten per-measure arrays back to a flat note array, padding any empty gap
  // measure (one that precedes a later filled measure) with a full-measure rest so
  // downstream measures keep their position. Trailing empties stay empty.
  _measuresToNotes(meas,cap){
    const fullRest=()=>({p:'REST',d:1,dot:false,dur8:cap,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
    let lastFilled=-1;
    for(let i=0;i<meas.length;i++){ if(meas[i]&&meas[i].length)lastFilled=i; }
    const out=[];
    for(let i=0;i<=lastFilled;i++){
      if(meas[i]&&meas[i].length) out.push(...meas[i]);
      else out.push(fullRest());
    }
    return out;
  },
  // Copy the highlighted measures from the active part into the clipboard.
  copySelection(){
    const hl=this._highlightedMeasures();
    if(!this.ts||!hl.length){
      Toast.show({ic:'⧉',title:'Highlight measures first',sub:'Tap measure numbers, then Copy.',type:'e'});
      return;
    }
    const cap=this.ts.cap;
    const rS=hl[0], rE=hl[hl.length-1];
    const meas=this._notesToMeasures(this.notes,cap);
    const clip=[];
    for(let mi=rS;mi<=rE;mi++){ clip.push((meas[mi]||[]).map(n=>Object.assign({},n,{current:false}))); }
    const ap=this.parts[this._activePart]||{};
    this._clipboard={measures:clip,count:rE-rS+1,srcClef:ap.clef||this._legacyClef,srcKey:ap.keysig||this._legacyKeysig};
    this.selectedMeasure=null;this.selectedMeasureEnd=null;this._surpriseMeasures=[];this._loopSel=[];if(this._partSel)delete this._partSel[this._activePart];
    this.render();
    Toast.show({ic:'⧉',title:`Copied ${this._clipboard.count} measure${this._clipboard.count>1?'s':''}`,sub:'Select a measure, then Paste.'});
  },
  // Paste copied measures into the active part starting at the selected measure.
  pasteClipboard(){
    if(!this._clipboard||!this._clipboard.count){
      Toast.show({ic:'📋',title:'Nothing copied',sub:'Highlight measures and tap Copy first.',type:'e'});
      return;
    }
    if(!this.ts){return;}
    const cap=this.ts.cap;
    const count=this._clipboard.count;
    // Targets: EVERY highlighted measure (consecutive or not) gets the clipboard pasted onto it.
    // Fallback to the selected note's measure if nothing is highlighted.
    let targets=[];
    const hl=this._highlightedMeasures();
    if(hl.length){ targets=hl.slice(); }
    else if(this._selectedIdx!=null&&this._selectedIdx>=0&&this._selectedIdx<this.notes.length){
      let cum=0;for(let i=0;i<this._selectedIdx;i++)cum+=this.notes[i].dur8;
      targets=[Math.floor((cum+0.001)/cap)];
    }
    if(!targets.length){
      Toast.show({ic:'📋',title:'Select a target',sub:'Tap a measure or a note, then Paste.',type:'e'});
      return;
    }
    this._pushUndo();
    const ap=this.parts[this._activePart]||{};
    const tgtClef=ap.clef||this._legacyClef;
    const tgtKey=ap.keysig||this._legacyKeysig;
    const srcClef=this._clipboard.srcClef||tgtClef;
    const srcKey=this._clipboard.srcKey||tgtKey;
    const remap=(srcClef!==tgtClef);
    // Fresh deep-copied (and clef-remapped) clipboard measures, per paste site.
    const makeClip=()=>this._clipboard.measures.map(mz=>mz.map(n=>{
      const c=Object.assign({},n,{current:false});
      if(remap&&!c.rest&&typeof c.staffPos==='number')this._remapNoteToClef(c,srcClef,srcKey,tgtClef,tgtKey);
      return c;
    }));
    let maxM=0; targets.forEach(t=>{ if(t+count>maxM)maxM=t+count; });
    if(this.totalMeasures<maxM)this.totalMeasures=maxM;
    // Work in per-measure space so non-consecutive targets don't shift each other.
    const meas=this._notesToMeasures(this.notes,cap);
    for(let i=0;i<maxM;i++){ if(!meas[i])meas[i]=null; }
    targets.forEach(t=>{ const cm=makeClip(); for(let k=0;k<count;k++)meas[t+k]=cm[k]; });
    const newNotes=this._measuresToNotes(meas,cap);
    newNotes.forEach(n=>n.current=false);
    this.parts[this._activePart].notes=newNotes;
    // Clear selection state, then focus the FIRST pasted measure.
    this._surpriseMeasures=[];this._loopSel=[];if(this._partSel)delete this._partSel[this._activePart];
    this.selectedMeasure=null;this.selectedMeasureEnd=null;
    const firstTarget=Math.min.apply(null,targets);
    let cum2=0,selIdx=-1;
    for(let i=0;i<newNotes.length;i++){ const m=Math.floor((cum2+0.001)/cap); if(m===firstTarget){selIdx=i;break;} cum2+=newNotes[i].dur8; }
    this.render();
    if(selIdx>=0)this.selectNote(selIdx); else this._selectedIdx=null;
    this._scrollToMeasure(firstTarget);
    this._positionPlayheadAtMeasure(firstTarget);
    const sites=targets.length;
    Toast.show({ic:'📋',title:`Pasted ${count} measure${count>1?'s':''}`,sub:sites>1?`onto ${sites} spots`:''});
  },
  // Park the playhead bar + caret at the start of a measure (used after paste).
  _positionPlayheadAtMeasure(mi){
    const svgEl=document.getElementById('cmp-svg');
    if(!svgEl)return;
    const W=parseFloat(svgEl.style.width||svgEl.getAttribute('width')||600);
    const numAcc=(this._keysig?.acc||0);
    const mLeft=this._clef?(66+numAcc*8):68;
    const mW=(W-mLeft)/Math.max(1,this.totalMeasures);
    const px=mLeft+mi*mW+10;
    const ph=document.getElementById('cmp-playhead'); if(ph)ph.setAttribute('transform',`translate(${px},0)`);
    const phB=document.getElementById('cmp-playhead-bar'); if(phB)phB.style.transform=`translateX(${px}px)`;
  },

  // Phase 6C: stashed — addMelody/addRhythm were aliases for setTab. Kept here for restore.
  // addMelody(){ this.setTab('melody'); },
  // addRhythm(){ this.setTab('rhythm'); },
});
