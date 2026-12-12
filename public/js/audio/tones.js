// Mojo Studios: instrument and drum sounds (synthesized and sampled).
// Methods of the main app object (Cmp); `this` is Cmp.
import { S } from '../core/storage.js';
import { CmpSheet } from '../notation/sheet.js';
import { SampleBank } from './sample-bank.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  _pitchToFreq(n,clef,keysig){
    if(!clef||!keysig||typeof n.staffPos!=='number') return 293.66;
    const sp=n.staffPos;
    const c=CmpSheet.CLEF_CENTER[clef];
    const cs=CmpSheet.LETTER_STEP[c];
    const centerOct=(clef==='bass'||clef==='tenor')?3:4;
    const absStep=centerOct*7+cs+sp;
    const octave=Math.floor(absStep/7);
    const letterIdx=((absStep%7)+7)%7;
    const letter='CDEFGAB'[letterIdx];
    const semOff={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[letter];
    const keyAcc=CmpSheet._keyAccForLetter(letter,keysig);
    const eff=(typeof n.acc==='number')?n.acc:keyAcc;
    const midi=(octave+1)*12+semOff+eff;
    return 440*Math.pow(2,(midi-69)/12);
  },

  // Phase 9G: clean preview tone with shared gain that can be silenced cleanly on next call.
  // Routes both oscillators through a single GainNode we own, so a 20ms ramp to 0 stops everything.
  _playPreview(freq){
    try{
      const ctx=this._getWAC();
      if(ctx.state==='suspended')ctx.resume();
      // Silence previous preview if it's still ringing
      if(this._prevGain){
        const tNow=ctx.currentTime;
        try{
          this._prevGain.gain.cancelScheduledValues(tNow);
          this._prevGain.gain.setValueAtTime(this._prevGain.gain.value||0.001,tNow);
          this._prevGain.gain.exponentialRampToValueAtTime(0.0001,tNow+0.02);
        }catch(e){}
      }
      const t=ctx.currentTime+0.005;
      const dur=0.4;
      const osc=ctx.createOscillator();osc.type='triangle';osc.frequency.value=freq;
      const osc2=ctx.createOscillator();osc2.type='sine';osc2.frequency.value=freq*2;
      const g=ctx.createGain();
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(0.35,t+0.005);
      g.gain.exponentialRampToValueAtTime(0.001,t+dur);
      osc.connect(g);osc2.connect(g);g.connect(ctx.destination);
      osc.start(t);osc2.start(t);osc.stop(t+dur);osc2.stop(t+dur);
      this._prevGain=g;
    }catch(e){}
  },

  _playTone(ctx,freq,startTime,durSec,toneOverride){
    const tone = toneOverride || this.tone;
    // Real recorded samples first (FluidR3_GM); synth is the seamless fallback
    // while an instrument is still downloading/decoding or if offline.
    if(SampleBank.has(tone)){
      const node=SampleBank.play(ctx,this._getOut(ctx),tone,freq,startTime,durSec);
      if(node)return node;
    }
    const fn={
      piano:this._tonePiano, violin:this._toneViolin, viola:this._toneViola, cello:this._toneCello, dbass:this._toneDbass, dbass_pizz:this._toneDbassPizz, flute:this._toneFlute, trumpet:this._toneTrumpet,
      clap:this._toneClap, kick808:this._toneKick808, laser:this._toneLaser,
      slide:this._toneSlide, squeak:this._toneSqueak, raspberry:this._toneRaspberry, honk:this._toneHonk, boing:this._toneBoing
    }[tone] || this._tonePiano;
    return fn.call(this,ctx,freq,startTime,durSec);
  },

  _tonePiano(ctx,freq,t,d){
    const out=this._getOut(ctx);
    const vel=this._humanVelocity('piano');
    const dur=Math.min(d+2.5,7.0);
    const ahead=Math.max(0,t-ctx.currentTime);

    if(this._workletReady){
      // 3 detuned KS strings — the worklet handles pre-roll timing itself
      [-4,0,4].forEach(cents=>{
        try{
          const node=new AudioWorkletNode(ctx,'melodia-ks',{
            numberOfInputs:0,numberOfOutputs:1,channelCount:1,
            processorOptions:{freq,detune:cents,vel,ahead,dur}
          });
          const g=ctx.createGain();
          g.gain.value=0.13; // worklet is silent until note start, no gain gating needed
          // Damper release at note-off
          g.gain.setValueAtTime(0.13,t+d);
          g.gain.exponentialRampToValueAtTime(0.0001,t+d+0.35);
          node.connect(g);g.connect(out);
        }catch(e){}
      });
      // Hammer transient
      const nLen=Math.max(1,Math.floor(ctx.sampleRate*0.018));
      const nbuf=ctx.createBuffer(1,nLen,ctx.sampleRate);
      const nd=nbuf.getChannelData(0);
      for(let i=0;i<nLen;i++)nd[i]=(Math.random()*2-1)*Math.exp(-i*100/nLen);
      const ns=ctx.createBufferSource();ns.buffer=nbuf;
      const nf=ctx.createBiquadFilter();nf.type='bandpass';
      nf.frequency.value=Math.min(freq*5,4500);nf.Q.value=0.9;
      const ng=ctx.createGain();ng.gain.value=0.07*vel;
      ns.connect(nf);nf.connect(ng);ng.connect(out);
      ns.start(t);
      return ns;
    }

    // Fallback: additive synthesis with proper inharmonicity
    // f_n = f*n*sqrt(1+B*n^2) — the stretched overtone series is what makes it "piano"
    const B=0.0001*Math.pow(freq/55,0.7);
    const harms=[];
    for(let n=1;n<=14;n++){
      const fh=freq*n*Math.sqrt(1+B*n*n);
      if(fh>=ctx.sampleRate*0.48)break;
      const amp=n===1?0.26:n===2?0.14:n===3?0.09:n===4?0.055:n===5?0.036:n===6?0.024:n===7?0.017:0.012/n;
      // Higher harmonics decay faster
      const decT=Math.max(0.04,dur*(0.9/n+0.12));
      harms.push({fh,amp,decT});
    }
    // 3 detuned string copies
    [-5,0,5].forEach(cents=>{
      const df=Math.pow(2,cents/1200);
      harms.forEach(({fh,amp,decT})=>{
        const o=ctx.createOscillator();o.type='sine';o.frequency.value=fh*df;
        const g=ctx.createGain();
        g.gain.setValueAtTime(0,t);
        g.gain.linearRampToValueAtTime(amp*vel/3,t+0.004);
        g.gain.exponentialRampToValueAtTime(0.0001,t+decT);
        o.connect(g);g.connect(out);o.start(t);o.stop(t+decT+0.02);
      });
    });
    const nLen2=Math.max(1,Math.floor(ctx.sampleRate*0.022));
    const nbuf2=ctx.createBuffer(1,nLen2,ctx.sampleRate);
    const nd2=nbuf2.getChannelData(0);
    for(let i=0;i<nLen2;i++)nd2[i]=(Math.random()*2-1)*Math.exp(-i*60/nLen2);
    const ns2=ctx.createBufferSource();ns2.buffer=nbuf2;
    const nf2=ctx.createBiquadFilter();nf2.type='bandpass';
    nf2.frequency.value=Math.min(freq*4,3500);nf2.Q.value=1.0;
    const ng2=ctx.createGain();ng2.gain.value=0.14;
    ns2.connect(nf2);nf2.connect(ng2);ng2.connect(out);
    ns2.start(t);ns2.stop(t+0.026);
    return ns2;
  },

    // Bowed-string family: 3-voice detuned ensemble + dual body resonance + delayed vibrato + bow noise.
  _toneBowed(ctx,freq,t,d,bodyHz,brightHz,vibRate,vibDepth,gain){
    const out=this._getOut(ctx);
    const body=ctx.createBiquadFilter();body.type='peaking';body.frequency.value=bodyHz;body.gain.value=7;body.Q.value=2.5;
    const body2=ctx.createBiquadFilter();body2.type='peaking';body2.frequency.value=bodyHz*1.8;body2.gain.value=4;body2.Q.value=2;
    const bright=ctx.createBiquadFilter();bright.type='lowpass';bright.frequency.value=brightHz;bright.Q.value=0.7;
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+Math.min(0.14,d*0.28));
    g.gain.setValueAtTime(gain,t+Math.max(0,d-0.06));g.gain.linearRampToValueAtTime(0.001,t+d);
    // Shared delayed vibrato
    const lfo=ctx.createOscillator();lfo.frequency.value=vibRate;
    const lfoG=ctx.createGain();
    lfoG.gain.setValueAtTime(0,t);
    lfoG.gain.linearRampToValueAtTime(freq*vibDepth,t+Math.min(0.32,d*0.5));
    lfo.connect(lfoG);
    const shim=ctx.createOscillator();shim.type='sine';shim.frequency.value=0.6;
    const shimG=ctx.createGain();shimG.gain.value=freq*0.0018;
    shim.connect(shimG);
    // 3-voice ensemble
    const oscs=[];
    [-9,0,9].forEach(c=>{
      const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=freq*Math.pow(2,c/1200);
      lfoG.connect(o.frequency);shimG.connect(o.frequency);
      o.connect(body);
      o.start(t);o.stop(t+d);
      oscs.push(o);
    });
    body.connect(body2);body2.connect(bright);bright.connect(g);g.connect(out);
    // Bow noise
    const nLen=Math.max(1,Math.floor(ctx.sampleRate*d));
    const nbuf=ctx.createBuffer(1,nLen,ctx.sampleRate);
    const ndd=nbuf.getChannelData(0);for(let i=0;i<nLen;i++)ndd[i]=(Math.random()*2-1);
    const nsrc=ctx.createBufferSource();nsrc.buffer=nbuf;
    const nf=ctx.createBiquadFilter();nf.type='bandpass';nf.frequency.value=freq*3;nf.Q.value=1.4;
    const ng=ctx.createGain();
    ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(0.020,t+Math.min(0.1,d*0.25));
    ng.gain.setValueAtTime(0.020,t+Math.max(0.06,d-0.05));ng.gain.linearRampToValueAtTime(0.001,t+d);
    nsrc.connect(nf);nf.connect(ng);ng.connect(out);
    lfo.start(t);lfo.stop(t+d);shim.start(t);shim.stop(t+d);
    nsrc.start(t);nsrc.stop(t+d);
    return oscs[0];
  },
  _toneViolin(ctx,freq,t,d){return this._toneBowed(ctx,freq,t,d, 600, 3200, 5.0, 0.015, 0.16);},
  _toneViola(ctx,freq,t,d){return this._toneBowed(ctx,freq,t,d, 450, 2400, 4.5, 0.012, 0.18);},
  _toneCello(ctx,freq,t,d){return this._toneBowed(ctx,freq,t,d, 280, 1600, 4.0, 0.010, 0.20);},
  _toneDbass(ctx,freq,t,d){return this._toneBowed(ctx,freq,t,d, 180,  950, 3.5, 0.008, 0.22);},

  _toneDbassPizz(ctx,freq,t,d){
    // Pizzicato (plucked) double bass: sharp finger-pluck transient + harmonics with fast
    // exponential decay + body resonance peak. No bowing, no vibrato. Sustains briefly then
    // dies — duration of the note doesn't extend the decay much, matching real pizzicato.
    const out=this._getOut(ctx);
    const dur=Math.min(Math.max(d,0.4),1.4);
    const body=ctx.createBiquadFilter();body.type='peaking';body.frequency.value=180;body.gain.value=8;body.Q.value=3.0;
    const body2=ctx.createBiquadFilter();body2.type='peaking';body2.frequency.value=320;body2.gain.value=4;body2.Q.value=2.4;
    const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.min(Math.max(freq*5,800),1600);lp.Q.value=0.7;
    // Triangle harmonics decaying at different rates — fundamental rings longest
    const harms=[
      {n:1,amp:0.42,dec:1.00},
      {n:2,amp:0.18,dec:0.55},
      {n:3,amp:0.10,dec:0.38},
      {n:4,amp:0.05,dec:0.28},
      {n:5,amp:0.025,dec:0.22}
    ];
    harms.forEach(h=>{
      const o=ctx.createOscillator();o.type='triangle';
      o.frequency.value=freq*h.n*(1+0.0006*h.n);
      const g=ctx.createGain();
      const hDur=Math.max(0.15,dur*h.dec);
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(h.amp,t+0.003);
      g.gain.exponentialRampToValueAtTime(0.0008,t+hDur);
      o.connect(g);g.connect(body);
      o.start(t);o.stop(t+hDur+0.02);
    });
    body.connect(body2);body2.connect(lp);lp.connect(out);
    // Finger-pluck transient: short broadband noise, lowpassed
    const nLen=Math.max(1,Math.floor(ctx.sampleRate*0.05));
    const nbuf=ctx.createBuffer(1,nLen,ctx.sampleRate);
    const ndd=nbuf.getChannelData(0);for(let i=0;i<nLen;i++)ndd[i]=(Math.random()*2-1)*Math.exp(-i*40/nLen);
    const nsrc=ctx.createBufferSource();nsrc.buffer=nbuf;
    const nf=ctx.createBiquadFilter();nf.type='lowpass';nf.frequency.value=Math.min(freq*3,900);nf.Q.value=1.0;
    const ng=ctx.createGain();ng.gain.value=0.20;
    nsrc.connect(nf);nf.connect(ng);ng.connect(out);
    nsrc.start(t);nsrc.stop(t+0.06);
    return nsrc;
  },

  _toneFlute(ctx,freq,t,d){
    // Sine fundamental + faint 2nd harmonic + chiff attack + delayed vibrato + sustained breath noise.
    const out=this._getOut(ctx);
    const o1=ctx.createOscillator();o1.type='sine';o1.frequency.value=freq;
    const o2=ctx.createOscillator();o2.type='sine';o2.frequency.value=freq*2;
    const lfo=ctx.createOscillator();lfo.frequency.value=5;
    const lfoG=ctx.createGain();
    lfoG.gain.setValueAtTime(0,t);
    lfoG.gain.linearRampToValueAtTime(freq*0.008,t+Math.min(0.32,d*0.5));
    lfo.connect(lfoG);lfoG.connect(o1.frequency);
    const g1=ctx.createGain();
    g1.gain.setValueAtTime(0,t);g1.gain.linearRampToValueAtTime(0.26,t+Math.min(0.06,d*0.22));
    g1.gain.setValueAtTime(0.26,t+Math.max(0,d-0.05));g1.gain.linearRampToValueAtTime(0.001,t+d);
    const g2=ctx.createGain();
    g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(0.05,t+Math.min(0.06,d*0.22));
    g2.gain.setValueAtTime(0.05,t+Math.max(0,d-0.05));g2.gain.linearRampToValueAtTime(0.001,t+d);
    // Chiff burst at attack
    const cLen=Math.max(1,Math.floor(ctx.sampleRate*0.09));
    const cbuf=ctx.createBuffer(1,cLen,ctx.sampleRate);
    const cd=cbuf.getChannelData(0);for(let i=0;i<cLen;i++)cd[i]=(Math.random()*2-1);
    const csrc=ctx.createBufferSource();csrc.buffer=cbuf;
    const cf=ctx.createBiquadFilter();cf.type='bandpass';cf.frequency.value=freq*2;cf.Q.value=0.7;
    const cg=ctx.createGain();
    cg.gain.setValueAtTime(0.14,t);cg.gain.exponentialRampToValueAtTime(0.001,t+0.09);
    csrc.connect(cf);cf.connect(cg);cg.connect(out);
    csrc.start(t);csrc.stop(t+0.1);
    // Sustained breath
    const nLen=Math.max(1,Math.floor(ctx.sampleRate*d));
    const nbuf=ctx.createBuffer(1,nLen,ctx.sampleRate);
    const ndd=nbuf.getChannelData(0);for(let i=0;i<nLen;i++)ndd[i]=(Math.random()*2-1);
    const nsrc=ctx.createBufferSource();nsrc.buffer=nbuf;
    const nf=ctx.createBiquadFilter();nf.type='bandpass';nf.frequency.value=freq*2.5;nf.Q.value=0.9;
    const ng=ctx.createGain();
    ng.gain.setValueAtTime(0,t);ng.gain.linearRampToValueAtTime(0.028,t+0.08);
    ng.gain.setValueAtTime(0.028,t+Math.max(0.12,d-0.05));ng.gain.linearRampToValueAtTime(0.001,t+d);
    o1.connect(g1);g1.connect(out);
    o2.connect(g2);g2.connect(out);
    nsrc.connect(nf);nf.connect(ng);ng.connect(out);
    o1.start(t);o2.start(t);lfo.start(t);nsrc.start(t);
    o1.stop(t+d);o2.stop(t+d);lfo.stop(t+d);nsrc.stop(t+d);
    return o1;
  },

  _toneTrumpet(ctx,freq,t,d){
    // 2-saw ensemble + dual brass formants + filter sweep + pitch dip + delayed vibrato + 2nd-harmonic brightness.
    const out=this._getOut(ctx);
    const o1=ctx.createOscillator();o1.type='sawtooth';
    const o1b=ctx.createOscillator();o1b.type='sawtooth';
    o1.frequency.setValueAtTime(freq*0.985*0.997,t);
    o1.frequency.linearRampToValueAtTime(freq*0.997,t+0.025);
    o1b.frequency.setValueAtTime(freq*0.985*1.003,t);
    o1b.frequency.linearRampToValueAtTime(freq*1.003,t+0.025);
    const o2=ctx.createOscillator();o2.type='triangle';o2.frequency.value=freq*2;
    const lfo=ctx.createOscillator();lfo.frequency.value=5.5;
    const lfoG=ctx.createGain();
    lfoG.gain.setValueAtTime(0,t);
    lfoG.gain.linearRampToValueAtTime(freq*0.008,t+Math.min(0.25,d*0.4));
    lfo.connect(lfoG);
    lfoG.connect(o1.frequency);lfoG.connect(o1b.frequency);
    const f1=ctx.createBiquadFilter();f1.type='peaking';f1.frequency.value=1500;f1.gain.value=9;f1.Q.value=2.5;
    const f2=ctx.createBiquadFilter();f2.type='peaking';f2.frequency.value=2400;f2.gain.value=5;f2.Q.value=3;
    const filt=ctx.createBiquadFilter();filt.type='lowpass';filt.Q.value=1.8;
    filt.frequency.setValueAtTime(500,t);
    filt.frequency.linearRampToValueAtTime(3800,t+Math.min(0.045,d*0.25));
    filt.frequency.linearRampToValueAtTime(2800,t+Math.min(0.16,d*0.55));
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.20,t+Math.min(0.04,d*0.18));
    g.gain.setValueAtTime(0.20,t+Math.max(0,d-0.05));g.gain.linearRampToValueAtTime(0.001,t+d);
    const g2=ctx.createGain();
    g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(0.045,t+Math.min(0.05,d*0.2));
    g2.gain.setValueAtTime(0.045,t+Math.max(0,d-0.05));g2.gain.linearRampToValueAtTime(0.001,t+d);
    o1.connect(f1);o1b.connect(f1);
    f1.connect(f2);f2.connect(filt);filt.connect(g);g.connect(out);
    o2.connect(g2);g2.connect(out);
    o1.start(t);o1b.start(t);o2.start(t);lfo.start(t);
    o1.stop(t+d);o1b.stop(t+d);o2.stop(t+d);lfo.stop(t+d);
    return o1;
  },

  _toneClap(ctx,freq,t,d){return this._playViolin(ctx,freq,t,d);},

  _toneKick808(ctx,freq,t,d){
    const dur=Math.min(d,0.5);
    const osc=ctx.createOscillator();osc.type='sine';
    osc.frequency.setValueAtTime(150,t);osc.frequency.exponentialRampToValueAtTime(40,t+Math.min(0.1,dur*0.4));
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.7,t+0.005);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    osc.connect(g);g.connect(ctx.destination);
    osc.start(t);osc.stop(t+dur);
    return osc;
  },

  _toneLaser(ctx,freq,t,d){
    const dur=Math.min(d,0.35);
    const osc=ctx.createOscillator();osc.type='sawtooth';
    osc.frequency.setValueAtTime(1400,t);osc.frequency.exponentialRampToValueAtTime(120,t+dur);
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.22,t+0.01);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    osc.connect(g);g.connect(ctx.destination);
    osc.start(t);osc.stop(t+dur);
    return osc;
  },

  _toneSlide(ctx,freq,t,d){
    // Classic cartoon slide whistle — sine sweeping up ~1.8x then back down
    const dur=Math.min(d,0.6);
    const osc=ctx.createOscillator();osc.type='sine';
    const peak=dur*0.55;
    osc.frequency.setValueAtTime(420,t);
    osc.frequency.exponentialRampToValueAtTime(1700,t+peak);
    osc.frequency.exponentialRampToValueAtTime(520,t+dur);
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.32,t+0.015);
    g.gain.setValueAtTime(0.32,t+Math.max(0.02,dur-0.04));g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    osc.connect(g);g.connect(ctx.destination);
    osc.start(t);osc.stop(t+dur);
    return osc;
  },

  _toneSqueak(ctx,freq,t,d){
    // Rubber ducky squeak — high sine with rapid upward chirp and slight vibrato
    const dur=Math.min(d,0.25);
    const osc=ctx.createOscillator();osc.type='sine';
    osc.frequency.setValueAtTime(1100,t);
    osc.frequency.exponentialRampToValueAtTime(1900,t+dur*0.5);
    osc.frequency.exponentialRampToValueAtTime(1500,t+dur);
    const lfo=ctx.createOscillator();lfo.frequency.value=22;
    const lfoG=ctx.createGain();lfoG.gain.value=90;
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.28,t+0.01);
    g.gain.setValueAtTime(0.28,t+Math.max(0.02,dur-0.04));g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    lfo.connect(lfoG);lfoG.connect(osc.frequency);
    osc.connect(g);g.connect(ctx.destination);
    osc.start(t);lfo.start(t);osc.stop(t+dur);lfo.stop(t+dur);
    return osc;
  },

  _toneRaspberry(ctx,freq,t,d){
    // Tongue-blow raspberry — low sawtooth with fast LFO flutter through lowpass
    const dur=Math.min(d,0.45);
    const osc=ctx.createOscillator();osc.type='sawtooth';osc.frequency.value=75;
    const lfo=ctx.createOscillator();lfo.type='square';lfo.frequency.value=32;
    const lfoG=ctx.createGain();lfoG.gain.value=55;
    const filt=ctx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=650;filt.Q.value=5;
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.45,t+0.025);
    g.gain.setValueAtTime(0.45,t+Math.max(0.03,dur-0.06));g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    lfo.connect(lfoG);lfoG.connect(osc.frequency);
    osc.connect(filt);filt.connect(g);g.connect(ctx.destination);
    osc.start(t);lfo.start(t);osc.stop(t+dur);lfo.stop(t+dur);
    return osc;
  },

  _toneHonk(ctx,freq,t,d){
    // Bicycle/clown horn — two detuned squares through lowpass for nasal buzz
    const dur=Math.min(d,0.25);
    const o1=ctx.createOscillator();o1.type='square';o1.frequency.value=260;
    const o2=ctx.createOscillator();o2.type='square';o2.frequency.value=263;
    const filt=ctx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=1400;filt.Q.value=2;
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.3,t+0.015);
    g.gain.setValueAtTime(0.3,t+Math.max(0.02,dur-0.04));g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o1.connect(filt);o2.connect(filt);filt.connect(g);g.connect(ctx.destination);
    o1.start(t);o2.start(t);o1.stop(t+dur);o2.stop(t+dur);
    return o1;
  },

  _toneBoing(ctx,freq,t,d){
    const dur=Math.min(d,0.4);
    const osc=ctx.createOscillator();osc.type='triangle';
    osc.frequency.setValueAtTime(600,t);osc.frequency.exponentialRampToValueAtTime(160,t+dur);
    const lfo=ctx.createOscillator();lfo.frequency.value=14;
    const lfoG=ctx.createGain();lfoG.gain.value=80;
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.4,t+0.01);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    lfo.connect(lfoG);lfoG.connect(osc.frequency);osc.connect(g);g.connect(ctx.destination);
    osc.start(t);lfo.start(t);osc.stop(t+dur);lfo.stop(t+dur);
    return osc;
  },

  _toneMetClick(ctx,t,accent){
    // Metronome tick — square wave, short envelope; accent = downbeat
    const freq=accent?1200:800;
    const gain=accent?0.35:0.22;
    const dur=0.04;
    const osc=ctx.createOscillator();osc.type='square';osc.frequency.value=freq;
    const g=ctx.createGain();
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(gain,t+0.002);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    osc.connect(g);g.connect(this._getOut(ctx));
    osc.start(t);osc.stop(t+dur);
    return osc;
  },

  _drumKick(ctx,t){
    const out=ctx.createGain();out.gain.value=0.38;out.connect(this._getOut(ctx));

    // Sub body — deep sine with fast pitch sweep
    const osc=ctx.createOscillator();osc.type='sine';
    osc.frequency.setValueAtTime(180,t);
    osc.frequency.exponentialRampToValueAtTime(38,t+0.08);
    const gOsc=ctx.createGain();
    gOsc.gain.setValueAtTime(0,t);
    gOsc.gain.linearRampToValueAtTime(1.0,t+0.004);
    gOsc.gain.exponentialRampToValueAtTime(0.001,t+0.38);
    osc.connect(gOsc);gOsc.connect(out);
    osc.start(t);osc.stop(t+0.40);

    // Click transient — very short noise burst for attack
    const cLen=Math.floor(ctx.sampleRate*0.008);
    const cBuf=ctx.createBuffer(1,cLen,ctx.sampleRate);
    const cData=cBuf.getChannelData(0);
    for(let i=0;i<cLen;i++)cData[i]=(Math.random()*2-1)*(1-i/cLen);
    const cSrc=ctx.createBufferSource();cSrc.buffer=cBuf;
    const cFilt=ctx.createBiquadFilter();cFilt.type='bandpass';cFilt.frequency.value=3500;cFilt.Q.value=0.5;
    const gC=ctx.createGain();gC.gain.value=0.35;
    cSrc.connect(cFilt);cFilt.connect(gC);gC.connect(out);
    cSrc.start(t);cSrc.stop(t+0.010);

    return osc;
  },

  _drumSnare(ctx,t){
    const out=ctx.createGain();out.gain.value=0.32;out.connect(this._getOut(ctx));

    // Noise layer — the snap
    const nLen=Math.floor(ctx.sampleRate*0.22);
    const nBuf=ctx.createBuffer(1,nLen,ctx.sampleRate);
    const nData=nBuf.getChannelData(0);
    for(let i=0;i<nLen;i++)nData[i]=Math.random()*2-1;
    const nSrc=ctx.createBufferSource();nSrc.buffer=nBuf;

    // Two bandpass filters mixed: high crack + mid body
    const fHi=ctx.createBiquadFilter();fHi.type='bandpass';fHi.frequency.value=5000;fHi.Q.value=0.7;
    const fMid=ctx.createBiquadFilter();fMid.type='bandpass';fMid.frequency.value=1200;fMid.Q.value=1.2;
    const gHi=ctx.createGain();gHi.gain.value=0.55;
    const gMid=ctx.createGain();gMid.gain.value=0.30;
    const gEnv=ctx.createGain();
    gEnv.gain.setValueAtTime(0,t);
    gEnv.gain.linearRampToValueAtTime(1,t+0.002);
    gEnv.gain.exponentialRampToValueAtTime(0.001,t+0.16);

    nSrc.connect(fHi);fHi.connect(gHi);gHi.connect(gEnv);
    nSrc.connect(fMid);fMid.connect(gMid);gMid.connect(gEnv);
    gEnv.connect(out);
    nSrc.start(t);nSrc.stop(t+0.22);

    // Tonal body — pitched component
    const osc=ctx.createOscillator();osc.type='triangle';
    osc.frequency.setValueAtTime(230,t);
    osc.frequency.exponentialRampToValueAtTime(180,t+0.025);
    const gB=ctx.createGain();
    gB.gain.setValueAtTime(0,t);
    gB.gain.linearRampToValueAtTime(0.22,t+0.003);
    gB.gain.exponentialRampToValueAtTime(0.001,t+0.06);
    osc.connect(gB);gB.connect(out);
    osc.start(t);osc.stop(t+0.07);

    return nSrc;
  },

  _drumHat(ctx,t,open){
    const dur=open?0.35:0.055;
    const out=ctx.createGain();out.gain.value=0.28;out.connect(this._getOut(ctx));

    // Metallic hi-hat: six detuned square oscillators ring-modulated through noise
    // Simpler but convincing: shaped noise through dual highpass + notch
    const nLen=Math.floor(ctx.sampleRate*(dur+0.01));
    const nBuf=ctx.createBuffer(1,nLen,ctx.sampleRate);
    const nData=nBuf.getChannelData(0);
    for(let i=0;i<nLen;i++)nData[i]=Math.random()*2-1;
    const nSrc=ctx.createBufferSource();nSrc.buffer=nBuf;

    const hp1=ctx.createBiquadFilter();hp1.type='highpass';hp1.frequency.value=8000;hp1.Q.value=0.5;
    const hp2=ctx.createBiquadFilter();hp2.type='highpass';hp2.frequency.value=5000;hp2.Q.value=1.4;
    const notch=ctx.createBiquadFilter();notch.type='notch';notch.frequency.value=11000;notch.Q.value=2;

    const gEnv=ctx.createGain();
    gEnv.gain.setValueAtTime(0,t);
    gEnv.gain.linearRampToValueAtTime(open?0.22:0.28,t+0.001);
    if(open){
      gEnv.gain.setValueAtTime(0.22,t+dur*0.7);
      gEnv.gain.exponentialRampToValueAtTime(0.001,t+dur);
    } else {
      gEnv.gain.exponentialRampToValueAtTime(0.001,t+dur);
    }

    nSrc.connect(hp1);hp1.connect(hp2);hp2.connect(notch);notch.connect(gEnv);gEnv.connect(out);
    nSrc.start(t);nSrc.stop(t+dur+0.015);

    return nSrc;
  },


  _drumPattern(beatsPerBar,isCompound,ts){
    return this._drumPatternStyled(beatsPerBar,isCompound,this._drumStyle||1,ts||this.ts);
  },

  // Compute beat grouping for irregular meters (musically intelligent)
  _meterGroups(beats){
    const G={5:[3,2],7:[2,2,3],9:[2,2,2,3],10:[3,3,2,2],11:[3,3,3,2],13:[3,3,3,2,2]};
    return G[beats]||Array(beats).fill(1);
  },

  _patFromGrid(grid,beatsPerBar,subsPerBeat){
    const slots=grid.replace(/\s/g,'').split('');
    const beats=[];
    for(let b=0;b<beatsPerBar;b++){
      const sub=[];
      for(let s=0;s<subsPerBeat;s++){
        const ch=slots[b*subsPerBeat+s]||'.';
        const h={};
        if(ch==='K')h.k=true;
        if(ch==='S')h.s=true;
        if(ch==='H')h.h=true;
        if(ch==='O')h.oh=true;
        if(ch==='A'){h.k=true;h.h=true;}
        if(ch==='B'){h.s=true;h.h=true;}
        if(ch==='C'){h.k=true;h.s=true;}
        if(ch==='D'){h.k=true;h.s=true;h.h=true;}
        sub.push(h);
      }
      beats.push({sub});
    }
    return beats;
  },

  _drumPatternStyled(beatsPerBar,isCompound,style,ts){
    const num=ts?ts.b:beatsPerBar;
    const den=ts?ts.v:4;
    const sRaw=Math.max(1,style||1);

    // 4/4 and 2/2 — 8 catchy, instantly recognizable grooves (16th grid).
    if((num===4&&den===4)||(num===2&&den===2)){
      const s=((sRaw-1)%8)+1;
      const P={
        1:'A.H.B.H.A.H.B.H.', // Rock — straight backbeat
        2:'A.O.D.O.A.O.D.O.', // House — four-on-the-floor + open hats
        3:'AHHABHHHHHAHBHHH', // Funk — syncopated 16ths
        4:'A..H..K.B..H.H..', // Hip-Hop — half-time
        5:'A.H.B.A.A.H.B.H.', // Motown — driving backbeat
        6:'.H.H.H.HCH.H.H.H', // Reggae — one drop on beat 3
        7:'AHHAHHHHBHAHHHHH', // Trap — rolling 16th hats
        8:'K.K.S...K.K.S...'  // Stomp — stomp-stomp-clap
      };
      return this._patFromGrid(P[s],4,4);
    }
    const s=((sRaw-1)%4)+1;

    // 3/4
    if(num===3&&den===4){
      const P={
        1:'K...S...S...', // Waltz
        2:'A.H.B.H.H.H.', // Jazz Waltz
        3:'AHAHBHAHAHAH', // Rock Waltz driving 8ths
        4:'K..HS..KS..H'  // Country synco
      };
      return this._patFromGrid(P[s],3,4);
    }

    // 2/4
    if(num===2&&den===4){
      const P={
        1:'AHBH',     // March
        2:'A.H.B.H.', // Groove
        3:'AHHBHH',   // Polka
        4:'A...B...'  // Half-time 2/4
      };
      return this._patFromGrid(P[s],2,den===4?4:2);
    }

    // 6/8 (compound 2)
    if(num===6&&den===8){
      const flat={
        1:[{k:1,h:1},{h:1},{h:1},{s:1,h:1},{h:1},{h:1}], // March/Jig
        2:[{k:1,h:1},{h:1},{h:1},{k:1,h:1},{s:1,h:1},{h:1}], // Irish Jig K on 1&4
        3:[{k:1,h:1},{},{h:1},{s:1},{k:1,h:1},{s:1}], // Afro 6/8
        4:[{k:1,h:1},{h:1},{s:1},{s:1,h:1},{k:1},{h:1}]  // Bossa
      }[s];
      const mk=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,!!v]));
      return [{sub:flat.slice(0,3).map(mk)},{sub:flat.slice(3,6).map(mk)}];
    }

    // 9/8 (compound 3)
    if(num===9&&den===8){
      const flat={
        1:[{k:1,h:1},{h:1},{h:1},{s:1,h:1},{h:1},{h:1},{s:1,h:1},{h:1},{h:1}],
        2:[{k:1,h:1},{h:1},{h:1},{k:1},{s:1,h:1},{h:1},{s:1,h:1},{h:1},{h:1}],
        3:[{k:1,h:1},{},{h:1},{s:1},{k:1},{h:1},{k:1,h:1},{s:1},{h:1}],
        4:[{k:1,h:1},{},{h:1},{},{s:1,h:1},{},{k:1},{s:1},{h:1}]
      }[s];
      const mk=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,!!v]));
      return [{sub:flat.slice(0,3).map(mk)},{sub:flat.slice(3,6).map(mk)},{sub:flat.slice(6,9).map(mk)}];
    }

    // 12/8 (compound 4)
    if(num===12&&den===8){
      const mk=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,!!v]));
      const H={h:1},K={k:1,h:1},S={s:1,h:1},k={k:1},s={s:1,h:1};
      const PATS={
        1:[K,H,H,S,H,H,K,H,H,S,H,H],    // Blues shuffle
        2:[K,H,H,S,H,{k:1},K,H,H,S,H,H], // R&B ghost K
        3:[K,H,H,S,H,H,{k:1},H,H,S,H,H], // Gospel
        4:[K,H,{k:1},S,H,H,{k:1},H,K,s,H,S] // Latin clave
      }[s];
      const b=[];for(let i=0;i<4;i++)b.push({sub:PATS.slice(i*3,i*3+3).map(mk)});
      return b;
    }

    // 5/4
    if(num===5&&den===4){
      const P={
        1:'AHBHAHBHAH', // Rock 5/4 (3+2)
        2:'AHBHAHBHBH', // Jazz 5/4
        3:'AHAHBHAHBH', // 2+3 feel
        4:'KHBHKHBHAH'  // Prog funk
      };
      return this._patFromGrid(P[s],5,2);
    }

    // 7/8
    if(num===7&&den===8){
      const mk=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,!!v]));
      const K={k:1,h:1},S={s:1,h:1},H={h:1},k={k:1},h={h:1};
      const PATS={
        1:[K,H,S,H,K,H,S],  // 2+2+3 rock
        2:[K,H,S,K,H,S,H],  // 3+2+2
        3:[K,H,K,S,H,K,S],  // 2+3+2
        4:[K,S,H,K,H,S,k]   // Funk 7
      }[s];
      return PATS.map(o=>({sub:[mk(o)]}));
    }

    // 3/8
    if(num===3&&den===8){
      const mk=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,!!v]));
      const K={k:1,h:1},S={s:1,h:1},H={h:1};
      const PATS={1:[K,H,S],2:[K,S,H],3:[K,H,H],4:[K,S,S]}[s];
      return PATS.map(o=>({sub:[mk(o)]}));
    }

    // Generic fallback for custom time sigs
    const groups=this._meterGroups(num);
    const groupStarts=[];let acc=0;
    for(const g of groups){groupStarts.push(acc);acc+=g;}
    const beats2=[];
    for(let b=0;b<num;b++){
      const isDown=groupStarts.includes(b);
      const isBack=b>0&&(b===1||(num>4&&b===Math.floor(num/2)));
      const s0={},s1={};
      if(isDown)s0.k=true; else if(isBack)s0.s=true; else if(b%2!==0)s0.s=true;
      if(s<=2){s0.h=true;s1.h=true;}else{s0.h=true;}
      beats2.push({sub:[s0,s1]});
    }
    return beats2;
  },

  _drumScheduleBar(ctx,t0,secPerBeat,beatsPerBar,isCompound,maxDur){
    const pat=this._drumPattern(beatsPerBar,isCompound,this.ts);
    const nodes=[];
    const tEnd=maxDur!=null?t0+maxDur:Infinity;
    for(let b=0;b<pat.length;b++){
      const bt=t0+b*secPerBeat;
      if(bt>=tEnd)break;
      const subs=pat[b].sub;
      const subDur=secPerBeat/subs.length;
      subs.forEach((hits,si)=>{
        const t=bt+si*subDur;
        if(t>=tEnd)return;
        if(hits.k)nodes.push(this._drumKick(ctx,t));
        if(hits.s)nodes.push(this._drumSnare(ctx,t));
        if(hits.h)nodes.push(this._drumHat(ctx,t,false));
        if(hits.oh)nodes.push(this._drumHat(ctx,t,true));
      });
    }
    return nodes;
  },
});
