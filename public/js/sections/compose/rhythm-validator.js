// Mojo Studios: Rhythm validator for generated patterns.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  // ── Rhythm Validator ────────────────────────────────────────────────────────
  // Triplet dur8 values (standard notation):
  //   sixteenth triplet: 3 notes fill 1 eighth  → each = 1/3  dur8
  //   eighth triplet:    3 notes fill 1 quarter  → each = 2/3  dur8 (TE)
  //   quarter triplet:   3 notes fill 1 half     → each = 4/3  dur8 (TQ)
  //   half triplet:      3 notes fill 1 whole    → each = 8/3  dur8
  _TRIPLET_DURS:[1/3, 2/3, 4/3, 8/3],

  _validateSurprise(notes,ts){
    if(!notes||!notes.length||!ts)return;
    const cap=ts.cap;
    const numBeats=ts.b;   // numerator = beats per measure
    const den=ts.v;        // denominator

    // Valid denominators
    const validDens=[2,4,8,16];
    const errors=[];

    if(!validDens.includes(den)){
      errors.push(`Invalid denominator ${den}. Must be 2, 4, 8, or 16.`);
    }

    // Split into measures — handle both exact boundaries and floating-point drift
    const measures=[];
    let cur=[],cumBeat=0;
    for(const n of notes){
      cur.push(n);
      cumBeat=parseFloat((cumBeat+n.dur8).toFixed(6));
      // Boundary: at or past cap
      if(cumBeat>=cap-0.001){
        measures.push(cur);
        cur=[];
        cumBeat=parseFloat((cumBeat-cap).toFixed(6));
        if(cumBeat<0.001)cumBeat=0;
      }
    }
    if(cur.length)measures.push(cur);

    measures.forEach((m,mi)=>{
      const sum=parseFloat(m.reduce((a,n)=>a+n.dur8,0).toFixed(6));
      if(Math.abs(sum-cap)>0.02){
        errors.push(`Measure ${mi+1}: sums to ${sum.toFixed(3)} dur8, expected ${cap} (${ts.sub}).`);
      }

      // Validate triplet groups within this measure
      let i=0;
      while(i<m.length){
        if(m[i].triplet&&m[i].tripletPos===0){
          // Collect the group of 3
          const grp=[m[i]];
          let j=i+1;
          while(j<m.length&&m[j].triplet&&m[j].tripletPos!==0&&grp.length<3){grp.push(m[j]);j++;}

          if(grp.length!==3){
            errors.push(`Measure ${mi+1}: triplet group has ${grp.length} note(s), must be exactly 3.`);
          } else {
            // All 3 must have same dur8 value
            const v=grp[0].dur8;
            const validV=this._TRIPLET_DURS.some(tv=>Math.abs(tv-v)<0.02);
            if(!validV){
              errors.push(`Measure ${mi+1}: triplet note value ${v.toFixed(4)} dur8 is not a valid triplet type.`);
            }
            if(!grp.every(n=>Math.abs(n.dur8-v)<0.02)){
              errors.push(`Measure ${mi+1}: triplet notes have inconsistent durations.`);
            }
            // Group sum must be a valid "fills" value: 1 (eighth), 2 (quarter), 4 (half), 8 (whole)
            const grpSum=parseFloat(grp.reduce((a,n)=>a+n.dur8,0).toFixed(6));
            const validSums=[1,2,4,8];
            if(!validSums.some(s=>Math.abs(s-grpSum)<0.02)){
              errors.push(`Measure ${mi+1}: triplet group sums to ${grpSum.toFixed(3)} dur8, not a valid fill unit.`);
            }
            // Check group doesn't cross barline — guaranteed here since we split by measure first
          }
          i=j;
        } else {
          // Non-triplet note: check dur8 is a standard value
          if(!m[i].triplet){
            const std=[8,6,4,3,2,1.5,1,0.5];
            if(!std.some(s=>Math.abs(s-m[i].dur8)<0.01)){
              errors.push(`Measure ${mi+1}: note dur8=${m[i].dur8.toFixed(4)} is not a standard value.`);
            }
          }
          i++;
        }
      }
    });

    if(errors.length){
      this._adminLog(ts,notes,errors,false);
      Toast.show({ic:'⚠️',title:'Rhythm Error Detected',sub:errors[0],type:'e'});
    } else {
      this._adminLog(ts,notes,[],true);
    }
    this._adminUpdateBadge();
  },
});
