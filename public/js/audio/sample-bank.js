// Mojo Studios: sampled instruments (SampleBank): loads and plays soundfont samples.

export const SampleBank={
  BASE:'https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/',
  GM:{piano:'acoustic_grand_piano',violin:'violin',viola:'viola',cello:'cello',dbass:'contrabass',dbass_pizz:'pizzicato_strings',flute:'flute',trumpet:'trumpet',guitar:'acoustic_guitar_nylon',piccolo:'piccolo',oboe:'oboe',english_horn:'english_horn',clarinet:'clarinet',bassoon:'bassoon',soprano_sax:'soprano_sax',alto_sax:'alto_sax',tenor_sax:'tenor_sax',bari_sax:'baritone_sax',horn:'french_horn',trombone:'trombone',tuba:'tuba',voice:'choir_aahs',marimba:'marimba',xylophone:'xylophone',glock:'glockenspiel'},
  GAIN:{piano:0.95,violin:0.85,viola:0.85,cello:0.9,dbass:0.95,dbass_pizz:1.0,flute:0.8,trumpet:0.75},
  REL:{piano:0.35,violin:0.22,viola:0.22,cello:0.25,dbass:0.25,dbass_pizz:0.12,flute:0.12,trumpet:0.1},
  NOTE_NAMES:['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'],
  _raw:{},_buf:{},_loading:{},_failed:{},_pd:{},
  has(tone){return !!this.GM[tone];},
  // Fetch the instrument's sample script; once present, optionally pre-decode.
  ensure(tone,ctx){
    const gm=this.GM[tone];
    if(!gm)return;
    if(this._raw[tone]){ if(ctx&&!this._pd[tone])this._predecode(tone,ctx); return; }
    if(this._loading[tone]||this._failed[tone])return;
    this._loading[tone]=true;
    window.MIDI=window.MIDI||{};window.MIDI.Soundfont=window.MIDI.Soundfont||{};
    const s=document.createElement('script');
    s.src=this.BASE+gm+'-mp3.js';
    s.onload=()=>{
      this._loading[tone]=false;
      const bank=window.MIDI&&window.MIDI.Soundfont&&window.MIDI.Soundfont[gm];
      if(!bank){this._failed[tone]=true;return;}
      this._raw[tone]=bank;this._buf[tone]={};
      if(ctx)this._predecode(tone,ctx);
    };
    s.onerror=()=>{this._loading[tone]=false;this._failed[tone]=true;};
    document.head.appendChild(s);
  },
  _decode(tone,name,ctx){
    const raw=this._raw[tone]&&this._raw[tone][name];
    if(!raw||!ctx)return Promise.resolve(null);
    const b=this._buf[tone];
    if(b[name])return Promise.resolve(b[name]);
    if(b['~'+name])return b['~'+name];
    let u8;
    try{
      const bin=atob((raw.split(',')[1]||''));
      u8=new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
    }catch(e){return Promise.resolve(null);}
    const p=new Promise(res=>{
      const ok=buf=>{b[name]=buf;delete b['~'+name];res(buf);};
      const fail=()=>{delete b['~'+name];res(null);};
      try{ctx.decodeAudioData(u8.buffer,ok,fail);}catch(e){fail();}
    });
    b['~'+name]=p;return p;
  },
  // Background-decode the whole bank gently (one note every ~25ms) to avoid jank.
  _predecode(tone,ctx){
    if(this._pd[tone])return;this._pd[tone]=true;
    const names=Object.keys(this._raw[tone]||{});
    let i=0;
    const step=()=>{ if(i>=names.length)return; this._decode(tone,names[i++],ctx); setTimeout(step,25); };
    step();
  },
  _nameForMidi(m){return this.NOTE_NAMES[m%12]+(Math.floor(m/12)-1);},
  _midiForName(n){
    const m=n.match(/^([A-G]b?)(-?\d+)$/);if(!m)return 69;
    return this.NOTE_NAMES.indexOf(m[1])+(parseInt(m[2],10)+1)*12;
  },
  // Schedule freq at time t for d seconds through `out`. Returns the source node,
  // or null when the sample isn't decoded yet (caller falls back to synth).
  play(ctx,out,tone,freq,t,d){
    if(!this.GM[tone]||!freq||freq<=0)return null;
    if(!this._raw[tone]){this.ensure(tone,ctx);return null;}
    const midi=Math.max(21,Math.min(108,Math.round(69+12*Math.log2(freq/440))));
    let name=this._nameForMidi(midi),buf=this._buf[tone][name];
    if(!buf){
      // Nearest decoded neighbour (repitched) bridges the gap while decoding finishes
      for(const off of[1,-1,2,-2]){
        const n2=this._nameForMidi(midi+off);
        if(this._buf[tone][n2]){name=n2;buf=this._buf[tone][n2];break;}
      }
    }
    if(!buf){this._decode(tone,name,ctx);return null;}
    const sampFreq=440*Math.pow(2,(this._midiForName(name)-69)/12);
    const src=ctx.createBufferSource();src.buffer=buf;
    src.playbackRate.value=freq/sampFreq;
    const g=ctx.createGain();
    const rel=this.REL[tone]||0.2,vol=this.GAIN[tone]||0.85;
    const end=t+Math.max(0.05,d);
    g.gain.setValueAtTime(vol,t);
    g.gain.setValueAtTime(vol,end);
    g.gain.exponentialRampToValueAtTime(0.0001,end+rel);
    src.connect(g);g.connect(out);
    src.start(t);
    try{src.stop(end+rel+0.06);}catch(e){}
    return src;
  }
};

window.SampleBank = SampleBank; // also global: inline onclick="..." handlers and other scripts use it
