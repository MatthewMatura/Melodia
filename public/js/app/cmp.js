// Mojo Studios: the main app object (Cmp) core: shared state, init, navigation.
// Each section module adds its own methods with extend(Cmp, {...}).
import { Toast } from '../ui/toast.js';
import { SampleBank } from '../audio/sample-bank.js';

// Copy properties including getters/setters (Object.assign would call getters instead).
export function extend(target, src){ Object.defineProperties(target, Object.getOwnPropertyDescriptors(src)); return target; }

export const Cmp = {
  step:'entry', mode:null,
  ts:null, tempo:100,
  parts:[{notes:[]}], _activePart:0, _zoom:1,
  durSel:4, dotSel:false, tripletMode:false,
  playing:false, playTimer:null,
  totalMeasures:4, tone:'piano', selectedMeasure:null, selectedMeasureEnd:null, _loopSel:[], _partSel:{}, _surpriseMeasures:[], loopOn:false, repeatOn:false, metronomeOn:false, drumOn:false, countingOn:false, _showPitchLabels:false,
  _harmonies:[], _harmonyRoot:'C', _harmonyAccidental:'', _harmonyQuality:'maj', _harmonyInstrument:'piano', _harmonyStyle:'block',
  _melodyFlow:false, _tab:'rhythm', _scaleId:null,
  // Per-part clef/keysig: stored on each part; the global _clef/_keysig are getters that
  // proxy to the active part. Setters write to the active part. Pre-existing saves without
  // per-part values fall back to legacy globals saved on the Cmp object.
  _legacyClef:null, _legacyKeysig:null,
  get _clef(){
    const p=this.parts && this.parts[this._activePart];
    if(p && p.clef!==undefined) return p.clef;
    return this._legacyClef;
  },
  set _clef(v){
    const p=this.parts && this.parts[this._activePart];
    if(p) p.clef=v;
    else this._legacyClef=v;
  },
  get _keysig(){
    const p=this.parts && this.parts[this._activePart];
    if(p && p.keysig!==undefined) return p.keysig;
    return this._legacyKeysig;
  },
  set _keysig(v){
    const p=this.parts && this.parts[this._activePart];
    if(p) p.keysig=v;
    else this._legacyKeysig=v;
  },

  TIME_SIGS:[
    {label:'2/2',  sub:'2/2',  b:2,  v:2, cap:8,  beatUnit:2, bul:'𝅗𝅥'},
    {label:'4/4',  sub:'4/4',  b:4,  v:4, cap:8,  beatUnit:4, bul:'♩'},
    {label:'2/4',      sub:'',     b:2,  v:4, cap:4,  beatUnit:4, bul:'♩'},
    {label:'3/4',      sub:'',     b:3,  v:4, cap:6,  beatUnit:4, bul:'♩'},
    {label:'5/4',      sub:'',     b:5,  v:4, cap:10, beatUnit:4, bul:'♩'},
    {label:'6/4',      sub:'',     b:6,  v:4, cap:12, beatUnit:4, bul:'♩'},
    {label:'6/8',      sub:'',     b:6,  v:8, cap:6,  beatUnit:4, bul:'♩.'},
    {label:'9/8',      sub:'',     b:9,  v:8, cap:9,  beatUnit:4, bul:'♩.'},
    {label:'3/8',      sub:'',     b:3,  v:8, cap:3,  beatUnit:8, bul:'♪'},
    {label:'12/8',     sub:'',     b:12, v:8, cap:12, beatUnit:4, bul:'♩.'},
    {label:'7/8',      sub:'',     b:7,  v:8, cap:7,  beatUnit:8, bul:'♪'},
    {label:'Make Your Own', sub:'',b:4,  v:4, cap:8,  beatUnit:4, bul:'♩', placeholder:true},
  ],

  NOTE_DURS:[
    {d:1, dot:false, label:'Whole'},
    {d:2, dot:false, label:'Half'},
    {d:2, dot:true,  label:'Dot. Half'},
    {d:4, dot:false, label:'Quarter'},
    {d:4, dot:true,  label:'Dot. Qtr'},
    {d:8, dot:false, label:'Eighth'},
    {d:8, dot:true,  label:'Dot. 8th'},
    {d:16,dot:false, label:'16th'},
  ],

  init(){
    // Source HTML has unclosed cmp-s3 — elements that should be top-level get parsed
    // inside it. Move our top-level pieces to document.body so they don't disappear
    // when cmp-s3 loses cmp-active.
    const toRelocate=['view-learn','view-shop','view-me','cmp-menu-drawer','lm-round-picker','lh-topic-sheet','cmp-ts-inplace-modal','cmp-admin-modal'].map(id=>document.getElementById(id))
      .concat([...document.querySelectorAll('.learn-modules')]);
    toRelocate.forEach(el=>{
      if(el && el.parentElement!==document.body) document.body.appendChild(el);
    });
    try{this._refreshBux(); Toast.muted=!this._voiceOn;}catch(e){}
    try{ this._accrueInterest(false); }catch(e){}
    // Start fetching the default instrument's real samples right away so they're
    // decoded before the first Play tap (decode happens once the ctx exists).
    try{SampleBank.ensure('piano',null);}catch(e){}
    this._wireModuleSwipe();
    // Phase 9A: notes getter/setter proxies to active part. Legacy code reading/writing this.notes works unchanged.
    if(!Object.getOwnPropertyDescriptor(this,'notes')||typeof Object.getOwnPropertyDescriptor(this,'notes').get!=='function'){
      Object.defineProperty(this,'notes',{
        get(){return (this.parts[this._activePart]||(this.parts[this._activePart]={notes:[]})).notes;},
        set(v){(this.parts[this._activePart]||(this.parts[this._activePart]={notes:[]})).notes=v;},
        configurable:true
      });
    }
    // Per-part clef/keysig: backfill any pre-existing parts (legacy in-memory) with null fields
    this.parts.forEach(p=>{
      if(!('clef' in p)) p.clef=null;
      if(!('keysig' in p)) p.keysig=null;
    });
    try{this._buildTimeSigs();}catch(e){document.title='ERR ts:'+e.message;}
    try{this._buildNoteButtons();}catch(e){document.title='ERR nb:'+e.message;}
    try{this._buildCircle();}catch(e){document.title='ERR bc:'+e.message;}
    // iOS Safari doesn't re-layout SVG text on font-swap — rebuild buttons once Bravura loads
    if(document.fonts?.ready) document.fonts.ready.then(()=>this._buildNoteButtons());

    // Preload samplers on first user interaction — before play is pressed
    const _earlyLoad=()=>{
      document.removeEventListener('pointerdown',_earlyLoad,true);
      if(this._workletReady||this._samplersLoading)return;
      if(!this._wac||this._wac.state==='closed'){
        try{this._wac=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
      }
      this._initSamplers();
    };
    document.addEventListener('pointerdown',_earlyLoad,true);

    // FIX 4: wire time sig buttons via addEventListener (both click + touchend)
    // Bypasses any onclick attribute issues on iOS Safari with dynamic content
    document.querySelectorAll('#cmp-ts-grid button[data-idx]').forEach(btn=>{
      const i=parseInt(btn.dataset.idx,10);
      const handler=(e)=>{
        e.preventDefault();
        this.pickTs(i);
      };
      btn.addEventListener('click',handler);
      btn.addEventListener('touchend',handler);
    });

    if(!this.ts){
      // Phase 6A: skip s1+s2 — default to 4/4 and land on compose
      this.ts=this.TIME_SIGS[1]; // Common time = 4/4
      this.tempo=100;
      this.notes=[];
      const tsLbl=document.getElementById('cmp-ts-label');
      if(tsLbl) tsLbl.textContent=this.ts.sub||this.ts.label;
      this._updTempoDisp();
      this._showStep('compose');
    }
    else this._showStep(this.step);
    if(this.step==='compose') this.render();
  },

  _showStep(s){
    const map={entry:'cmp-s1',timesig:'cmp-s2',compose:'cmp-s3',clef:'cmp-s4',key:'cmp-s5'};
    // Remove all active states first
    ['cmp-s1','cmp-s2','cmp-s3','cmp-s4','cmp-s5'].forEach(id=>{
      document.getElementById(id)?.classList.remove('cmp-active');
    });
    // Add active state in next animation frame — iOS Safari requires this
    // gap between display:none removal and display:flex+animation start
    const target=document.getElementById(map[s]);
    if(target){
        target.classList.add('cmp-active');
    }
    this.step=s;
  },

  openMenu(){
    document.getElementById('cmp-menu-drawer')?.classList.add('cmp-menu-open');
  },
  closeMenu(){
    document.getElementById('cmp-menu-drawer')?.classList.remove('cmp-menu-open');
  },
  navTo(dest){
    this.closeMenu();
    if(dest==='reps'){ this.enterReps(); return; }
    let swapRender=false;
    if(dest==='compose'||dest==='sightread'){
      const cur=this._mode||'compose';
      if(dest!==cur){
        if(this.playing)this.stop(true);
        if(cur==='compose')this._composeStash=this._captureState();
        else if(cur==='sightread')this._sightStash=this._captureState();
        document.getElementById('cmp-s3')?.classList.remove('playmode','editing','repsmode');
        this._pickup8=0;
        this._mode=dest;
        this._sightRead=(dest==='sightread');
        const tgt=dest==='compose'?this._composeStash:this._sightStash;
        if(tgt)this._restoreState(tgt);
        else if(dest==='sightread')this._initSightRead();
        else this._initCompose();
        const s3=document.getElementById('cmp-s3');
        if(s3)s3.classList.toggle('sightread',dest==='sightread');
        const ttl=document.querySelector('#cmp-s3 .cmp-compose-title');
        if(ttl)ttl.textContent=dest==='sightread'?'Sight-Read':'Compose';
        if(dest==='sightread')this._updateSrLabels&&this._updateSrLabels();
        swapRender=true;
      }
      dest='compose'; // both live in the compose view
    }
    const map={home:'view-home',compose:'view-compose',learn:'view-learn',shop:'view-shop',me:'view-me',play:'view-play'};
    Object.values(map).forEach(id=>document.getElementById(id)?.classList.remove('active'));
    document.getElementById(map[dest]||map.home)?.classList.add('active');
    // Render only AFTER the view is visible so the staff measures real width (zero width → garbled staff).
    if(swapRender){ this.render(); requestAnimationFrame(()=>this.render()); }
    if(dest==='shop')this.renderShop();
    if(dest==='me')this.renderMe();
    if(dest==='home')this.renderHome&&this.renderHome();
    if(dest==='play'){ if(this.playing)this.stop(true); this.renderPlayLibrary&&this.renderPlayLibrary(); }
    if(dest==='compose'){ if(!swapRender){ this.render(); requestAnimationFrame(()=>this.render()); } try{this._renderAsgnPanel&&this._renderAsgnPanel();}catch(e){} try{this._openComposeGate&&this._openComposeGate();}catch(e){} }
  },
  _captureState(){
    return JSON.parse(JSON.stringify({
      parts:this.parts, ts:this.ts, tempo:this.tempo, totalMeasures:this.totalMeasures,
      _legacyClef:this._legacyClef, _legacyKeysig:this._legacyKeysig, _activePart:this._activePart,
      _tab:this._tab, _harmonies:this._harmonies||[], _melodyFlow:this._melodyFlow,
      _loopSel:this._loopSel||[], _partSel:this._partSel||{}, _title:(document.getElementById('c-title')||{}).value||''
    }));
  },
  _restoreState(s){
    this.parts=s.parts; this.ts=s.ts; this.tempo=s.tempo; this.totalMeasures=s.totalMeasures;
    this._legacyClef=s._legacyClef; this._legacyKeysig=s._legacyKeysig; this._activePart=s._activePart||0;
    this._tab=s._tab||'rhythm'; this._harmonies=s._harmonies||[]; this._melodyFlow=s._melodyFlow;
    this._loopSel=s._loopSel||[]; this._partSel=s._partSel||{};
    this._selectedIdx=null; this._surpriseMeasures=[];
    const tin=document.getElementById('c-title'); if(tin)tin.value=s._title||'';
    this._updTempoDisp&&this._updTempoDisp();
  },
};

window.Cmp = Cmp; // inline onclick="Cmp...." handlers in the HTML use it
