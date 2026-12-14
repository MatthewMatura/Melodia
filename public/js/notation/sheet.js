// Mojo Studios: notation engine (CmpSheet): staff geometry, clefs, keys, glyphs, SVG drawing helpers.
import { Cmp } from '../app/cmp.js';

export const CmpSheet = {
  ST:32, SB:64,
  NY:{
    'G5':14,'F5':18,'E5':22,'D5':26,'C5':30,'B4':34,'A4':38,'G4':42,
    'F4':46,'E4':50,'D4':54,'C4':58,'B3':62,'A3':66,'G3':70,
    'C#4':58,'D#4':54,'F#4':46,'G#4':42,'A#4':38,'C#5':30,'D#5':26,
  },

  // Phase 2: pitch / clef / key infrastructure
  // staffPos = signed integer offset from middle line (pos 0). Each unit = 4px (half line spacing).
  // staffPos +1 = first space above middle line, +2 = next line up, etc. Negative = below.

  LETTER_STEP:{C:0,D:1,E:2,F:3,G:4,A:5,B:6},

  // Each clef's center-line letter (the staff position 0)
  CLEF_CENTER:{
    treble:'B',  // B4 sits on middle line
    bass:'D',    // D3 sits on middle line
    alto:'C',    // C4 sits on middle line (middle C)
    tenor:'A',   // A3 sits on middle line (tenor C-clef puts middle C on 4th line)
  },

  // Tonic letter and key-signature accidental flag for each KEYS index (matches Cmp.KEYS order)
  KEY_TONIC:[
    {l:'C', acc:0},  {l:'G', acc:0},  {l:'D', acc:0},  {l:'A', acc:0},
    {l:'E', acc:0},  {l:'B', acc:0},  {l:'F', acc:1},  {l:'D', acc:-1},
    {l:'A', acc:-1}, {l:'E', acc:-1}, {l:'B', acc:-1}, {l:'F', acc:0},
  ],

  // Diatonic step pattern for major scale: each step is +1 staff position (ascending)
  // Chromatic = 12-tone with sharp/flat applied to certain steps
  SHARP_ORDER:['F','C','G','D','A','E','B'], // order sharps appear in key sig
  FLAT_ORDER: ['B','E','A','D','G','C','F'],

  // For accidental drawing in key signature: staffPos for each accidental in F-C-G-D-A-E-B (sharp) or B-E-A-D-G-C-F (flat) order.
  // Approximate traditional engraving positions; refined in Phase 3 if needed.
  KEYSIG_POS:{
    treble:{sharp:[+4,+1,+5,+2,-1,+3, 0], flat:[ 0,+3,-1,+2,-2,+1,-3]},
    bass:  {sharp:[+2,+5,+3,+6,+4,+7,+5], flat:[-2,+1,-3, 0,-4,-1,-5]},
    alto:  {sharp:[+3, 0,+4,+1,-2,+2,-1], flat:[-1,+2,-2,+1,-3, 0,-4]},
    tenor: {sharp:[+1,-2,+2,-1,-4, 0,-3], flat:[-3, 0,-4,-1,-5,-2,-6]},
  },

  // Convert a (letter, octave) pitch to staffPos for given clef.
  // staffPos = diatonic-step distance from center line.
  // Center line letter sits at center letter step in CENTER_OCTAVE (4 for treble/alto, 3 for bass/tenor).
  // But to keep things simple in Phase 2, callers pass in tonic-relative staffPos directly.
  _staffPosForLetter(letter, octave, clef){
    const c = this.CLEF_CENTER[clef];
    const centerOct = (clef==='bass'||clef==='tenor') ? 3 : 4;
    const cs = this.LETTER_STEP[c];
    const ts = this.LETTER_STEP[letter];
    return (octave - centerOct)*7 + (ts - cs);
  },

  // Given clef and key idx, return staffPos for tonic, biased so scale ascends from below middle line
  _tonicStaffPos(clef, keyIdx){
    const k = this.KEY_TONIC[keyIdx];
    const c = this.CLEF_CENTER[clef];
    const cs = this.LETTER_STEP[c];
    const ts = this.LETTER_STEP[k.l];
    let diff = ts - cs; // letter-step distance, same octave as center
    while(diff > 0)  diff -= 7;
    while(diff < -6) diff += 7;
    return diff;
  },

  // Inverse of _staffPosForLetter: given a staffPos and clef, return the letter at that position.
  // Used by smart-accidental walk to map a note's staffPos back to a letter (for key-sig lookup).
  _letterForStaffPos(sp, clef){
    const c = this.CLEF_CENTER[clef];
    const cs = this.LETTER_STEP[c];
    const idx = ((cs + sp) % 7 + 7) % 7; // positive modulo
    return ['C','D','E','F','G','A','B'][idx];
  },

  // For a given letter and key signature, return the alteration the key applies: +1 (sharp), -1 (flat), 0 (none).
  _keyAccForLetter(letter, keysig){
    if(!keysig || !keysig.acc) return 0;
    const order = keysig.type === '#' ? this.SHARP_ORDER : this.FLAT_ORDER;
    const inKey = order.slice(0, keysig.acc).indexOf(letter) >= 0;
    return inKey ? (keysig.type === '#' ? 1 : -1) : 0;
  },

  noteIcon(d,dot,rest){
    let body='';
    if(rest){
      // Rests — proper glyphs, not note-shapes
      if(d===1)      body=`<rect x="10" y="20" width="16" height="5" fill="var(--ink)"/>`;
      else if(d===2) body=`<rect x="10" y="25" width="16" height="5" fill="var(--ink)"/>`;
      else if(d===4) body=`<path d="M14 12 Q22 18 16 24 Q22 28 15 34 L13 38 Q18 32 13 30 Q10 26 17 22 Q11 18 15 14" fill="var(--ink)" stroke="var(--ink)" stroke-width="1"/>`;
      else if(d===8) body=`<path d="M11 34 L21 12" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle cx="13" cy="16" r="3" fill="var(--ink)"/><path d="M13 16 Q20 14 21 12" stroke="var(--ink)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      else           body=`<path d="M10 38 L22 10" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle cx="14" cy="14" r="3" fill="var(--ink)"/><path d="M14 14 Q21 12 22 10" stroke="var(--ink)" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="12" cy="24" r="3" fill="var(--ink)"/><path d="M12 24 Q18 22 19 20" stroke="var(--ink)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    } else {
      const open=d<=2;
      const head=open
        ?`<ellipse cx="14" cy="30" rx="5.5" ry="4" fill="none" stroke="var(--ink)" stroke-width="1.8" transform="rotate(-18 14 30)"/>`
        :`<ellipse cx="14" cy="30" rx="5.5" ry="4" fill="var(--ink)" transform="rotate(-18 14 30)"/>`;
      const stem=d>1?`<line x1="19" y1="30" x2="19" y2="10" stroke="var(--ink)" stroke-width="1.6"/>`:'';
      let flag='';
      if(d>=8)  flag=`<path d="M19 10 Q27 14 25 22" stroke="var(--ink)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      if(d>=16) flag+=`<path d="M19 22 Q27 26 25 34" stroke="var(--ink)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      body=head+stem+flag;
    }
    let dotEl='';
    if(dot){
      let dcx=24,dcy=30;
      if(rest){
        if(d===1) dcx=28,dcy=18;
        else if(d===2) dcx=28,dcy=24;
        else if(d===4) dcx=26,dcy=22;
        else if(d===8) dcx=27,dcy=22;
      }
      dotEl=`<circle cx="${dcx}" cy="${dcy}" r="1.8" fill="var(--ink)"/>`;
    }
    return `<svg viewBox="0 0 32 44" width="30" height="40">${body}${dotEl}</svg>`;
  },

  render(svgEl, state){
    const {notes,ts,totalMeasures,selectedMeasure,selectedMeasureEnd,selMeasures,surpriseMeasures,clef,keysig,harmonies,harmonyTab,pickup}=state;
    if(!ts){svgEl.innerHTML='';return;}
    const ST=this.ST,SB=this.SB,H=108;
    // mLeft expands when drawing real clef + key signature accidentals
    const numAcc=(clef&&keysig)?keysig.acc:0;
    const mLeft=(state.forceMLeft!=null)?state.forceMLeft:(clef ? (66 + numAcc*8) : 68);
    let vp=(svgEl.closest?.('.cmp-staff-wrap')||svgEl.parentElement)?.clientWidth||0;
    if(vp<300)vp=Math.max(360,(window.innerWidth||800)-60);
    // Pre-compute measures so mW can adapt to the densest one — otherwise dense
    // 16th runs in tight meters (e.g. 20 16ths in 10/8) can't fit at min spacing.
    const measures=this._getMeasures(notes,ts.cap,totalMeasures,ts,pickup||0);
    let maxNotes=0;
    for(let mi=0;mi<totalMeasures;mi++){
      const c=(measures[mi]||[]).length;
      if(c>maxNotes)maxNotes=c;
    }
    // 18px/note is the safe upper-bound (unbeamed worst case); +30 for start/end padding.
    // Beamed runs are tighter so this overshoots slightly but never crowds.
    const minDenseMW=maxNotes*18+30;
    const mW=(state.forceMW!=null)?state.forceMW:Math.max(80,(vp-mLeft)/4,minDenseMW);
    const W=mLeft+totalMeasures*mW;
    svgEl.style.width=W+'px';
    svgEl.style.flexShrink='0';
    const lc=['var(--staff)','var(--staff)','var(--staff)','var(--staff)','var(--staff)'];
    let s=`<rect width="${W}" height="${H}" fill="transparent"/>`;
    // Staff lines
    for(let i=0;i<5;i++){
      const y=ST+i*8;
      s+=`<line x1="4" y1="${y}" x2="${W-4}" y2="${y}" stroke="${lc[i]}" stroke-width="1.3" opacity=".7"/>`;
    }
    if(clef){
      // Real clef glyph (Unicode music symbols). Each clef has empirical y offset + size.
      const G={treble:{g:'𝄞',y:62,sz:38},bass:{g:'𝄢',y:54,sz:30},alto:{g:'𝄡',y:56,sz:34},tenor:{g:'𝄡',y:50,sz:34}}[clef];
      s+=`<text x="10" y="${G.y}" font-size="${G.sz}" font-family="'Apple Symbols','Bravura','Times New Roman',serif" fill="var(--ink)">${G.g}</text>`;
      // Key signature accidentals
      if(keysig&&keysig.acc>0){
        const isSharp=keysig.type==='#';
        const order=isSharp?this.SHARP_ORDER:this.FLAT_ORDER;
        const positions=this.KEYSIG_POS[clef][isSharp?'sharp':'flat'];
        const sym=isSharp?'♯':'♭';
        const startX=clef==='treble'?32:30;
        for(let ai=0;ai<keysig.acc;ai++){
          const sp=positions[ai];
          const ax=startX+ai*8;
          const ay=ST+16-sp*4+(isSharp?3:2);
          s+=`<text x="${ax}" y="${ay}" font-size="14" font-family="'Times New Roman',serif" fill="var(--ink)">${sym}</text>`;
        }
      }
      // Time sig pushed past key sig
      const tsX=mLeft-12;
      if(!state.noTs)s+=`<text x="${tsX}" y="${ST+14}" font-size="13" font-family="'Times New Roman',serif" fill="var(--ink)" text-anchor="middle">${ts.b}</text>`;
      if(!state.noTs)s+=`<text x="${tsX}" y="${ST+27}" font-size="13" font-family="'Times New Roman',serif" fill="var(--ink)" text-anchor="middle">${ts.v}</text>`;
    } else {
      // Neutral/rhythm clef — two vertical bars (hand-drawn, font-independent)
      s+=`<rect x="10" y="${ST+3}" width="3.5" height="${SB-ST-6}" fill="var(--ink)" opacity=".9"/><rect x="17" y="${ST+3}" width="3.5" height="${SB-ST-6}" fill="var(--ink)" opacity=".9"/>`;
      // Time sig
      if(!state.noTs)s+=`<text x="52" y="${ST+14}" font-size="13" font-family="'Times New Roman',serif" fill="var(--ink)" text-anchor="middle">${ts.b}</text>`;
      if(!state.noTs)s+=`<text x="52" y="${ST+27}" font-size="13" font-family="'Times New Roman',serif" fill="var(--ink)" text-anchor="middle">${ts.v}</text>`;
    }
    // Measures already computed above for mW sizing
    const isCompound=(ts.v===8&&ts.b%3===0&&ts.b>3);
    const beatSize=isCompound?3:Math.max(1,ts.cap/ts.b);
    // Range-highlight bounds (handles single-measure and range selection)
    const selSet=Array.isArray(selMeasures)?selMeasures:(selectedMeasure==null?[]:(()=>{const e=selectedMeasureEnd==null?selectedMeasure:selectedMeasureEnd;const lo=Math.min(selectedMeasure,e),hi=Math.max(selectedMeasure,e);const a=[];for(let m=lo;m<=hi;m++)a.push(m);return a;})());
    const noteXMap={}; // global note index → final rendered x — used by _drawTriplets for accurate bracket endpoints
    const noteXY={}; // measureIndex → [x per within-measure note index] — true rendered x for the playhead
    for(let mi=0;mi<totalMeasures;mi++){
      const mx=mLeft+mi*mW;
      // Selection highlight is applied as a separate overlay layer (Cmp._refreshSelectionHighlight)
      // so selecting measures never forces a full note re-render (which flashed on large staves).
      if(surpriseMeasures&&surpriseMeasures.includes(mi)){
        s+=`<rect x="${mx}" y="${ST-14}" width="${mW}" height="${SB-ST+18}" fill="color-mix(in oklch,var(--cur) 14%,transparent)" rx="3"/>`;
      }
      // Measure number (tappable, left-aligned at measure start) — lifted above high leading notes
      let _numY=ST-20;
      { const _mn=measures[mi]||[]; let _hi=-999; for(let _q=0;_q<Math.min(2,_mn.length);_q++){ const _n=_mn[_q]; if(_n&&!_n.rest&&typeof _n.staffPos==='number')_hi=Math.max(_hi,_n.staffPos); } if(_hi>-999){ const _top=(ST+16-_hi*4)-9; if(_top<_numY)_numY=Math.max(2,_top-2); } }
      s+=`<g data-measure-idx="${mi}" style="cursor:pointer"><rect x="${mx}" y="0" width="${mW}" height="${ST-4}" fill="transparent" pointer-events="all"/><text x="${mx+5}" y="${_numY}" font-size="16" fill="${harmonyTab?'var(--p7)':'var(--ink)'}" text-anchor="start" font-family="'Arial Black',Arial,sans-serif" font-weight="900">${(pickup>0)?(mi===0?'':mi+(state.mNumBase||0)):(mi+1+(state.mNumBase||0))}</text></g>`;
      // Jazz lead-sheet chord label in its own lane above the staff (clear of the
      // measure number below and centered triplet brackets). The pill has an integrated
      // × at its right end: tap the label to replace the chord, tap the × to delete it.
      if(harmonies&&harmonies.length){
        const hc=harmonies.find(h=>h.measure===mi);
        if(hc){
          const lx=mx+18; // leave room for left-aligned measure number underneath isn't needed; offset from barline
          const textW=hc.label.length*8+10;
          const pillW=Math.min(textW+18,mW-10); // +18 for the × zone
          const py=ST-32, ph=15;
          // Label area (tap = replace)
          s+=`<g data-chord-idx="${mi}" style="cursor:pointer"><rect x="${lx}" y="${py}" width="${pillW-15}" height="${ph}" rx="4" fill="color-mix(in oklch,var(--p7) 20%,transparent)" stroke="color-mix(in oklch,var(--p7) 55%,transparent)" stroke-width="1.2"/><text x="${lx+(pillW-15)/2}" y="${py+11}" font-size="11" fill="var(--p7)" text-anchor="middle" font-family="'Arial Black',Arial,sans-serif" font-weight="900" letter-spacing="-0.3">${hc.label}</text></g>`;
          // Integrated × delete zone on the right end (tap = delete)
          const xz=lx+pillW-15;
          s+=`<g data-chord-del="${mi}" style="cursor:pointer"><rect x="${xz}" y="${py}" width="15" height="${ph}" rx="4" fill="color-mix(in oklch,var(--err) 28%,transparent)" stroke="color-mix(in oklch,var(--p7) 55%,transparent)" stroke-width="1.2"/><text x="${xz+7.5}" y="${py+11}" font-size="11" fill="#ffb3a0" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900">×</text></g>`;
        }
      }
      s+=`<line x1="${mx}" y1="${ST}" x2="${mx}" y2="${SB}" stroke="var(--staff)" stroke-width="1"/>`;
      const mNotes=measures[mi]||[];
      const filled=mNotes.reduce((a,n)=>a+n.dur8,0);
      const remaining=ts.cap-filled;
      // Phase 3: smart accidentals — walk notes in measure order, assign n._drawAcc
      // (the symbol to draw, or null). Considers key signature defaults + within-measure persistence.
      // Each non-rest note's pitch = (n.acc !== null) ? n.acc : currentAccState[staffPos].
      // Symbol drawn only when this differs from current state.
      // Reset: at measure boundary (each measure has fresh accState).
      // Only relevant when clef is set (pitch mode); rhythm mode notes default to staffPos=0 with no accidentals.
      if(clef){
        const accState={}; // staffPos → current alteration (-1/0/+1)
        for(let i=0;i<mNotes.length;i++){
          const n=mNotes[i];
          if(n.rest){n._drawAcc=null;continue;}
          const sp=n.staffPos||0;
          const letter=this._letterForStaffPos(sp,clef);
          const keyAcc=this._keyAccForLetter(letter,keysig);
          if(accState[sp]===undefined) accState[sp]=keyAcc;
          const explicit=(typeof n.acc==='number');
          const effectiveAcc=explicit?n.acc:keyAcc; // note sounds at its key-default unless explicit
          // Draw accidental when:
          // 1. The effective acc differs from current measure state (standard rule)
          // 2. Courtesy: measure state was altered, and this note returns to key default — still draw it
          const stateChanged=effectiveAcc!==accState[sp];
          const courtesy=!stateChanged&&!explicit&&accState[sp]!==keyAcc; // state was altered, now back to key
          if(stateChanged||courtesy){
            n._drawAcc=effectiveAcc;
          } else if(explicit&&effectiveAcc===accState[sp]){
            // Explicit acc matching current state — only redraw if state differs from key (remind reader)
            n._drawAcc=(accState[sp]!==keyAcc)?effectiveAcc:null;
          } else {
            n._drawAcc=null;
          }
          accState[sp]=effectiveAcc;
        }
      } else {
        for(let i=0;i<mNotes.length;i++) mNotes[i]._drawAcc=null;
      }
      // Beam groups: runs of ≥2 consecutive 8ths/16ths within one beat (no rests/dots; triplets always beam as a complete group)
      const ng=new Array(mNotes.length).fill(-1);const groups=[];let cur=[];
      const flush=()=>{if(cur.length>=2){groups.push(cur);cur.forEach(i=>ng[i]=groups.length-1);}cur=[];};
      let i=0;
      while(i<mNotes.length){
        const n=mNotes[i];
        // Triplet group: collect all 3 notes (or however many remain) as one beam group
        if(n.triplet&&n.tripletPos===0){
          flush();
          const tripGrp=[i];
          let j=i+1;
          while(j<mNotes.length&&mNotes[j].triplet&&mNotes[j].tripletPos!==0){tripGrp.push(j);j++;}
          // Only beam if all are non-rest 8th/16th triplets
          const allBeamable=tripGrp.every(k=>!mNotes[k].rest&&(mNotes[k].d===8||mNotes[k].d===16||mNotes[k].dur8<=2/3+0.01));
          if(allBeamable&&tripGrp.length>=2){groups.push(tripGrp);tripGrp.forEach(k=>ng[k]=groups.length-1);}
          i=j;continue;
        } else if(n.triplet){
          // mid-triplet note not starting at pos 0 — orphaned, skip beaming
          flush();i++;continue;
        }
        const beamable=!n.rest&&(n.d===8||n.d===16);
        if(!beamable){flush();i++;continue;}
        if(cur.length===0){cur=[i];i++;continue;}
        const beamGrpSize=beatSize;
        const fb=Math.floor(mNotes[cur[0]].startBeat8/beamGrpSize);
        const tb=Math.floor(n.startBeat8/beamGrpSize);
        if(fb===tb){cur.push(i);}else{flush();cur=[i];}
        i++;
      }
      flush();
      // Phase 3: stem direction + beam Y pre-pass (only flips in pitch mode; rhythm mode keeps all stems-down).
      // Beamed group: avg staffPos < 0 → stems UP (and beam above noteheads); else DOWN (beam below).
      // Unbeamed note: own staffPos < 0 → stem UP; else DOWN.
      // Stash n._stemUp on every note. For beamed notes, also stash n._beamY so _drawNote can extend stems to the beam.
      const groupStemUp=[]; // gIdx → boolean
      const groupBeamY=[];  // gIdx → Y position
      if(clef){
        groups.forEach((g,gIdx)=>{
          let sumSp=0;
          g.forEach(i=>{sumSp+=(mNotes[i].staffPos||0);});
          const avgSp=sumSp/g.length;
          const stemUp=avgSp<0;
          groupStemUp[gIdx]=stemUp;
          // Beam Y: stems-down → max notehead Y + 24 (beam below all). Stems-up → min notehead Y - 24 (beam above all).
          if(stemUp){
            let minNy=Infinity;
            g.forEach(i=>{const ny=ST+16-(mNotes[i].staffPos||0)*4;if(ny<minNy)minNy=ny;});
            groupBeamY[gIdx]=minNy-24;
          } else {
            let maxNy=-Infinity;
            g.forEach(i=>{const ny=ST+16-(mNotes[i].staffPos||0)*4;if(ny>maxNy)maxNy=ny;});
            groupBeamY[gIdx]=maxNy+24;
          }
          g.forEach(i=>{mNotes[i]._stemUp=stemUp;mNotes[i]._beamY=groupBeamY[gIdx];});
        });
        // Unbeamed: per-note
        for(let i=0;i<mNotes.length;i++){
          if(ng[i]<0 && !mNotes[i].rest){
            mNotes[i]._stemUp=(mNotes[i].staffPos||0)<0;
            mNotes[i]._beamY=undefined;
          }
        }
      } else {
        // Rhythm mode: all stems down, no beam Y override
        for(let i=0;i<mNotes.length;i++){mNotes[i]._stemUp=false;mNotes[i]._beamY=undefined;}
        groups.forEach((g,gIdx)=>{groupStemUp[gIdx]=false;groupBeamY[gIdx]=71;});
      }
      // Beam-aware spacing: tighter floor (+11) for consecutive notes within a group, else +18
      let prevNx=mx;const pos=[];
      let globalBase=0;for(let j=0;j<mi;j++)globalBase+=(measures[j]||[]).length;
      // Phase 1: compute natural positions left-to-right
      mNotes.forEach((n,i)=>{
        const baseNx=mx+(n.startBeat8/ts.cap)*mW+10;
        const beamed=i>0&&ng[i]>=0&&ng[i]===ng[i-1];
        const prevDot=i>0&&mNotes[i-1].dot;
        const dotPad=prevDot?5:0;
        const floor=beamed?prevNx+11+dotPad:prevNx+18+dotPad;
        let nx=i===0?Math.max(mx+15,baseNx):Math.max(floor,baseNx);
        if(i===mNotes.length-1){
          const isLastM=mi===totalMeasures-1;
          const barX=isLastM?(mx+mW-4):(mx+mW); // thin final barline vs interior barline
          const beamedL=ng[i]>=0;
          let glyphR;
          if(n.rest) glyphR=8;
          else if(!beamedL&&n.d>=8) glyphR=9; // unbeamed flagged notes (8th/16th flag extends ~+8.6)
          else if(n.dot) glyphR=10;
          else glyphR=7;
          const repeatPad=(typeof Cmp!=='undefined'&&Cmp.repeatOn&&isLastM)?14:0;
          nx=Math.min(nx,barX-glyphR-8-repeatPad);
        }
        prevNx=nx;pos[i]=nx;
      });
      // Phase 2: backward-pass collision resolution. If last-note clamp pushed it
      // behind prev, cascade leftward shifts to maintain min spacing.
      for(let i=pos.length-1;i>0;i--){
        const beamedB=ng[i]>=0&&ng[i]===ng[i-1];
        const dotPadB=mNotes[i-1].dot?5:0;
        const minSp=(beamedB?11:18)+dotPadB;
        if(pos[i]-pos[i-1]<minSp){pos[i-1]=pos[i]-minSp;}
      }
      if(pos.length>0&&pos[0]<mx+15)pos[0]=mx+15;
      // Phase 3: render notes using final positions
      const loneFullRest=(mNotes.length===1&&mNotes[0].rest&&mNotes[0].dur8>=ts.cap);
      mNotes.forEach((n,i)=>{
        let nx=pos[i];
        if(loneFullRest)nx=mx+mW/2; // a whole-measure rest sits centered, per standard notation
        const gi=globalBase+i;
        noteXMap[gi]=nx; // record final x for accurate triplet bracket drawing
        (noteXY[mi]||(noteXY[mi]=[]))[i]=nx; // true rendered x for the playhead
        const inner=loneFullRest?this._drawRest(n.dur8,ts.cap,nx,ST,SB,false,n.current):this._drawNote(n,nx,ST,SB,ng[i]>=0);
        let lbl='';
        if(Cmp._showPitchLabels&&!n.rest&&n.pitched===true){
          const sp=n.staffPos||0, ny=ST+16-sp*4;
          const letter=this._letterForStaffPos(sp,clef);
          if(letter){
            const acc=(typeof n.acc==='number')?n.acc:this._keyAccForLetter(letter,keysig);
            const name=letter+(acc===2?'𝄪':acc===-2?'𝄫':acc===1?'♯':acc===-1?'♭':'');
            lbl=`<text x="${nx+11}" y="${ny+4}" font-size="12" font-weight="700" fill="var(--ok)" font-family="Arial,sans-serif" text-anchor="start">${name}</text>`;
          }
        }
        s+=`<g data-note-idx="${gi}" style="cursor:pointer"><rect x="${nx-15}" y="${ST-6}" width="30" height="${SB-ST+18}" fill="transparent" pointer-events="all"/>${inner}${lbl}</g>`;
      });
      // Beams: per-group beamY (stems-down → below noteheads; stems-up → above). Stem side flips with direction.
      // Secondary (for 16ths): for stems-down → ABOVE primary (closer to noteheads); for stems-up → BELOW primary.
      groups.forEach((g,gIdx)=>{
        const stemUp=!!groupStemUp[gIdx];
        const beamY=(typeof groupBeamY[gIdx]==='number')?groupBeamY[gIdx]:71;
        const stemSide=stemUp?+5.4:-5.4;
        const secondaryOffset=stemUp?+5:-5; // direction toward noteheads
        const bc=g.some(i=>mNotes[i].current)?'var(--cur)':'color-mix(in oklch,var(--ink) 75%,transparent)';
        const x1=pos[g[0]]+stemSide,xN=pos[g[g.length-1]]+stemSide;
        s+=`<rect x="${x1}" y="${beamY}" width="${xN-x1}" height="3" fill="${bc}"/>`;
        const is16=g.map(i=>mNotes[i].d===16);const inRun=new Set();
        let rs=-1;
        for(let k=0;k<=g.length;k++){
          if(k<g.length&&is16[k]){if(rs<0)rs=k;}
          else{if(rs>=0){if(k-rs>=2){const xa=pos[g[rs]]+stemSide,xb=pos[g[k-1]]+stemSide;s+=`<rect x="${xa}" y="${beamY+secondaryOffset}" width="${xb-xa}" height="3" fill="${bc}"/>`;for(let q=rs;q<k;q++)inRun.add(q);}rs=-1;}}
        }
        for(let k=0;k<g.length;k++){
          if(is16[k]&&!inRun.has(k)){
            const cx=pos[g[k]]+stemSide,stubW=6;
            let nearest=-1,bestDist=Infinity;
            for(let q=0;q<g.length;q++){if(q!==k&&is16[q]){const dist=Math.abs(q-k);if(dist<bestDist){bestDist=dist;nearest=q;}}}
            const dir=nearest>=0?(nearest>k?1:-1):(k===g.length-1?-1:1);
            s+=`<rect x="${dir>0?cx:cx-stubW}" y="${beamY+secondaryOffset}" width="${stubW}" height="3" fill="${bc}"/>`;
          }
        }
      });
      // Fill remaining with rest
      if(remaining>0.01){
        const rx=mx+(filled/ts.cap)*mW+(remaining/ts.cap)*mW*0.5;
        s+=this._drawRest(remaining,ts.cap,rx,ST,SB);
      }
    }
    // Ties
    s+=this._drawTies(notes,measures,mLeft,mW,ts);
    // Persist true note x-positions (active-part mirror only) so the playhead lands exactly on notes
    if(svgEl&&svgEl.id==='cmp-svg'){ CmpSheet._lastNoteXY=noteXY; }
    // Triplet brackets
    s+=this._drawTriplets(notes,measures,mLeft,mW,ts,ST,noteXMap);
    // Rhythmic counting (Playtime tab, countingOn)
    if(Cmp.countingOn){
      s+=this._drawCounting(notes,measures,mLeft,mW,ts,SB,W,noteXMap);
    }
    // Final double barline (standard: thin + gap + thick)
    const ex=mLeft+totalMeasures*mW;
    if(Cmp.repeatOn){
      // Repeat sign: two dots before the thin barline
      const dotX=ex-12;
      const midUp=ST+(SB-ST)/3, midLo=ST+(SB-ST)*2/3;
      s+=`<circle cx="${dotX}" cy="${midUp}" r="3" fill="var(--ink)"/>`;
      s+=`<circle cx="${dotX}" cy="${midLo}" r="3" fill="var(--ink)"/>`;
    }
    s+=`<line x1="${ex-4}" y1="${ST}" x2="${ex-4}" y2="${SB}" stroke="var(--staff)" stroke-opacity=".85" stroke-width="1.5"/>`;
    s+=`<line x1="${ex}" y1="${ST}" x2="${ex}" y2="${SB}" stroke="var(--staff)" stroke-opacity=".85" stroke-width="4.5"/>`;
    // Playhead (hidden until play)
    s+=`<g id="cmp-playhead" transform="translate(68,0)"><polygon points="-6,22 6,22 0,32" fill="var(--cur)" opacity="0.95"/><line x1="0" y1="32" x2="0" y2="70" stroke="var(--cur)" stroke-width="2" opacity="0.95"/></g>`;
    svgEl.setAttribute('viewBox',`0 0 ${W} ${H}`);
    svgEl.setAttribute('height',H);
    svgEl.style.overflow='visible';
    svgEl.innerHTML=s;
    // Entry-follow: smooth-scroll the current note into view if past right edge
    // Only for visible per-part SVGs — skip the hidden legacy mirror to avoid double-scroll
    const cur=svgEl.querySelector('ellipse[rx="15"][ry="10"]');
    if(cur && svgEl.id!=='cmp-svg'){
      const curNx=parseFloat(cur.getAttribute('cx'));
      // Scroll the .cmp-staff-wrap container (per-part blocks aren't scrollable)
      const par=svgEl.closest('.cmp-staff-wrap')||svgEl.parentElement;
      if(par && curNx>par.scrollLeft+par.clientWidth-40){
        par.scrollTo({left:Math.max(0,curNx-mLeft-20),behavior:'instant'});
      }
      const ph=svgEl.querySelector('#cmp-playhead');
      if(ph) ph.setAttribute('transform',`translate(${curNx},0)`);
    } else if(cur){
      const curNx=parseFloat(cur.getAttribute('cx'));
      const ph=svgEl.querySelector('#cmp-playhead');
      if(ph) ph.setAttribute('transform',`translate(${curNx},0)`);
    }
  },

  _getMeasures(notes,cap,total,tsArg,pickup){
    const ms=Array.from({length:total},()=>[]);
    const shift=(pickup&&pickup>0)?(cap-pickup):0; // pickup/anacrusis: first barline falls after `pickup` beats
    let cum=0;
    notes.forEach(n=>{
      const e=cum+shift;
      // Snap near-bar cum to exact bar boundary (kills triplet rounding drift)
      const near=Math.round(e/cap)*cap;
      const cumS=Math.abs(e-near)<0.01?near:e;
      const mi=Math.min(Math.floor(cumS/cap),total-1);
      const sb=cumS-mi*cap;
      ms[mi].push({...n,startBeat8:sb});
      cum+=n.dur8;
    });
    // Fill gaps within each measure with rests so empty time is always notated.
    // RULE: rests respect beat boundaries — a rest may not cross a beat line unless it
    // starts exactly on a beat and spans whole beats. A mid-beat gap therefore fills to
    // the next beat line first (e.g. a dotted-eighth to finish beat 2), then any
    // remaining whole beats merge into larger rests (half rest for two beats, etc.).
    const ts=tsArg||this.ts||null;
    const beatDur8=(()=>{
      if(ts){
        const comp=(ts.v===8&&ts.b%3===0&&ts.b>3);
        if(comp)return 3;                       // compound: dotted-quarter beat = 3 eighths
        return ts.v===2?4:ts.v===8?1:2;         // eighths per notated beat
      }
      return 2;                                  // default = quarter beat (2 eighths)
    })();
    // Map a clean duration (in eighths) to a rest glyph {d,dot}.
    const valFor=(dur8)=>{
      const t=[[cap,1,false],[6,2,true],[4,2,false],[3,4,true],[2,4,false],
               [1.5,8,true],[1,8,false],[0.75,16,true],[0.5,16,false]];
      for(const [v,d,dot] of t){ if(Math.abs(dur8-v)<0.01)return{d,dot}; }
      return {d:16,dot:false};
    };
    // Break a single segment (already beat-aligned at its start) into renderable values,
    // largest-first, never producing a value that would imply crossing a beat from mid-beat.
    const segToValues=(len)=>{
      const out=[];let r=parseFloat(len.toFixed(6)),guard=0;
      const order=[cap,6,4,3,2,1.5,1,0.75,0.5].filter(v=>v<=beatDur8*4+0.01);
      while(r>0.01&&guard++<32){
        let took=null;
        for(const v of order){ if(v<=r+0.01){took=v;break;} }
        if(took==null)took=0.5;
        out.push(took);
        r=parseFloat((r-took).toFixed(6));
      }
      return out;
    };
    // Decompose a gap [start, start+len) (eighths) into beat-aligned rest segments.
    const decompose=(start,len)=>{
      const segs=[];let pos=parseFloat(start.toFixed(6)),rem=parseFloat(len.toFixed(6)),guard=0;
      while(rem>0.01&&guard++<128){
        const intoBeat=parseFloat((pos-Math.floor(pos/beatDur8)*beatDur8).toFixed(6));
        let chunk;
        if(intoBeat>0.01){
          chunk=Math.min(beatDur8-intoBeat,rem);            // finish current beat
        } else {
          const wholeBeats=Math.floor((rem+0.001)/beatDur8);
          let take=1;
          if(wholeBeats>=4&&Math.abs(beatDur8*4-cap)<0.01)take=4; // whole measure
          else if(wholeBeats>=2)take=2;                            // half (two beats)
          else take=wholeBeats>=1?1:0;
          chunk=take>0?take*beatDur8:rem;                          // else partial sub-beat tail
          if(chunk>rem)chunk=rem;
        }
        chunk=parseFloat(chunk.toFixed(6));
        segToValues(chunk).forEach(v=>{segs.push({len:v,sb:pos});pos=parseFloat((pos+v).toFixed(6));});
        rem=parseFloat((rem-chunk).toFixed(6));
      }
      return segs;
    };
    const mkRest=(dur8,sb)=>{const v=valFor(dur8);return{p:'REST',d:v.d,dot:v.dot,dur8,rest:true,triplet:false,tripletPos:null,tied:false,current:false,startBeat8:sb};};
    for(let mi=0;mi<total;mi++){
      const arr=ms[mi];
      const filled=[];let pos=(mi===0?shift:0); // pickup bar: don't fill the absent lead-in beats with a rest
      arr.forEach(n=>{
        if(n.startBeat8>pos+0.01){
          decompose(pos,n.startBeat8-pos).forEach(seg=>filled.push(mkRest(seg.len,seg.sb)));
          pos=n.startBeat8;
        }
        filled.push(n);
        pos=parseFloat((Math.max(pos,n.startBeat8)+n.dur8).toFixed(6));
      });
      if(pos<cap-0.01){
        decompose(pos,cap-pos).forEach(seg=>filled.push(mkRest(seg.len,seg.sb)));
      }
      ms[mi]=filled;
    }
    return ms;
  },

  _drawNote(n,nx,ST,SB,beamed){
    if(n.rest)return this._drawRest(n.dur8,999,nx,ST,SB,n.dot,n.current);
    const sp=n.staffPos||0;
    const ny=ST+16-sp*4; // each staffPos unit = 4px (half-line)
    const isCur=n.current;
    // Chroma: the note being played lights up in its pitch-class colour (--p0 = C ... --p11 = B).
    const _pcL={C:0,D:2,E:4,F:5,G:7,A:9,B:11}[String(n.p||'')[0]];
    const curCol=_pcL==null?'var(--cur)':`var(--p${(_pcL+(/#/.test(n.p)?1:/^.b/.test(n.p)?-1:0)+12)%12})`;
    // Range flags (instrument range): out of range = red, hard = light red
    const fill=isCur?curCol:n._rng==='out'?'var(--err)':n._rng==='hard'?'color-mix(in oklch,var(--err) 50%,var(--ink) 25%)':'color-mix(in oklch,var(--ink) 75%,transparent)';
    const open=n.d<=2;
    const stemUp=!!n._stemUp;
    let s='';
    if(isCur) s+=`<ellipse class="ms-cur-glow" cx="${nx}" cy="${ny}" rx="15" ry="10" fill="color-mix(in oklch,${curCol} 22%,transparent)"/>`;
    // Ledger lines — drawn at every other staffPos when notehead is outside the staff (|sp| > 4).
    if(sp>4){
      for(let lp=6;lp<=sp;lp+=2){
        const ly=ST+16-lp*4;
        s+=`<line x1="${nx-9}" y1="${ly}" x2="${nx+9}" y2="${ly}" stroke="${fill}" stroke-width="1.2" opacity=".8"/>`;
      }
    } else if(sp<-4){
      for(let lp=-6;lp>=sp;lp-=2){
        const ly=ST+16-lp*4;
        s+=`<line x1="${nx-9}" y1="${ly}" x2="${nx+9}" y2="${ly}" stroke="${fill}" stroke-width="1.2" opacity=".8"/>`;
      }
    }
    // Notehead
    if(open) s+=`<ellipse cx="${nx}" cy="${ny}" rx="6" ry="4" fill="none" stroke="${fill}" stroke-width="1.7" transform="rotate(-15 ${nx} ${ny})"/>`;
    else s+=`<ellipse cx="${nx}" cy="${ny}" rx="6" ry="4" fill="${fill}" transform="rotate(-15 ${nx} ${ny})"/>`;
    // Stem — Phase 3: direction from n._stemUp; beamed notes extend to n._beamY.
    if(n.d!==1){
      // Stem side: down → left of notehead (sx=nx-5.4); up → right of notehead (sx=nx+5.4).
      const sx=stemUp?(nx+5.4):(nx-5.4);
      // Endpoint: if beamed and beamY known, extend to beamY. Else fixed length 24px in stem direction.
      const sy2=(beamed&&typeof n._beamY==='number')?n._beamY:(stemUp?(ny-24):(ny+24));
      s+=`<line x1="${sx}" y1="${ny}" x2="${sx}" y2="${sy2}" stroke="${fill}" stroke-width="1.4"/>`;
      // Flag (only when not beamed). Curve direction follows stem direction.
      if(n.d>=8&&!beamed){
        if(stemUp){
          // Stem-up flag: curve going down-right from top of stem
          s+=`<path d="M${sx} ${sy2} C${sx+12} ${sy2+6} ${sx+14} ${sy2+13} ${sx+6} ${sy2+18}" stroke="${fill}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
        } else {
          s+=`<path d="M${sx} ${sy2} C${sx+12} ${sy2-6} ${sx+14} ${sy2-13} ${sx+6} ${sy2-18}" stroke="${fill}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
        }
      }
      if(n.d>=16&&!beamed){
        if(stemUp){
          s+=`<path d="M${sx} ${sy2+6} C${sx+12} ${sy2+12} ${sx+14} ${sy2+19} ${sx+6} ${sy2+24}" stroke="${fill}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
        } else {
          s+=`<path d="M${sx} ${sy2-6} C${sx+12} ${sy2-12} ${sx+14} ${sy2-19} ${sx+6} ${sy2-24}" stroke="${fill}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
        }
      }
    }
    if(n.dot) s+=`<circle cx="${nx+8}" cy="${ny-2}" r="2" fill="${fill}"/>`;
    // Phase 3: smart accidental — only draw symbol if pre-pass marked it (n._drawAcc).
    // For backward compat with rhythm-flow notes (no _drawAcc set), fall back to legacy n.acc / n.p sharp parsing.
    let drawAcc=null;
    if(typeof n._drawAcc==='number') drawAcc=n._drawAcc;
    else if(n._drawAcc===null) drawAcc=null; // explicitly suppressed by pre-pass
    else if(typeof n.acc==='number') drawAcc=n.acc; // legacy path (no pre-pass run)
    else if(n.p&&n.p.includes('#')) drawAcc=1;
    if(drawAcc!==null && drawAcc!==undefined){
      const sym=drawAcc===2?'𝄪':drawAcc===-2?'𝄫':drawAcc===1?'♯':drawAcc===-1?'♭':'♮';
      s+=`<text x="${nx-8}" y="${ny+4}" font-size="11" fill="${fill}" font-family="'Times New Roman',serif" text-anchor="end">${sym}</text>`;
    }
    return s;
  },

  _drawRest(dur8,cap,cx,ST,SB,dot,isCur){
    const mid=ST+(SB-ST)/2, col=isCur?'var(--cur)':'color-mix(in oklch,var(--ink) 85%,transparent)';
    let body='',dx=0,dy=0;
    if(dur8>=cap){body=`<rect x="${cx-8}" y="${ST+8}" width="16" height="5" fill="${col}"/>`;dx=cx+11;dy=ST+6;}
    else if(dur8>=4){body=`<rect x="${cx-8}" y="${mid}" width="16" height="5" fill="${col}"/>`;dx=cx+11;dy=mid-3;}
    else if(dur8>=2){body=`<path d="M${cx-2} ${mid-8} Q${cx+5} ${mid-2} ${cx-1} ${mid+2} Q${cx+5} ${mid+6} ${cx-3} ${mid+10}" fill="${col}" stroke="${col}" stroke-width="1"/>`;dx=cx+9;dy=mid;}
    else if(dur8>=1){body=`<path d="M${cx-5} ${mid+8} L${cx+4} ${mid-8}" stroke="${col}" stroke-width="1.8" stroke-linecap="round" fill="none"/><circle cx="${cx-3}" cy="${mid-4}" r="2.2" fill="${col}"/><path d="M${cx-3} ${mid-4} Q${cx+2} ${mid-6} ${cx+4} ${mid-8}" stroke="${col}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;dx=cx+8;dy=mid-4;}
    else{body=`<path d="M${cx-5} ${mid+11} L${cx+5} ${mid-10}" stroke="${col}" stroke-width="1.8" stroke-linecap="round" fill="none"/><circle cx="${cx-2}" cy="${mid-6}" r="2.1" fill="${col}"/><path d="M${cx-2} ${mid-6} Q${cx+3} ${mid-8} ${cx+5} ${mid-10}" stroke="${col}" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="${cx-4}" cy="${mid+1}" r="2.1" fill="${col}"/><path d="M${cx-4} ${mid+1} Q${cx+1} ${mid-1} ${cx+3} ${mid-3}" stroke="${col}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;dx=cx+9;dy=mid-6;}
    if(dot) body+=`<circle cx="${dx}" cy="${dy}" r="1.7" fill="${col}"/>`;
    return (isCur?`<ellipse cx="${cx}" cy="${mid}" rx="15" ry="10" fill="color-mix(in oklch,var(--cur) 14%,transparent)"/>`:'')+body;
  },

  _drawTies(notes,measures,mLeft,mW,ts){
    let s='';
    for(let i=1;i<notes.length;i++){
      if(!notes[i].tied)continue;
      const p1=this._noteX(i-1,notes,mLeft,mW,ts);
      const p2=this._noteX(i,notes,mLeft,mW,ts);
      if(p1===null||p2===null)continue;
      const ny=(this.NY[notes[i-1].p]||50)+8;
      const mx=(p1+p2)/2;
      s+=`<path d="M${p1} ${ny} Q${mx} ${ny+10} ${p2} ${ny}" stroke="color-mix(in oklch,var(--ink) 45%,transparent)" stroke-width="1.5" fill="none"/>`;
    }
    return s;
  },

  _drawTriplets(notes,measures,mLeft,mW,ts,ST,noteXMap){
    let s='';
    for(let i=0;i<notes.length;i++){
      if(notes[i].triplet&&notes[i].tripletPos===0){
        let j=i;let count=1;
        while(count<3&&j+1<notes.length&&notes[j+1].triplet&&notes[j+1].tripletPos!==0){j++;count++;}
        const x1=noteXMap&&noteXMap[i]!=null?noteXMap[i]:this._noteX(i,notes,mLeft,mW,ts);
        const x3=noteXMap&&noteXMap[j]!=null?noteXMap[j]:this._noteX(j,notes,mLeft,mW,ts);
        if(x1===null||x3===null)continue;
        const mx=(x1+x3)/2;
        let minY=ST-8;
        for(let k=i;k<=j;k++){
          const nk=notes[k];if(nk.rest)continue;
          const sp=nk.staffPos||0;
          const noteY=ST+16-sp*4;
          const stemTop=noteY-28;
          const accExtra=(typeof nk._drawAcc==='number'||nk.acc!=null)?6:0;
          minY=Math.min(minY,Math.min(noteY,stemTop)-accExtra-4);
        }
        const y=Math.min(ST-8,minY);
        const col='#ff5fb0';
        s+=`<text x="${mx}" y="${y-2}" font-size="12" fill="${col}" text-anchor="middle" font-style="italic" font-weight="700" font-family="'Times New Roman',serif">3</text>`;
        s+=`<line x1="${x1-4}" y1="${y+2}" x2="${x1-4}" y2="${y+7}" stroke="${col}" stroke-width="1.6"/>`;
        s+=`<line x1="${x1-4}" y1="${y+2}" x2="${mx-8}" y2="${y+2}" stroke="${col}" stroke-width="1.6"/>`;
        s+=`<line x1="${mx+8}" y1="${y+2}" x2="${x3+4}" y2="${y+2}" stroke="${col}" stroke-width="1.6"/>`;
        s+=`<line x1="${x3+4}" y1="${y+2}" x2="${x3+4}" y2="${y+7}" stroke="${col}" stroke-width="1.6"/>`;
      }
    }
    return s;
  },

  _noteX(idx,notes,mLeft,mW,ts){
    let cum=0;for(let i=0;i<idx;i++)cum+=notes[i].dur8;
    const mi=Math.floor(cum/ts.cap);
    const b8=cum-mi*ts.cap;
    return mLeft+mi*mW+(b8/ts.cap)*mW+10;
  },

  // Rhythmic counting — exact integer-grid arithmetic so beats never drift,
  // even with triplets. Every note/rest is labeled at its own time position.
  _drawCounting(notes,measures,mLeft,mW,ts,SB,W,noteXMap){
    if(!notes||!notes.length||!ts)return'';
    const G=12;                              // grid units per eighth-note (exact halves, thirds, quarters)
    const capG=Math.round(ts.cap*G);
    const beatG=Math.round((8/ts.v)*G);
    if(!capG||!beatG)return'';
    const PINK='#ff4ddb';
    const yBase=SB+24;
    const fine=notes.some(n=>!n.triplet&&(n.d===16||(n.dot&&n.d===8)));

    // actual rendered x of a note (so counts sit exactly under the notehead, not on the raw time grid)
    const xByIndex=(i)=>{ const v=noteXMap&&noteXMap[i]; return (typeof v==='number')?v:this._noteX(i,notes,mLeft,mW,ts); };
    // count token at an absolute grid position: a beat number, or its subdivision syllable
    const tokenAt=(g)=>{
      const w=((g%capG)+capG)%capG, bi=Math.floor(w/beatG), off=w-bi*beatG;
      if(off===0) return {text:String(bi+1),beat:true};
      if(off*2===beatG) return {text:'+',beat:false};
      if(fine&&off*4===beatG) return {text:'e',beat:false};
      if(fine&&off*4===beatG*3) return {text:'a',beat:false};
      return {text:'+',beat:false};
    };

    // exact integer positions
    let posG=0; const evs=[];
    for(let i=0;i<notes.length;i++){ const durG=Math.max(1,Math.round(notes[i].dur8*G)); evs.push({i,startG:posG,durG,n:notes[i]}); posG+=durG; }

    // build a time-ordered token stream: each note contributes a struck onset plus held
    // sub-counts for every grid step it sustains through (beats; eighths/16ths if dotted)
    const toks=[]; const branches=[]; // tokens + 16th-triplet branch groups
    for(let k=0;k<evs.length;k++){
      const ev=evs[k], n=ev.n, isRest=!!n.rest, tied=!!n.tied&&!n.triplet;
      const onsetX=xByIndex(ev.i);
      if(n.triplet){
        if(ev.durG===4){
          // 16th-note triplet: cramped, so render on a lower branched row, syllables tri · p · let
          if((((n.tripletPos||0)%3)+3)%3===0){
            const grp=[ev];
            for(let m=1;m<3 && (k+m)<evs.length && evs[k+m].n.triplet && evs[k+m].durG===4; m++) grp.push(evs[k+m]);
            branches.push(grp.map(g=>({x:xByIndex(g.i),rest:!!g.n.rest})));
            k+=grp.length-1;
          }
          continue;
        }
        // 8th / quarter triplet — inline: count on note 1, then trip · let
        const tp=(((n.tripletPos||0)%3)+3)%3;
        const t0=tokenAt(ev.startG);
        const text=tp===0?t0.text:tp===1?'trip':'let';
        toks.push({g:ev.startG,x:onsetX,text,beat:(tp===0&&t0.beat),isRest,struck:!isRest,sustained:false});
        continue;
      }
      // resolution: beat for clean multiples, eighth for dotted-quarter, 16th for dotted-eighth
      let tick=beatG;
      if(ev.durG%beatG!==0) tick=Math.round(beatG/2);
      if(ev.durG%Math.round(beatG/2)!==0) tick=Math.round(beatG/4);
      const res=tick;
      const t0=tokenAt(ev.startG);
      toks.push({g:ev.startG,x:onsetX,text:t0.text,beat:t0.beat,isRest,struck:!isRest&&!tied,sustained:tied,res});
      // held sub-counts land on the real grid (multiples of tick), not offsets from the onset —
      // so a syncopated note shows the actual beat/subdivision it sustains into (e.g. "+ 4")
      const endG=ev.startG+ev.durG;
      const nextX=(k+1<evs.length)?xByIndex(evs[k+1].i):null, nextG=endG;
      for(let g=Math.floor(ev.startG/tick)*tick+tick; g<endG-0.001; g+=tick){
        const tk=tokenAt(g);
        const x=(nextX!=null&&nextG>ev.startG)?onsetX+(nextX-onsetX)*((g-ev.startG)/(nextG-ev.startG)):onsetX+((g-ev.startG)/capG)*mW;
        toks.push({g,x,text:tk.text,beat:tk.beat,isRest,struck:false,sustained:true,res});
      }
    }

    let s='';
    // dash between a sustained note's beats (notes shown at beat resolution); not when subdivisions fill the gap, not for rests
    for(let i=1;i<toks.length;i++){
      const a=toks[i-1], b=toks[i];
      if(a.isRest||b.isRest||!b.sustained||b.res!==beatG) continue;
      s+=`<text x="${(a.x+b.x)/2}" y="${yBase}" font-size="11" fill="${PINK}" text-anchor="middle" font-weight="700" font-family="'Arial Black',Arial,sans-serif">-</text>`;
    }
    // tokens: notes (struck or held) share one bold style; rests stay parenthesized & dim
    for(const t of toks){
      let disp=t.text, op=1, fw, fs;
      if(t.isRest){ disp=`(${t.text})`; op=0.55; fw='600'; fs=9; }
      else { fw=t.beat?'900':'700'; fs=t.beat?11:10; }
      s+=`<text x="${t.x}" y="${yBase}" font-size="${fs}" fill="${PINK}" opacity="${op}" text-anchor="middle" font-weight="${fw}" font-family="'Arial Black',Arial,sans-serif">${disp}</text>`;
    }
    // 16th-triplet branches: each leg starts exactly at its note; middle syllable sits under the
    // middle note, outer two fan outward just enough to read — so the group aligns to the notes
    const SYL=['tri','p','let'];
    for(const grp of branches){
      const n=grp.length, mid=(n-1)/2, SP=12, ySyl=yBase+18;
      grp.forEach((g,i)=>{
        const sx=g.x+(i-mid)*SP;
        s+=`<line x1="${g.x}" y1="${yBase-2}" x2="${sx}" y2="${ySyl-9}" stroke="${PINK}" stroke-width="1" opacity="0.5"/>`;
        s+=`<text x="${sx}" y="${ySyl}" font-size="9" fill="${PINK}" opacity="${g.rest?0.55:1}" text-anchor="middle" font-weight="700" font-family="'Arial Black',Arial,sans-serif">${g.rest?`(${SYL[i]})`:SYL[i]}</text>`;
      });
    }
    s+=`<text x="${mLeft-4}" y="${yBase}" font-size="7" fill="rgba(255,77,219,.35)" text-anchor="end" font-family="Arial,sans-serif">COUNT</text>`;
    return s;
  },
};

// ─────────────────────────────────────────
// COMPOSE ENGINE
// ─────────────────────────────────────────

// ── Real-instrument sample engine ─────────────────────────────────────────────
// Plays actual recorded notes from the FluidR3_GM General-MIDI soundfont,
// pre-rendered to per-note MP3s by the gleitz/midi-js-soundfonts project.
// FluidR3_GM is MIT-licensed: free and legal for any use, including commercial.
// Instruments load on demand; until a sample is decoded (or if offline) the
// built-in synth voices play instead, so sound is never missing.

window.CmpSheet = CmpSheet; // also global: inline onclick="..." handlers and other scripts use it
