// Mojo Studios: Compose toggles: triplets, loop, metronome, drums, pitch labels, counting.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';
import { S } from '../../core/storage.js';

// Score view: Transposed (written pitch, the default) or Concert. Saved under pb_scoreView.
Cmp._viewTransposed = S.get('scoreView','transposed')!=='concert';

extend(Cmp, {
  // Part view: only this part, in written pitch (what its player reads)
  togglePartView(i){
    this._partView=this._partView===i?null:i;
    if(this._partView!=null&&this.setActivePart)this.setActivePart(i);
    if(this._tab==='melody'&&this._buildPitchButtons)this._buildPitchButtons();
    this.render();
  },
  setPartClef(i,v){
    const p=this.parts&&this.parts[i]; if(!p)return;
    p.wclef=v||null; this.render();
  },
  toggleScoreView(){
    this._viewTransposed=!this._viewTransposed;
    S.set('scoreView',this._viewTransposed?'transposed':'concert');
    if(this._tab==='melody'&&this._buildPitchButtons)this._buildPitchButtons();
    this.render();
    Toast.show({ic:'🎼',title:this._viewTransposed?'Transposed score':'Concert pitch',sub:this._viewTransposed?'Each part shows the notes its player reads.':'Every part shows the notes that sound.',farLeft:true});
  },
  toggleTriplet(){
    this.tripletMode=!this.tripletMode;
    if(!this.tripletMode) this._tg={base:0,count:0,accum:0};
    document.getElementById('cmp-triplet-btn')?.classList.toggle('on',this.tripletMode);
    if(this.tripletMode) Toast.show({ic:'³',title:'Triplet Mode',sub:'Tap 3 notes or rests.'});
  },

  toggleLoop(){
    this.loopOn=!this.loopOn;
    document.getElementById('cmp-loop-btn')?.classList.toggle('on',this.loopOn);
    let repeatWasOn=false;
    if(this.loopOn&&this.repeatOn){
      this.repeatOn=false;
      repeatWasOn=true;
      document.getElementById('cmp-repeat-btn')?.classList.remove('on');
    }
    if(this.loopOn){
      this._partSel={};this._loopSel=[];
      this.selectedMeasure=null;this.selectedMeasureEnd=null;
      Toast.show({ic:'🔁',title:repeatWasOn?'Loop On<br>Repeat Off':'Loop On',sub:''});
    } else {
      this.selectedMeasure=null;this.selectedMeasureEnd=null;this._partSel={};this._loopSel=[];
      Toast.show({ic:'🔁',title:'Loop Off',sub:''});
    }
    this.render();
  },

  toggleMetronome(){
    this.metronomeOn=!this.metronomeOn;
    let drumWasOn=false;
    if(this.metronomeOn&&this.drumOn){
      this.drumOn=false;
      drumWasOn=true;
      document.getElementById('cmp-drum-btn')?.classList.remove('on');
      this._drumStyle=0;
    }
    document.getElementById('cmp-metro-btn')?.classList.toggle('on',this.metronomeOn);
    if(this.metronomeOn){
      // Clear and hide the drum style badge — emptying text alone leaves the
      // coloured badge circle visible, so it must be display:none'd.
      const drumBtn=document.getElementById('cmp-drum-btn');
      const badge=drumBtn?.querySelector('.drum-style-badge');
      if(badge){badge.textContent='';badge.style.display='none';}
      Toast.show({ic:'⏱',title:drumWasOn?'Metronome On<br>Drums Off':'Metronome On',sub:'',cat:'beat'});
    } else {
      Toast.show({ic:'⏱',title:'Metronome Off',sub:'',cat:'beat'});
    }
  },

  _drumStyle:0,
  _DRUM_NAMES_44:['','Rock','House','Funk','Hip-Hop','Motown','Reggae','Trap','Stomp'],

  toggleDrum(){
    this._drumStyle=((this._drumStyle||0)+1)%9;
    this.drumOn=this._drumStyle>0;
    const btn=document.getElementById('cmp-drum-btn');
    let metWasOn=false;
    if(this.drumOn&&this.metronomeOn){
      this.metronomeOn=false;metWasOn=true;
      document.getElementById('cmp-metro-btn')?.classList.remove('on');
    }
    if(btn){
      btn.classList.toggle('on',this.drumOn);
      btn.style.position='relative';
      let badge=btn.querySelector('.drum-style-badge');
      if(!badge){
        badge=document.createElement('span');
        badge.className='drum-style-badge';
        badge.style.cssText='position:absolute;top:-2px;right:-2px;background:var(--accent);color:var(--accent-ink);font-size:9px;font-weight:700;width:14px;height:14px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:inherit;pointer-events:none;';
        btn.appendChild(badge);
      }
      badge.textContent=this._drumStyle;
      badge.style.display=this.drumOn?'flex':'none';
    }
    if(this.drumOn){
      const is44=this.ts&&((this.ts.b===4&&this.ts.v===4)||(this.ts.b===2&&this.ts.v===2));
      const nm=is44?(this._DRUM_NAMES_44[this._drumStyle]||('Style '+this._drumStyle)):('Style '+this._drumStyle);
      Toast.show({ic:'🥁',title:`Drums · ${nm}`,sub:metWasOn?'Metronome Off':'',cat:'beat'});
    } else {
      Toast.show({ic:'🥁',title:'Drums Off',sub:'',cat:'beat'});
    }
    // For drum changes during playback: reset only the bar watermark so the
    // next scheduler tick picks up the new pattern — don't cancel melody nodes.
    if(this.playing&&!this._wPaused&&this._wac){
      this._laBarScheduledUntil=this._wac.currentTime;
    }
  },

  // Sage Master quotes — kid-friendly, inspiring, and teaching accountability, discipline,
  // focus, and patience. _pickSage cycles through
  // each list without repeating until all have been shown this session.
  SAGE_QUOTES:{
    oneMeasure:[
      'Even when the song is empty, one measure remains — as a student keeps showing up, even on the hard days.',
      'A melody may lose every note, yet must keep one measure. Begin again from here, with patience.',
      'One measure is your foundation. Tend it with focus, and great music will grow.',
      'The wise builder never removes the last stone. Keep this measure and rebuild with discipline.',
      'From a single measure, a thousand songs are born. Stay, breathe, and begin again.',
      'Empty the bar if you wish, young one, but never the staff. Discipline keeps one measure standing.',
      'Patience, composer. One measure is enough to start the whole journey anew.',
      'The river always keeps its first stone. Hold this measure, and let your music flow from it.',
      'To finish well, you must first not give up the last step. One measure stays.',
      'A garden needs one seed. Keep this measure, water it with practice, and watch it bloom.'
    ],
    noPitches:[
      'No pitches to name yet. Place one note with care, and I will light its name for you.',
      'The staff is a quiet pond. Add a single note, and watch the ripple of your effort.',
      'A master names the note only after it is played. First, with focus, give the staff its voice.',
      'Even the longest melody begins with one patient note. Add it, and I will guide you.',
      'Nothing to label yet, young one. Discipline is shown by starting — place your first pitch.',
      'Empty staves teach patience. Add a note, and your practice becomes visible.',
      'No notes, no names. Take the first step yourself: sound one pitch, and the path appears.',
      'The teacher waits, but cannot play for you. Place a note, and we begin together.',
      'A blank page is not failure — it is a beginning. Add one pitch and claim it as yours.',
      'Focus brings the first note; the first note brings the song. Begin, and I will name it.'
    ],
    quizWrong:[
      'Nope! Not even close, you silly goose. Here is the real answer.',
      'Oof — wrong one, my friend. Let the sage set you straight.',
      'Ehh! That buzzer means try again, champ. Listen closely.',
      'Nice guess... but no. Here is how it really works.',
      'Whoops-a-daisy! That one slipped right past you.',
      'Not quite, noodle! Lend me your ears.',
      'Wrong-o! But even great masters miss sometimes.',
      'Hoo boy, that was a swing and a miss. Watch this.',
      'Nuh-uh! The answer is a little sneakier than that.',
      'Bzzt! Wrong button — but I admire the confidence.',
      'Close, but the cigar stays in the box. Here is why.',
      'That answer took a wrong turn at the last measure.',
      'No no no, silly! Let the old beaver show you the way.',
      'Yikes, not that one. Good news: now you will remember it.',
      'That is a no from the sage — but a kind no.',
      'Missed it by a beat! Here comes the right one.',
      'Bonk! Wrong note. Shake it off and learn this.',
      'Ha! The measure outfoxed you that time. Here is the trick.'
    ]
  },
  _pickSage(cat){
    const pool=(this.SAGE_QUOTES&&this.SAGE_QUOTES[cat])||[];
    if(!pool.length)return '';
    if(!this._sageQueue)this._sageQueue={};
    if(!this._sageLast)this._sageLast={};
    let q=this._sageQueue[cat];
    if(!q||!q.length){
      q=pool.map((_,i)=>i);
      for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]];}
      if(this._sageLast[cat]!=null && q.length>1 && q[0]===this._sageLast[cat]){[q[0],q[1]]=[q[1],q[0]];}
      this._sageQueue[cat]=q;
    }
    const idx=q.shift();
    this._sageLast[cat]=idx;
    return pool[idx];
  },
  togglePitchLabels(){
    const hasPitch=this.parts.some(p=>(p.notes||[]).some(n=>!n.rest&&n.pitched===true));
    if(!this._showPitchLabels && !hasPitch){
      Toast.show({ic:'🔠',title:'Assign pitches first',sub:'Add notes on the Melody tab.',farLeft:true});
      return;
    }
    this._showPitchLabels=!this._showPitchLabels;
    document.getElementById('cmp-pitch-btn')?.classList.toggle('on',this._showPitchLabels);
    this.render();
  },
  toggleCounting(){
    // 3-state cycle: off → counting → out-loud → off
    this._countState=(this._countState||0);
    this._countState=(this._countState+1)%3;
    const btn=document.getElementById('cmp-counting-btn');
    if(this._countState===1){
      this.countingOn=true;
      this.countingOutLoud=false;
      if(btn){btn.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-count"/></svg>';btn.classList.add('on');}
      Toast.show({ic:'🔢',title:'Counting On',sub:'',cat:'counting'});
    } else if(this._countState===2){
      this.countingOn=true;
      this.countingOutLoud=true;
      if(btn){btn.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-voice"/></svg>';btn.classList.add('on');}
      Toast.show({ic:'🗣️',title:'Count Out Loud On',sub:'',cat:'counting'});
    } else {
      this.countingOn=false;
      this.countingOutLoud=false;
      if(btn){btn.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-count"/></svg>';btn.classList.remove('on');}
      Toast.show({ic:'🔢',title:'Counting Off',sub:'',cat:'counting'});
    }
    this.render();
  },

  // Keep audio + playhead in sync with live edits made DURING playback, with zero disruption.
  // The lookahead scheduler only commits notes ~100ms ahead, so re-pointing it at the live notes
  // means any edit to a not-yet-played beat is heard on the next tick — smoothly, because audio
  // already queued for the next 100ms is never touched. Rebuilding the playhead schedule keeps the
  // cursor aligned with the freshly drawn layout so it never jumps.
  _syncLivePlayback(){
    if(!this.playing||!this._playRange||!this._wac)return;
    const capR=this.ts.cap;
    let rStart=this._playRange.rStart, rEnd=this._playRange.rEnd;
    if(!(this.loopOn&&Array.isArray(this._loopSel)&&this._loopSel.length)){
      rStart=0; rEnd=this.totalMeasures-1;   // whole-piece playback grows with the music
    }
    let _cum=0, firstIdx=-1, lastIdx=-1, cumBefore=0;
    for(let i=0;i<this.notes.length;i++){
      const mi=Math.floor((_cum+0.001)/capR);
      if(mi>=rStart&&mi<=rEnd){ if(firstIdx<0){firstIdx=i;cumBefore=_cum;} lastIdx=i; }
      _cum+=this.notes[i].dur8;
    }
    const playNotes=firstIdx<0?[]:this.notes.slice(firstIdx,lastIdx+1);
    if(firstIdx<0)cumBefore=rStart*capR;
    const spe=this._secPerEighth();
    const noteDur=playNotes.reduce((a,n)=>a+n.dur8,0)*spe;
    const fullRangeDur=(rEnd-rStart+1)*capR*spe;
    this._playRange.playNotes=playNotes;
    this._playRange.rStart=rStart; this._playRange.rEnd=rEnd;
    this._playRange.cumBefore=cumBefore;
    this._playRange.rangeDur=Math.max(noteDur,fullRangeDur);
    try{ this._rebuildPhSchedule(spe,capR,rStart,rEnd,cumBefore,playNotes); }catch(e){}
  },
});
