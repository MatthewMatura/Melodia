// Mojo Studios: Compose Surprise: random rhythms and melodies.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { CmpSheet } from '../../notation/sheet.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  surprise(){
    if(!this.ts)return;
    if(!this._surpriseAddingMore)this._pushUndo();
    // Multi-measure surprise: capture the highlighted measure range BEFORE stop()/reset clears it
    const _hlEarly=this._highlightedMeasures();
    const _surpriseMiList=(!this._surpriseAddingMore&&this._tab==='rhythm'&&_hlEarly.length>0)?_hlEarly:null;
    const _melSingleMiEarly=(!this._surpriseAddingMore&&this._tab==='melody'&&_hlEarly.length>0)?_hlEarly:null;
    if(_surpriseMiList!==null){
      _surpriseMiList.forEach(mi=>this._surpriseSingleMeasure(mi));
      Toast.show({ic:'🎲',title:_surpriseMiList.length===1?'Measure replaced!':'Measures replaced!',sub:`${_surpriseMiList.length} measure${_surpriseMiList.length===1?'':'s'} of new rhythm.`});
      this.render();
      // Scroll to first changed measure and park the playhead there
      requestAnimationFrame(()=>{
        const wrap=document.querySelector('.cmp-staff-wrap');
        const phBar=document.getElementById('cmp-playhead-bar');
        const ph=document.getElementById('cmp-playhead');
        const svgEl=document.getElementById('cmp-svg');
        if(wrap&&svgEl){
          const W=parseFloat(svgEl.style.width||svgEl.getAttribute('width')||600);
          const numAcc=(this._keysig?.acc||0);
          const mLeft=this._clef?(66+numAcc*8):68;
          const mW=(W-mLeft)/Math.max(1,this.totalMeasures);
          const x=mLeft+_surpriseMiList[0]*mW;
          wrap.scrollTo({left:Math.max(0,x-mLeft),behavior:'instant'});
          if(phBar)phBar.style.transform=`translateX(${x}px)`;
          if(ph)ph.setAttribute('transform',`translate(${x},0)`);
        }
      });
      return;
    }
    if(!this._surpriseAddingMore) this.stop();
    this._tg={base:0,count:0,accum:0};this._selectedIdx=null;this.selectedMeasure=null;this.selectedMeasureEnd=null;this._loopSel=[];this._partSel={};this._surpriseMeasures=[];
    this.tripletMode=false;
    document.getElementById('cmp-triplet-btn')?.classList.remove('on');

    const cap=this.ts.cap;

    // Musical pattern bank keyed by cap (dur8 per measure). Every array sums to its cap.
    // dur8 units: whole=8, half=4, dotted-half=6, quarter=2, dotted-quarter=3,
    // eighth=1, dotted-eighth=1.5, sixteenth=0.5, triplet-quarter=4/3, triplet-eighth=2/3
    const TQ=4/3, TE=2/3, TS=1/3; // triplet quarter, triplet eighth, triplet sixteenth

    // Pattern bank — all values in dur8. All patterns verified to sum to their cap.
    const RBANK=this._rhythmPatterns();
    const isTriplet=(v)=>Math.abs(v-TQ)<0.02||Math.abs(v-TE)<0.02||Math.abs(v-TS)<0.02;

    // Find closest-cap patterns when exact cap missing (e.g. custom time sigs)
    const patsForCap=(c)=>{
      if(RBANK[c])return RBANK[c];
      const keys=Object.keys(RBANK).map(Number);
      const closest=keys.reduce((a,b)=>Math.abs(b-c)<Math.abs(a-c)?b:a);
      return RBANK[closest];
    };

    const buildRhythm=(withRests)=>{
      const pats=patsForCap(cap);
      const validPats=pats.filter(p=>Math.abs(p.reduce((a,b)=>a+b,0)-cap)<0.01);
      const safePats=validPats.length?validPats:pats;
      const rp=()=>safePats[Math.floor(Math.random()*safePats.length)];
      const FORMS=[[0,0,1,0],[0,1,0,1],[0,1,0,2],[0,1,2,0],[0,0,1,2],[0,1,2,1],[0,1,2,3]];
      const form=FORMS[Math.floor(Math.random()*FORMS.length)];
      const pool=[rp(),rp(),rp(),rp()];
      for(let i=1;i<4;i++){let t=0;while(pool[i]===pool[i-1]&&t++<10)pool[i]=rp();}

      const out=[];
      for(let m=0;m<4;m++){
        const pat=pool[Math.min(form[m],3)];
        let tripRunIdx=-1;
        pat.forEach((v,si)=>{
          const trip=isTriplet(v);
          let d,dot;
          if(trip){
            d=(Math.abs(v-TS)<0.02)?16:(Math.abs(v-TE)<0.02)?8:4; dot=false;
          } else {
            const dd=this._closestDur(v); d=dd.d; dot=dd.dot;
          }
          let tPos=null;
          if(trip){
            const pv=si>0?pat[si-1]:null;
            const fl=pv&&isTriplet(pv);
            if(!fl) tripRunIdx=0; else tripRunIdx++;
            tPos=tripRunIdx%3;
          } else {
            tripRunIdx=-1;
          }
          out.push({p:'D4',d,dot,dur8:v,rest:false,
            triplet:trip,tripletPos:tPos,tied:false,current:false});
        });
        // Rest injection: ~30% chance per measure, convert one non-triplet, non-dot note to a rest
        if(Math.random()<0.30){
          const mStart=out.length-pat.length;
          const candidates=[];
          for(let ci=mStart;ci<out.length;ci++){
            if(!out[ci].triplet&&!out[ci].dot)candidates.push(ci);
          }
          if(candidates.length){
            const pick=candidates[Math.floor(Math.random()*candidates.length)];
            out[pick].rest=true;out[pick].p='REST';
          }
        }
      }

      // Hard-enforce exactly 4 measures: trim overflow or pad with rest
      const expectedDur8=cap*4;
      let actualDur8=parseFloat(out.reduce((a,n)=>a+n.dur8,0).toFixed(6));
      if(actualDur8>expectedDur8+0.01){
        // Trim: remove notes from the end until we fit
        while(out.length&&actualDur8>expectedDur8+0.01){
          const last=out[out.length-1];
          actualDur8=parseFloat((actualDur8-last.dur8).toFixed(6));
          out.pop();
        }
        // Fill remainder with a rest
        const rem=parseFloat((expectedDur8-actualDur8).toFixed(6));
        if(rem>0.01){
          const dd=this._closestDur(rem);
          out.push({p:'REST',d:dd.d,dot:dd.dot,dur8:rem,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
        }
      } else if(actualDur8<expectedDur8-0.01){
        const rem=parseFloat((expectedDur8-actualDur8).toFixed(6));
        const dd=this._closestDur(rem);
        out.push({p:'REST',d:dd.d,dot:dd.dot,dur8:rem,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
      }

      // Post-pass: mark cross-barline ties (~28% per barline, non-rest, non-triplet only)
      let cum=0;
      for(let i=0;i<out.length-1;i++){
        cum+=out[i].dur8;
        const barEdge=Math.abs(cum-Math.round(cum/cap)*cap)<0.02&&cum>0.01;
        if(barEdge&&!out[i].rest&&!out[i+1].rest&&!out[i].triplet&&!out[i+1].triplet){
          if(Math.random()<0.28)out[i+1].tied=true;
        }
      }
      return out;
    };

    // Phrase-arch melody walk: steps toward scale peak in first half, back in second.
    // Resolves post-leap; avoids runs of repeated notes.
    const makeMelodyWalk=(N)=>{
      // Choose a phrase shape from a library of real melodic contours
      const SHAPES=[
        [0,.15,.3,.5,.65,.8,.65,.5,.35,.2,.1,0],        // rise then fall (arch)
        [0,.05,.2,.4,.6,.75,.85,.75,.6,.4,.2,0],        // gentle arch
        [0,.5,.8,.9,.7,.5,.3,.15,.05,0,.1,0],           // peak early, fall
        [0,.1,.25,.5,.7,.55,.4,.6,.75,.5,.25,0],        // valley-peak
        [0,.2,.4,.6,.75,.6,.45,.3,.15,.05,0,0],         // rise, slow fall
        [0,.05,.1,.3,.5,.65,.5,.35,.2,.5,.7,.5],        // step-up motif
      ];
      const shape=SHAPES[Math.floor(Math.random()*SHAPES.length)];
      const getTarget=(ni,nt)=>{
        const t=ni/Math.max(1,nt-1);
        const si=Math.min(shape.length-1,Math.floor(t*(shape.length-1)));
        return Math.round(shape[si]*(N-1));
      };
      // Chord tones (scale degrees 1, 3, 5 = indices 0, 2, 4 in diatonic scale)
      const chordTones=new Set([0,2,4]);
      let ls=0,sr=0,prev=null;
      return (prevIn,ni,nt)=>{
        if(prevIn===null){
          ls=0;sr=0;
          // Start on tonic or nearby chord tone
          const start=Math.random()<0.6?0:Math.random()<0.5?2:4;
          return Math.min(N-1,Math.max(0,start));
        }
        prev=prevIn;
        const target=getTarget(ni,nt);
        const diff=target-prev;
        const t=ni/Math.max(1,nt-1);

        // Build weights: heavily favor stepwise, post-leap correction, arch targeting
        // Steps: -3,-2,-1, 0,+1,+2,+3
        let W=[1,3,28,sr>=3?0:3,28,3,1];
        // Bias toward target
        const push=Math.sign(diff)*Math.min(3,Math.abs(diff));
        if(push>0){W[4+push-1]=Math.max(W[4+push-1],W[4+push-1]*2.5+10);}
        else if(push<0){W[4+push+1]=Math.max(W[4+push+1],W[4+push+1]*2.5+10);}
        // Post-leap correction
        if(Math.abs(ls)>=2){
          const opp=ls>0?2:4;const same=ls>0?4:2;
          W[opp]*=3;W[same]*=0.1;W[same+1<7?same+1:same]*=0.1;
        }
        // On strong beats (downbeats, ~every 4 notes) prefer chord tones
        if(ni%4===0){
          for(let step=-3;step<=3;step++){
            const ni2=prev+step;
            if(ni2>=0&&ni2<N&&chordTones.has(ni2%7)){
              W[step+3]=Math.max(1,(W[step+3]||1)*2);
            }
          }
        }
        // Avoid going out of range
        const STEPS=[-3,-2,-1,0,1,2,3];
        const valid=STEPS.map((s,i)=>({s,w:W[i]})).filter(({s,w})=>w>0&&prev+s>=0&&prev+s<N);
        if(!valid.length)return prev;
        const tot=valid.reduce((a,{w})=>a+w,0);
        let r=Math.random()*tot,chosen=0;
        for(const {s,w} of valid){r-=w;if(r<=0){chosen=s;break;}}
        ls=chosen;sr=chosen===0?sr+1:0;
        return Math.max(0,Math.min(N-1,prev+chosen));
      };
    };

    // ── Melody tab ───────────────────────────────────────────────────────────
    if(this._tab==='melody'){
      if(!this._clef||!this._keysig){Toast.show({ic:'🎼',title:'Pick a Clef and Tonic First',sub:'',type:'e'});return;}
      // Multi-measure melody surprise: if measures are selected, re-pitch only those
      const _melSingleMi=_melSingleMiEarly; // now an array of mi values or null
      let tonicSP=CmpSheet._tonicStaffPos(this._clef,this._keyIdx(this._keysig));
      let tonicLetter=CmpSheet.KEY_TONIC[this._keyIdx(this._keysig)].l;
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
      const tonicSemi=NATURAL_SEMI[tonicLetter]+keyAccFor(tonicLetter);
      const scaleTones=[];
      if(this._scaleId==='chromatic'){
        const DIATONIC_SEMI=[0,2,4,5,7,9,11];
        for(let st=0;st<12;st++){
          const idx=DIATONIC_SEMI.indexOf(st);
          if(idx>=0){scaleTones.push({sp:tonicSP+idx,acc:null});}
          else{
            let prevIdx=0;
            for(let i=0;i<DIATONIC_SEMI.length;i++) if(DIATONIC_SEMI[i]<st) prevIdx=i;
            const letter=NOTE_LETTERS[(tonicLetterIdx+prevIdx)%7];
            scaleTones.push({sp:tonicSP+prevIdx,acc:flatsInKey.has(letter)?0:1});
          }
        }
      } else {
        const scale=this.SCALES[this._scaleId]||this.SCALES.major;
        const tones=scale.tones.slice(0,-1);
        tones.forEach(t=>{
          const lo=t[0],targetSemi=t[1];
          const letter=NOTE_LETTERS[(tonicLetterIdx+lo)%7];
          const sp=tonicSP+lo;
          const letterKeyAcc=keyAccFor(letter);
          let semiDelta=(NATURAL_SEMI[letter]+letterKeyAcc)-tonicSemi;
          while(semiDelta<0) semiDelta+=12;
          if(lo>=7) semiDelta+=12;
          const required=targetSemi-semiDelta;
          scaleTones.push({sp,acc:required===0?null:required});
        });
      }
      const N=scaleTones.length;
      const tonicIdx=0;
      const walk=makeMelodyWalk(N);

      const applyPitches=(noteArr)=>{
        const mel=noteArr.filter(n=>!n.rest&&!n.tied);
        const nt=mel.length;
        let prevIdx=null,lastTone=null,ni=0;
        noteArr.forEach(n=>{
          if(n.rest)return;
          if(n.tied){if(lastTone){n.staffPos=lastTone.sp;n.acc=lastTone.acc;n.pitched=true;}return;}
          const idx=walk(prevIdx,ni,nt);
          const tone=scaleTones[idx];
          n.staffPos=tone.sp;n.acc=tone.acc;n.pitched=true;
          prevIdx=idx;lastTone=tone;ni++;
        });
        // Resolve to tonic on final non-rest non-tied note
        for(let i=noteArr.length-1;i>=0;i--){
          if(!noteArr[i].rest&&!noteArr[i].tied){
            const t=scaleTones[tonicIdx];
            noteArr[i].staffPos=t.sp;noteArr[i].acc=t.acc;
            for(let j=i+1;j<noteArr.length&&noteArr[j].tied;j++){
              if(!noteArr[j].rest){noteArr[j].staffPos=t.sp;noteArr[j].acc=t.acc;}
            }
            break;
          }
        }
      };

      if(_melSingleMi!==null&&this.notes.length>0){
        // Process measures high→low so splice offsets stay valid
        const cap=this.ts.cap;
        const sorted=[..._melSingleMi].sort((a,b)=>b-a);
        sorted.forEach(mi=>{
          let cum=0,start=-1,end=-1;
          for(let i=0;i<this.notes.length;i++){
            const pos=parseFloat(cum.toFixed(6));
            if(Math.abs(pos-mi*cap)<0.01&&start===-1)start=i;
            if(start>=0&&Math.abs(pos-(mi+1)*cap)<0.01){end=i;break;}
            cum=parseFloat((cum+this.notes[i].dur8).toFixed(6));
          }
          if(start===-1)start=this.notes.length;
          if(end===-1)end=this.notes.length;
          const measureNotes=this.notes.slice(start,end).map(n=>({...n}));
          applyPitches(measureNotes);
          this.notes.splice(start,end-start,...measureNotes);
        });
        Toast.show({ic:'🎲',title:_melSingleMi.length===1?'Measure re-pitched!':'Measures re-pitched!',sub:`${(this.SCALES[this._scaleId]||this.SCALES.major).name}`});
        this.render();
        requestAnimationFrame(()=>{
          const wrap=document.querySelector('.cmp-staff-wrap');
          const phBar=document.getElementById('cmp-playhead-bar');
          const ph=document.getElementById('cmp-playhead');
          const svgEl=document.getElementById('cmp-svg');
          if(wrap&&svgEl){
            const W=parseFloat(svgEl.style.width||svgEl.getAttribute('width')||600);
            const numAcc=(this._keysig?.acc||0);
            const mLeft=this._clef?(66+numAcc*8):68;
            const mW=(W-mLeft)/Math.max(1,this.totalMeasures);
            const x=mLeft+_melSingleMi[0]*mW;
            wrap.scrollTo({left:Math.max(0,x-mLeft),behavior:'instant'});
            if(phBar)phBar.style.transform=`translateX(${x}px)`;
            if(ph)ph.setAttribute('transform',`translate(${x},0)`);
          }
        });
        return;
      }

      // 4 measures filled with quarter notes (used when adding fresh bars in the melody tab)
      const buildQuarters=()=>{
        const out=[];
        for(let m=0;m<4;m++){
          let rem=cap;
          while(rem>0.001){
            const q=Math.min(2,rem);
            const dd=this._closestDur(q);
            out.push({p:'D4',d:dd.d,dot:dd.dot,dur8:q,rest:false,triplet:false,tripletPos:null,tied:false,current:false});
            rem=parseFloat((rem-q).toFixed(6));
          }
        }
        return out;
      };

      if(this.notes.length>0&&!this._surpriseAddingMore){
        // Case A: pitch existing rhythm, then offer "Add 4 Bars" to extend the piece
        applyPitches(this.notes);
        if(this.notes.length)this.notes[this.notes.length-1].current=true;
        this._surpriseBlockCount=Math.max(1,Math.ceil(this.totalMeasures/4));
        this._surpriseTargetBlock=this._surpriseBlockCount-1;
        this._showAddMore(true);
        Toast.show({ic:'🎲',title:'Surprise melody!',sub:`${(this.SCALES[this._scaleId]||this.SCALES.major).name} pitches over rhythm.`});
        this.render();return;
      }
      // Case B: generate a fresh block. In the melody tab, Surprise only ever assigns PITCHES,
      // never rhythms — so a fresh block (empty staff or Add 4 Bars) is plain quarter notes.
      // Random rhythms come exclusively from the rhythm tab's Surprise.
      const melNotes=buildQuarters();
      applyPitches(melNotes);
      if(melNotes.length)melNotes[melNotes.length-1].current=true;
      if(this._surpriseBlockCount>0){
        const cap=this.ts.cap;
        const blockDur8=4*cap;
        let targetBlock2;
        if(this._surpriseAddingMore){
          targetBlock2=this._surpriseBlockCount-1;
        } else {
          const ph2=document.getElementById('cmp-playhead');
          const svgW2=parseFloat(document.getElementById('cmp-svg')?.getAttribute('width')||600);
          const mW2=svgW2/Math.max(1,this.totalMeasures);
          const phX2=ph2?parseFloat((ph2.getAttribute('transform')||'translate(68,0)').match(/translate\(([^,]+)/)?.[1]||68):68;
          const measureIdx2=Math.max(0,Math.floor((phX2-68)/mW2));
          targetBlock2=Math.min(Math.floor(measureIdx2/4),this._surpriseBlockCount-1);
        }
        this._surpriseTargetBlock=targetBlock2;
        const blockStart2=targetBlock2*blockDur8;
        const blockEnd2=(targetBlock2+1)*blockDur8;
        let before2=[],after2=[];
        if(this._surpriseAddingMore&&this._surpriseKeepSnapshot){
          before2=this._surpriseKeepSnapshot;
        } else {
          let cum2=0;
          for(const n of this.notes){
            const pos=parseFloat(cum2.toFixed(6));
            if(pos<blockStart2-0.01)before2.push(n);
            else if(pos>=blockEnd2-0.01)after2.push(n);
            cum2=parseFloat((cum2+n.dur8).toFixed(6));
          }
        }
        const allNotes2=[...before2,...melNotes,...after2];
        if(allNotes2.length)allNotes2[allNotes2.length-1].current=true;
        this.notes=allNotes2;
        this.totalMeasures=this._surpriseBlockCount*4;
      } else {
        this.notes=melNotes;this.totalMeasures=4;
        this._surpriseBlockCount=1;this._surpriseTargetBlock=0;
      }
      this._showAddMore(true);
      const tgtM2=(this._surpriseTargetBlock||0)*4;
      const sp2=document.getElementById('cmp-svg')?.parentElement;
      if(sp2){const mW3=sp2.scrollWidth/Math.max(1,this.totalMeasures);sp2.scrollLeft=Math.max(0,tgtM2*mW3-20);}
      const bn2=(this._surpriseTargetBlock||0)+1;
      const melToast=this._surpriseAddingMore
        ?{ic:'😏',title:'Four more bars!',sub:'Added to your composition.'}
        :{ic:'🎉',title:'Here\'s a surprise!',sub:`${(this.SCALES[this._scaleId]||this.SCALES.major).name} melody`};
      Toast.show(melToast);
      this.render();
      return;
    }

    // ── Rhythm tab ───────────────────────────────────────────────────────────
    // Decide the target block ONCE here (same playhead logic the rebuild uses) so the
    // pitches we read come from the EXACT block we're about to replace. Reading from a
    // stale _surpriseTargetBlock while the rebuild targeted a different block was wiping
    // a melody and re-pitching an empty block on a single D4.
    const cap2=this.ts.cap;
    let _rTargetBlock=0;
    if(this._surpriseBlockCount>0){
      if(this._surpriseAddingMore){
        _rTargetBlock=this._surpriseBlockCount-1;
      } else {
        const _ph=document.getElementById('cmp-playhead');
        const _svgW=parseFloat(document.getElementById('cmp-svg')?.getAttribute('width')||600);
        const _mW=_svgW/Math.max(1,this.totalMeasures);
        const _phX=_ph?parseFloat((_ph.getAttribute('transform')||'translate(68,0)').match(/translate\(([^,]+)/)?.[1]||68):68;
        const _mi=Math.max(0,Math.floor((_phX-68)/_mW));
        _rTargetBlock=Math.min(Math.floor(_mi/4),this._surpriseBlockCount-1);
      }
    }
    // Capture existing pitches from the region the rebuild will replace. When blockCount is
    // 0 the rebuild swaps the WHOLE piece, so read every pitched note (any length).
    const collectPitches=(whole)=>{
      const out=[]; let cum2=0;
      const bStart=_rTargetBlock*4*cap2, bEnd=(_rTargetBlock+1)*4*cap2;
      for(const n of this.notes){
        const pos=parseFloat(cum2.toFixed(6));
        const inWin=whole||(pos>=bStart-0.01&&pos<bEnd-0.01);
        if(inWin&&!n.rest&&!n.tied&&typeof n.staffPos==='number'){ out.push({staffPos:n.staffPos,acc:n.acc||null}); }
        cum2=parseFloat((cum2+n.dur8).toFixed(6));
      }
      return out;
    };
    let existingPitches=collectPitches(!(this._surpriseBlockCount>0));
    // Safety net: never wipe a melody — if the targeted block read empty but the piece DOES
    // have pitched notes, re-rhythm the whole melody instead of dropping to a single pitch.
    if(existingPitches.length===0){
      const whole=collectPitches(true);
      if(whole.length>0){ existingPitches=whole; this._surpriseBlockCount=0; _rTargetBlock=0; }
    }
    const poolFull=[[1,false,8],[2,true,6],[2,false,4],[4,true,3],[4,false,2],[8,true,1.5],[8,false,1],[16,false,0.5]];
    const pool=cap<4?poolFull.filter(p=>p[2]>=1):poolFull;
    const notes=[];

    if(existingPitches.length>0){
      // Branch A: re-rhythm existing pitches (unchanged logic — layout-validated)
      const N=existingPitches.length;
      const totalCap=cap*4;
      let success=false;
      for(let attempt=0;attempt<500&&!success;attempt++){
        const durs=[];let need=totalCap,ok=true;
        for(let i=0;i<N;i++){
          const remSlots=N-i-1;
          const minDur=pool[pool.length-1][2];
          const maxAllowed=need-remSlots*minDur;
          const minAllowed=Math.max(minDur,need-remSlots*pool[0][2]);
          const fit=pool.filter(p=>p[2]<=maxAllowed+0.001&&p[2]>=minAllowed-0.001);
          if(!fit.length){ok=false;break;}
          const pick=fit[Math.floor(Math.random()*fit.length)];
          durs.push(pick);need=parseFloat((need-pick[2]).toFixed(6));
        }
        if(!ok||Math.abs(need)>0.001)continue;
        const tmpNotes=[];let mIdx=0,mRem=cap,layoutOk=true;
        for(const pick of durs){
          if(pick[2]>mRem+0.001){layoutOk=false;break;}
          tmpNotes.push({p:'D4',d:pick[0],dot:pick[1],dur8:pick[2],rest:false,triplet:false,tripletPos:null,tied:false,current:false});
          mRem=parseFloat((mRem-pick[2]).toFixed(6));
          if(mRem<0.001){mIdx++;mRem=cap;}
        }
        if(!layoutOk)continue;
        if(mIdx!==4||mRem!==cap)continue;
        notes.push(...tmpNotes);success=true;
      }
      if(!success){
        const equalDur=totalCap/N;
        const validDurs=pool.map(p=>p[2]).sort((a,b)=>a-b);
        const chosen=validDurs.find(d=>Math.abs(d-equalDur)<0.001)||2;
        for(let i=0;i<N;i++){
          const found=pool.find(p=>p[2]===chosen)||pool.find(p=>p[2]===2);
          notes.push({p:'D4',d:found[0],dot:found[1],dur8:found[2],rest:false,triplet:false,tripletPos:null,tied:false,current:false});
        }
      }
      let pIdx=0;
      for(const n of notes){const p=existingPitches[pIdx];n.staffPos=p.staffPos;n.acc=p.acc;pIdx++;}
    } else {
      // Branch B: pattern-based musical rhythm with rests
      notes.push(...buildRhythm(true));
    }
    if(notes.length)notes[notes.length-1].current=true;
    if(this._surpriseBlockCount>0){
      const cap=this.ts.cap;
      const blockDur8=4*cap;
      const targetBlock=_rTargetBlock;
      this._surpriseTargetBlock=targetBlock;
      const blockStart=targetBlock*blockDur8;
      const blockEnd=(targetBlock+1)*blockDur8;
      // For addMore: before = all existing notes (the snapshot), after = nothing
      let before=[],after=[];
      if(this._surpriseAddingMore&&this._surpriseKeepSnapshot){
        before=this._surpriseKeepSnapshot;
      } else {
        let cum=0;
        for(const n of this.notes){
          const pos=parseFloat(cum.toFixed(6));
          if(pos<blockStart-0.01)before.push(n);
          else if(pos>=blockEnd-0.01)after.push(n);
          cum=parseFloat((cum+n.dur8).toFixed(6));
        }
      }
      const allNotes=[...before,...notes,...after];
      if(allNotes.length)allNotes[allNotes.length-1].current=true;
      this.notes=allNotes;
      this.totalMeasures=this._surpriseBlockCount*4;
    } else {
      this.notes=notes;this.totalMeasures=4;
      this._surpriseBlockCount=1;
      this._surpriseTargetBlock=0;
    }
    this._validateSurprise(this.notes,this.ts);
    this._showAddMore(true);
    // Scroll to target block
    const targetM=(this._surpriseTargetBlock||0)*4;
    const svgParent=document.getElementById('cmp-svg')?.parentElement;
    if(svgParent){
      const mW2=svgParent.scrollWidth/Math.max(1,this.totalMeasures);
      svgParent.scrollLeft=Math.max(0,targetM*mW2-20);
    }
    const blockNum=(this._surpriseTargetBlock||0)+1;
    const toastMsg=this._surpriseAddingMore
      ?{ic:'😏',title:'Four more bars!',sub:'Added to your composition.'}
      :{ic:'🎉',title:'Here\'s a surprise!',sub:existingPitches.length>0?'Rhythm layered on your melody.':'To get you started.'};
    Toast.show(toastMsg);
    this.render();
  },

  _surpriseSingleMeasure(mi){
    if(!this.ts)return;
    const cap=this.ts.cap;
    const TQ=4/3,TE=2/3,TS=1/3;
    const isTriplet=(v)=>Math.abs(v-TQ)<0.02||Math.abs(v-TE)<0.02||Math.abs(v-TS)<0.02;
    const RBANK={
      2:[[2],[1,1],[1.5,0.5],[0.5,1.5],[0.5,0.5,1],[1,0.5,0.5],[0.5,0.5,0.5,0.5],[TE,TE,TE],[TS,TS,TS,1],[1,TS,TS,TS]],
      3:[[2,1],[1,2],[3],[1,1,1],[1.5,1.5],[1.5,0.5,1],[1,0.5,1.5],[1,1,0.5,0.5],[0.5,0.5,1,1],[0.5,0.5,0.5,0.5,1],[TE,TE,TE,1],[1,TE,TE,TE],[TS,TS,TS,2],[2,TS,TS,TS]],
      4:[[2,2],[4],[1,1,2],[2,1,1],[1,1,1,1],[3,1],[1,3],[1.5,0.5,2],[2,1.5,0.5],[0.5,0.5,1,2],[2,1,0.5,0.5],[0.5,0.5,0.5,0.5,2],[1,0.5,0.5,0.5,0.5,1],[TE,TE,TE,TE,TE,TE],[TS,TS,TS,2,1],[2,TS,TS,TS,1]],
      6:[[6],[4,2],[2,4],[3,3],[2,2,2],[3,2,1],[1,2,3],[2,1,1,2],[1,1,2,2],[2,2,1,1],[1,1,1,1,1,1],[TE,TE,TE,TE,TE,TE,TE,TE,TE]],
      8:[[8],[4,4],[6,2],[2,6],[4,2,2],[2,4,2],[2,2,4],[2,2,2,2],[3,3,2],[3,1,3,1],[4,TE,TE,TE,TE,TE,TE]],
      12:[[12],[8,4],[4,8],[6,6],[4,4,4],[6,4,2],[2,4,6],[4,2,2,4],[3,3,3,3]]
    };
    const bank=RBANK[cap]||RBANK[4];
    const pat=bank[Math.floor(Math.random()*bank.length)];
    const newNotes=[];
    let tripRunIdx=-1;
    pat.forEach((v,si)=>{
      const trip=isTriplet(v);
      let d,dot;
      if(trip){d=(Math.abs(v-TS)<0.02)?16:(Math.abs(v-TE)<0.02)?8:4;dot=false;}
      else{const dd=this._closestDur(v);d=dd.d;dot=dd.dot;}
      let tPos=null;
      if(trip){
        const pv=si>0?pat[si-1]:null;
        const fl=pv&&isTriplet(pv);
        if(!fl){tripRunIdx=0;}else{tripRunIdx++;}
        tPos=tripRunIdx%3;
      }
      newNotes.push({p:'D4',d,dot,dur8:v,rest:false,triplet:trip,tripletPos:tPos,tied:false,current:false});
    });
    if(Math.random()<0.30){
      const cands=newNotes.map((n,i)=>i).filter(i=>!newNotes[i].triplet&&!newNotes[i].dot);
      if(cands.length){const pick=cands[Math.floor(Math.random()*cands.length)];newNotes[pick].rest=true;newNotes[pick].p='REST';}
    }
    let cum=0,start=-1,end=-1;
    for(let i=0;i<this.notes.length;i++){
      const pos=parseFloat(cum.toFixed(6));
      if(Math.abs(pos-mi*cap)<0.01&&start===-1)start=i;
      if(start>=0&&Math.abs(pos-(mi+1)*cap)<0.01){end=i;break;}
      cum=parseFloat((cum+this.notes[i].dur8).toFixed(6));
    }
    if(start===-1)start=this.notes.length;
    if(end===-1)end=this.notes.length;
    this.notes.splice(start,end-start,...newNotes);
    this._validateSurprise(this.notes,this.ts);
  },

  _surpriseBlockCount:0, // 0=no surprise yet, 1+=number of 4-measure blocks

  _showAddMore(show){
    const tab=this._tab;
    const wR=document.getElementById('cmp-add-more-wrap-rhythm');
    const wM=document.getElementById('cmp-add-more-wrap-melody');
    if(show){
      if(tab==='rhythm'&&wR)wR.style.display='flex';
      if(tab==='melody'&&wM)wM.style.display='flex';
    } else {
      if(wR)wR.style.display='none';
      if(wM)wM.style.display='none';
    }
  },

  // Returns notes that should be kept (all blocks except the last one)
  _surpriseKeepNotes(){
    if(this._surpriseAddingMore&&this._surpriseKeepSnapshot){
      return this._surpriseKeepSnapshot;
    }
    if(this._surpriseBlockCount<=1)return[];
    const cap=this.ts?.cap||8;
    const keepMeasures=(this._surpriseBlockCount-1)*4;
    const keepDur8=parseFloat((keepMeasures*cap).toFixed(6));
    let cum=0,kept=[];
    for(const n of this.notes){
      if(parseFloat(cum.toFixed(6))>=keepDur8)break;
      kept.push(n);
      cum=parseFloat((cum+n.dur8).toFixed(6));
    }
    // Safety: if cum doesn't exactly equal keepDur8, trim or pad with a rest
    const diff=parseFloat((keepDur8-cum).toFixed(6));
    if(diff>0.01){
      // Fill the gap with a rest so the boundary is clean
      kept.push({p:'REST',d:4,dot:false,dur8:diff,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
    }
    return kept;
  },

  addMoreSurprise(){
    if(!this.ts)return;
    this._pushUndo();
    this._surpriseAddingMore=true;
    this._surpriseKeepSnapshot=[...this.notes];
    this._surpriseBlockCount++;
    // Pre-position playhead at new block so surprise() targets it correctly
    const newBlockMeasure=(this._surpriseBlockCount-1)*4;
    const svgEl=document.getElementById('cmp-svg');
    const svgParent=svgEl?.parentElement;
    if(svgEl){
      const W=parseFloat(svgEl.getAttribute('width')||svgEl.style.width||600);
      const mW=W/Math.max(1,this._surpriseBlockCount*4);
      const x=68+newBlockMeasure*mW;
      const ph=document.getElementById('cmp-playhead');
      if(ph)ph.setAttribute('transform',`translate(${x},0)`);
      const phBar=document.getElementById('cmp-playhead-bar');
      if(phBar)phBar.style.transform=`translateX(${x}px)`;
    }
    this.surprise();
    this._surpriseAddingMore=false;
    this._surpriseKeepSnapshot=null;

    // Rebuild playRange to cover the full expanded piece so _laScheduler schedules new measures
    if(this.playing&&this._playRange){
      const spe=this._secPerEighth();
      const cap=this.ts.cap;
      this._playRange={
        playNotes:this.notes,
        rStart:0,rEnd:this.totalMeasures-1,
        cumBefore:0,
        rangeDur:this.notes.reduce((a,n)=>a+n.dur8,0)*spe
      };
      // Reset scheduler watermarks so new notes get scheduled
      this._laScheduledUntil=this._wac?this._wac.currentTime:0;
      this._laBarScheduledUntil=this._wac?this._wac.currentTime:0;
    }

    // Find first note of the new block and select it
    const cap=this.ts.cap;
    const blockDur8=(this._surpriseBlockCount-1)*4*cap;
    let cum=0,firstNoteIdx=-1;
    for(let i=0;i<this.notes.length;i++){
      if(parseFloat(cum.toFixed(6))>=blockDur8-0.01){firstNoteIdx=i;break;}
      cum=parseFloat((cum+this.notes[i].dur8).toFixed(6));
    }
    if(firstNoteIdx>=0){
      // Mark as selected/current
      this.notes.forEach(n=>n.current=false);
      this.notes[firstNoteIdx].current=true;
      this._selectedIdx=firstNoteIdx;
      this.render();
    }

    // Reposition playhead and scroll after render (SVG now has correct width)
    requestAnimationFrame(()=>{
      const svgEl2=document.getElementById('cmp-svg');
      const svgParent2=svgEl2?.parentElement;
      if(svgEl2&&svgParent2){
        const W2=parseFloat(svgEl2.getAttribute('width')||svgEl2.style.width||600);
        // mLeft matches CmpSheet: 68 base, +8 per accidental if keysig present
        const numAcc=(this._keysig?.acc||0);
        const mLeft2=this._clef?(66+numAcc*8):68;
        const mW2=(W2-mLeft2)/Math.max(1,this.totalMeasures);
        const x2=mLeft2+newBlockMeasure*mW2;
        const ph2=document.getElementById('cmp-playhead');
        if(ph2)ph2.setAttribute('transform',`translate(${x2},0)`);
        const phBar2=document.getElementById('cmp-playhead-bar');
        if(phBar2)phBar2.style.transform=`translateX(${x2}px)`;
        svgParent2.scrollLeft=Math.max(0,x2-80);
      }
    });
  },
});
