// Mojo Studios: Compose Harmony tab: chords.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  // === Harmony tab methods ===
  _CHORD_INTERVALS:{maj:[0,4,7],min:[0,3,7],'7':[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],dim:[0,3,6],aug:[0,4,8],sus4:[0,5,7]},
  _CHORD_QUALITY_LABELS:{maj:'',min:'m','7':'7',maj7:'maj7',m7:'m7',dim:'°',aug:'+',sus4:'sus4'},
  _ROOT_MIDI:{C:60,'C#':61,Db:61,D:62,'D#':63,Eb:63,E:64,F:65,'F#':66,Gb:66,G:67,'G#':68,Ab:68,A:69,'A#':70,Bb:70,B:71},
  _harmonyChordLabel(){
    if(!this._harmonyRoot)return '—';
    const r=this._harmonyRoot+(this._harmonyAccidental||'');
    return r+(this._CHORD_QUALITY_LABELS[this._harmonyQuality]||'');
  },
  setHarmonyRoot(r){
    this._harmonyRoot=r;
    this._updateHarmonyUI();
  },
  toggleHarmonyAccidental(){
    if(this._harmonyAccidental==='')this._harmonyAccidental='#';
    else if(this._harmonyAccidental==='#')this._harmonyAccidental='b';
    else this._harmonyAccidental='';
    this._updateHarmonyUI();
  },
  setHarmonyQuality(q){
    this._harmonyQuality=q;
    this._updateHarmonyUI();
  },
  setHarmonyInstrument(inst){
    this._harmonyInstrument=inst;
    document.querySelectorAll('.cmp-harmony-instrument-btn').forEach(b=>b.classList.remove('active'));
    const el=document.getElementById('hinst-'+inst);
    if(el)el.classList.add('active');
  },
  setHarmonyStyle(style){
    this._harmonyStyle=style;
    document.querySelectorAll('.cmp-harmony-style-btn').forEach(b=>b.classList.remove('active'));
    const el=document.getElementById('hstyle-'+style);
    if(el)el.classList.add('active');
  },
  placeHarmonyChord(measureIdx){
    if(!this._harmonyRoot){Toast.show({ic:'⚠',title:'Select a chord first',sub:'Tap a root note and quality above.',type:'e'});return;}
    const root=this._harmonyRoot+(this._harmonyAccidental||'');
    const label=this._harmonyChordLabel();
    this._harmonies=this._harmonies.filter(h=>h.measure!==measureIdx);
    this._harmonies.push({measure:measureIdx,root,quality:this._harmonyQuality,label});
    this._harmonies.sort((a,b)=>a.measure-b.measure);
    Toast.show({ic:'🎼',title:label+' placed',sub:'Measure '+(measureIdx+1)});
    this._previewHarmonyChord(root,this._harmonyQuality);
    this.render();
  },
  removeHarmonyChord(measureIdx){
    this._harmonies=this._harmonies.filter(h=>h.measure!==measureIdx);
    this.render();
  },
  _previewHarmonyChord(root,quality){
    try{
      const ctx=this._getWAC();
      if(!ctx)return;
      if(ctx.state==='suspended')ctx.resume();
      const midi=this._ROOT_MIDI[root]||60;
      const intervals=this._CHORD_INTERVALS[quality]||[0,4,7];
      const now=ctx.currentTime+0.05;
      intervals.forEach((iv,i)=>{
        const freq=440*Math.pow(2,(midi+iv-69)/12);
        const offset=this._harmonyStyle==='arpeggio'?i*0.12:this._harmonyStyle==='strum'?i*0.04:0;
        this._playHarmonyNote(ctx,freq,now+offset,0.6,0.8);
      });
    }catch(e){}
  },
  _playHarmonyNote(ctx,freq,when,dur,gain){
    try{
      const inst=this._harmonyInstrument;
      const g=ctx.createGain();
      g.connect(this._getOut?this._getOut(ctx):ctx.destination);
      let src=null;
      if(inst==='strings'){
        const osc=ctx.createOscillator();
        osc.type='sawtooth';osc.frequency.value=freq;
        const filt=ctx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=freq*3;
        osc.connect(filt);filt.connect(g);
        g.gain.setValueAtTime(0,when);
        g.gain.linearRampToValueAtTime(gain*0.5,when+0.3);
        g.gain.setValueAtTime(gain*0.5,when+dur-0.15);
        g.gain.linearRampToValueAtTime(0,when+dur+0.3);
        osc.start(when);osc.stop(when+dur+0.4);
        src=osc;
      } else if(inst==='winds'){
        const osc=ctx.createOscillator();
        osc.type='triangle';osc.frequency.value=freq;
        g.gain.setValueAtTime(0,when);
        g.gain.linearRampToValueAtTime(gain*0.6,when+0.18);
        g.gain.setValueAtTime(gain*0.6,when+dur-0.1);
        g.gain.linearRampToValueAtTime(0,when+dur+0.15);
        osc.connect(g);osc.start(when);osc.stop(when+dur+0.2);
        src=osc;
      } else if(inst==='guitar'){
        const p=Math.round(ctx.sampleRate/freq);
        const bufLen=Math.ceil(ctx.sampleRate*1.8);
        const buf=ctx.createBuffer(1,bufLen,ctx.sampleRate);
        const d=buf.getChannelData(0);
        for(let i=0;i<p;i++)d[i]=(Math.random()*2-1)*0.8;
        for(let i=p;i<bufLen;i++)d[i]=(d[i-p]+d[i-p+1<bufLen?i-p+1:i-p])*0.498;
        const s=ctx.createBufferSource();s.buffer=buf;
        s.connect(g);g.gain.setValueAtTime(gain,when);g.gain.exponentialRampToValueAtTime(0.001,when+1.6);
        s.start(when);
        src=s;
      } else {
        const osc=ctx.createOscillator();osc.type='triangle';osc.frequency.value=freq;
        g.gain.setValueAtTime(gain*0.7,when);g.gain.exponentialRampToValueAtTime(0.001,when+dur+0.5);
        osc.connect(g);osc.start(when);osc.stop(when+dur+0.6);
        src=osc;
      }
      return src;
    }catch(e){return null;}
  },
  // Schedule all placed chords across the play range, starting at absolute time wStart.
  // styleArp/strum offset stagger; block hits all tones together. Returns nodes to track.
  _scheduleHarmony(ctx,wStart,rStart,rEnd,cumBefore){
    if(!this._harmonies||!this._harmonies.length)return [];
    const spe=this._secPerEighth();
    const cap=this.ts.cap;
    const style=this._harmonyStyle||'block';
    const out=[];
    this._harmonies.forEach(hc=>{
      if(hc.measure<rStart||hc.measure>rEnd)return;
      const intervals=this._CHORD_INTERVALS[hc.quality]||[0,4,7];
      const midi=this._ROOT_MIDI[hc.root]||60;
      // Measure start time relative to range, then absolute (pickup: align to content time).
      const pkS=(this._pickup8>0?(cap-this._pickup8):0);
      const measRel=(hc.measure*cap-cumBefore-pkS)*spe;
      const measStart=wStart+measRel;
      const measDur=cap*spe;
      const freqs=intervals.map(iv=>440*Math.pow(2,(midi+iv-69)/12));
      if(style==='block'){
        freqs.forEach(f=>{const n=this._playHarmonyNote(ctx,f,measStart,measDur*0.95,0.5);if(n)out.push(n);});
      } else if(style==='arpeggio'){
        // Even spread of chord tones across the measure (one cycle per beat-ish)
        const step=measDur/Math.max(4,freqs.length);
        freqs.forEach((f,i)=>{const n=this._playHarmonyNote(ctx,f,measStart+i*step,measDur*0.4,0.5);if(n)out.push(n);});
      } else if(style==='alberti'){
        // low-high-mid-high pattern across 4 sub-beats
        const order=[0,2,1,2].map(i=>freqs[Math.min(i,freqs.length-1)]);
        const step=measDur/4;
        order.forEach((f,i)=>{const n=this._playHarmonyNote(ctx,f,measStart+i*step,step*0.9,0.45);if(n)out.push(n);});
      } else if(style==='strum'){
        freqs.forEach((f,i)=>{const n=this._playHarmonyNote(ctx,f,measStart+i*0.04,measDur*0.9,0.5);if(n)out.push(n);});
      } else if(style==='walk'){
        // walking bass: root, then chord tones stepping each beat
        const beats=Math.max(2,Math.round(cap/(this.ts.v===8?3:2)));
        const step=measDur/beats;
        for(let b=0;b<beats;b++){const f=freqs[b%freqs.length];const n=this._playHarmonyNote(ctx,f,measStart+b*step,step*0.9,0.5);if(n)out.push(n);}
      } else {
        freqs.forEach(f=>{const n=this._playHarmonyNote(ctx,f,measStart,measDur*0.95,0.5);if(n)out.push(n);});
      }
    });
    return out;
  },
  _updateHarmonyUI(){
    const label=this._harmonyChordLabel();
    const disp=document.getElementById('cmp-harmony-display');
    if(disp)disp.textContent=label||'?';
    ['C','D','E','F','G','A','B'].forEach(r=>{
      const b=document.getElementById('hrb-'+r);
      if(b)b.classList.toggle('selected',r===this._harmonyRoot);
    });
    const accBtn=document.getElementById('hrb-sharp');
    if(accBtn)accBtn.textContent=this._harmonyAccidental===''?'♮':this._harmonyAccidental==='#'?'♯':'♭';
    Object.keys(this._CHORD_INTERVALS).forEach(q=>{
      const b=document.getElementById('hqb-'+q);
      if(b)b.classList.toggle('selected',q===this._harmonyQuality);
    });
  },
});
