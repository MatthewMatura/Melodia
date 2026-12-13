// Mojo Studios: Compose setup: start, time signatures, note buttons, mode, clef and key pickers, tabs, parts list.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { CmpSheet } from '../../notation/sheet.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  _initCompose(){
    this.ts=JSON.parse(JSON.stringify((this.TIME_SIGS||[]).find(t=>t.label==='4/4')||{b:4,v:4,cap:8}));
    this.tempo=this.tempo||100; this.totalMeasures=4;
    this._legacyClef='treble'; this._legacyKeysig={name:'C',acc:0,type:'#'};
    this.parts=[{notes:[],clef:'treble',keysig:{name:'C',acc:0,type:'#'},tone:'piano',mute:false,solo:false}];
    this._activePart=0; this._tab='rhythm'; this._harmonies=[];
    this._loopSel=[]; this._partSel={}; this._selectedIdx=null; this._surpriseMeasures=[]; this._pickup8=0;
    const tin=document.getElementById('c-title'); if(tin)tin.value='';
    this._updTempoDisp&&this._updTempoDisp();
  },
  _buildTimeSigs(){
    const grid=document.getElementById('cmp-ts-grid');if(!grid)return;
    // FIX 4: use data-idx, no onclick attribute — addEventListener wired in init()
    grid.innerHTML=this.TIME_SIGS.map((ts,i)=>{
      if(ts.placeholder){
        return `<button class="cmp-ts-btn" data-idx="${i}">
          <span class="cmp-ts-btn-text">Make Your Own</span>
        </button>`;
      }
      return `<button class="cmp-ts-btn" data-idx="${i}">
        <div class="cmp-tsn-wrap">
          <span class="cmp-tsn-top">${ts.b}</span>
          <span class="cmp-tsn-bot">${ts.v}</span>
        </div>
      </button>`;
    }).join('');
  },

  _buildNoteButtons(){
    const nr=document.getElementById('cmp-note-row');
    const rr=document.getElementById('cmp-rest-row');
    if(!nr||!rr)return;
    nr.innerHTML=this.NOTE_DURS.map((n,i)=>`
      <button class="cmp-nbtn" id="cnb-n-${i}" onclick="Cmp.addEntry('C4',${n.d},${n.dot},false)">
        ${CmpSheet.noteIcon(n.d,n.dot,false)}
        <span class="cmp-nbtn-lbl">${n.label}</span>
      </button>`).join('');
    rr.innerHTML=this.NOTE_DURS.map((n,i)=>`
      <button class="cmp-nbtn" id="cnb-r-${i}" onclick="Cmp.addEntry('REST',${n.d},${n.dot},true)">
        ${CmpSheet.noteIcon(n.d,n.dot,true)}
        <span class="cmp-nbtn-lbl">${n.label}</span>
      </button>`).join('');
  },

  // Phase 6C: stashed — pickMode was the s1 entry-screen handler.
  // Restoring requires also un-stashing s1 in HTML and the 'entry'/'timesig' init/post-submit routes.
  /*
  pickMode(mode){
    this.mode=mode;
    if(mode==='rhythm'){
      this._melodyFlow=false;
      this._showStep('timesig');
    } else if(mode==='pitch'){
      this._melodyFlow=true;
      // Fresh melody composition: hardcode 4/4, clear notes & state
      this.ts=this.TIME_SIGS[1]; // Common time = 4/4
      this.notes=[];
      this.totalMeasures=4;
      this.selectedMeasure=null;
      this.selectedMeasureEnd=null;
      this._loopSel=[];
      this._partSel={};
      this._selectedIdx=null;
      this.tripletMode=false;
      document.getElementById('cmp-triplet-btn')?.classList.remove('on');
      const tsLbl=document.getElementById('cmp-ts-label');
      if(tsLbl) tsLbl.textContent='4/4';
      this._showStep('clef');
    }
  },
  */

  KEYS:[
    {name:'C',     rel:'Am',     acc:0, type:'#'},
    {name:'G',     rel:'Em',     acc:1, type:'#'},
    {name:'D',     rel:'Bm',     acc:2, type:'#'},
    {name:'A',     rel:'F♯m',    acc:3, type:'#'},
    {name:'E',     rel:'C♯m',    acc:4, type:'#'},
    {name:'B',     rel:'G♯m',    acc:5, type:'#'},
    {name:'F♯/G♭', rel:'D♯m/E♭m',acc:6, type:'#'},
    {name:'D♭',    rel:'B♭m',    acc:5, type:'b'},
    {name:'A♭',    rel:'Fm',     acc:4, type:'b'},
    {name:'E♭',    rel:'Cm',     acc:3, type:'b'},
    {name:'B♭',    rel:'Gm',     acc:2, type:'b'},
    {name:'F',     rel:'Dm',     acc:1, type:'b'},
  ],

  _buildCircle(){
    const wrap=document.getElementById(this._cofTarget||'cmp-cof-wrap');if(!wrap)return;
    const cx=160,cy=160,rOut=150,rMid=95,rIn=50;
    const D2R=Math.PI/180;
    const pt=(a,r)=>{const ar=a*D2R;return [cx+r*Math.sin(ar),cy-r*Math.cos(ar)];};
    const wedge=(i,r1,r2,inner)=>{
      const aS=i*30-15,aE=i*30+15;
      const [x1,y1]=pt(aS,r2);
      const [x2,y2]=pt(aE,r2);
      const [x3,y3]=pt(aE,r1);
      const [x4,y4]=pt(aS,r1);
      return `<path class="cof-wedge${inner?' inner':''}" data-key="${i}" data-ring="${inner?'minor':'major'}" d="M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r2} ${r2} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${r1} ${r1} 0 0 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z"/>`;
    };
    let svg=`<svg class="cmp-cof" viewBox="0 0 320 320" width="300" height="300">`;
    for(let i=0;i<12;i++) svg+=wedge(i,rMid,rOut,false);
    for(let i=0;i<12;i++) svg+=wedge(i,rIn,rMid,true);
    const labelROut=(rMid+rOut)/2,labelRIn=(rIn+rMid)/2;
    for(let i=0;i<12;i++){
      const a=i*30;
      const [lx,ly]=pt(a,labelROut);
      const [lxi,lyi]=pt(a,labelRIn);
      const k=this.KEYS[i];
      const fM=k.name.length>3?9:14;
      const fm=k.rel.length>4?8:11;
      svg+=`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="${fM}">${k.name}</text>`;
      svg+=`<text x="${lxi.toFixed(1)}" y="${lyi.toFixed(1)}" font-size="${fm}">${k.rel}</text>`;
      if(k.acc>0){
        const [ax,ay]=pt(a,rOut-9);
        const sym=k.type==='#'?'♯':'♭';
        svg+=`<text class="cof-acc" x="${ax.toFixed(1)}" y="${ay.toFixed(1)}">${k.acc}${sym}</text>`;
      }
    }
    svg+=`<circle cx="${cx}" cy="${cy}" r="${rIn}" fill="var(--surf)" stroke="color-mix(in oklch,var(--accent) 40%,transparent)" stroke-width="1.5"/>`;
    svg+=`<text x="${cx}" y="${cy-7}" font-size="10" fill="var(--ink)">CIRCLE</text>`;
    svg+=`<text x="${cx}" y="${cy+7}" font-size="10" fill="var(--ink)">OF 5THS</text>`;
    svg+=`</svg>`;
    wrap.innerHTML=svg;
    wrap.querySelectorAll('.cof-wedge').forEach(el=>{
      el.addEventListener('click',()=>{
        const i=parseInt(el.dataset.key);
        const ring=el.dataset.ring;
        Cmp.pickKey(i,ring);
      });
    });
  },

  pickClef(c){
    this._clef=c;
    this._showStep('key');
  },

  openClefPicker(){
    const m=document.getElementById('cmp-clef-modal');
    if(m)m.classList.toggle('sr-mode',!!this._sightRead);
    document.getElementById('cmp-sr-rand-clef')?.classList.toggle('on',!!(this._srRand&&this._srRand.clef));
    m?.classList.add('on');
  },
  closeClefPicker(){
    document.getElementById('cmp-clef-modal')?.classList.remove('on');
  },
  pickClefInline(c){
    if(this._mode==='play'){ this._playSetClef(c); return; }
    this._clef=c;
    if(this._sightRead){ if(this._srRand)this._srRand.clef=false; this._updateSrLabels(); }
    this.closeClefPicker();
    this._updatePickLabels();
    if(this._keysig)this._enterPitchMode();
  },
  openKeyPicker(){
    const wrap=document.getElementById('cmp-cof-wrap-modal');
    if(wrap){
      // build COF into modal target
      this._cofTarget='cmp-cof-wrap-modal';
      this._buildCircle();
      this._cofTarget=null;
    }
    const m=document.getElementById('cmp-key-modal');
    if(m)m.classList.toggle('sr-mode',!!this._sightRead);
    document.getElementById('cmp-sr-rand-key')?.classList.toggle('on',!!(this._srRand&&this._srRand.key));
    m?.classList.add('on');
  },
  closeKeyPicker(){
    document.getElementById('cmp-key-modal')?.classList.remove('on');
  },
  _updatePickLabels(){
    const cb=document.getElementById('cmp-clef-pick-btn');
    const kb=document.getElementById('cmp-key-pick-btn');
    const clefGlyph={treble:'𝄞',bass:'𝄢',alto:'𝄡',tenor:'𝄡'};
    if(cb){
      if(this._clef){
        const name=this._clef[0].toUpperCase()+this._clef.slice(1);
        cb.innerHTML=`<span class="cmp-clef-glyph-inline">${clefGlyph[this._clef]}</span>${name} Clef`;
      } else cb.innerHTML='<span class="cmp-clef-glyph-inline">𝄞</span>Clef';
    }
    if(kb){
      if(this._keysig){
        const mode=this._keysig.major?'Major':'minor';
        kb.textContent='🎼 '+this._keysig.name+' '+mode;
      } else kb.textContent='🎼 Tonic';
    }
    this._updateScaleLabel();
  },

  pickKey(i,ring){
    if(this._mode==='play'){ this._playSetKey(i,ring); return; }
    const k=this.KEYS[i];
    const name=ring==='minor'?k.rel:k.name;
    this._keysig={idx:i,name:name,major:ring==='major',acc:k.acc,type:k.type};
    if(this._sightRead){ if(this._srRand)this._srRand.key=false; this._updateSrLabels(); }
    this.closeKeyPicker();
    this._updatePickLabels();
    // If we got here from full-screen step, return to compose
    if(this.step==='key'){
      this._showStep('compose');
    }
    this.setTab('melody');
  },

  // Phase 6B: tab system is now the sole driver of melody/rhythm mode.
  // _tab is the source of truth. _enterPitchMode / _exitPitchMode are setup helpers
  // called only from here.
  setTab(t){
    if(t!=='rhythm'&&t!=='melody'&&t!=='parts'&&t!=='harmony')return;
    const prev=this._tab;
    this._tab=t;
    const s3=document.getElementById('cmp-s3');
    if(!s3)return;
    s3.classList.remove('tab-rhythm','tab-melody','tab-parts','tab-harmony');
    s3.classList.add('tab-'+t);
    if(t==='melody'){
      this._melodyFlow = !this.notes.some(n=>!n.rest);
      this._updatePickLabels();
      if(this._clef && this._keysig){
        this._enterPitchMode();
      }
    } else if(t==='parts'){
      this.render();
    } else if(t==='harmony'){
      this._updateHarmonyUI();
      this.render();
    } else if(prev==='melody'){
      this._exitPitchMode();
    }
  },

  // Phase 9A+B: parts management
  addPart(){
    if(this.parts.length>=8){Toast.show({ic:'⚠',title:'Max 8 parts',sub:'',type:'e'});return;}
    this._pushUndo();
    const seed={clef:this._clef||null, keysig:this._keysig||null};
    this.parts.push({notes:[],clef:seed.clef,keysig:seed.keysig,tone:'piano'});
    this._activePart=this.parts.length-1;
    this._updatePickLabels && this._updatePickLabels();
    this.render();
  },
  deletePart(i){
    if(this.parts.length<=1){Toast.show({ic:'⚠',title:'Must have at least 1 part',sub:'',type:'e'});return;}
    this._pushUndo();
    this.parts.splice(i,1);
    if(this._activePart>=this.parts.length)this._activePart=this.parts.length-1;
    this._updatePickLabels && this._updatePickLabels();
    this.render();
    Toast.show({ic:'🗑',title:'Part deleted',sub:'Tap Undo to restore.'});
  },
  removePart(){
    if(this.parts.length<=1){Toast.show({ic:'⚠',title:'Must have at least 1 part',sub:'',type:'e'});return;}
    const cur=this.parts[this._activePart];
    if(cur&&cur.notes&&cur.notes.some(n=>!n.rest)){
      if(!confirm(`Delete Part ${this._activePart+1} and its notes?`))return;
    }
    this.parts.splice(this._activePart,1);
    if(this._activePart>=this.parts.length)this._activePart=this.parts.length-1;
    this._updatePickLabels && this._updatePickLabels();
    this.render();
  },
});
