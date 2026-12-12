// Mojo Studios: Karplus-Strong piano string AudioWorklet source (loaded as a blob by the tone engine).

// Karplus-Strong piano string — AudioWorklet processor (blob-loaded)
// The worklet handles pre-roll silence itself so the string isn't decaying before we hear it.
window._MELODIA_KS_WORKLET=`
class MelodiaKS extends AudioWorkletProcessor {
  constructor(options){
    super();
    const o=options.processorOptions||{};
    const freq=(o.freq||440)*Math.pow(2,(o.detune||0)/1200);
    this._vel=o.vel||0.8;
    // Correct decay: target -60dB after T seconds where T decreases with pitch
    // T = 28*(27.5/freq)^0.55 matches observed piano decay times across the range
    const T=28*Math.pow(27.5/freq,0.55);
    this._decay=Math.exp(-6.908/(freq*T));
    const ahead=o.ahead||0;   // seconds of silence before note starts
    const dur=o.dur||3;
    const period=sampleRate/freq;
    const len=Math.max(2,Math.round(period));
    this._frac=period-Math.floor(period);
    this._buf=new Float32Array(len);
    this._pos=0;
    this._apX=0;this._apY=0; // all-pass state for inharmonicity
    // Inharmonicity: c ∈ [0,0.12] — higher freq = stiffer string = more stretch
    this._apC=Math.min(0.12,0.00015*Math.pow(freq/27.5,1.1));
    this._startSamp=Math.round(ahead*sampleRate);
    this._totalSamp=Math.ceil((ahead+dur+0.8)*sampleRate);
    this._n=0;
    this._running=false; // buffer not excited until startSamp
  }
  _excite(){
    // Initialize delay buffer with velocity-scaled filtered noise at note-on
    const bri=Math.min(0.08+this._vel*0.62,0.96);
    let prev=0;
    for(let i=0;i<this._buf.length;i++){
      const n=Math.random()*2-1;
      prev=prev+bri*(n-prev);
      this._buf[i]=prev*this._vel*0.7;
    }
  }
  process(inputs,outputs){
    const ch=outputs[0][0];
    if(!ch||this._n>=this._totalSamp)return false;
    const len=this._buf.length;
    for(let i=0;i<ch.length;i++){
      if(this._n===this._startSamp){this._excite();this._running=true;}
      if(!this._running){ch[i]=0;this._n++;continue;}
      const p=this._pos;
      const q=(p+1)%len;
      const s0=this._buf[p],s1=this._buf[q];
      // Fractional delay output (linear interpolation)
      ch[i]=s0+this._frac*(s1-s0);
      // Feedback: averaging lowpass + all-pass filter for inharmonicity
      const avg=this._decay*0.5*(s0+s1);
      // First-order all-pass: y[n]=c*(avg-y[n-1])+x[n-1]
      const apOut=this._apC*(avg-this._apY)+this._apX;
      this._apX=avg;this._apY=apOut;
      this._buf[p]=apOut;
      this._pos=q;
      this._n++;
    }
    return this._n<this._totalSamp;
  }
}
registerProcessor('melodia-ks',MelodiaKS);
`;
