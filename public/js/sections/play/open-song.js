// Mojo Studios: opens a song (a saved transcription) in the score view, play-only until Edit.
// Methods of the main app object (Cmp); `this` is Cmp.
import { CmpSheet } from '../../notation/sheet.js';
import { Cmp } from '../../app/cmp.js';

// Songs that can be opened. The built-in library was removed; Transcribe adds saved transcriptions here.
window.SONG_LIBRARY=window.SONG_LIBRARY||[];

Object.assign(Cmp,{
    _songDurMap:{w:[1,false,8],'h.':[2,true,6],h:[2,false,4],'q.':[4,true,3],q:[4,false,2],'e.':[8,true,1.5],e:[8,false,1],s:[16,false,0.5],'s.':[16,true,0.75]},
    _buildSongNotes(spec,clef){
      const M=this._songDurMap;
      return (spec||[]).map(tok=>{
        const p=tok[0], du=tok[1], m=M[du]||M.q, d=m[0],dot=m[1],dur8=m[2];
        if(p==='R')return{p:'REST',d,dot,dur8,rest:true,triplet:false,tripletPos:null,tied:false,current:false,staffPos:0,acc:null};
        const L=p[0], oc=parseInt(p[p.length-1],10), ac=p.length>2?p[1]:'';
        const acc=ac==='#'?1:ac==='b'?-1:null;
        let sp=0; try{sp=CmpSheet._staffPosForLetter(L,oc,clef);}catch(e){sp=0;}
        return{p:L+oc,d,dot,dur8,rest:false,triplet:false,tripletPos:null,tied:tok[2]==='~',current:false,staffPos:sp,acc,pitched:true};
      });
    },
    _setPlayEditLabel(on){const b=document.querySelector('#cmp-s3 .cmp-play-edit'); if(b)b.innerHTML=on?'<svg class="ic l" aria-hidden="true"><use href="#i-play"/></svg>Play view':'<svg class="ic l" aria-hidden="true"><use href="#i-edit"/></svg>Edit';},
    togglePlayEdit(){
      const s3=document.getElementById('cmp-s3'); if(!s3)return;
      const on=!s3.classList.contains('editing');
      s3.classList.toggle('editing',on);
      this._setPlayEditLabel(on);
      if(on&&this.setTab)this.setTab('rhythm');
      this.render&&this.render();
    },
    openSong(id, fromToggle){
      const lib=window.SONG_LIBRARY||[], song=lib.find(s=>s.id===id); if(!song)return;
      if(!fromToggle){ this._songEasy=false; }
      this._currentSongId=id;
      if(this.playing)this.stop(true);
      if(!fromToggle){
        if(this._mode==='compose')this._composeStash=this._captureState();
        else if(this._mode==='sightread')this._sightStash=this._captureState();
      }
      this._mode='play'; this._sightRead=false;
      const useEasy=!!(this._songEasy&&song.easy);
      const v=useEasy?song.easy:song;
      const tsLabel=v.ts||song.ts||'4/4';
      const ts=(this.TIME_SIGS||[]).find(t=>t.label===tsLabel)||{b:4,v:4,cap:8,label:tsLabel};
      this.ts=JSON.parse(JSON.stringify(ts));
      this.tempo=v.tempo||song.tempo||100; this._updTempoDisp&&this._updTempoDisp();
      this._legacyClef=song.clef||'treble';
      this._legacyKeysig=song.key||{name:'C',acc:0,type:'#'};
      this._clef=this._legacyClef;
      const _sk=song.key||{name:'C',acc:0,type:'#'};
      this._keysig={idx:0,name:_sk.name||'C',major:true,acc:_sk.acc||0,type:_sk.type||'#'};
      this._playSemi=0; this._playOct=0;
      const notes=this._buildSongNotes(useEasy?song.easy.spec:song.spec,this._legacyClef);
      this.parts=[{notes,clef:this._legacyClef,keysig:this._legacyKeysig,tone:song.tone||'piano',mute:false,solo:false}];
      this._activePart=0; this._tab='rhythm'; this._harmonies=song.harmonies||[];
      this._loopSel=[]; this._partSel={}; this._selectedIdx=null; this.selectedMeasure=null; this.selectedMeasureEnd=null; this._surpriseMeasures=[];
      const pk=(useEasy?(song.easy.pickup||0):(song.pickup||0)); this._pickup8=pk;
      const total=notes.reduce((a,n)=>a+(n.dur8||0),0);
      const shift=pk>0?(this.ts.cap-pk):0;
      this.totalMeasures=Math.max(1,Math.round((total+shift)/this.ts.cap));
      const s3=document.getElementById('cmp-s3');
      if(s3){ s3.classList.remove('sightread','editing','tab-melody','tab-harmony','repsmode'); s3.classList.add('playmode','tab-rhythm'); s3.classList.toggle('has-easy',!!song.easy); }
      const ttl=document.querySelector('#cmp-s3 .cmp-compose-title'); if(ttl)ttl.textContent='Play';
      const sheetTtl=document.getElementById('cmp-sheet-title'); if(sheetTtl)sheetTtl.textContent=song.title;
      const tin=document.getElementById('c-title'); if(tin)tin.value=song.title;
      this._setPlayEditLabel(false);
      this._updatePlayToolbox();
      ['view-learn','view-me'].forEach(vw=>document.getElementById(vw)?.classList.remove('active'));
      document.getElementById('view-compose')?.classList.add('active');
      this.closeMenu&&this.closeMenu();
      this.render(); requestAnimationFrame(()=>this.render());
    }
});
