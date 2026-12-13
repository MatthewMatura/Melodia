// Mojo Studios: playback scheduler and audio output.
// Methods of the main app object (Cmp); `this` is Cmp.
import { CmpSheet } from '../notation/sheet.js';
import { SampleBank } from './sample-bank.js';
import { Cmp, extend } from '../app/cmp.js';
import { INSTRUMENTS } from '../notation/instruments.js';

extend(Cmp, {
  _laNudge(){
    if(!this.playing||this._wPaused)return;
    // Cancel nodes scheduled beyond current audio time + small buffer
    const ctx=this._wac;
    if(!ctx)return;
    const now=ctx.currentTime;
    // Stop all nodes scheduled beyond now+0.05 (keep nodes already playing)
    this._wNodes.forEach(n=>{try{n.stop(now+0.05);}catch(e){}});
    this._wNodes=[];
    // Reset bar cursor to nearest bar boundary ahead of now
    const spe=this._secPerEighth();
    const cap=this.ts?.cap||8;
    const pr=this._playRange;
    if(!pr)return;
    // Find dur8 cursor corresponding to now
    const elapsed=Math.max(0,now-this._wStart);
    const dur8Elapsed=elapsed/spe;
    const barDur8=cap;
    // Snap cursor to start of current or next bar
    const barIdx=Math.floor(dur8Elapsed/barDur8);
    this._laCursor=barIdx*barDur8;
    this._laCursorT=this._wStart+this._laCursor*spe;
    // Snap drum/metro bar cursor
    const isCompound=(this.ts.v===8&&this.ts.b%3===0&&this.ts.b>3);
    const beatsPerBar=isCompound?(this.ts.b/3):this.ts.b;
    const secPerBeat=(cap*spe)/beatsPerBar;
    this._laBarCursor=barIdx;
    this._laBarT=this._wStart+barIdx*cap*spe;
    // Re-open the just-cancelled window so the next scheduler tick instantly refills it at the
    // new tempo instead of leaving a ~100ms silent gap.
    this._laScheduledUntil=now;
    this._laBarScheduledUntil=now;
  },



  _secPerEighth(){
    if(!this.ts)return 0.25;
    const bu=this.ts.beatUnit;
    const eighthsPerBeat=bu===2?4:bu===8?1:2;
    const isCompound=(this.ts.v===8&&this.ts.b%3===0&&this.ts.b>3);
    const ePB=isCompound?3:eighthsPerBeat;
    return (60/this.tempo)/ePB;
  },

  // Lookahead scheduler — called every _LA_TICK ms while playing.
  // Schedules audio nodes for the next _LA_AHEAD seconds.
  // Reads current tempo/notes/drums state each tick so changes take effect immediately.
  _laScheduler(){
    if(!this.playing||this._wPaused||!this._wac||!this._playRange)return;
    const ctx=this._wac;
    if(ctx.state==='suspended'){try{ctx.resume();}catch(e){}}
    if(ctx.state==='suspended')return; // still suspended — skip this tick
    const now=ctx.currentTime;
    const scheduleUntil=now+this._LA_AHEAD;
    const pr=this._playRange;
    const {playNotes,rStart,rEnd,cumBefore,rangeDur:_rd}=pr;
    const cap=this.ts.cap;
    const spe=this._secPerEighth();
    const totalDur8=playNotes.reduce((a,n)=>a+n.dur8,0);
    // Use full range duration (covers empty trailing measures) for end detection
    const totalDur=Math.max(totalDur8*spe,(rEnd-rStart+1)*cap*spe);
    const isCompound=(this.ts.v===8&&this.ts.b%3===0&&this.ts.b>3);
    const beatsPerBar=isCompound?(this.ts.b/3):this.ts.b;
    const secPerBeat=(cap*spe)/beatsPerBar;

    // Recompute _laCursorT when tempo changes: keep _laCursor fixed, recalc audio time
    // We do this by tracking _laLastSpe and adjusting _laCursorT proportionally
    const _tempoChanged=this._laLastSpe&&Math.abs(this._laLastSpe-spe)>0.0001;
    if(_tempoChanged){
      // Tempo changed — anchor _laCursorT to now for current cursor position
      const elapsedDur8=Math.max(0,(now-this._wStart)/this._laLastSpe);
      this._laCursor=elapsedDur8;
      this._laCursorT=now;
      const barIdx=Math.floor(elapsedDur8/cap);
      this._laBarCursor=barIdx;
      this._laBarT=now-(elapsedDur8-barIdx*cap)*spe;
      this._wStart=now-elapsedDur8*spe;
      // Keep the wall-clock baseline aligned with the audio baseline. The RAF falls back to
      // wall time whenever the AudioContext isn't 'running' (common on iPad during scroll/touch);
      // without this the playhead jumps and stops tracking the notes after a tempo change.
      this._wStartWall=performance.now()-elapsedDur8*spe*1000;
      // Rebuild playhead schedule only on tempo change — rebuilding every tick causes RAF jitter
      this._rebuildPhSchedule(spe,cap,rStart,rEnd,cumBefore,playNotes);
      // The end/loop timer was set at the OLD tempo. Recompute it from the corrected start so
      // playback ends (or loops) at exactly the right moment instead of cutting off or hanging.
      const _endAt=this._wStart+totalDur;
      const _leftMs=Math.max(0,_endAt-now)*1000;
      clearTimeout(this._wTimer);
      if(this.loopOn&&this._playRange){
        this._wTimer=setTimeout(()=>{if(this.playing)this._loopRestart();},_leftMs+100);
      } else if(this.repeatOn){
        this._wTimer=setTimeout(()=>{if(this.playing)this._loopRestart(true);},_leftMs+30);
      } else {
        this._wTimer=setTimeout(()=>this._onPlayEnd(),_leftMs+200);
      }
    }
    this._laLastSpe=spe;

    // Schedule notes ahead
    let cursor=this._laCursor;
    let cursorT=this._laCursorT;
    // Walk through playNotes to find position matching cursor
    let noteT=this._wStart;
    let d8=0;
    const _aud=this._audibleParts();
    const activeAud=!!_aud.find(a=>a.i===this._activePart)?.audible;

    for(let ni=0;ni<playNotes.length;ni++){
      const n=playNotes[ni];
      const nDur=n.dur8*spe;
      const nStartT=this._wStart+d8*spe;
      const nEndT=nStartT+nDur;

      if(nEndT<=now+0.01){d8+=n.dur8;continue;}
      if(nStartT>=scheduleUntil){break;}
      if(nStartT<this._laScheduledUntil){d8+=n.dur8;continue;}

      if(!n.rest&&!n.tied){
        let pDur=nDur;
        for(let j=ni+1;j<playNotes.length&&playNotes[j].tied;j++)pDur+=playNotes[j].dur8*spe;
        if(activeAud){
          const node=this._playTone(ctx,this._pitchToFreq(n,this._clef,this._keysig),nStartT,pDur,this.parts[this._activePart]?.tone);
          if(node)this._wNodes.push(node);
        }
        // Other parts are bulk-scheduled per pass in play() and _loopRestart (by each part's
        // own rhythm), so they are intentionally NOT scheduled note-by-note here.
      }
      d8+=n.dur8;
    }

    // Schedule drums/metronome by bar — only for pass 1.
    // When repeatOn, passes 2-8 are already pre-scheduled in play()'s repeat loop.
    const _rangeDurSec=(rEnd-rStart+1)*cap*spe;
    const _drumEnd=this._wStart+_rangeDurSec;
    let barIdx=this._laBarCursor;
    let barT=this._laBarT;
    const _barDur=beatsPerBar*secPerBeat;
    while(barT<scheduleUntil+_barDur&&barT<_drumEnd-0.01){
      if(barT>=this._laBarScheduledUntil&&barT>=now-0.01){
        if(this.drumOn){
          const barDur=Math.min(beatsPerBar*secPerBeat,_drumEnd-barT);
          const nodes=this._drumScheduleBar(ctx,barT-this._pkOff,secPerBeat,beatsPerBar,isCompound,barDur);
          nodes.forEach(n=>{if(n)this._wNodes.push(n);});
        }
        if(this.metronomeOn){
          for(let b=0;b<beatsPerBar;b++){
            const bt=barT+b*secPerBeat-this._pkOff;
            if(bt>=now&&bt<_drumEnd){
              const node=this._toneMetClick(ctx,bt,b===0);
              if(node)this._wNodes.push(node);
            }
          }
        }
      }
      barIdx++;
      barT=this._wStart+barIdx*cap*spe;
    }
    this._laBarCursor=barIdx;
    this._laBarT=barT;

    // Update scheduled-until watermarks
    this._laScheduledUntil=scheduleUntil;
    this._laBarScheduledUntil=scheduleUntil;
    // End-of-playback is handled exclusively by _wTimer set in play() / _loopRestart().
    // Do NOT call _loopRestart or _onPlayEnd here — repeated 50ms calls would keep
    // resetting _wStart and freeze the playhead at 0 on every loop restart.
  },

  _rebuildPhSchedule(spe,cap,rStart,rEnd,cumBefore,playNotes){
    // Lightweight rebuild of _phSchedule so playhead follows new tempo
    const pkS=(this._pickup8>0?(cap-this._pickup8):0); // pickup: bar-time → content-time (melody audio plays the pickup immediately)
    const wrap=document.querySelector('.cmp-staff-wrap');
    const svgElR=document.getElementById('cmp-svg');
    const svgWR=svgElR?parseFloat(svgElR.style.width||svgElR.getAttribute('width')||600):600;
    const numAccR=(this._keysig?.acc||0);
    const mLeftR=this._clef?(66+numAccR*8):68;
    const pMW=svgElR?Math.max(40,(svgWR-mLeftR)/Math.max(1,this.totalMeasures)):Math.max(80,(wrap?wrap.clientWidth-68:560)/4);
    const pMs=CmpSheet._getMeasures(this.notes,cap,this.totalMeasures,this.ts,this._pickup8||0);
    const isCompound=(this.ts.v===8&&this.ts.b%3===0&&this.ts.b>3);
    const beatSize=isCompound?3:Math.max(1,cap/this.ts.b);
    const sch=[];
    for(let mi=rStart;mi<=rEnd;mi++){
      const mx=68+mi*pMW;const mNotes=pMs[mi]||[];
      const ng=new Array(mNotes.length).fill(-1);let cur=[],grp=0;
      const flush=()=>{if(cur.length>=2){cur.forEach(i=>ng[i]=grp);grp++;}cur=[];};
      for(let i=0;i<mNotes.length;i++){
        const n=mNotes[i];const beamable=!n.rest&&(n.d===8||n.d===16);
        if(!beamable){flush();continue;}
        if(cur.length===0){cur=[i];continue;}
        const beamGrpSize=beatSize;
        const fb=Math.floor(mNotes[cur[0]].startBeat8/beamGrpSize);
        const tb=Math.floor(n.startBeat8/beamGrpSize);
        if(fb===tb&&!(!!mNotes[cur[0]].triplet!==!!n.triplet)){cur.push(i);}else{flush();cur=[i];}
      }
      flush();
      let prevNx=mx;
      mNotes.forEach((n,i)=>{
        const baseNx=mx+(n.startBeat8/cap)*pMW+10;
        const beamed=i>0&&ng[i]>=0&&ng[i]===ng[i-1];
        const nx=i===0?Math.max(mx+15,baseNx):Math.max(beamed?prevNx+11:prevNx+18,baseNx);
        prevNx=nx;
        const trueX=CmpSheet._lastNoteXY&&CmpSheet._lastNoteXY[mi]?CmpSheet._lastNoteXY[mi][i]:undefined;
        const beatX=mx+(n.startBeat8/cap)*pMW+12;
        const schedX=n.rest?beatX:(typeof trueX==='number'?trueX:nx);
        sch.push({t:(mi*cap+n.startBeat8-cumBefore-pkS)*spe,x:schedX});
      });
    }
    const fullRangeDur=Math.max(playNotes.reduce((a,n)=>a+n.dur8,0)*spe,(rEnd-rStart+1)*cap*spe);
    sch.push({t:fullRangeDur,x:68+(rEnd+1)*pMW});
    // Extend schedule through repeat passes so playhead doesn't freeze after pass 1
    if(this.repeatOn){
      const base=sch.slice();
      const repeatPasses=7;
      for(let pass=1;pass<=repeatPasses;pass++){
        base.forEach(e=>sch.push({t:e.t+fullRangeDur*pass,x:e.x}));
      }
    }
    this._phSchedule=sch;
  },



  _getWAC(){
    if(!this._wac||this._wac.state==='closed'){
      this._wac=new(window.AudioContext||window.webkitAudioContext)();
      this._wOut=null;this._wOutCtx=null;
      if(!this._workletReady&&!this._samplersLoading) this._initSamplers();
    } else if(this._wOutCtx!==this._wac){
      this._wOut=null;this._wOutCtx=null;
    }
    try{if(this._wac.state!=='running')this._wac.resume();}catch(e){}
    // Make sure every instrument currently assigned to a part has its real
    // samples fetching/decoding (no-op once loaded).
    try{this.parts.forEach(p=>SampleBank.ensure(p.tone||'piano',this._wac));}catch(e){}
    return this._wac;
  },

    _initSamplers(){
    if(this._workletReady||this._samplersLoading)return;
    if(!this._wac||!this._wac.audioWorklet)return;
    this._samplersLoading=true;
    try{
      const blob=new Blob([window._MELODIA_KS_WORKLET],{type:'application/javascript'});
      const url=URL.createObjectURL(blob);
      this._wac.audioWorklet.addModule(url).then(()=>{
        this._workletReady=true;
        this._samplersLoading=false;
        URL.revokeObjectURL(url);
      }).catch(()=>{this._samplersLoading=false;});
    }catch(e){this._samplersLoading=false;}
  },

    _freqToNote(freq){
    const m=Math.round(12*Math.log2(freq/440)+69);
    const names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
    return names[((m%12)+12)%12]+(Math.floor(m/12)-1);
  },

  // Per-instrument velocity humanization. Real players don't play every note at identical
  // intensity; even ±10–15% variance dramatically increases perceived realism. Base values
  // reflect instrument-family character (brass punchier, winds softer).
  _humanVelocity(tone){
    const base={piano:0.78,violin:0.72,viola:0.72,cello:0.74,dbass:0.74,dbass_pizz:0.82,flute:0.68,trumpet:0.82}[tone]||0.78;
    return Math.max(0.4,Math.min(1.0,base+(Math.random()-0.5)*0.18));
  },

  _getOut(ctx){
    if(this._wOut&&this._wOutCtx===ctx)return this._wOut;
    // Master chain: instruments -> master gain -> [dry + convolver(wet)] -> compressor -> destination
    const master=ctx.createGain();master.gain.value=0.78;
    // Synthesized impulse response: stereo decaying noise with early-reflection shape
    const irDur=2.2,decay=2.6;
    const irLen=Math.max(1,Math.floor(ctx.sampleRate*irDur));
    const ir=ctx.createBuffer(2,irLen,ctx.sampleRate);
    for(let ch=0;ch<2;ch++){
      const dd=ir.getChannelData(ch);
      for(let i=0;i<irLen;i++){
        const x=i/irLen;
        // Slight pre-delay flutter + exponential decay envelope
        dd[i]=(Math.random()*2-1)*Math.pow(1-x,decay)*(0.7+0.3*Math.sin(i*0.013+ch));
      }
    }
    const conv=ctx.createConvolver();conv.buffer=ir;
    const wet=ctx.createGain();wet.gain.value=0.24;
    const dry=ctx.createGain();dry.gain.value=1.0;
    const comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-10;comp.knee.value=12;comp.ratio.value=3;
    comp.attack.value=0.003;comp.release.value=0.12;
    master.connect(dry);master.connect(conv);
    conv.connect(wet);
    dry.connect(comp);wet.connect(comp);
    comp.connect(ctx.destination);
    this._wOut=master;this._wOutCtx=ctx;
    return master;
  },

  setTone(v){this.tone=v;SampleBank.ensure(v,this._wac);},
  setPartTone(i,v){
    if(i<0||i>=this.parts.length)return;
    // An instrument (transposition, range) or a plain sound (electronic / funny)
    const inst=INSTRUMENTS[v]; this.parts[i].inst=inst?v:null; this.parts[i].tone=inst?inst.tone:v;
    SampleBank.ensure(this.parts[i].tone,this._wac);
    if(this._tab==='melody'&&this._buildPitchButtons)this._buildPitchButtons(); this.render();
  },
});
