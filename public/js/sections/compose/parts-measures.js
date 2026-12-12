// Mojo Studios: Compose: parts (mute, solo), zoom, adding and removing measures.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  setActivePart(i){
    if(i<0||i>=this.parts.length)return;
    this._activePart=i;
    this._updatePickLabels && this._updatePickLabels();
    if(this._clef && this._keysig) this._buildPitchButtons && this._buildPitchButtons();
    this.render();
  },
  // Phase 9E: per-part mute/solo
  togglePartMute(i){
    if(i<0||i>=this.parts.length)return;
    this.parts[i].mute=!this.parts[i].mute;
    this.render();
  },
  togglePartSolo(i){
    if(i<0||i>=this.parts.length)return;
    this.parts[i].solo=!this.parts[i].solo;
    this.render();
  },
  // Phase 9F: zoom (vertical scale of per-part staves)
  zoomIn(){
    this._zoom=Math.min(1.6,(this._zoom||1)+0.2);
    this.render();
  },
  zoomOut(){
    this._zoom=Math.max(0.4,(this._zoom||1)-0.2);
    this.render();
  },
  // Phase 9G: manual measure controls
  addMeasure(){
    if(!this.ts)return;
    this._pushUndo();
    this.totalMeasures++;
    this.render();
    // Select first note of the new (last) measure, scroll to it
    const newMeasureIdx=this.totalMeasures-1;
    const cap=this.ts.cap;
    const targetBeat=newMeasureIdx*cap;
    // Find first note at or after targetBeat
    let cum=0,found=-1;
    for(let i=0;i<this.notes.length;i++){
      if(cum>=targetBeat-0.01){found=i;break;}
      cum+=this.notes[i].dur8;
    }
    if(found>=0){
      this.selectNote(found);
    } else {
      this._selectedIdx=null;
    }
    // Scroll staff view to the newly added (last) measure
    this._scrollToMeasure(newMeasureIdx);
  },
  // Smoothly bring a measure into view in the horizontal staff scroller.
  _scrollToMeasure(mi){
    requestAnimationFrame(()=>{
      const wrap=document.querySelector('.cmp-staff-wrap');
      const svgEl=document.getElementById('cmp-svg');
      if(!wrap||!svgEl)return;
      const W=parseFloat(svgEl.style.width||svgEl.getAttribute('width')||600);
      const numAcc=(this._keysig?.acc||0);
      const mLeft=this._clef?(66+numAcc*8):68;
      const mW=(W-mLeft)/Math.max(1,this.totalMeasures);
      const x=mLeft+mi*mW;
      wrap.scrollTo({left:Math.max(0,x-wrap.clientWidth/2+mW/2),behavior:'smooth'});
    });
  },
  removeMeasure(){
    if(!this.ts)return;
    if(this.totalMeasures<=1){
      Toast.show({ic:'🥋',title:'One measure must remain',sub:this._pickSage('oneMeasure'),farLeft:true});
      return;
    }
    const cap=this.ts.cap;
    const removedMi=this.totalMeasures-1; // the trailing measure is the one removed
    // Block only if the last measure still holds a real (non-rest) note in any part. A measure
    // in its default state (a whole-measure rest) counts as empty and can be removed.
    let hasRealNote=false;
    this.parts.forEach(p=>{
      let cum=0;
      p.notes.forEach(n=>{ const m=Math.floor((cum+0.001)/cap); if(m===removedMi&&!n.rest)hasRealNote=true; cum+=n.dur8; });
    });
    if(hasRealNote){
      Toast.show({ic:'⚠',title:'Can\'t remove',sub:'Last measure has notes. Delete them first.',type:'e'});
      return;
    }
    this._pushUndo();
    // Drop any (rest) notes that belonged to the removed measure from every part
    this.parts.forEach(p=>{
      let cum=0,cut=-1;
      for(let i=0;i<p.notes.length;i++){ const m=Math.floor((cum+0.001)/cap); if(m>=removedMi){cut=i;break;} cum+=p.notes[i].dur8; }
      if(cut>=0)p.notes.splice(cut);
    });
    this.totalMeasures--;
    this.render();
    // View goes to the measure immediately before the one just deleted (the new last measure)
    this._scrollToMeasure(this.totalMeasures-1);
  },
  // Phase 9G: tap measure number to set insertion point at first note of that measure
  _setInsertAtMeasure(mi){
    if(!this.ts)return;
    // Tap the already-selected measure → deselect it
    if(this.selectedMeasure===mi&&this.selectedMeasureEnd==null){
      this.selectedMeasure=null;
      this.deselectNote();
      this.render();
      return;
    }
    const cap=this.ts.cap;
    // Find first note whose start is at or past measure mi
    let cum=0;
    let firstIdx=-1;
    for(let i=0;i<this.notes.length;i++){
      const startM=Math.floor((cum+0.001)/cap);
      if(startM>=mi){firstIdx=i;break;}
      cum+=this.notes[i].dur8;
    }
    // Highlight the measure (single-measure highlight, not range)
    this.selectedMeasure=mi;
    this.selectedMeasureEnd=null;
    if(firstIdx>=0){
      // Selecting puts subsequent addEntry into replace-and-advance mode → "rewrites" from this measure
      this.selectNote(firstIdx);
    } else {
      // Past all notes — pad with rests so next addEntry lands at start of measure mi
      let totalCum=0; this.notes.forEach(n=>totalCum+=n.dur8);
      let needed=mi*cap-totalCum;
      // Make sure totalMeasures is at least mi+1 so the measure exists
      if(this.totalMeasures<mi+1)this.totalMeasures=mi+1;
      // Pad in chunks: prefer measure-sized rests, then half/quarter/8th/16th
      const pickDur=(rem)=>{
        if(rem>=cap)return{d:1,dot:false,dur8:cap};
        if(rem>=4)return{d:2,dot:false,dur8:4};
        if(rem>=3)return{d:4,dot:true,dur8:3};
        if(rem>=2)return{d:4,dot:false,dur8:2};
        if(rem>=1.5)return{d:8,dot:true,dur8:1.5};
        if(rem>=1)return{d:8,dot:false,dur8:1};
        return{d:16,dot:false,dur8:0.5};
      };
      let guard=0;
      while(needed>0.001&&guard++<200){
        const r=pickDur(needed);
        const dur=Math.min(r.dur8,needed);
        const rOut=(dur===r.dur8)?r:pickDur(dur);
        this.notes.push({p:'REST',d:rOut.d,dot:rOut.dot,dur8:dur,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
        needed=parseFloat((needed-dur).toFixed(6));
      }
      this.deselectNote();
      this.render();
    }
    // Move playhead bar to the start of this measure
    const svgEl=document.getElementById('cmp-svg');
    if(svgEl){
      const vp=document.querySelector('.cmp-staff-wrap')?.clientWidth||svgEl.parentElement?.clientWidth||600;
      const mLeft=68;
      const mW=Math.max(80,(vp-mLeft)/4);
      const px=mLeft+mi*mW+10;
      const ph=document.getElementById('cmp-playhead');
      if(ph)ph.setAttribute('transform',`translate(${px},0)`);
      const phB=document.getElementById('cmp-playhead-bar');
      if(phB)phB.style.transform=`translateX(${px}px)`;
    }
  },
  // If any part is soloed, only soloed parts are audible. Otherwise all non-muted parts.
  _audibleParts(){
    const anySolo=this.parts.some(p=>p.solo);
    return this.parts.map((p,i)=>({i,audible:anySolo?!!p.solo:!p.mute}));
  },
  // Phase 9C+D: schedule a single part's tones starting at startTime, for measure range [rStart,rEnd]
  _schedulePartTones(ctx,part,rStart,rEnd,cap,startTime,spe){
    let _cum=0,firstIdx=-1,lastIdx=-1;
    for(let i=0;i<part.notes.length;i++){
      const mi=Math.floor((_cum+0.001)/cap);
      if(mi>=rStart&&mi<=rEnd){
        if(firstIdx<0)firstIdx=i;
        lastIdx=i;
      }
      _cum+=part.notes[i].dur8;
    }
    if(firstIdx<0)return;
    const slice=part.notes.slice(firstIdx,lastIdx+1);
    let t=startTime;
    const partTone = part.tone || 'piano';
    const partClef = part.clef || this._legacyClef;
    const partKey = part.keysig || this._legacyKeysig;
    slice.forEach((n,idx)=>{
      const dur=n.dur8*spe;
      if(!n.rest&&!n.tied){
        let pDur=dur;
        for(let j=idx+1;j<slice.length&&slice[j].tied;j++)pDur+=slice[j].dur8*spe;
        const node=this._playTone(ctx,this._pitchToFreq(n,partClef,partKey),t,pDur,partTone);
        if(node)this._wNodes.push(node);
      }
      t+=dur;
    });
  },

  // Phase 6B: pitch-mode setup helper — no longer owns mode state, just does the setup.
  // Called only by setTab('melody') after clef+keysig confirmed.
});
