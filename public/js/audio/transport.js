// Mojo Studios: play, pause, stop, loop and repeat.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { CmpSheet } from '../notation/sheet.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  _playViolin(ctx,freq,startTime,durSec){
    // Clap sound — white-noise burst with sharp envelope (freq/durSec ignored; uniform clap per note)
    const bufLen=Math.floor(ctx.sampleRate*0.05);
    const buf=ctx.createBuffer(1,bufLen,ctx.sampleRate);
    const data=buf.getChannelData(0);
    for(let i=0;i<bufLen;i++) data[i]=Math.random()*2-1;
    const src=ctx.createBufferSource();src.buffer=buf;
    const filt=ctx.createBiquadFilter();
    filt.type='bandpass';filt.frequency.value=1500;filt.Q.value=1.2;
    const gain=ctx.createGain();
    gain.gain.setValueAtTime(0,startTime);
    gain.gain.linearRampToValueAtTime(0.6,startTime+0.003);
    gain.gain.exponentialRampToValueAtTime(0.001,startTime+0.045);
    src.connect(filt);filt.connect(gain);gain.connect(ctx.destination);
    src.start(startTime);src.stop(startTime+0.05);
    return src;
  },

  togglePlay(){
    const btn=document.getElementById('cmp-play-btn');
    if(this.playing&&!this._wPaused){
      this.pause();
      if(btn)btn.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-play"/></svg>';
    } else {
      this.play();
      if(btn)btn.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-pause"/></svg>';
    }
  },

  play(){
    if(!this.ts)return;
    if(this._wac&&this._wac.state==='running'&&this.playing)return;

    // Playhead RAF tick — reads audio clock, falls back to wall clock if stale.
    // Generation guard + try/catch: only the newest loop survives (replays/pauses can no longer
    // stack RAF loops — the source of progressive lag), and one bad frame can't freeze follow.
    this._phGen=(this._phGen||0)+1; const _phGen=this._phGen;
    this._phTick=()=>{
      if(this._phGen!==_phGen)return;
      if(!this.playing){
        const w=document.querySelector('.cmp-staff-wrap');
        if(w)w.classList.remove('locked');
        this._wRAF=null;return;
      }
      try{
      const ph=document.getElementById('cmp-playhead');
      const sc=this._phSchedule;
      if(ph&&sc&&sc.length&&this._wac){
        const last=sc[sc.length-1];
        // Always prefer audio clock — it's perfectly smooth and drift-free.
        // Fall back to wall clock ONLY when context is literally not running.
        const audElapsed=this._wac.currentTime-this._wStart;
        const wallElapsed=this._wStartWall?((performance.now()-this._wStartWall)/1000):audElapsed;
        const useWall=this._wac.state!=='running';
        const elapsed=useWall?wallElapsed:audElapsed;
        const t=Math.max(0,Math.min(elapsed,last.t));
        let i=0;while(i<sc.length-1&&sc[i+1].t<=t)i++;
        const a=sc[i],b=sc[i+1]||a;
        const frac=b.t>a.t?(t-a.t)/(b.t-a.t):0;
        const x=a.x+(b.x-a.x)*frac;
        ph.setAttribute('transform',`translate(${x},0)`);
        // Light the sounding note(s): the note groups at this step's x; earlier notes are marked done.
        const li=elapsed<0?-1:i; // -1 = count-in: nothing lit yet
        if(li!==this._litI||!document.querySelector('#cmp-staves-container g.lit,#cmp-staves-container g.done')){
          this._litI=li;
          document.querySelectorAll('#cmp-staves-container g[data-x]').forEach(g=>{const gx=+g.dataset.x;g.classList.toggle('lit',li>=0&&Math.abs(gx-a.x)<1);g.classList.toggle('done',li>=0&&gx<a.x-1);});
        }
        const _phB=document.getElementById('cmp-playhead-bar');
        if(_phB)_phB.style.transform=`translateX(${x}px)`;
        // Auto-follow: anchor the playhead ~30% from the left so 2+ measures stay visible
        // ahead. The playhead x comes from the audio clock (smooth), so assigning scrollLeft
        // directly tracks it 1:1 — perfectly smooth, no easing/snap rubber-banding. The clef
        // stays visible at the start because targetScroll is 0 until x passes the anchor, and
        // the browser clamps scrollLeft near the end so the playhead glides to the finish.
        const wrap=document.querySelector('.cmp-staff-wrap');
        if(wrap){
          wrap.classList.add('locked');
          const vw=wrap.clientWidth;
          this._phLastX=x;
          const targetScroll=Math.max(0,Math.round(x-vw*0.30));
          if(wrap.scrollLeft!==targetScroll) wrap.scrollLeft=targetScroll;
        }
        // Beaver pose: pick most recent scheduled pose for current elapsed
        const bs=this._bvrSchedule;
        if(bs&&bs.length){
          const bvrs=document.querySelectorAll('.cmp-mascot-slot .cmp-beaver, .reps-mascot .cmp-beaver');
          if(bvrs.length){
            let bi=-1;
            for(let k=0;k<bs.length;k++){if(bs[k].t<=elapsed)bi=k;else break;}
            const target=bi>=0?bs[bi].pose:'';
            if(this._bvrLastPose!==target){
              bvrs.forEach(bvr=>{ bvr.classList.remove('p-punch','p-kick','p-block','p-chamber'); if(target)bvr.classList.add(target); });
              this._bvrLastPose=target;
            }
          }
        }
        // Phase 4: Giraffe neck scaleY + head translateY — pick most-recent scheduled scale for current elapsed.
        // Neck rect is 42px tall with transform-origin at bottom, so head delta = 42*(1 - scaleY).
        const gs=this._girSchedule;
        if(gs&&gs.length){
          const giraffe=document.querySelector('.cmp-mascot-slot .cmp-giraffe');
          const neck=giraffe?.querySelector('.gir-neck');
          const head=giraffe?.querySelector('.gir-head');
          if(neck){
            let gi=-1;
            for(let k=0;k<gs.length;k++){if(gs[k].t<=elapsed)gi=k;else break;}
            const targetSY=gi>=0?gs[gi].scaleY:1;
            const targetPose=gi>=0?(gs[gi].pose||''):'';
            if(this._girLastSY!==targetSY){
              neck.style.transform=`scaleY(${targetSY})`;
              if(head) head.style.transform=`translateY(${(42*(1-targetSY)).toFixed(2)}px)`;
              this._girLastSY=targetSY;
            }
            if(this._girLastPose!==targetPose && giraffe){
              giraffe.classList.remove('gp-bounce','gp-twist','gp-kick','gp-hop');
              if(targetPose) giraffe.classList.add(targetPose);
              this._girLastPose=targetPose;
            }
          }
        }
      }
      }catch(_phe){}
      this._wRAF=requestAnimationFrame(this._phTick);
    };

    if(this._wPaused&&this._wac&&this._wac.state==='suspended'){
      // Resume from pause
      this._wac.resume();
      // Shift wall-clock baseline forward by the duration of the pause so wallElapsed
      // and audElapsed remain aligned (otherwise the playhead/giraffe snap forward by
      // the pause duration the first frame after resume).
      if(this._wStartWall&&this._wPauseWallAt){
        this._wStartWall+=(performance.now()-this._wPauseWallAt);
        this._wPauseWallAt=0;
      }
      this.playing=true;
      document.querySelector('.cmp-staff-wrap')?.classList.add('playing');
      document.getElementById('cmp-play-btn')?.classList.add('on');
      // Restart completion timer for remaining duration (range-aware)
      const elapsed=this._wPauseAt-this._wStart;
      const spe=this._secPerEighth();
      const total=this._playRange?this._playRange.rangeDur:this.notes.reduce((a,n)=>a+n.dur8*spe,0);
      const left=Math.max(0,total-elapsed)*1000;
      if(this.loopOn&&this._playRange){
        this._wTimer=setTimeout(()=>{if(this.playing)this._loopRestart();},left+100);
      } else {
        this._wTimer=setTimeout(()=>this._onPlayEnd(),left+200);
      }
      this._wPaused=false;
      this._phTick();
      return;
    }

    if(this.notes.length===0&&(!this._harmonies||!this._harmonies.length)){Toast.show({ic:'🎵',title:'Nothing to play',sub:'Add some notes or chords first.',type:'e'});return;}

    this.stop(true);

    // Determine play range. Loop ON → play just the highlighted measures. Loop OFF →
    // the highlight is only an editing selection, so play the whole piece.
    const capR=this.ts.cap;
    let rStart=0, rEnd=this.totalMeasures-1;
    if(this.loopOn&&Array.isArray(this._loopSel)&&this._loopSel.length){
      rStart=Math.min(...this._loopSel);
      rEnd=Math.max(...this._loopSel);
    }
    // Locate note indices whose start-measure falls in [rStart, rEnd]
    let _cum=0, firstIdx=-1, lastIdx=-1, cumBefore=0;
    for(let i=0;i<this.notes.length;i++){
      const mi=Math.floor((_cum+0.001)/capR);
      if(mi>=rStart&&mi<=rEnd){
        if(firstIdx<0){firstIdx=i;cumBefore=_cum;}
        lastIdx=i;
      }
      _cum+=this.notes[i].dur8;
    }
    const hasHarmonyInRange=this._harmonies&&this._harmonies.some(h=>h.measure>=rStart&&h.measure<=rEnd);
    if(firstIdx<0&&!hasHarmonyInRange){Toast.show({ic:'🎵',title:'Empty range',sub:'Selected measures have no notes or chords.',type:'e'});return;}
    const playNotes=firstIdx<0?[]:this.notes.slice(firstIdx,lastIdx+1);
    if(firstIdx<0)cumBefore=rStart*capR; // no notes: range starts at first selected measure
    // rangeDur must cover the FULL selected measure range so empty trailing measures
    // play as silence and the playhead sweeps the full staff width.
    const noteDur=playNotes.reduce((a,n)=>a+n.dur8,0)*this._secPerEighth();
    const fullRangeDur=(rEnd-rStart+1)*capR*this._secPerEighth();
    const rangeDur=Math.max(noteDur,fullRangeDur);
    this._playRange={playNotes,rStart,rEnd,cumBefore,rangeDur};

    const ctx=this._getWAC();
    if(ctx.state==='suspended') ctx.resume();
    const spe=this._secPerEighth();
    const D4=293.66;
    this._wNodes=[];
    const t0=ctx.currentTime+0.05;
    // Metronome setup: 2-measure count-in on play start, beat rate matches ts beat unit
    const capForMet=this.ts.cap;
    const isCompoundMet=(this.ts.v===8&&this.ts.b%3===0&&this.ts.b>3);
    const beatsPerBar=isCompoundMet?(this.ts.b/3):this.ts.b;
    const secPerBeat=(capForMet*spe)/beatsPerBar;
    const countInBeats=2*beatsPerBar;
    const countInDur=countInBeats*secPerBeat;
    // Schedule count-in ticks + staff border pulse
    const wrap0=document.querySelector('.cmp-staff-wrap');
    this._wMetPulseTimers=[];
    // Drum bars during count-in if drumOn (2 bars), else metronome click per beat
    if(this.drumOn){
      for(let bar=0;bar<2;bar++){
        const barT=t0+bar*beatsPerBar*secPerBeat;
        const nodes=this._drumScheduleBar(ctx,barT,secPerBeat,beatsPerBar,isCompoundMet);
        nodes.forEach(n=>{if(n)this._wNodes.push(n);});
      }
    }
    for(let i=0;i<countInBeats;i++){
      const tt=t0+i*secPerBeat;
      const accent=(i%beatsPerBar)===0;
      // Count-in click always plays: drum if drumOn, else metronome click. Independent of metronome toggle.
      if(!this.drumOn){
        const node=this._toneMetClick(ctx,tt,accent);
        if(node)this._wNodes.push(node);
      }
      if(wrap0){
        const delay=Math.max(0,(tt-ctx.currentTime)*1000);
        const timer=setTimeout(()=>{
          wrap0.style.transition='border-color 80ms ease-out';
          wrap0.style.borderColor=accent?'#f5c518':'rgba(245,197,24,.55)';
          setTimeout(()=>{wrap0.style.borderColor='';},accent?180:120);
        },delay);
        this._wMetPulseTimers.push(timer);
      }
    }
    // Audio start point for notes = after count-in
    let t=t0+countInDur;
    this._wStart=t;
    this._wStartWall=performance.now()+countInDur*1000;
    this._pkOff=(this._pickup8>0?(this.ts.cap-this._pickup8):0)*this._secPerEighth();
    // Schedule placed chords (pass 1) with the selected accompaniment style.
    try{this._scheduleHarmony(ctx,t,rStart,rEnd,cumBefore).forEach(n=>{if(n)this._wNodes.push(n);});}catch(e){}
    this._phLastX=null; // reset so RAF scroll doesn't falsely detect a backward jump on first frame
    // Initialize lookahead scheduler
    this._laCursor=0;this._laCursorT=t;
    this._laBarCursor=0;this._laBarT=t;
    this._laScheduledUntil=t;this._laBarScheduledUntil=t;
    this._laLastSpe=null;
    clearInterval(this._laInterval);
    this._laInterval=setInterval(()=>{if(this.playing&&!this._wPaused)this._laScheduler();},this._LA_TICK);
    // Playback-follow: scroll to range start, schedule per-measure scrolls during play
    const wrap=document.querySelector('.cmp-staff-wrap');
    const svgEl0=document.getElementById('cmp-svg');
    const svgW0=svgEl0?parseFloat(svgEl0.style.width||svgEl0.getAttribute('width')||600):600;
    const numAcc0=(this._keysig?.acc||0);
    const mLeft0=this._clef?(66+numAcc0*8):68;
    const pMW=svgEl0?Math.max(40,(svgW0-mLeft0)/Math.max(1,this.totalMeasures)):Math.max(80,(wrap?wrap.clientWidth-68:560)/4);
    if(wrap&&rStart>0) wrap.scrollLeft=rStart*pMW;
    this._phMeta={mLeft:68,mW:pMW,cap:capR,spe,totalDur:rangeDur};
    // Build playhead schedule for range notes only (t relative to range start)
    this._phSchedule=[];
    const pMs=CmpSheet._getMeasures(this.notes,capR,this.totalMeasures,this.ts,this._pickup8||0);
    const isCompound=(this.ts.v===8&&this.ts.b%3===0&&this.ts.b>3);
    const beatSize=isCompound?3:Math.max(1,capR/this.ts.b);
    for(let mi=rStart;mi<=rEnd;mi++){
      const mx=68+mi*pMW;const mNotes=pMs[mi]||[];
      const ng=new Array(mNotes.length).fill(-1);let cur=[],grp=0;
      const flush=()=>{if(cur.length>=2){cur.forEach(i=>ng[i]=grp);grp++;}cur=[];};
      for(let i=0;i<mNotes.length;i++){
        const n=mNotes[i];
        const beamable=!n.rest&&(n.d===8||n.d===16);
        if(!beamable){flush();continue;}
        if(cur.length===0){cur=[i];continue;}
        const fb=Math.floor(mNotes[cur[0]].startBeat8/beatSize);
        const tb=Math.floor(n.startBeat8/beatSize);
        const mixTr=!!mNotes[cur[0]].triplet!==!!n.triplet;
        const tripBoundary2=n.triplet&&n.tripletPos===0;if(fb===tb&&!mixTr&&!tripBoundary2){cur.push(i);}else{flush();cur=[i];}
      }
      flush();
      let prevNx=mx;
      mNotes.forEach((n,i)=>{
        const baseNx=mx+(n.startBeat8/capR)*pMW+10;
        const beamed=i>0&&ng[i]>=0&&ng[i]===ng[i-1];
        const floor=beamed?prevNx+11:prevNx+18;
        const nx=i===0?Math.max(mx+15,baseNx):Math.max(floor,baseNx);
        prevNx=nx;
        const trueX=CmpSheet._lastNoteXY&&CmpSheet._lastNoteXY[mi]?CmpSheet._lastNoteXY[mi][i]:undefined;
        // The playhead follows the BEAT GRID, not the glyph. A rest — especially the centered
        // full-measure rest — is drawn mid-measure by notation convention, but the beat still
        // travels left→right as if invisible quarter notes were sounding. So for rests use the
        // beat-grid x; for sounding notes keep the exact glyph x so the head lands on them.
        const beatX=mx+(n.startBeat8/capR)*pMW+12;
        const schedX=n.rest?beatX:(typeof trueX==='number'?trueX:nx);
        this._phSchedule.push({t:(mi*capR+n.startBeat8-cumBefore)*spe,x:schedX});
      });
    }
    this._phSchedule.push({t:rangeDur,x:68+(rEnd+1)*pMW});
    // Note audio and drums/metro are now handled by _laScheduler (lookahead)
    this._wScrollTimers=[];
    this._bvrSchedule=[];
    this._girSchedule=[];
    const _BVR_POSES=['p-punch','p-kick','p-block','p-chamber'];
    // Phase 5: giraffe whole-body dance poses (Option C — composes with neck scaleY).
    const _GIR_POSES=['gp-bounce','gp-twist','gp-kick','gp-hop'];
    // Phase 4: giraffe neck scaleY mapping. Middle line (sp=0) → 1.0. Range clamped to [0.5, 2.0].
    // Coefficient 0.06 means ~10 staffPos units (octave-and-a-third diatonic) covers a ~0.6 swing.
    const _girScale=(sp)=>Math.max(0.5,Math.min(2.0,0.6+(sp||0)*0.06));
    // Track last computed scaleY so rests/tied notes freeze the neck at last-played pitch height.
    // Carries across main+repeat passes via instance state.
    this._girLastBuildSY=1;
    this._girLastBuildPose='';
    let beat8=0, lastMi=-1, poseIdx=0;

    // Phase 9C+D: compute audibility once for this play() call
    const _aud=this._audibleParts();
    const _activeAudible=!!_aud.find(a=>a.i===this._activePart)?.audible;

    // Build mascot schedules from playNotes (visual only — audio handled by _laScheduler)
    playNotes.forEach((n,idx)=>{
      if(!n.rest&&!n.tied){
        this._bvrSchedule.push({t:(idx>0?playNotes.slice(0,idx).reduce((a,x)=>a+x.dur8,0):0)*spe,pose:_BVR_POSES[poseIdx%4]});
        this._girLastBuildSY=_girScale(n.staffPos);
        this._girLastBuildPose=_GIR_POSES[poseIdx%4];
        poseIdx++;
      } else {
        this._bvrSchedule.push({t:(idx>0?playNotes.slice(0,idx).reduce((a,x)=>a+x.dur8,0):0)*spe,pose:''});
      }
      this._girSchedule.push({t:playNotes.slice(0,idx).reduce((a,x)=>a+x.dur8,0)*spe,scaleY:this._girLastBuildSY,pose:this._girLastBuildPose});
    });

    // Phase 9C+D: schedule every OTHER audible part for the FIRST pass by its own rhythm.
    // _laScheduler only handles the active part, so without this the other parts are silent on pass 1.
    _aud.forEach(({i,audible})=>{
      if(i===this._activePart||!audible)return;
      this._schedulePartTones(ctx,this.parts[i],rStart,rEnd,capR,this._wStart,spe);
    });

    // Phase 8D-v2: repeat now loops pass-by-pass (live) via _loopRestart so each pass re-reads
    // current tempo/drums/notes. No upfront pre-scheduling.
    const repeatPasses=0;
    const basePhSchedule=this._phSchedule.slice(); // capture before extension
    for(let pass=0;pass<repeatPasses;pass++){
      const passOffset=rangeDur*(pass+1);
      basePhSchedule.forEach(e=>this._phSchedule.push({t:e.t+passOffset,x:e.x}));
      let t2=this._wStart+passOffset, beat82=0;
      // Extend drum or metronome through this pass
      if(this.metronomeOn){
        const totalBeats=(rEnd-rStart+1)*beatsPerBar;
        for(let i=0;i<totalBeats;i++){
          const tt=t2+i*secPerBeat-this._pkOff;
          if(tt<t2-0.001)continue; // skip the pickup bar's absent lead-in beats
          const accent=(i%beatsPerBar)===0;
          const node=this._toneMetClick(ctx,tt,accent);
          if(node)this._wNodes.push(node);
        }
      }
      if(this.drumOn){
        const totalBars=(rEnd-rStart+1);
        for(let b=0;b<totalBars;b++){
          const barT=t2+b*beatsPerBar*secPerBeat-this._pkOff;
          const nodes=this._drumScheduleBar(ctx,barT,secPerBeat,beatsPerBar,isCompoundMet,beatsPerBar*secPerBeat);
          nodes.forEach(n=>{if(n)this._wNodes.push(n);});
        }
      }
      // Chords for this repeat pass
      try{this._scheduleHarmony(ctx,this._wStart+passOffset,rStart,rEnd,cumBefore).forEach(n=>{if(n)this._wNodes.push(n);});}catch(e){}
      playNotes.forEach((n,idx)=>{
        const dur=n.dur8*spe;
        if(!n.rest&&!n.tied){
          let pDur=dur;
          for(let j=idx+1;j<playNotes.length&&playNotes[j].tied;j++)pDur+=playNotes[j].dur8*spe;
          if(_activeAudible){
            const node=this._playTone(ctx,this._pitchToFreq(n,this._clef,this._keysig),t2,pDur,this.parts[this._activePart]?.tone);
            if(node)this._wNodes.push(node);
          }
          this._bvrSchedule.push({t:t2-this._wStart,pose:_BVR_POSES[poseIdx%4]});
          this._girLastBuildSY=_girScale(n.staffPos);
          this._girLastBuildPose=_GIR_POSES[poseIdx%4];
          poseIdx++;
        } else {
          this._bvrSchedule.push({t:t2-this._wStart,pose:''});
        }
        this._girSchedule.push({t:t2-this._wStart,scaleY:this._girLastBuildSY,pose:this._girLastBuildPose});
        beat82+=n.dur8;
        t2+=dur;
      });
      // Phase 9C+D: schedule other audible parts for this repeat pass
      _aud.forEach(({i,audible})=>{
        if(i===this._activePart||!audible)return;
        this._schedulePartTones(ctx,this.parts[i],rStart,rEnd,capR,this._wStart+passOffset,spe);
      });
    }

    // loopOn reschedules forever; repeatOn reschedules a fixed number of passes — both go through
    // _loopRestart so every pass re-reads live tempo, drums, and notes. Single play ends after one.
    const singlePassMs=rangeDur*1000;
    const countInMs=countInDur*1000;
    this.playing=true;this._wPaused=false;
    document.querySelector('.cmp-staff-wrap')?.classList.add('playing');
    document.getElementById('cmp-play-btn')?.classList.add('on');
    if(this.loopOn){
      this._wTimer=setTimeout(()=>{if(this.playing)this._loopRestart();},Math.max(0,countInMs+singlePassMs+150));
    } else if(this.repeatOn){
      this._repeatRemaining=7; // 7 more passes after this one = 8 total, each scheduled live
      this._wTimer=setTimeout(()=>{if(this.playing)this._loopRestart(true);},Math.max(0,countInMs+singlePassMs+30));
    } else {
      this._wTimer=setTimeout(()=>this._onPlayEnd(),countInMs+singlePassMs+300);
    }
    this._phTick();
  },

  _repeatRestart(){
    if(!this.playing)return;
    this._repeatPass=2;
    // Reset playhead to start visually, then play full piece again with no count-in
    const ph=document.getElementById('cmp-playhead');
    if(ph)ph.setAttribute('transform','translate(68,0)');
    const _phB3=document.getElementById('cmp-playhead-bar');
    if(_phB3)_phB3.style.transform='translateX(68px)';
    const ctx=this._getWAC();
    if(ctx.state==='suspended')ctx.resume();
    const spe=this._secPerEighth();
    const D4=293.66;
    const t0=ctx.currentTime+0.05;
    let t=t0,beat8=0;
    const sched=[{t:t-t0+0.05,x:68}];
    this._wNodes=this._wNodes||[];
    this.notes.forEach(n=>{
      const dur=n.dur8*spe;
      if(!n.rest){
        const semis=this._pitchSemis?this._pitchSemis(n.p):0;
        const f=D4*Math.pow(2,semis/12);
        this._playTone(ctx,f,t,Math.max(0.05,dur-0.02));
      }
      beat8+=n.dur8;
      const mi=Math.floor(beat8/this.ts.cap);
      const b8=beat8-mi*this.ts.cap;
      const _rptWrap=document.querySelector('.cmp-staff-wrap');
      const _rptVp=_rptWrap?.clientWidth||600;
      const mW=Math.max(80,(_rptVp-68)/4);
      const x=68+mi*mW+(b8/this.ts.cap)*mW+10;
      sched.push({t:t-t0+dur,x});
      t+=dur;
    });
    this._wStart=t0;
    this._wStartWall=performance.now();
    // Block _laScheduler from rescheduling notes that were just pre-scheduled directly
    const _rptTotalDur8=this.notes.reduce((a,n)=>a+n.dur8,0);
    this._laScheduledUntil=t0+_rptTotalDur8*spe+5;
    this._laBarScheduledUntil=t0+_rptTotalDur8*spe+5;
    this._phSchedule=sched;
    const totalMs=this.notes.reduce((a,n)=>a+n.dur8*spe,0)*1000;
    this._wTimer=setTimeout(()=>this._onPlayEnd(),totalMs+300);
  },

  // Loop restart — schedules 1-measure count-in (click + gold pulse) then replays range. Keeps existing audio ctx.
  _loopRestart(seamless){
    clearTimeout(this._wTimer);this._wTimer=null;
    if(!this.playing||!this._wac||this._wac.state==='closed')return;
    const ctx=this._wac;
    if(ctx.state==='suspended') ctx.resume();
    const spe=this._secPerEighth();
    const D4=293.66;
    const cap=this.ts.cap;
    const pMW=this._phMeta.mW;
    const {playNotes,rStart,rEnd,cumBefore,rangeDur}=this._playRange;
    const wrap=document.querySelector('.cmp-staff-wrap');
    if(wrap) wrap.scrollLeft=rStart*pMW;
    const t0=ctx.currentTime+0.05;
    // 1-measure count-in click + gold pulse (same as play startup)
    const isCompoundMet=(this.ts.v===8&&this.ts.b%3===0&&this.ts.b>3);
    const beatsPerBar=isCompoundMet?(this.ts.b/3):this.ts.b;
    const secPerBeat=(cap*spe)/beatsPerBar;
    const countInBeats=seamless?0:beatsPerBar;
    const countInDur=countInBeats*secPerBeat;
    const wrap0=document.querySelector('.cmp-staff-wrap');
    this._wMetPulseTimers?.forEach(id=>clearTimeout(id));this._wMetPulseTimers=[];
    // Drum bar during count-in if drumOn (1 bar), else metronome click per beat
    if(this.drumOn){
      const nodes=this._drumScheduleBar(ctx,t0,secPerBeat,beatsPerBar,isCompoundMet);
      nodes.forEach(n=>{if(n)this._wNodes.push(n);});
    }
    for(let i=0;i<countInBeats;i++){
      const tt=t0+i*secPerBeat;
      const accent=(i%beatsPerBar)===0;
      // Count-in click always plays: drum if drumOn, else metronome click. Independent of metronome toggle.
      if(!this.drumOn){
        const node=this._toneMetClick(ctx,tt,accent);
        if(node)this._wNodes.push(node);
      }
      if(wrap0){
        const delay=Math.max(0,(tt-ctx.currentTime)*1000);
        const timer=setTimeout(()=>{
          wrap0.style.transition='border-color 80ms ease-out';
          wrap0.style.borderColor=accent?'#f5c518':'rgba(245,197,24,.55)';
          setTimeout(()=>{wrap0.style.borderColor='';},accent?180:120);
        },delay);
        this._wMetPulseTimers.push(timer);
      }
    }
    // Audio start point for notes = after count-in
    const t=t0+countInDur;
    this._wStart=t;
    this._wStartWall=performance.now()+countInDur*1000;
    this._pkOff=(this._pickup8>0?(this.ts.cap-this._pickup8):0)*this._secPerEighth();
    // Chords for this loop pass
    try{this._scheduleHarmony(ctx,t,rStart,rEnd,cumBefore).forEach(n=>{if(n)this._wNodes.push(n);});}catch(e){}
    // Reschedule every other audible part for this loop pass (active part is handled by _laScheduler).
    // Without this, parts other than the active one go silent after the first pass.
    try{
      this._audibleParts().forEach(({i,audible})=>{
        if(i===this._activePart||!audible)return;
        this._schedulePartTones(ctx,this.parts[i],rStart,rEnd,cap,t,spe);
      });
    }catch(e){}
    // Reset lookahead scheduler state for new pass — prevents _laScheduler from double-scheduling
    this._laCursor=0;this._laCursorT=t;
    this._laBarCursor=0;this._laBarT=t;
    this._laScheduledUntil=t;this._laBarScheduledUntil=t;
    this._laLastSpe=null;
    // Rebuild playhead schedule for this loop pass
    this._rebuildPhSchedule(spe,cap,rStart,rEnd,cumBefore,playNotes);
    this._wScrollTimers?.forEach(id=>clearTimeout(id));
    this._wScrollTimers=[];
    const totalMs=rangeDur*1000;
    const countInMs=countInDur*1000;
    if(this.loopOn){
      this._wTimer=setTimeout(()=>{if(this.playing)this._loopRestart();},Math.max(0,countInMs+totalMs+150));
    } else if(this.repeatOn){
      this._repeatRemaining=(this._repeatRemaining||0)-1;
      if(this._repeatRemaining>0){
        this._wTimer=setTimeout(()=>{if(this.playing)this._loopRestart(true);},Math.max(0,countInMs+totalMs+30));
      } else {
        this._wTimer=setTimeout(()=>this._onPlayEnd(),countInMs+totalMs+300);
      }
    } else {
      this._wTimer=setTimeout(()=>this._onPlayEnd(),countInMs+totalMs+300);
    }
  },

  _onPlayEnd(){
    this.playing=false;this._wPaused=false;this._repeatPass=0;
    document.querySelector('.cmp-staff-wrap')?.classList.remove('playing');
    if(this._wRAF){cancelAnimationFrame(this._wRAF);this._wRAF=null;}
    document.querySelectorAll('.cmp-mascot-slot .cmp-beaver, .reps-mascot .cmp-beaver').forEach(b=>b.classList.remove('p-punch','p-kick','p-block','p-chamber'));this._bvrLastPose='';
    const giraffe=document.querySelector('.cmp-mascot-slot .cmp-giraffe');
    if(giraffe){giraffe.classList.remove('gp-bounce','gp-twist','gp-kick','gp-hop');this._girLastPose=null;}
    const neck=giraffe?.querySelector('.gir-neck');
    if(neck){neck.style.transform='';this._girLastSY=null;}
    const head=giraffe?.querySelector('.gir-head');
    if(head){head.style.transform='';}
    // Park playhead at end-of-piece position so it doesn't look stuck mid-score
    const sc=this._phSchedule;
    if(sc&&sc.length){
      const last=sc[sc.length-1];
      const ph=document.getElementById('cmp-playhead');
      if(ph) ph.setAttribute('transform',`translate(${last.x},0)`);
      const _phB4=document.getElementById('cmp-playhead-bar');
      if(_phB4)_phB4.style.transform=`translateX(${last.x}px)`;
    }
    const _pb=document.getElementById('cmp-play-btn');if(_pb){_pb.classList.remove('on');_pb.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-play"/></svg>';}
  },

  pause(){
    if(!this.playing||!this._wac)return;
    clearTimeout(this._wTimer);
    this._wScrollTimers?.forEach(id=>clearTimeout(id));this._wScrollTimers=[];
    this._wPauseAt=this._wac.currentTime;
    this._wPauseWallAt=performance.now();
    this._wac.suspend();
    this.playing=false;this._wPaused=true;
    const btn=document.getElementById('cmp-play-btn');
    if(btn){btn.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-play"/></svg>';btn.classList.remove('on');}
  },

  _haltPlayback(){
    // Clean teardown used when the score is EDITED mid-playback. Kills audio + the playhead
    // RAF and zeroes all scheduler state so the next play() rebuilds perfectly in sync — but,
    // unlike stop(), it does NOT reset the selection, scroll, or jump back to bar 1, so the
    // user keeps their place after an edit. This is what eliminates playhead/audio drift.
    clearTimeout(this._wTimer);
    clearInterval(this._laInterval);this._laInterval=null;
    this._wScrollTimers?.forEach(id=>clearTimeout(id));this._wScrollTimers=[];
    this._wMetPulseTimers?.forEach(id=>clearTimeout(id));this._wMetPulseTimers=[];
    if(this._wRAF){cancelAnimationFrame(this._wRAF);this._wRAF=null;}
    if(this._wac&&this._wac.state!=='closed'){
      try{if(this._wOut){this._wOut.gain.cancelScheduledValues(this._wac.currentTime);this._wOut.gain.value=0;}}catch(e){}
      this._wNodes.forEach(n=>{try{n.stop(0);}catch(e){}try{n.disconnect();}catch(e){}});
      try{this._wOut&&this._wOut.disconnect();}catch(e){}
    }
    this._wNodes=[];this._wOut=null;this._wOutCtx=null;
    this._laScheduledUntil=0;this._laBarScheduledUntil=0;this._laBarCursor=0;this._laBarT=0;this._laCursor=0;this._laCursorT=0;this._laLastSpe=null;
    this.playing=false;this._wPaused=false;this._wPauseAt=0;this._wStart=0;this._wStartWall=0;this._phLastX=null;this._repeatPass=0;
    document.querySelectorAll('.cmp-mascot-slot .cmp-beaver, .reps-mascot .cmp-beaver').forEach(b=>b.classList.remove('p-punch','p-kick','p-block','p-chamber'));this._bvrLastPose='';
    const giraffe=document.querySelector('.cmp-mascot-slot .cmp-giraffe');
    if(giraffe){giraffe.classList.remove('gp-bounce','gp-twist','gp-kick','gp-hop');this._girLastPose=null;}
    const neck=giraffe?.querySelector('.gir-neck');if(neck){neck.style.transform='';this._girLastSY=null;}
    const head=giraffe?.querySelector('.gir-head');if(head){head.style.transform='';}
    const sw=document.querySelector('.cmp-staff-wrap');if(sw)sw.classList.remove('locked','playing');
    const _pb=document.getElementById('cmp-play-btn');if(_pb){_pb.classList.remove('on');_pb.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-play"/></svg>';}
  },

  stop(keepSelection){
    this.playing=false;this._wPaused=false;
    clearTimeout(this._wTimer);
    clearInterval(this._laInterval);this._laInterval=null;
    this._wScrollTimers?.forEach(id=>clearTimeout(id));this._wScrollTimers=[];
    this._wMetPulseTimers?.forEach(id=>clearTimeout(id));this._wMetPulseTimers=[];
    this._repeatPass=0;
    document.querySelectorAll('.cmp-mascot-slot .cmp-beaver, .reps-mascot .cmp-beaver').forEach(b=>b.classList.remove('p-punch','p-kick','p-block','p-chamber'));this._bvrLastPose='';
    const giraffe=document.querySelector('.cmp-mascot-slot .cmp-giraffe');
    if(giraffe){giraffe.classList.remove('gp-bounce','gp-twist','gp-kick','gp-hop');this._girLastPose=null;}
    const neck=giraffe?.querySelector('.gir-neck');
    if(neck){neck.style.transform='';this._girLastSY=null;}
    const head=giraffe?.querySelector('.gir-head');
    if(head){head.style.transform='';}
    const sw=document.querySelector('.cmp-staff-wrap');if(sw){sw.style.borderColor='';sw.classList.remove('locked');sw.scrollTo({left:0,behavior:'instant'});}
    this._surpriseMeasures=[];
    this._litI=null;
    this.notes.forEach(n=>n.current=false);
    if(this.notes.length)this.notes[0].current=true;
    this._selectedIdx=this.notes.length?0:null;
    this.render();{cancelAnimationFrame(this._wRAF);this._wRAF=null;}
    // After render, force scroll back to start (render's entry-follow may have moved it)
    requestAnimationFrame(()=>{
      const sw2=document.querySelector('.cmp-staff-wrap');
      if(sw2)sw2.scrollTo({left:0,behavior:'instant'});
    });
    const ph=document.getElementById('cmp-playhead');if(ph){ph.setAttribute('transform','translate(68,0)');ph.removeAttribute('display');}
    const _phB5=document.getElementById('cmp-playhead-bar');if(_phB5)_phB5.style.transform='translateX(68px)';
    // Kill all scheduled audio nodes immediately. Stop at exactly now (not now+small)
    // so future-scheduled repeat-pass nodes are cancelled before they fire — this is
    // what prevents doubled audio on the next play(). Keep the context ALIVE (no close,
    // no suspend) so the sampler worklet stays registered and note timbre is identical
    // on every pass and every replay.
    if(this._wac&&this._wac.state!=='closed'){
      // Instantly zero the master gain — silences ALL voices routed through it
      // (notes, drums, metro) regardless of their individual start/stop schedules.
      // This is the reliable kill; per-node stop() can't cancel a not-yet-started
      // voice and drums previously bypassed master entirely.
      try{if(this._wOut){this._wOut.gain.cancelScheduledValues(this._wac.currentTime);this._wOut.gain.value=0;}}catch(e){}
      this._wNodes.forEach(n=>{
        try{n.stop(0);}catch(e){}
        try{n.disconnect();}catch(e){}
      });
      try{this._wOut&&this._wOut.disconnect();}catch(e){}
    }
    this._wNodes=[];this._wOut=null;this._wOutCtx=null;
    // Clear stale lookahead scheduling state so it can't carry into the next play()
    this._laScheduledUntil=0;this._laBarScheduledUntil=0;this._laBarCursor=0;this._laBarT=0;this._laCursor=0;this._laCursorT=0;this._laLastSpe=null;
    this.playing=false;this._wPaused=false;this._wPauseAt=0;this._wStart=0;this._wStartWall=0;this._phLastX=null;
    document.querySelector('.cmp-staff-wrap')?.classList.remove('playing');
    const _pb=document.getElementById('cmp-play-btn');if(_pb){_pb.classList.remove('on');_pb.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-play"/></svg>';}
  },
});
