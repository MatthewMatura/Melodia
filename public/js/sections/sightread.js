// Mojo Studios: Sight-Read: levels, bars, random exercises.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { CmpSheet } from '../notation/sheet.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  _initSightRead(){
    this.ts=JSON.parse(JSON.stringify((this.TIME_SIGS||[]).find(t=>t.label==='4/4')||{b:4,v:4,cap:8}));
    this.tempo=this.tempo||100;
    this.totalMeasures=4;
    this._legacyClef='treble'; this._legacyKeysig={name:'C',acc:0,type:'#'};
    this.parts=[{notes:[],clef:'treble',keysig:{name:'C',acc:0,type:'#'},tone:'piano',mute:false,solo:false}];
    this._activePart=0; this._tab='rhythm'; this._harmonies=[];
    this._loopSel=[]; this._partSel={}; this._selectedIdx=null; this._surpriseMeasures=[];
    if(this._sightLevel==null)this._sightLevel=2;
    this.surpriseSightRead(true);
  },
  // Sight-Read Surprise: random rhythm AND pitches in one shot (independent of Compose's surprise).
  _srScaleLetters(){
    const letters=['C','D','E','F','G','A','B'];
    const sid=this._scaleId;
    if(!sid||sid==='chromatic'||!this.SCALES[sid]||!this.SCALES[sid].tones)return letters.slice();
    const tonic=(((this._keysig&&this._keysig.name)||'C')[0]||'C').toUpperCase();
    const ti=letters.indexOf(tonic); if(ti<0)return letters.slice();
    const set=new Set();
    this.SCALES[sid].tones.forEach(t=>set.add(letters[(ti+t[0])%7]));
    const out=[...set]; return out.length?out:letters.slice();
  },
  cycleSightBars(){
    if(!this._srRand)this._srRand={clef:false,key:false,ts:false,scale:false,bars:false,level:false};
    const seq=[4,8,16,'random'];
    let cur=this._srRand.bars?'random':(this._sightBars||4);
    let ci=seq.indexOf(cur); if(ci<0)ci=0;
    const nx=seq[(ci+1)%seq.length];
    if(nx==='random'){ this._srRand.bars=true; }
    else { this._srRand.bars=false; this._sightBars=nx; }
    this._updateSrLabels();
    Toast.show({ic:'📏',title:this._srRand.bars?'Length: Random':(this._sightBars+'-bar exercise'),sub:'Applies on the next Surprise.',farLeft:true});
  },
  // Rhythm difficulty: 1–5 then Max (6), then Random (re-rolls the level on every Surprise).
  _levelName(lv){return lv===6?'Max':('Level '+lv);},
  _levelBlurb(lv){return({1:'Whole, half & quarter notes',2:'Adds eighth notes',3:'Adds dotted half & dotted-quarter rhythms',4:'Adds sixteenths & dotted-eighths',5:'Busy mix — lots of sixteenths',6:'Everything: dense syncopation & rests'})[lv]||'';},
  cycleSightLevel(){
    if(!this._srRand)this._srRand={clef:false,key:false,ts:false,scale:false,bars:false,level:false};
    const seq=[1,2,3,4,5,6,'random'];
    let cur=this._srRand.level?'random':(this._sightLevel||2);
    let ci=seq.indexOf(cur); if(ci<0)ci=1;
    const nx=seq[(ci+1)%seq.length];
    if(nx==='random'){ this._srRand.level=true; }
    else { this._srRand.level=false; this._sightLevel=nx; }
    this._updateSrLabels();
    Toast.show({ic:'🎚️',title:this._srRand.level?'Difficulty: Random':('Difficulty: '+this._levelName(this._sightLevel)),sub:this._srRand.level?'A new level on every Surprise.':this._levelBlurb(this._sightLevel),farLeft:true});
  },
  // "Random" chosen from a sight-read picker → that dimension re-rolls on every Surprise.
  srSetRandom(dim){
    if(!this._srRand)this._srRand={clef:false,key:false,ts:false,scale:false,bars:false};
    this._srRand[dim]=true;
    this.closeClefPicker&&this.closeClefPicker();
    this.closeKeyPicker&&this.closeKeyPicker();
    this.closeScalePicker&&this.closeScalePicker();
    this.closeTsInPlace&&this.closeTsInPlace();
    this._updateSrLabels();
    const names={clef:'Clef',key:'Tonic',ts:'Time signature',scale:'Pitch class'};
    Toast.show({ic:'🎲',title:(names[dim]||'It')+': Random',sub:'A new one on every Surprise.',farLeft:true});
  },
  _updateSrLabels(){
    const R=this._srRand||{};
    const set=(id,html)=>{const b=document.getElementById(id);if(b)b.innerHTML=html;};
    const glyph={treble:'𝄞',bass:'𝄢',alto:'𝄡',tenor:'𝄡'};
    const cl=this._legacyClef||'treble';
    set('cmp-sr-clef-btn',R.clef?'<svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>Random':`<svg class="ic l" aria-hidden="true"><use href="#i-clef"/></svg>${cl[0].toUpperCase()+cl.slice(1)}`);
    // Sheet title: "Sight-Reading No. N" + an engraved-style subtitle (G major · 3/4 · 4 bars · Level 2)
    const no=document.getElementById('sr-no');if(no)no.textContent='No. '+(+localStorage.getItem('mojo:srNo')||1);
    const ks=this._keysig||{};
    const sub=document.getElementById('sr-sub');
    if(sub)sub.textContent=[(ks.name||'C')+' '+(ks.major===false?'minor':'major'),((this.ts&&this.ts.b)||4)+'/'+((this.ts&&this.ts.v)||4),(this._sightBars||4)+' bars',this._levelName(this._sightLevel||2)].join('  ·  ');
    set('cmp-sr-tonic-btn',R.key?'<svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>Random':(''+(((this._keysig&&this._keysig.name)||'C'))+' '+((this._keysig&&this._keysig.major===false)?'minor':'Major')));
    set('cmp-sr-ts-btn',R.ts?'<svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>Random':('<svg class="ic l" aria-hidden="true"><use href="#i-clock"/></svg>'+(((this.ts&&this.ts.b)||4))+'/'+(((this.ts&&this.ts.v)||4))));
    set('cmp-sr-pitchmode-btn',R.scale?'<svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>Random':((this._scaleId&&this.SCALES[this._scaleId])?(''+this.SCALES[this._scaleId].name):'Pitch Class'));
    set('cmp-sr-bars-btn',R.bars?'<svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>Random':(''+(this._sightBars||4)+' Bars'));
    set('cmp-sr-level-btn',R.level?'<svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>Random':(''+this._levelName(this._sightLevel||2)));
  },
  surpriseSightRead(silent){
    if(this.playing)this.stop(true);
    const R=this._srRand||{};
    this.totalMeasures=R.bars?[4,8,16][Math.floor(Math.random()*3)]:(this._sightBars||4);
    // Randomize chosen dimensions before generating (each Surprise) — full range, unbiased.
    if(R.clef)this._legacyClef=['treble','bass','alto','tenor'][Math.floor(Math.random()*4)];
    if(R.key){
      const ks=this.KEYS||[];
      if(ks.length){ const i=Math.floor(Math.random()*ks.length); const k=ks[i]; const major=Math.random()<0.5;
        this._keysig={idx:i,name:major?k.name:k.rel,major:major,acc:k.acc,type:k.type}; this._legacyKeysig=this._keysig; }
    }
    if(R.ts){
      const pool=(this.TIME_SIGS||[]).filter(t=>t&&!t.placeholder&&t.cap);
      if(pool.length){ const t=pool[Math.floor(Math.random()*pool.length)]; this.ts=JSON.parse(JSON.stringify(t)); }
    }
    if(R.scale){ const so=this.SCALE_ORDER||[]; if(so.length)this._scaleId=so[Math.floor(Math.random()*so.length)]; }
    if(this.parts[this._activePart]){ this.parts[this._activePart].clef=this._legacyClef; this.parts[this._activePart].keysig=this._legacyKeysig; }
    this._updatePickLabels&&this._updatePickLabels();
    try{localStorage.setItem('mojo:srNo',String((+localStorage.getItem('mojo:srNo')||0)+1));}catch(e){}
    this._updateSrLabels&&this._updateSrLabels();
    const cap=this.ts.cap;
    const clef=this._legacyClef||'treble';
    // Difficulty level → which rhythm patterns (incl. triplets) are allowed + rest density.
    // Random re-rolls the level each Surprise. Patterns come from the same verified bank as Compose.
    const LV=this._srRand&&this._srRand.level?(1+Math.floor(Math.random()*6)):Math.min(6,Math.max(1,this._sightLevel||2));
    this._lastSightLevel=LV;
    this._pickup8=0;
    const TQ=4/3,TE=2/3,TS=1/3;
    const isTrip=v=>Math.abs(v-TQ)<0.02||Math.abs(v-TE)<0.02||Math.abs(v-TS)<0.02;
    const tag=v=>{
      if(Math.abs(v-TS)<0.02)return'st'; if(Math.abs(v-TE)<0.02)return'et'; if(Math.abs(v-TQ)<0.02)return'qt';
      if(Math.abs(v-0.5)<0.02)return'sixteenth'; if(Math.abs(v-1.5)<0.02)return'deighth';
      if(Math.abs(v-1)<0.02)return'eighth'; if(Math.abs(v-3)<0.02)return'dquarter'; if(Math.abs(v-6)<0.02)return'dhalf';
      return'base';
    };
    const feat=this._srLevelFeatures(LV);
    const RB=this._rhythmPatterns();
    const bankKey=RB[cap]?cap:Object.keys(RB).map(Number).reduce((a,b)=>Math.abs(b-cap)<Math.abs(a-cap)?b:a);
    const patsAll=(RB[bankKey]||[[cap]]).filter(p=>Math.abs(p.reduce((a,b)=>a+b,0)-cap)<0.01);
    let pats=patsAll.filter(p=>p.every(v=>feat.has(tag(v))));
    if(!pats.length)pats=patsAll;
    if(!pats.length)pats=[[cap]];
    if(LV>=5){const busy=pats.filter(p=>p.length>=4); if(busy.length)pats=busy;} // higher levels favor busier measures
    const restProb=0.10+(LV-1)*0.07;
    const letters=this._srScaleLetters();
    const OCT={treble:[4,5],bass:[2,3],alto:[3,4],tenor:[3,4]};
    const octs=OCT[clef]||[4,5];
    const notes=[];
    for(let m=0;m<this.totalMeasures;m++){
      const pat=pats[Math.floor(Math.random()*pats.length)];
      let tripRun=-1; const mStart=notes.length;
      pat.forEach((v,si)=>{
        const trip=isTrip(v); let d,dot,tPos=null;
        if(trip){
          d=Math.abs(v-TS)<0.02?16:Math.abs(v-TE)<0.02?8:4; dot=false;
          const pv=si>0?pat[si-1]:null; if(!(pv&&isTrip(pv)))tripRun=0; else tripRun++; tPos=tripRun%3;
        } else { const dd=this._closestDur(v); d=dd.d; dot=dd.dot; tripRun=-1; }
        notes.push({p:'D4',d,dot,dur8:v,rest:false,triplet:trip,tripletPos:tPos,tied:false,current:false,staffPos:0,acc:null});
      });
      // Rest injection: convert one eligible (non-triplet, non-dotted) note in the measure.
      if(Math.random()<restProb){
        const cand=[]; for(let ci=mStart;ci<notes.length;ci++){if(!notes[ci].triplet&&!notes[ci].dot)cand.push(ci);}
        if(cand.length){const pk=cand[Math.floor(Math.random()*cand.length)]; notes[pk].rest=true; notes[pk].p='REST';}
      }
    }
    // Pitch pass — stepwise-biased; flags pitched:true so the ABCD toggle + labels work.
    let prevSp=null;
    notes.forEach(n=>{
      if(n.rest)return;
      let L,oc,sp,tries=0;
      do{ L=letters[Math.floor(Math.random()*letters.length)]; oc=octs[Math.floor(Math.random()*octs.length)];
          sp=CmpSheet._staffPosForLetter(L,oc,clef); tries++; }
      while(prevSp!==null && Math.abs(sp-prevSp)>4 && tries<6);
      prevSp=sp; n.p=L+oc; n.staffPos=sp; n.acc=null; n.pitched=true;
    });
    this.parts[this._activePart].notes=notes;
    this.render();
    if(!silent){ Toast.show({ic:'🎲',title:'New sight-reading',sub:'Fresh rhythm and notes — read it, then play to check.',farLeft:true}); }
  },
  // Shared rhythm pattern bank (single source of truth for BOTH the Compose Surprise and Sight-Read).
  // dur8 units: whole=8 half=4 dotted-half=6 quarter=2 dotted-quarter=3 eighth=1 dotted-eighth=1.5
  //             sixteenth=0.5, triplet-quarter=4/3, triplet-eighth=2/3, triplet-sixteenth=1/3.
  // Every array sums to its cap key.
  _rhythmPatterns(){
    if(this.__rbank)return this.__rbank;
    const TQ=4/3,TE=2/3,TS=1/3;
    this.__rbank={
      2:[[2],[1,1],[1.5,0.5],[0.5,1.5],[0.5,0.5,1],[1,0.5,0.5],[0.5,0.5,0.5,0.5],[TE,TE,TE],
         [TS,TS,TS,1],[1,TS,TS,TS]],
      3:[[2,1],[1,2],[3],[1,1,1],[1.5,1.5],[1.5,0.5,1],[1,0.5,1.5],[1,1,0.5,0.5],
         [0.5,0.5,1,1],[0.5,0.5,0.5,0.5,1],[TE,TE,TE,1],[1,TE,TE,TE],
         [TS,TS,TS,2],[2,TS,TS,TS],[1,TS,TS,TS,1]],
      4:[[2,2],[4],[1,1,2],[2,1,1],[1,1,1,1],[3,1],[1,3],
         [1.5,0.5,2],[2,1.5,0.5],[0.5,1.5,2],[2,0.5,1.5],
         [0.5,0.5,1,2],[2,1,0.5,0.5],[1,0.5,0.5,2],[2,0.5,0.5,1],
         [0.5,0.5,0.5,0.5,2],[2,0.5,0.5,0.5,0.5],[1,0.5,0.5,0.5,0.5,1],
         [TE,TE,TE,TE,TE,TE],
         [TS,TS,TS,2,1],[2,TS,TS,TS,1],[1,TS,TS,TS,2],[2,1,TS,TS,TS],
         [TS,TS,TS,TS,TS,TS,2],[2,TS,TS,TS,TS,TS,TS]],
      5:[[2,2,1],[2,1,2],[1,2,2],[3,2],[2,3],[1,1,1,2],[2,1,1,1],[1,2,1,1],[1,1,1,1,1],
         [0.5,0.5,1,1,2],[1,0.5,0.5,1,2],[TE,TE,TE,2,1],
         [TS,TS,TS,2,2],[2,TS,TS,TS,2],[2,2,TS,TS,TS]],
      6:[[2,2,2],[4,2],[2,4],[6],[1,1,2,2],[3,1,2],[2,3,1],[3,3],
         [2,1,1,2],[4,1,1],[1,1,4],[2,2,1,1],
         [1,0.5,0.5,2,2],[2,0.5,0.5,1,2],[2,2,0.5,0.5,1],[1,0.5,0.5,0.5,0.5,1,1,1],
         [TE,TE,TE,TE,TE,TE,2],[2,TE,TE,TE,TE,TE,TE],
         [TQ,TQ,TQ,1,1],[1,TQ,TQ,TQ,1],[1,1,TQ,TQ,TQ],
         [TS,TS,TS,2,2,1],[2,TS,TS,TS,2,1],[2,2,TS,TS,TS,1],
         [1,TS,TS,TS,2,2],[2,1,TS,TS,TS,2],
         [TS,TS,TS,TS,TS,TS,2,2],[2,TS,TS,TS,TS,TS,TS,2],[2,2,TS,TS,TS,TS,TS,TS]],
      7:[[2,2,3],[3,2,2],[2,3,2],[3,1,1,2],[1,1,2,3],[2,2,1,1,1],[1,2,2,2],[2,1,1,1,1,1],
         [1,1,1,2,2],[0.5,0.5,1,2,3],[TQ,TQ,TQ,3],
         [TS,TS,TS,2,2,2],[2,TS,TS,TS,2,2],[2,2,2,TS,TS,TS]],
      8:[[2,2,2,2],[4,2,2],[2,2,4],[4,4],[8],[2,4,2],[6,2],[2,6],
         [1,1,2,2,2],[2,1,1,2,2],[2,2,1,1,2],[2,2,2,1,1],[1,1,1,1,2,2],[2,2,1,1,1,1],
         [3,1,2,2],[2,3,1,2],[2,2,3,1],[1,3,2,2],[4,3,1],[3,1,4],[3,3,2],[2,3,3],
         [1,1,2,1,1,2],[1.5,0.5,2,2,2],[2,1.5,0.5,2,2],[2,2,1.5,0.5,2],[2,2,2,1.5,0.5],
         [0.5,0.5,1,2,2,2],[2,0.5,0.5,1,2,2],[2,2,0.5,0.5,1,2],[2,2,2,0.5,0.5,1],
         [0.5,0.5,0.5,0.5,2,2,2],[2,2,0.5,0.5,0.5,0.5,2],[0.5,1.5,2,2,2],[2,0.5,1.5,2,2],
         [TQ,TQ,TQ,2,2],[2,TQ,TQ,TQ,2],[2,2,TQ,TQ,TQ],[1,TQ,TQ,TQ,2,1],
         [TE,TE,TE,TE,TE,TE,2,2],[2,TE,TE,TE,TE,TE,TE,2],[2,2,TE,TE,TE,TE,TE,TE],
         [4,TQ,TQ,TQ],[TQ,TQ,TQ,4],
         [TS,TS,TS,2,2,2,1],[2,TS,TS,TS,2,2,1],[2,2,TS,TS,TS,2,1],[2,2,2,TS,TS,TS,1],
         [1,TS,TS,TS,2,2,2],[2,2,1,TS,TS,TS,2],[2,1,TS,TS,TS,2,2],
         [TS,TS,TS,TS,TS,TS,2,2,2],[2,TS,TS,TS,TS,TS,TS,2,2],
         [2,2,TS,TS,TS,TS,TS,TS,2],[2,2,2,TS,TS,TS,TS,TS,TS]],
      9:[[2,2,2,2,1],[3,2,2,2],[2,3,2,2],[2,2,3,2],[2,2,2,3],[3,3,3],[2,2,2,1,2],
         [1,1,1,2,2,2],[2,2,1,1,1,2],[TQ,TQ,TQ,2,2,1],[1,TQ,TQ,TQ,2,2],
         [2,TS,TS,TS,2,2,2],[2,2,TS,TS,TS,2,2]],
      10:[[2,2,2,2,2],[4,2,2,2],[2,2,4,2],[2,2,2,4],[4,4,2],[2,4,4],
          [3,1,2,2,2],[2,3,1,2,2],[1,1,2,2,2,2],[3,3,2,2],[2,2,3,3],[2,2,2,2,1,1],
          [TQ,TQ,TQ,2,2,2],[2,TQ,TQ,TQ,2,2],[2,2,TQ,TQ,TQ,2],
          [0.5,0.5,1,2,2,2,2],[2,0.5,0.5,1,2,2,2],
          [TS,TS,TS,2,2,2,2,1],[2,2,TS,TS,TS,2,2,1],[2,2,2,2,TS,TS,TS,1]],
      12:[[4,4,4],[2,2,2,2,2,2],[4,2,2,4],[4,4,2,2],[2,2,4,4],[3,3,3,3],
          [6,2,4],[4,2,6],[4,2,2,2,2],[6,6],[3,3,2,2,2],
          [TQ,TQ,TQ,TQ,TQ,TQ,TQ,TQ,TQ],
          [TE,TE,TE,TE,TE,TE,2,2,2,2],[2,2,TE,TE,TE,TE,TE,TE,2,2],
          [TS,TS,TS,2,2,2,2,2,1],[2,2,2,TS,TS,TS,2,2,1],[2,2,2,2,1,TS,TS,TS,2]]
    };
    return this.__rbank;
  },
  // Which rhythmic features a Sight-Read difficulty level may use (cumulative).
  // Triplets per Matt's spec: eighth-triplets from L2, quarter-triplets from L4, sixteenth-triplets at Max(6).
  _srLevelFeatures(lv){
    const f=new Set(['base']);                                  // whole/half/quarter
    if(lv>=2){f.add('eighth');f.add('et');}                     // eighths + eighth-note triplets
    if(lv>=3){f.add('dquarter');f.add('dhalf');}                // dotted quarter/half
    if(lv>=4){f.add('sixteenth');f.add('deighth');f.add('qt');} // sixteenths, dotted-eighths, quarter-note triplets
    if(lv>=6){f.add('st');}                                     // sixteenth-note triplets
    return f;
  },
});
