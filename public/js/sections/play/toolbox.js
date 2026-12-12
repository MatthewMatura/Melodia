// Mojo Studios: Play toolbox: change clef, key, octave of a song.
// Methods of the main app object (Cmp); `this` is Cmp.
import { CmpSheet } from '../../notation/sheet.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  // --- Play-mode toolbox: change clef / key for the selected song ---
  _noteToMidi(n,clef,keysig){
    const cc=CmpSheet.CLEF_CENTER[clef], cs=CmpSheet.LETTER_STEP[cc];
    const centerOct=(clef==='bass'||clef==='tenor')?3:4;
    const absStep=centerOct*7+cs+n.staffPos;
    const octave=Math.floor(absStep/7);
    const letter='CDEFGAB'[((absStep%7)+7)%7];
    const semOff={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[letter];
    const keyAcc=CmpSheet._keyAccForLetter(letter,keysig);
    const eff=(typeof n.acc==='number')?n.acc:keyAcc;
    return (octave+1)*12+semOff+eff;
  },
  // Change clef of the selected song WITHOUT changing pitch: re-notate every note
  // at its exact letter+octave in the new clef (preserves pitch AND melodic contour).
  _playSetClef(c){
    const src=this._clef||'treble';
    const part=this.parts&&this.parts[this._activePart||0];
    const cc=CmpSheet.CLEF_CENTER[src], cs=CmpSheet.LETTER_STEP[cc];
    const centerOct=(src==='bass'||src==='tenor')?3:4;
    (part?part.notes:[]).forEach(n=>{
      if(n.rest||typeof n.staffPos!=='number')return;
      const absStep=centerOct*7+cs+n.staffPos;
      const octave=Math.floor(absStep/7);
      const letter='CDEFGAB'[((absStep%7)+7)%7];
      n.staffPos=CmpSheet._staffPosForLetter(letter,octave,c);
    });
    this._clef=c; this._legacyClef=c; if(part)part.clef=c;
    this.closeClefPicker();
    this._updatePlayToolbox();
    this.render();
  },
  // Change key of the selected song = TRANSPOSE the whole tune to the new key,
  // shifting by the nearest-octave interval and re-spelling each note for the new signature.
  _tonicSemi(s){const NAT={C:0,D:2,E:4,F:5,G:7,A:9,B:11};const str=String(s||'C');const L=str[0];let a=0;if(str[1]==='♯'||str[1]==='#')a=1;else if(str[1]==='♭'||str[1]==='b')a=-1;return((NAT[L]+a)%12+12)%12;},
  _netSemiFromOriginal(keyObj){
    const song=(window.SONG_LIBRARY||[]).find(s=>s.id===this._currentSongId);
    const origName=(song&&song.key&&song.key.name)||'C';
    let net=this._tonicSemi(keyObj.name)-this._tonicSemi(origName);
    net=((net%12)+12)%12; if(net>6)net-=12; return net;
  },
  _playSetKey(i,ring){
    const k=this.KEYS[i];
    const newName=(ring==='minor')?k.rel:k.name;
    const newKey={idx:i,name:newName,major:ring!=='minor',acc:k.acc,type:k.type};
    this._playSemi=this._netSemiFromOriginal(newKey);
    this._playTransposeTo(newKey);
  },
  // Directional half-step nudge. Up prefers sharps (C→C♯), down prefers flats (C→C♭).
  // Keys that would need double-accidentals (D♯/G♯/A♯ going up) fall to their drawable
  // twin (E♭/A♭/B♭). So B is only reached from B♭ going up; C♭ is reached from C going down.
  _playNudge(d){
    const SH={0:['C',0,'#'],1:['C♯',7,'#'],2:['D',2,'#'],3:['E♭',3,'b'],4:['E',4,'#'],5:['F',1,'b'],6:['F♯',6,'#'],7:['G',1,'#'],8:['A♭',4,'b'],9:['A',3,'#'],10:['B♭',2,'b'],11:['B',5,'#']};
    const FL={0:['C',0,'#'],1:['D♭',5,'b'],2:['D',2,'#'],3:['E♭',3,'b'],4:['E',4,'#'],5:['F',1,'b'],6:['G♭',6,'b'],7:['G',1,'#'],8:['A♭',4,'b'],9:['A',3,'#'],10:['B♭',2,'b'],11:['C♭',7,'b']};
    const dir=(d>0?1:-1);
    const cur=this._keysig||{name:'C',major:true};
    const minor=(cur.major===false);
    const curPc=this._tonicSemi(cur.name);
    const tgtPc=((curPc+dir)%12+12)%12;
    const tbl=(dir>0?SH:FL);
    const sigPc=minor?((tgtPc+3)%12):tgtPc;
    const sig=tbl[sigPc], nm=tbl[tgtPc];
    const newKey={name:(minor?(nm[0]+'m'):sig[0]),major:!minor,acc:sig[1],type:sig[2]};
    this._playSemi=(this._playSemi||0)+dir;
    this._playTransposeTo(newKey);
    this._showNudgeToast();
  },
  _showNudgeToast(){
    const el=document.getElementById('cmp-nudge-toast'); if(!el||!this._keysig)return;
    const mode=this._keysig.major===false?'minor':'Major';
    el.textContent='🎼 '+this._keysig.name+' '+mode;
    el.classList.add('show');
    clearTimeout(this._nudgeToastT);
    this._nudgeToastT=setTimeout(()=>{el.classList.remove('show');},1300);
  },
  _playOctave(d){
    const dir=(d>0?1:-1);
    const part=this.parts&&this.parts[this._activePart||0];
    (part?part.notes:[]).forEach(n=>{ if(!n.rest&&typeof n.staffPos==='number') n.staffPos+=7*dir; });
    this._playOct=(this._playOct||0)+dir;
    this._updatePlayToolbox(); this.render();
  },
  _playReset(){
    if(!this._currentSongId)return;
    this._playSemi=0; this._playOct=0;
    this.openSong(this._currentSongId, true);
  },
  _playTransposeTo(newKey){
    const oldKey=this._keysig||{name:'C',acc:0,type:'#',major:true};
    const clef=this._clef||'treble';
    const LETTERS='CDEFGAB';
    const NAT={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
    const tonic=s=>{const str=String(s);const L=str[0];const c2=str[1];let a=0;if(c2==='♯'||c2==='#')a=1;else if(c2==='♭'||c2==='b')a=-1;return{L,a};};
    const ot=tonic(oldKey.name), nt=tonic(newKey.name);
    let stepDelta=LETTERS.indexOf(nt.L)-LETTERS.indexOf(ot.L);
    let semShift=(NAT[nt.L]+nt.a)-(NAT[ot.L]+ot.a);
    if(semShift>6){semShift-=12;stepDelta-=7;}
    if(semShift<-6){semShift+=12;stepDelta+=7;}
    const part=this.parts&&this.parts[this._activePart||0];
    const cc=CmpSheet.CLEF_CENTER[clef], cs=CmpSheet.LETTER_STEP[cc];
    const centerOct=(clef==='bass'||clef==='tenor')?3:4;
    (part?part.notes:[]).forEach(n=>{
      if(n.rest||typeof n.staffPos!=='number')return;
      const midi=this._noteToMidi(n,clef,oldKey);
      const absStep=centerOct*7+cs+n.staffPos;
      const newAbsStep=absStep+stepDelta;
      const newOct=Math.floor(newAbsStep/7);
      const newLetter=LETTERS[((newAbsStep%7)+7)%7];
      const newMidi=midi+semShift;
      const acc=newMidi-((newOct+1)*12+NAT[newLetter]);
      n.staffPos=CmpSheet._staffPosForLetter(newLetter,newOct,clef);
      const keyAcc=CmpSheet._keyAccForLetter(newLetter,newKey);
      n.acc=(acc===keyAcc)?null:acc;
    });
    this._keysig=newKey; this._legacyKeysig=newKey; if(part)part.keysig=newKey;
    this.closeKeyPicker&&this.closeKeyPicker();
    this._updatePlayToolbox();
    this.render();
  },
  _updatePlayToolbox(){
    const cb=document.getElementById('cmp-play-clef-btn');
    const kb=document.getElementById('cmp-play-key-btn');
    const glyph={treble:'𝄞',bass:'𝄢',alto:'𝄡',tenor:'𝄡'};
    if(cb&&this._clef){const nm=this._clef[0].toUpperCase()+this._clef.slice(1);cb.innerHTML='<span class="cmp-clef-glyph-inline">'+(glyph[this._clef]||'𝄞')+'</span>'+nm+' Clef';}
    if(kb&&this._keysig){const mode=this._keysig.major===false?'minor':'Major';kb.textContent='🎼 '+this._keysig.name+' '+mode;}
    const sv=document.getElementById('cmp-play-semi-val');
    if(sv){const s=this._playSemi||0; sv.textContent=(s>0?'+':'')+s;}
    const ov=document.getElementById('cmp-play-oct-val');
    if(ov){const o=this._playOct||0; ov.textContent=(o>0?'+':'')+o;}
  },

  // Toggle/extend the editing-mode measure selection for a single part (range logic).
  // Toggle a single measure in/out of the selection. Loop ON → one global set highlighted
  // across all parts. Loop OFF → a per-part set. Only individually tapped measures highlight;
  // nothing in between is auto-filled.
});
