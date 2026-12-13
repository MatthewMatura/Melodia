// Mojo Studios: Reps: scales and arpeggios in any key, rhythms.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { CmpSheet } from '../notation/sheet.js';
import { Cmp } from '../app/cmp.js';

Object.assign(Cmp,{
    REPS_KEYS:[
      {name:'C',letter:'C',acc:0,type:'#'},
      {name:'G',letter:'G',acc:1,type:'#'},
      {name:'D',letter:'D',acc:2,type:'#'},
      {name:'A',letter:'A',acc:3,type:'#'},
      {name:'E',letter:'E',acc:4,type:'#'},
      {name:'B',letter:'B',acc:5,type:'#'},
      {name:'F♯',letter:'F',acc:6,type:'#'},
      {name:'C♯',letter:'C',acc:7,type:'#'},
      {name:'F',letter:'F',acc:1,type:'b'},
      {name:'B♭',letter:'B',acc:2,type:'b'},
      {name:'E♭',letter:'E',acc:3,type:'b'},
      {name:'A♭',letter:'A',acc:4,type:'b'},
      {name:'D♭',letter:'D',acc:5,type:'b'},
      {name:'G♭',letter:'G',acc:6,type:'b'},
    ],
    enterReps(){
      if(this.playing)this.stop(true);
      if(this._mode==='compose')this._composeStash=this._captureState();
      else if(this._mode==='sightread')this._sightStash=this._captureState();
      this._mode='reps'; this._sightRead=false;
      if(!this._repsState){ let saved=null; try{saved=JSON.parse(localStorage.getItem('melodia:reps')||'null');}catch(e){} this._repsState=(saved&&typeof saved==='object')?saved:{key:0,type:'scale'}; }
      const s3=document.getElementById('cmp-s3');
      if(s3){ s3.classList.remove('sightread','editing','tab-melody','tab-harmony','has-easy'); s3.classList.add('playmode','tab-rhythm','repsmode'); }
      const ttl=document.querySelector('#cmp-s3 .cmp-compose-title'); if(ttl)ttl.textContent='Reps';
      ['view-learn','view-me'].forEach(vw=>document.getElementById(vw)?.classList.remove('active'));
      document.getElementById('view-compose')?.classList.add('active');
      this.closeMenu&&this.closeMenu();
      this._repsRender();
    },
    _repsTonicPC(k){ const base={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[k.letter]||0; const na=k.name.indexOf('♯')>=0?1:(k.name.indexOf('♭')>=0?-1:0); return ((base+na)%12+12)%12; },
    _repsMinorSig(k){ const F={'C':0,'G':1,'D':2,'A':3,'E':4,'B':5,'F♯':6,'F':-1,'B♭':-2,'E♭':-3,'A♭':-4,'D♭':-5}; let fifths=((F[k.name]!=null)?F[k.name]:0)-3; if(fifths>7)fifths=7; if(fifths<-7)fifths=-7; return fifths>=0?{acc:fifths,type:'#'}:{acc:-fifths,type:'b'}; },
    _ksAccForLetter(letter,sig){ if(!sig||!sig.acc)return 0; const order=sig.type==='#'?['F','C','G','D','A','E','B']:['B','E','A','D','G','C','F']; return order.slice(0,sig.acc).indexOf(letter)>=0?(sig.type==='#'?1:-1):0; },
    _repsMinorInfo(k){ const T={
        'C':{L:'C',alt:0,acc:3,type:'b',name:'C'},'G':{L:'G',alt:0,acc:2,type:'b',name:'G'},'D':{L:'D',alt:0,acc:1,type:'b',name:'D'},
        'A':{L:'A',alt:0,acc:0,type:'#',name:'A'},'E':{L:'E',alt:0,acc:1,type:'#',name:'E'},'B':{L:'B',alt:0,acc:2,type:'#',name:'B'},
        'F♯':{L:'F',alt:1,acc:3,type:'#',name:'F♯'},'C♯':{L:'C',alt:1,acc:4,type:'#',name:'C♯'},
        'F':{L:'F',alt:0,acc:4,type:'b',name:'F'},'B♭':{L:'B',alt:-1,acc:5,type:'b',name:'B♭'},'E♭':{L:'E',alt:-1,acc:6,type:'b',name:'E♭'},
        'A♭':{L:'G',alt:1,acc:5,type:'#',name:'G♯'},'D♭':{L:'C',alt:1,acc:4,type:'#',name:'C♯'},'G♭':{L:'F',alt:1,acc:3,type:'#',name:'F♯'}
      }; return T[k.name]||{L:k.letter,alt:0,acc:0,type:'#',name:k.name}; },
    _repsSave(){ try{ const s=this._repsState; localStorage.setItem('melodia:reps',JSON.stringify({key:s.key,type:s.type,clef:s.clef,ts:s.ts,oct:s.oct,shift:s.shift,rhythmMode:s.rhythmMode,straightVal:s.straightVal,pattern:s.pattern,quality:s.quality})); }catch(e){} },
    _repsPitches(){
      const st=this._repsState, RK=this.REPS_KEYS, k=RK[st.key%RK.length];
      const ORDER=['C','D','E','F','G','A','B'], PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
      const oct=Math.min(3,Math.max(1,st.oct||1));
      const quality=st.quality||'major', isMinor=quality!=='major';
      let tL,tAlt,sig;
      if(isMinor){ const mi=this._repsMinorInfo(k); tL=mi.L; tAlt=mi.alt; sig={acc:mi.acc,type:mi.type}; }
      else { tL=k.letter; tAlt=(k.name.indexOf('♯')>=0?1:(k.name.indexOf('♭')>=0?-1:0)); sig={acc:k.acc,type:k.type}; }
      const ti=ORDER.indexOf(tL), baseOc=((st.clef==='bass'||st.clef==='tenor')?3:4)+(st.shift||0);
      const tonicPC=((PC[tL]+tAlt)%12+12)%12;
      const INT={major:[0,2,4,5,7,9,11],natural:[0,2,3,5,7,8,10],harmonic:[0,2,3,5,7,8,11],melUp:[0,2,3,5,7,9,11],melDown:[0,2,3,5,7,8,10]};
      const scaleSeq=()=>{ const a=[]; for(let s=0;s<=7*oct;s++)a.push(s); const d=a.slice(0,-1).reverse(); return a.map(s=>({s,up:true})).concat(d.map(s=>({s,up:false}))); };
      const arpSeq=()=>{ const a=[]; for(let o=0;o<oct;o++)a.push(7*o,7*o+2,7*o+4); a.push(7*oct); const d=a.slice(0,-1).reverse(); return a.map(s=>({s,up:true})).concat(d.map(s=>({s,up:false}))); };
      let seq = (st.type==='arp')?arpSeq() : (st.type==='both')?scaleSeq().concat(arpSeq()) : scaleSeq();
      return seq.map(ev=>{
        const step=ev.s, deg=((step%7)+7)%7;
        const L=ORDER[(ti+deg)%7], o=baseOc+Math.floor((ti+step)/7);
        let acc=null;
        if(isMinor){
          const iv=(quality==='harmonic')?INT.harmonic:(quality==='melodic')?(ev.up?INT.melUp:INT.melDown):INT.natural;
          const targetPC=((tonicPC+iv[deg])%12+12)%12;
          let d=targetPC-PC[L]; d=((d%12)+12)%12; if(d>6)d-=12;
          const ks=this._ksAccForLetter(L,sig);
          if(d!==ks) acc=d;
        }
        return {p:L+o, acc};
      });
    },
    // Build exactly P note-durations (dur8) packed into whole measures of `cap` eighths.
    // surprise=false → even quarter-ish feel; surprise=true → varied "cool" rhythm. Reuses the
    // same dur8 vocabulary as the Compose rhythm engine, so every measure sums cleanly to cap.
    _repsFillRhythm(P,cap,surprise){
      const VALID=[1,2,3,4,6,8]; const nextVal=v=>{const i=VALID.indexOf(v);return (i>=0&&i<VALID.length-1)?VALID[i+1]:null;};
      const groups=[]; let rem=P;
      while(rem>0){
        let n;
        if(surprise){ if(rem<=1)n=1; else { const maxN=Math.min(cap,rem); n=2+Math.floor(Math.random()*Math.max(1,maxN-1)); } }
        else { n=Math.min(Math.max(1,Math.round(cap/2)),rem); }
        groups.push(Math.min(n,cap)); rem-=Math.min(n,cap);
      }
      const out=[];
      groups.forEach(n=>{
        const durs=new Array(n).fill(1); let r=cap-n; if(r<0)r=0;
        let guard=400;
        while(r>0&&guard-->0){
          const i=Math.floor(Math.random()*n); const nv=nextVal(durs[i]);
          if(nv!=null&&(nv-durs[i])<=r){ r-=(nv-durs[i]); durs[i]=nv; continue; }
          let placed=false;
          for(let j=0;j<n;j++){ if(VALID.includes(durs[j]+r)){ durs[j]+=r; r=0; placed=true; break; } }
          if(placed)break;
          let bumped=false;
          for(let j=0;j<n;j++){ if(VALID.includes(durs[j]+1)){ durs[j]+=1; r-=1; bumped=true; break; } }
          if(!bumped)break;
        }
        if(r!==0){ const t=durs[n-1]+r; durs[n-1]=VALID.includes(t)?t:VALID.reduce((a,b)=>Math.abs(b-t)<Math.abs(a-t)?b:a); }
        out.push(...durs);
      });
      return out;
    },
    _repsBuildNotes(pitches,durs){
      const clef=this._repsState.clef||'treble';
      const M={1:[8,false],1.5:[8,true],2:[4,false],3:[4,true],4:[2,false],6:[2,true],8:[1,false]};
      return pitches.map((pt,i)=>{
        const p=pt.p, L=p[0], oc=parseInt(p.slice(1),10); const d8=durs[i]||2; const m=M[d8]||M[2];
        let sp=0; try{sp=CmpSheet._staffPosForLetter(L,oc,clef);}catch(e){sp=0;}
        return {p:L+oc,d:m[0],dot:m[1],dur8:d8,rest:false,triplet:false,tripletPos:null,tied:false,current:false,staffPos:sp,acc:(pt.acc==null?null:pt.acc),pitched:true};
      });
    },
    _repsRender(){
      if(!this._repsState)this._repsState={key:0,type:'scale',clef:'treble',ts:'4/4',rhythm:null};
      const st=this._repsState, RK=this.REPS_KEYS, k=RK[st.key%RK.length];
      const tsObj=(this.TIME_SIGS||[]).find(t=>t.label===(st.ts||'4/4'))||{b:4,v:4,cap:8,label:'4/4'};
      this.ts=JSON.parse(JSON.stringify(tsObj));
      this.tempo=this.tempo||90; this._updTempoDisp&&this._updTempoDisp();
      this._legacyClef=st.clef||'treble'; this._clef=st.clef||'treble';
      const isMinor=(st.quality||'major')!=='major';
      const mInfo=isMinor?this._repsMinorInfo(k):null;
      const sig=isMinor?{acc:mInfo.acc,type:mInfo.type}:{acc:k.acc,type:k.type};
      const keyName=isMinor?mInfo.name:k.name;
      const keysig={name:keyName+(isMinor?'m':''),acc:sig.acc,type:sig.type};
      this._legacyKeysig=keysig;
      this._keysig={idx:0,name:keysig.name,major:!isMinor,acc:sig.acc,type:sig.type};
      this._playSemi=0; this._playOct=0;
      const pitches=this._repsPitches();
      const durs=this._repsDurs(pitches.length,this.ts.cap);
      const tone=(this.parts&&this.parts[0]&&this.parts[0].tone)||'piano';
      const notes=this._repsBuildNotes(pitches,durs);
      this.parts=[{notes,clef:st.clef||'treble',keysig,tone,mute:false,solo:false}];
      this._activePart=0; this._tab='rhythm'; this._harmonies=[];
      this._loopSel=[]; this._partSel={}; this._selectedIdx=null; this.selectedMeasure=null; this.selectedMeasureEnd=null; this._surpriseMeasures=[]; this._pickup8=0;
      const total=notes.reduce((a,n)=>a+(n.dur8||0),0);
      this.totalMeasures=Math.max(1,Math.round(total/this.ts.cap));
      const qL=((st.type==='arp')?(isMinor?'Minor':'Major'):({major:'Major',natural:'Natural Minor',harmonic:'Harmonic Minor',melodic:'Melodic Minor'})[st.quality||'major']);
      const kindLbl=(st.type==='arp')?'Arpeggio':(st.type==='both')?'Scale & Arpeggio':'Scale';
      const sheetTtl=document.getElementById('cmp-sheet-title'); if(sheetTtl)sheetTtl.textContent=keyName+' '+qL+' '+kindLbl;
      this._setPlayEditLabel&&this._setPlayEditLabel(false);
      this._repsRenderBar(); this._repsSave();
      this.render(); requestAnimationFrame(()=>this.render());
    },
    REPS_PATTERNS:[
      {id:'longshort',name:'Long–Short',cell:[3,1]},
      {id:'shortlong',name:'Short–Long',cell:[1,3]},
      {id:'gallop',name:'Gallop',cell:[1,1,2]},
      {id:'reverse',name:'Reverse Gallop',cell:[2,1,1]},
      {id:'waltz',name:'Waltz',cell:[2,1]},
      {id:'compound',name:'Compound',cell:[2,1,2,1]},
    ],
    _repsRhythmLabel(){
      const st=this._repsState, m=st.rhythmMode||'straight';
      if(m==='random')return 'Random';
      if(m==='pattern'){ const p=(this.REPS_PATTERNS||[]).find(x=>x.id===st.pattern); return p?p.name:'Pattern'; }
      return ({8:'Whole',4:'Half',2:'Quarter',1:'Eighth'})[st.straightVal||2]||'Quarter';
    },
    _repsDurs(P,cap){
      const st=this._repsState, mode=st.rhythmMode||'straight';
      if(mode==='pattern'){ const p=(this.REPS_PATTERNS||[]).find(x=>x.id===st.pattern); const sum=p?p.cell.reduce((a,b)=>a+b,0):0; if(p&&sum&&cap%sum===0)return this._repsPatternDurs(P,cap,p.cell); return this._repsStraightDurs(P,cap,st.straightVal||2); }
      if(mode==='random'){ if(!st.randRhythm||st.randRhythm.length!==P||st.randCap!==cap){ st.randRhythm=this._repsFillRhythm(P,cap,true); st.randCap=cap; } return st.randRhythm; }
      return this._repsStraightDurs(P,cap,st.straightVal||2);
    },
    _repsStraightDurs(P,cap,val){
      const VALID=[1,2,3,4,6,8]; if(!VALID.includes(val)||val>cap)val=Math.min(2,cap);
      const durs=new Array(P).fill(val); const over=(P*val)%cap;
      if(over>0){ const t=val+(cap-over); if(VALID.includes(t)&&t<=cap)durs[P-1]=t; }
      return durs;
    },
    _repsPatternDurs(P,cap,cell){
      const VALID=[1,2,3,4,6,8]; const durs=[]; let mi=0,ci=0;
      for(let i=0;i<P;i++){ const d=cell[ci%cell.length]; durs.push(d); ci++; mi+=d; if(mi>=cap){mi=0;ci=0;} }
      if(mi>0){ const t=durs[P-1]+(cap-mi); if(VALID.includes(t)&&t<=cap)durs[P-1]=t; }
      return durs;
    },
    _repsRenderBar(){
      const bar=document.getElementById('cmp-reps-bar'); if(!bar)return;
      const st=this._repsState, RK=this.REPS_KEYS, k=RK[st.key%RK.length];
      const types=[['scale','Scale'],['arp','Arpeggio'],['both','Scale & Arpeggio']];
      const clefLbl=({treble:'𝄞 Treble',bass:'𝄢 Bass',alto:'𝄡 Alto',tenor:'𝄡 Tenor'})[st.clef||'treble'];
      const qLbl=(st.type==='arp')?((st.quality||'major')==='major'?'Major':'Minor'):({major:'Major',natural:'Nat. minor',harmonic:'Harm. minor',melodic:'Mel. minor'})[st.quality||'major'];
      const menuBtn=(onclick,txt,lbl,cls)=>`<div class="reps-menu-wrap"><button class="reps-menu ${cls||''}" onclick="${onclick}">${txt}</button><div class="reps-menu-lbl">${lbl}</div></div>`;
      const menu=(kind,txt,lbl)=>menuBtn(`Cmp._openRepsModal('${kind}')`,txt+' ▾',lbl);
      let h=`<div class="reps-mascot">${this._mojoPreviewMarkup(92)}</div>`;
      h+=`<div class="reps-row reps-types">`+types.map(t=>`<button class="reps-type${st.type===t[0]?' on':''}" onclick="Cmp.repsSetType('${t[0]}')">${t[1]}</button>`).join('')+`</div>`;
      h+=`<div class="reps-row reps-opts">`
        +`<div class="reps-optgroup reps-optgroup-l">`
          +menu('quality',qLbl,'Scale')
          +menu('clef',clefLbl,'Clef')
          +menu('ts',(st.ts||'4/4'),'Meter')
          +menu('key',k.name,'Key')
          +menu('rhythm',this._repsRhythmLabel(),'Rhythm')
          +menuBtn('Cmp.repsNewRhythm()','<svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>New','Conquer','reps-reroll')
        +`</div>`
        +`<div class="reps-optgroup reps-optgroup-r">`
          +`<button class="reps-opt reps-oct" onclick="Cmp.repsCycleOct()" title="How many octaves">Octaves ×${Math.min(3,Math.max(1,st.oct||1))}</button>`
          +`<button class="reps-opt" onclick="Cmp.repsShift(1)"${(st.shift||0)>=2?' disabled':''} title="Start an octave higher"><svg class="ic l" aria-hidden="true"><use href="#i-up"/></svg>8va</button>`
          +`<button class="reps-opt" onclick="Cmp.repsShift(-1)"${(st.shift||0)<=-2?' disabled':''} title="Start an octave lower"><svg class="ic l" aria-hidden="true"><use href="#i-down"/></svg>8va</button>`
          +`<button class="reps-surprise" onclick="Cmp.repsSurprise()"><svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>Surprise</button>`
        +`</div>`
        +`</div>`;
      bar.innerHTML=h;
    },
    _openRepsModal(kind){
      this._closeRepsModal();
      const st=this._repsState, RK=this.REPS_KEYS;
      const opt=(label,on,click)=>`<button class="reps-modal-opt${on?' on':''}" onclick="${click}">${label}</button>`;
      let title='', body='';
      if(kind==='clef'){ title='Clef'; const cl=[['treble','𝄞 Treble'],['bass','𝄢 Bass'],['alto','𝄡 Alto'],['tenor','𝄡 Tenor']];
        body=`<div class="reps-modal-grid">`+cl.map(c=>opt(c[1],(st.clef||'treble')===c[0],`Cmp.repsSetClef('${c[0]}')`)).join('')+`</div>`; }
      else if(kind==='quality'){ title='Scale Type'; const q=(st.type==='arp')?[['major','Major'],['natural','Minor']]:[['major','Major'],['natural','Natural Minor'],['harmonic','Harmonic Minor'],['melodic','Melodic Minor']];
        body=`<div class="reps-modal-grid">`+q.map(o=>opt(o[1],(st.quality||'major')===o[0],`Cmp.repsSetQuality('${o[0]}')`)).join('')+`</div>`; }
      else if(kind==='ts'){ title='Time Signature'; body=`<div class="reps-modal-grid">`+['4/4','3/4','2/4','6/8'].map(t=>opt(t,(st.ts||'4/4')===t,`Cmp.repsSetTs('${t}')`)).join('')+`</div>`; }
      else if(kind==='key'){ title='Key'; body=`<div class="reps-modal-grid">`+RK.map((k,i)=>opt(k.name,st.key===i,`Cmp.repsSetKey(${i})`)).join('')+`</div>`; }
      else if(kind==='rhythm'){ title='Rhythm'; body=this._repsRhythmModalBody(); }
      const ov=document.createElement('div'); ov.className='reps-modal-ov'; ov.id='reps-modal';
      ov.innerHTML=`<div class="reps-modal" onclick="event.stopPropagation()"><div class="reps-modal-hd">${title}<button class="reps-modal-x" onclick="Cmp._closeRepsModal()"><svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button></div><div class="reps-modal-body">${body}</div></div>`;
      ov.addEventListener('click',()=>this._closeRepsModal());
      document.body.appendChild(ov);
    },
    _closeRepsModal(){ const m=document.getElementById('reps-modal'); if(m)m.remove(); },
    _repsRhythmModalBody(){
      const st=this._repsState, cap=this._repsCap();
      const sVals=[[8,'Whole'],[4,'Half'],[2,'Quarter'],[1,'Eighth']].filter(v=>v[0]<=cap);
      const pats=(this.REPS_PATTERNS||[]).filter(p=>{const s=p.cell.reduce((a,b)=>a+b,0);return s&&cap%s===0;});
      const mode=st.rhythmMode||'straight';
      let h=`<div class="reps-modal-sec">Straight — same throughout</div><div class="reps-modal-grid">`
        +sVals.map(v=>`<button class="reps-modal-opt${mode==='straight'&&(st.straightVal||2)===v[0]?' on':''}" onclick="Cmp.repsSetRhythm('straight',${v[0]})">${v[1]}</button>`).join('')+`</div>`;
      if(pats.length){ h+=`<div class="reps-modal-sec">Patterns — mix it up</div><div class="reps-modal-grid">`
        +pats.map(p=>`<button class="reps-modal-opt${mode==='pattern'&&st.pattern===p.id?' on':''}" onclick="Cmp.repsSetRhythm('pattern','${p.id}')">${p.name}</button>`).join('')+`</div>`; }
      h+=`<div class="reps-modal-sec">Challenge</div><div class="reps-modal-grid"><button class="reps-modal-opt${mode==='random'?' on':''}" onclick="Cmp.repsSetRhythm('random')"><svg class="ic l" aria-hidden="true"><use href="#i-dice"/></svg>Random</button></div>`;
      return h;
    },
    _repsCap(){ return ((this.TIME_SIGS||[]).find(t=>t.label===(this._repsState.ts||'4/4'))||{cap:8}).cap; },
    repsSetType(t){ if(this._repsState.type===t)return; this._repsState.type=t; if(t==='arp'&&['harmonic','melodic'].indexOf(this._repsState.quality)>=0)this._repsState.quality='natural'; if(this.playing)this.stop(true); this._repsRender(); },
    repsSetQuality(q){ this._repsState.quality=q; if(this.playing)this.stop(true); this._closeRepsModal(); this._repsRender(); },
    repsSetKey(i){ this._repsState.key=i; if(this.playing)this.stop(true); this._closeRepsModal(); this._repsRender(); },
    repsSetClef(c){ this._repsState.clef=c; if(this.playing)this.stop(true); this._closeRepsModal(); this._repsRender(); },
    repsSetTs(label){ this._repsState.ts=label; if(this.playing)this.stop(true); this._closeRepsModal(); this._repsRender(); },
    repsSetRhythm(mode,val){ const st=this._repsState; st.rhythmMode=mode; if(mode==='straight')st.straightVal=val; else if(mode==='pattern')st.pattern=val; else if(mode==='random')st.randRhythm=null; if(this.playing)this.stop(true); this._closeRepsModal(); this._repsRender(); },
    repsCycleOct(){ const st=this._repsState; st.oct=((Math.min(3,Math.max(1,st.oct||1)))%3)+1; if(this.playing)this.stop(true); this._repsRender(); },
    repsShift(dir){ const st=this._repsState; const nv=Math.min(2,Math.max(-2,(st.shift||0)+dir)); if(nv===(st.shift||0))return; st.shift=nv; if(this.playing)this.stop(true); this._repsRender(); },
    repsNewRhythm(){ const st=this._repsState; if(!st)return; if(this.playing)this.stop(true);
      st.rhythmMode='random'; st.randRhythm=null;
      this._repsRender();
      if(window.Toast)Toast.show({ic:'🎲',title:'New rhythm!',sub:'Same key — fresh groove'}); },
    repsSurprise(){ const st=this._repsState; if(!st)return; if(this.playing)this.stop(true);
      st.key=Math.floor(Math.random()*this.REPS_KEYS.length);
      st.oct=1+Math.floor(Math.random()*3);
      st.rhythmMode='random'; st.randRhythm=null;
      this._repsRender(); Toast.show({ic:'🎲',title:'Surprise!',sub:'New key, octaves & rhythm'}); },
});
