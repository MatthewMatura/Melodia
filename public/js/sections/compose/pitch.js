// Mojo Studios: Compose Melody tab: pitch mode, scales, pitch buttons.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { CmpSheet } from '../../notation/sheet.js';
import { instOf, writtenLabel } from '../../notation/instruments.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  // Index into KEYS / KEY_TONIC for a key signature. Keys stored without an idx (Play songs,
  // Reps, a fresh score, Sight-Read, older saves) are matched by name, then by accidentals.
  _keyIdx(ks){
    if(ks && typeof ks.idx==='number') return ks.idx;
    const K=this.KEYS||[], n=ks&&ks.name;
    let i=K.findIndex(k=>k.name===n||k.rel===n);
    if(i<0&&ks) i=K.findIndex(k=>k.acc===(ks.acc||0)&&(k.type===ks.type||!ks.acc));
    return i<0?0:i;
  },
  _enterPitchMode(){
    if(!this._clef||!this._keysig){Toast.show({ic:'⚠',title:'Pick clef and key first',sub:'',type:'e'});return;}
    // Initialize all non-rest notes to tonic staffPos if they don't already have one set
    const tonicSP=CmpSheet._tonicStaffPos(this._clef,this._keyIdx(this._keysig));
    this.notes.forEach(n=>{
      if(!n.rest&&typeof n.staffPos!=='number') n.staffPos=tonicSP;
      if(!n.rest&&typeof n.acc!=='number') n.acc=null;
    });
    // Update topbar label
    const lbl=document.getElementById('cmp-pitch-label');
    if(lbl) lbl.textContent=`${this._clef[0].toUpperCase()+this._clef.slice(1)} · ${this._keysig.name}`;
    const meta=document.getElementById('cmp-pitch-meta');
    if(meta) meta.textContent=`${this._clef.toUpperCase()} · ${this._keysig.name}`;
    // Build pitch buttons for current diatonic/chromatic state
    this._buildPitchButtons();
    // Select first non-rest note for cursor
    const firstIdx=this.notes.findIndex(n=>!n.rest);
    if(firstIdx>=0) this.selectNote(firstIdx,true);
    else this.render();
  },

  // Phase 6B: rhythm-mode teardown helper — just re-render to drop pitch-mode visual state.
  _exitPitchMode(){
    this.render();
  },

  // Scale definitions for the Pitch Class picker.
  // tones: list of [letterOffset, semitonesFromTonic] pairs. The button row computes
  // the required accidental override per tone given the key signature, so the chosen
  // scale renders correctly regardless of major/minor key sig.
  // 'chromatic' is handled with a separate enharmonic-aware build path below.
  SCALES:{
    'major':         {name:'Major (Diatonic)', degrees:'1 2 3 4 5 6 7 8',           tones:[[0,0],[1,2],[2,4],[3,5],[4,7],[5,9],[6,11],[7,12]]},
    'chromatic':     {name:'Chromatic',         degrees:'1 ♭2 2 ♭3 3 4 ♭5 5 ♭6 6 ♭7 7 8', tones:null},
    'natural-minor': {name:'Natural Minor',     degrees:'1 2 ♭3 4 5 ♭6 ♭7 8',          tones:[[0,0],[1,2],[2,3],[3,5],[4,7],[5,8],[6,10],[7,12]]},
    'harmonic-minor':{name:'Harmonic Minor',    degrees:'1 2 ♭3 4 5 ♭6 7 8',            tones:[[0,0],[1,2],[2,3],[3,5],[4,7],[5,8],[6,11],[7,12]]},
    'melodic-minor': {name:'Melodic Minor',     degrees:'1 2 ♭3 4 5 ♭6 6 ♭7 7 8',       tones:[[0,0],[1,2],[2,3],[3,5],[4,7],[5,8],[5,9],[6,10],[6,11],[7,12]]},
    'blues':         {name:'Blues',             degrees:'1 ♭3 4 ♭5 5 ♭7 8',             tones:[[0,0],[2,3],[3,5],[4,6],[4,7],[6,10],[7,12]]},
    'pentatonic':    {name:'Pentatonic',        degrees:'1 2 3 5 6 8',                  tones:[[0,0],[1,2],[2,4],[4,7],[5,9],[7,12]]}
  },
  SCALE_ORDER:['major','chromatic','natural-minor','harmonic-minor','melodic-minor','blues','pentatonic'],

  openScalePicker(){
    const list=document.getElementById('cmp-scale-list');
    if(list){
      list.innerHTML=this.SCALE_ORDER.map(id=>{
        const s=this.SCALES[id];
        const cls='cmp-scale-btn'+(id===this._scaleId?' on':'');
        return `<button class="${cls}" onclick="Cmp.pickScale('${id}')"><div class="cmp-scale-name">${s.name}</div><div class="cmp-scale-degrees">${s.degrees}</div></button>`;
      }).join('');
    }
    document.getElementById('cmp-sr-rand-scale')?.classList.toggle('on',!!(this._srRand&&this._srRand.scale));
    const _sm=document.getElementById('cmp-scale-modal');
    if(_sm)_sm.classList.toggle('sr-mode',!!this._sightRead);
    _sm?.classList.add('on');
  },
  closeScalePicker(){
    document.getElementById('cmp-scale-modal')?.classList.remove('on');
  },
  pickScale(id){
    if(!this.SCALES[id])return;
    this._scaleId=id;
    if(this._sightRead){ if(this._srRand)this._srRand.scale=false; this._updateSrLabels(); }
    this.closeScalePicker();
    this._updateScaleLabel();
    this._buildPitchButtons();
    Toast.show({ic:'🎼',title:this.SCALES[id].name,sub:this.SCALES[id].degrees});
  },
  _updateScaleLabel(){
    const btn=document.getElementById('cmp-pitchmode-btn');
    const s=this._scaleId&&this.SCALES[this._scaleId];
    const srb=document.getElementById('cmp-sr-pitchmode-btn');
    if(srb)srb.textContent=s?(s.name):'Pitch Class';
    if(!btn)return;
    btn.textContent=s?(s.name):'Pitch Class';
  },

  // Build pitch button row based on current scale + key signature
  _buildPitchButtons(){
    const row=document.getElementById('cmp-pitch-row');
    if(!row||!this._clef||!this._keysig)return;
    let tonicSP=CmpSheet._tonicStaffPos(this._clef,this._keyIdx(this._keysig));
    let tonicLetter=CmpSheet.KEY_TONIC[this._keyIdx(this._keysig)].l;
    // For minor keys: tonic is the 6th degree of the relative major (down 2 letter steps)
    if(!this._keysig.major){
      const NL=['C','D','E','F','G','A','B'];
      const majIdx=NL.indexOf(tonicLetter);
      tonicLetter=NL[(majIdx+5)%7];
      const c=CmpSheet.CLEF_CENTER[this._clef];
      const cs=CmpSheet.LETTER_STEP[c];
      const ts=CmpSheet.LETTER_STEP[tonicLetter];
      let diff=ts-cs;
      while(diff>0)diff-=7;
      while(diff<-6)diff+=7;
      tonicSP=diff;
    }
    const NOTE_LETTERS=['C','D','E','F','G','A','B'];
    const NATURAL_SEMI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
    const tonicLetterIdx=NOTE_LETTERS.indexOf(tonicLetter);
    const isSharpKey=this._keysig.type==='#';
    const sharpsInKey=new Set(CmpSheet.SHARP_ORDER.slice(0,isSharpKey?this._keysig.acc:0));
    const flatsInKey=new Set(CmpSheet.FLAT_ORDER.slice(0,!isSharpKey?this._keysig.acc:0));
    const keyAccFor=(letter)=>sharpsInKey.has(letter)?1:(flatsInKey.has(letter)?-1:0);
    const tonicKeyAcc=keyAccFor(tonicLetter);
    const tonicSemi=NATURAL_SEMI[tonicLetter]+tonicKeyAcc;

    let buttons=[];
    if(this._scaleId==='chromatic'){
      // 13 buttons: 12 semitones + octave, enharmonic spelling driven by key sig
      const DIATONIC_SEMI=[0,2,4,5,7,9,11,12];
      for(let st=0;st<=12;st++){
        const idx=DIATONIC_SEMI.indexOf(st);
        if(idx>=0){
          const letterIdx=(tonicLetterIdx+idx)%7;
          const letter=NOTE_LETTERS[letterIdx];
          const sp=tonicSP+idx;
          let label=letter;
          if(sharpsInKey.has(letter)) label=letter+'♯';
          else if(flatsInKey.has(letter)) label=letter+'♭';
          buttons.push({sp,acc:null,label,deg:null});
        } else {
          let prevIdx=0;
          for(let i=0;i<DIATONIC_SEMI.length;i++) if(DIATONIC_SEMI[i]<st) prevIdx=i;
          const letterIdx=(tonicLetterIdx+prevIdx)%7;
          const letter=NOTE_LETTERS[letterIdx];
          const sp=tonicSP+prevIdx;
          let accVal=1, labelAcc='♯';
          if(flatsInKey.has(letter)){accVal=0;labelAcc='♮';}
          buttons.push({sp,acc:accVal,label:letter+labelAcc,deg:null});
        }
      }
    } else {
      // Generic scale: each tone is [letterOffset, semitonesFromTonic]; compute required acc.
      const scale=this.SCALES[this._scaleId]||this.SCALES.major;
      scale.tones.forEach((t,i)=>{
        const lo=t[0], targetSemi=t[1];
        const letterIdx=(tonicLetterIdx+lo)%7;
        const letter=NOTE_LETTERS[letterIdx];
        const sp=tonicSP+lo;
        const letterKeyAcc=keyAccFor(letter);
        // Natural semitone delta from tonic to this letter (within octave), with octave bump if lo>=7
        let semiDelta=(NATURAL_SEMI[letter]+letterKeyAcc)-tonicSemi;
        while(semiDelta<0) semiDelta+=12;
        if(lo>=7) semiDelta+=12;
        const required=targetSemi-semiDelta;
        // acc encoding: 0 = explicit natural (♮), ±1/±2 = sharp/flat/double, null = use key sig
        let accVal, labelAccSym='';
        if(required===0){
          accVal=null;
          if(sharpsInKey.has(letter)) labelAccSym='♯';
          else if(flatsInKey.has(letter)) labelAccSym='♭';
        } else {
          accVal=required;
          labelAccSym = required===1?'♯' : required===-1?'♭' : required===2?'𝄪' : required===-2?'♭♭' : '';
          // If explicit acc cancels key sig (e.g. natural-7th in a flat key), show ♮
          if(letterKeyAcc!==0 && (letterKeyAcc+required)===0) labelAccSym='♮';
        }
        buttons.push({sp,acc:accVal,label:letter+labelAccSym,deg:i+1});
      });
    }
    // Transposed view of a transposing part: label the buttons with the written note (the data stays concert)
    {const _in=instOf(this.parts&&this.parts[this._activePart]); if((this._viewTransposed||this._partView!=null)&&_in&&_in.x.s&&this._clef&&this._keysig)buttons.forEach(b=>{b.label=writtenLabel(b.sp,b.acc,this._clef,this._keysig,_in);});}
    row.innerHTML=buttons.map((b,i)=>{
      const degHtml=b.deg?`<span class="cmp-nbtn-lbl pb-deg">${b.deg}</span>`:'';
      return `<button class="cmp-nbtn cmp-pitch-btn" data-sp="${b.sp}" data-acc="${b.acc===null?'null':b.acc}" onclick="Cmp.setPitch(${b.sp},${b.acc===null?'null':b.acc})"><span class="cmp-nbtn-lbl pb-letter">${b.label}</span>${degHtml}</button>`;
    }).join('');
  },

  // Apply pitch (staffPos, accidental) to current selected note, then advance.
  // Behavior depends on flow:
  //  - Melody flow (_melodyFlow=true): no rhythm exists → tap appends a new quarter note with this pitch.
  //  - Add Melody flow (_melodyFlow=false): rhythm exists → tap assigns pitch to selected note + advances.
  //                                          When all notes pitched, further taps are no-ops (rhythm is locked).
  setPitch(sp,acc){
    if(this._tab!=='melody')return;
    const accVal=(acc===null||acc==='null')?null:acc;
    // Audio preview of tapped pitch
    const f=this._pitchToFreq({staffPos:sp,acc:accVal},this._clef,this._keysig);
    this._playPreview(f);
    let idx=this._selectedIdx;
    // Path 1: valid non-rest selection → assign + advance
    if(idx!==null&&idx!==undefined&&idx>=0&&idx<this.notes.length&&!this.notes[idx].rest){
      const n=this.notes[idx];
      n.staffPos=sp;
      n.acc=accVal;
      // Propagate pitch through the entire tie chain (both directions) so tied notes always
      // share pitch. Without this, editing one half of a tie creates a "tied to different pitch"
      // visual contradiction since the other half retains its old staffPos/acc.
      {const ns=this.notes;let s=idx;while(s>0&&ns[s].tied)s--;let e=s;while(e+1<ns.length&&ns[e+1].tied)e++;for(let j=s;j<=e;j++){if(!ns[j].rest){ns[j].staffPos=sp;ns[j].acc=accVal;ns[j].pitched=true;}}}
      // Advance to next non-rest
      const next=this.notes.findIndex((nn,i)=>i>idx&&!nn.rest);
      if(next>=0){
        this.selectNote(next,true);
      } else {
        // End reached
        if(this._melodyFlow){
          // Pure Melody flow: clear selection so subsequent taps append
          this.notes.forEach(nn=>nn.current=false);
          this._selectedIdx=null;
          this.render();
        } else {
          // Phase 9G: Add Melody flow finished — flip to append mode so user can keep adding quarter notes
          this._melodyFlow=true;
          this.notes.forEach(nn=>nn.current=false);
          this._selectedIdx=null;
          this.render();
          Toast.show({ic:'✓',title:'All notes pitched',sub:'Add more if you dare 😈'});
        }
      }
      return;
    }
    // Path 2: no valid selection
    if(this._melodyFlow){
      // Append a new quarter note. addEntry handles measure-fit + staff-growth.
      // The pitch parameter to addEntry is legacy ('C4'); render reads staffPos/acc which we patch below.
      const beforeLen=this.notes.length;
      this.addEntry('C4',4,false,false);
      for(let i=beforeLen;i<this.notes.length;i++){
        if(!this.notes[i].rest){
          this.notes[i].staffPos=sp;
          this.notes[i].acc=accVal;
          this.notes[i].pitched=true;
        }
      }
      this.render();
    }
    // Else (Add Melody flow, no selection): no-op
  },
});
