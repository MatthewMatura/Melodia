// Mojo Studios: Compose: time signature pickers.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  pickTs(i){
    const ts=this.TIME_SIGS[i];
    console.log('time sig selected:',ts);
    if(ts.placeholder){this.openCustomTs();return;}
    this.ts=ts;this.tempo=100;this.notes=[];
    document.getElementById('cmp-ts-label').textContent=ts.sub||ts.label;
    this._updTempoDisp();
    this._showStep('compose');
    this.render();
  },

  // CUSTOM TIME SIGNATURE MODAL
  _customTs:{top:4,bot:4},
  _CTS_BOTS:[1,2,4,8,16,32],
  openCustomTs(){
    this._customTs={top:4,bot:4};
    this._updCustomTsUI();
    document.getElementById('cmp-customts-modal')?.classList.add('on');
  },
  closeCustomTs(){
    document.getElementById('cmp-customts-modal')?.classList.remove('on');
  },
  customTsStep(which,dir){
    if(which==='top'){
      this._customTs.top=Math.max(1,Math.min(32,this._customTs.top+dir));
    } else {
      const arr=this._CTS_BOTS;
      let idx=arr.indexOf(this._customTs.bot);
      idx=Math.max(0,Math.min(arr.length-1,idx+dir));
      this._customTs.bot=arr[idx];
    }
    this._updCustomTsUI();
  },
  _updCustomTsUI(){
    const {top,bot}=this._customTs;
    const tEl=document.getElementById('cmp-cts-top'); if(tEl)tEl.textContent=top;
    const bEl=document.getElementById('cmp-cts-bot'); if(bEl)bEl.textContent=bot;
    const ok=document.getElementById('cmp-cts-ok'); if(ok)ok.innerHTML=`<svg class="ic l" aria-hidden="true"><use href="#i-check"/></svg>Use ${top}/${bot}`;
    const tu=document.getElementById('cmp-cts-top-up'); if(tu)tu.disabled=top>=32;
    const td=document.getElementById('cmp-cts-top-dn'); if(td)td.disabled=top<=1;
    const arr=this._CTS_BOTS, bIdx=arr.indexOf(bot);
    const bu=document.getElementById('cmp-cts-bot-up'); if(bu)bu.disabled=bIdx>=arr.length-1;
    const bd=document.getElementById('cmp-cts-bot-dn'); if(bd)bd.disabled=bIdx<=0;
  },
  customTsConfirm(){
    const {top,bot}=this._customTs;
    const cap=top*8/bot;
    const ts={label:'Custom',sub:`${top}/${bot}`,b:top,v:bot,cap,beatUnit:bot,bul:'♩'};
    this.closeCustomTs();
    if(this._tsFromInPlace){
      this._tsFromInPlace=false;
      this.pickTsInPlace(ts);
      return;
    }
    this.ts=ts;this.tempo=100;this.notes=[];
    document.getElementById('cmp-ts-label').textContent=ts.sub;
    this._updTempoDisp();
    this._showStep('compose');
    this.render();
  },

  _tsFromInPlace:false,

  openTsInPlace(){
    // Build inplace grid from TIME_SIGS (same cards, different handler)
    const grid=document.getElementById('cmp-ts-inplace-grid');
    if(grid){
      grid.innerHTML=this.TIME_SIGS.map((ts,i)=>{
        if(ts.placeholder){
          return `<button class="cmp-ts-btn" onclick="Cmp._tsInPlaceCustom()"><span class="cmp-ts-btn-text">Make Your Own</span></button>`;
        }
        const active=this.ts&&this.ts.b===ts.b&&this.ts.v===ts.v?'on':'';
        return `<button class="cmp-ts-btn ${active}" onclick="Cmp.pickTsInPlace(Cmp.TIME_SIGS[${i}])">
          <div class="cmp-tsn-wrap"><span class="cmp-tsn-top">${ts.b}</span><span class="cmp-tsn-bot">${ts.v}</span></div>
        </button>`;
      }).join('');
    }
    document.getElementById('cmp-sr-rand-ts')?.classList.toggle('on',!!(this._srRand&&this._srRand.ts));
    const _tm=document.getElementById('cmp-ts-inplace-modal');
    if(_tm)_tm.classList.toggle('sr-mode',!!this._sightRead);
    _tm?.classList.add('on');
  },

  closeTsInPlace(){
    document.getElementById('cmp-ts-inplace-modal')?.classList.remove('on');
  },

  _tsInPlaceCustom(){
    this.closeTsInPlace();
    this._tsFromInPlace=true;
    this._customTs={top:this.ts?this.ts.b:4,bot:this.ts?this.ts.v:4};
    this._updCustomTsUI();
    document.getElementById('cmp-customts-modal')?.classList.add('on');
  },

  // Musical time-signature refit. Strategy used by professional arrangers:
  //  1. Lay out existing notes measure-by-measure under the NEW cap.
  //  2. If a measure overflows: truncate at the bar line using the largest fitting note value,
  //     then continue from there (notes are NOT deleted — the tail flows into next bar).
  //  3. If a measure is short (e.g. old measure fit exactly but new cap is larger):
  //     fill with the most musical rest value (single dotted or compound).
  //  4. Tied pairs that cross barlines are preserved as ties.
  //  5. After refit, trim or pad to the nearest multiple of 4 measures.
  pickTsInPlace(newTs){
    this.closeTsInPlace();
    if(!newTs||newTs.placeholder)return;
    const oldTs=this.ts;
    const hadNotes=this.notes.length>0;
    this.ts=newTs;
    if(this._sightRead){ if(this._srRand)this._srRand.ts=false; this._updateSrLabels&&this._updateSrLabels(); }
    document.getElementById('cmp-ts-label')?.parentElement && (()=>{})(); // no-op
    this._updTempoDisp?.();

    if(!hadNotes){
      this.notes=[];this.totalMeasures=4;
      Toast.show({ic:'🕐',title:`${newTs.b}/${newTs.v}`,sub:'Time signature set.'});
      this.render();return;
    }

    const newCap=newTs.cap;
    const ALL_DURS=[
      {d:1,dot:false,dur8:8},{d:2,dot:true,dur8:6},{d:2,dot:false,dur8:4},
      {d:4,dot:true,dur8:3},{d:4,dot:false,dur8:2},{d:8,dot:true,dur8:1.5},
      {d:8,dot:false,dur8:1},{d:16,dot:false,dur8:0.5}
    ];

    // Musical fill: fill `rem` beats with one or two rests as a musician would write it
    const musicalRests=(rem)=>{
      const out=[];
      let r=rem;
      while(r>0.001){
        const best=ALL_DURS.filter(d=>d.dur8<=r+0.001).reduce((a,b)=>b.dur8>a.dur8?b:a,{dur8:0});
        if(best.dur8<=0)break;
        const use=Math.min(best.dur8,r);
        const dd=ALL_DURS.reduce((a,b)=>Math.abs(b.dur8-use)<Math.abs(a.dur8-use)?b:a);
        out.push({p:'REST',d:dd.d,dot:dd.dot,dur8:use,rest:true,triplet:false,tripletPos:null,tied:false,current:false});
        r=parseFloat((r-use).toFixed(6));
      }
      return out;
    };

    // Flatten all existing notes into a raw stream (remove ties — we'll re-tie as needed)
    // Merge tied chains into single logical note durations
    const logical=[];
    let i=0;
    const src=this.notes;
    while(i<src.length){
      const n={...src[i]};
      let dur=n.dur8;
      let j=i+1;
      while(j<src.length&&src[j].tied){dur+=src[j].dur8;j++;}
      logical.push({...n,dur8:dur,tied:false});
      i=j;
    }

    // Lay out logical notes into measures of newCap, splitting at barlines
    const out=[];
    let barRem=newCap;
    for(const ln of logical){
      let rem=ln.dur8;
      let firstChunk=true;
      while(rem>0.001){
        const chunk=Math.min(rem,barRem);
        const dd=ALL_DURS.reduce((a,b)=>Math.abs(b.dur8-chunk)<Math.abs(a.dur8-chunk)?b:a);
        out.push({
          p:ln.rest?'REST':ln.p,d:dd.d,dot:dd.dot,dur8:chunk,
          rest:ln.rest,triplet:false,tripletPos:null,
          tied:!firstChunk,current:false,
          staffPos:ln.staffPos,acc:ln.acc
        });
        barRem=parseFloat((barRem-chunk).toFixed(6));
        rem=parseFloat((rem-chunk).toFixed(6));
        if(barRem<0.001){
          // End of bar — fill if short (shouldn't happen here but guards rounding)
          barRem=newCap;
        }
        firstChunk=false;
      }
      // If bar not yet full, it stays open for next note; if exactly full, reset
      if(Math.abs(barRem)<0.001)barRem=newCap;
    }

    // Fill the last partial bar with musical rests
    if(barRem>0.001&&barRem<newCap-0.001){
      out.push(...musicalRests(barRem));
      barRem=newCap;
    }

    // Pad to nearest multiple of 4 measures (min 4)
    const totalFilled=out.reduce((a,n)=>a+n.dur8,0);
    const measFilled=Math.round(totalFilled/newCap);
    const targetMeas=Math.max(4,Math.ceil(measFilled/4)*4);
    const paddingNeeded=targetMeas*newCap-totalFilled;
    if(paddingNeeded>0.001){
      out.push(...musicalRests(paddingNeeded));
    }

    if(out.length)out[out.length-1].current=true;
    this.notes=out;
    this.totalMeasures=targetMeas;
    this._tg={base:0,count:0,accum:0};
    this._selectedIdx=null;
    Toast.show({ic:'🕐',title:`${newTs.b}/${newTs.v}`,sub:`Rhythm adapted to ${newTs.label||newTs.sub}.`});
    this.render();
  },
});
