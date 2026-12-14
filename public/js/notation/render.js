// Mojo Studios: Cmp.render(): draws the score on screen.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { CmpSheet } from './sheet.js';
import { instOptionsHtml, instOf, partView } from './instruments.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  render(){
    const container=document.getElementById('cmp-staves-container');
    const svgLegacy=document.getElementById('cmp-svg');
    if(!container)return;
    // Editing mid-playback: cleanly halt so the next play() rebuilds in perfect sync.
    // (Internal playback never calls render(); only user edits/selection do.)
    if(this.playing) this._haltPlayback();
    // Preserve playhead bar position across re-renders during playback
    const _savedPhTx=this.playing?(document.getElementById('cmp-playhead-bar')?.style.transform||''):'';
    // Preserve horizontal scroll so selection/edit re-renders don't snap the staff back to bar 1.
    const _wrapScrollEl=document.querySelector('.cmp-staff-wrap');
    const _savedScrollLeft=_wrapScrollEl?_wrapScrollEl.scrollLeft:0;
    // Hide the legacy standalone svg; the harmony tab now uses the same per-part layout
    // as the other tabs (so the part header and staff placement are identical everywhere).
    if(svgLegacy&&svgLegacy.style.display==='block')svgLegacy.style.display='none';
    const harmonyMode=this._tab==='harmony';
    const instOpts = `
${instOptionsHtml()}
<optgroup label="Electronic">
<option value="clap">Clap</option>
<option value="kick808">808 Kick</option>
<option value="laser">Laser</option>
</optgroup>
<optgroup label="Funny">
<option value="slide">Slide Whistle</option>
<option value="squeak">Squeaky Toy</option>
<option value="raspberry">Raspberry</option>
<option value="honk">Horn Honk</option>
<option value="boing">Boing</option>
</optgroup>`;
    // Build per-part block DOM ONLY when the part count changes. Rebuilding the whole staff
    // on every render (note entry, selection, copy/paste) tore down and recreated all SVGs,
    // which flashed/dropped bars. When the structure is unchanged we reuse the DOM and just
    // update headers in place + re-render each SVG's contents.
    if(container.querySelectorAll('.cmp-part-block').length!==this.parts.length){
      container.innerHTML=this.parts.map((p,i)=>{
        const active=i===this._activePart?' active':'';
        const mute=p.mute?' on':'';
        const solo=p.solo?' on':'';
        return `<div class="cmp-part-block"><div class="cmp-part-label-row"><span class="cmp-part-label${active}" onclick="Cmp.setActivePart(${i})" ondblclick="Cmp.renamePart(${i})" title="Double-click to rename"></span><button class="cmp-part-mv" onclick="event.stopPropagation();Cmp.movePart(${i},-1)" title="Move part up" aria-label="Move part up">↑</button><button class="cmp-part-mv" onclick="event.stopPropagation();Cmp.movePart(${i},1)" title="Move part down" aria-label="Move part down">↓</button><button class="cmp-part-mv" onclick="event.stopPropagation();Cmp.renamePart(${i})" title="Rename part" aria-label="Rename part">✎</button><button class="cmp-part-mute${mute}" onclick="event.stopPropagation();Cmp.togglePartMute(${i})">Mute</button><button class="cmp-part-solo${solo}" onclick="event.stopPropagation();Cmp.togglePartSolo(${i})">Solo</button><select class="cmp-part-inst" onclick="event.stopPropagation()" onchange="Cmp.setPartTone(${i},this.value)">${instOpts}</select><button class="cmp-part-view" onclick="event.stopPropagation();Cmp.toggleScoreView()" title="Switch between transposed (written) and concert pitch"></button><select class="cmp-part-clef" onclick="event.stopPropagation()" onchange="Cmp.setPartClef(${i},this.value)" title="Clef for this part"><option value="">Clef: auto</option><option value="treble">Treble</option><option value="alto">Alto</option><option value="tenor">Tenor</option><option value="bass">Bass</option></select><button class="cmp-part-solo-view" onclick="event.stopPropagation();Cmp.togglePartView(${i})" title="Show only this part, as its player reads it"></button><button onclick="event.stopPropagation();Cmp.deletePart(${i})" title="Delete part" style="background:none;border:none;cursor:pointer;font-size:12px;padding:2px 4px;color:rgba(232,20,42,.7);line-height:1;flex-shrink:0" aria-label="Delete part"><svg class="ic" aria-hidden="true"><use href="#i-trash"/></svg></button></div><svg class="cmp-part-svg" data-part-idx="${i}" preserveAspectRatio="none"></svg></div>`;
      }).join('');
    }
    this._refreshPartsTools&&this._refreshPartsTools();
    // Update per-part header state (active/mute/solo/instrument) in place — no teardown.
    const _blocks=container.querySelectorAll('.cmp-part-block');
    this.parts.forEach((p,i)=>{
      const block=_blocks[i]; if(!block)return;
      const lbl=block.querySelector('.cmp-part-label'); if(lbl){lbl.classList.toggle('active',i===this._activePart); const _nm=this.partName(i); if(lbl.textContent!==_nm)lbl.textContent=_nm;}
      block.querySelectorAll('.cmp-part-mv').forEach((b,k)=>{b.disabled=(k===0&&i===0)||(k===1&&i===this.parts.length-1);});
      const mb=block.querySelector('.cmp-part-mute'); if(mb)mb.classList.toggle('on',!!p.mute);
      const sb=block.querySelector('.cmp-part-solo'); if(sb)sb.classList.toggle('on',!!p.solo);
      const sel=block.querySelector('.cmp-part-inst'); const _iv=p.inst||p.tone||'piano'; if(sel&&sel.value!==_iv)sel.value=_iv;
      if(this._partView!=null&&this._partView>=this.parts.length)this._partView=null;
      block.hidden=this._partView!=null&&i!==this._partView;
      const pvb=block.querySelector('.cmp-part-solo-view'); if(pvb){pvb.textContent=this._partView===i?'Full score':'Part view';pvb.classList.toggle('on',this._partView===i);}
      const cs=block.querySelector('.cmp-part-clef'); if(cs&&cs.value!==(p.wclef||''))cs.value=p.wclef||'';
      const vb=block.querySelector('.cmp-part-view'); if(vb){const _in=instOf(p); vb.hidden=!(_in&&_in.x.s)||this._partView!=null; vb.textContent=this._viewTransposed?'Transposed':'Concert'; vb.classList.toggle('on',!this._viewTransposed);}
    });
    // Shared measure grid: identical mLeft + mW for every part so measure N stacks
    // vertically across parts regardless of each part's rhythm density or key signature.
    let _gvp=(document.querySelector('.cmp-staff-wrap')?.clientWidth)||0;
    if(_gvp<300)_gvp=Math.max(360,(window.innerWidth||800)-60);
    let _gMaxNotes=0,_gMaxAcc=0;
    this.parts.forEach(p=>{
      const _ks=partView(p,p.clef||this._legacyClef,p.keysig||this._legacyKeysig,this._viewTransposed||this._partView!=null).keysig; if(_ks&&_ks.acc>_gMaxAcc)_gMaxAcc=_ks.acc;
      const _ms=CmpSheet._getMeasures(p.notes,this.ts.cap,this.totalMeasures,this.ts,this._pickup8||0);
      for(let _mi=0;_mi<this.totalMeasures;_mi++){const _c=(_ms[_mi]||[]).length; if(_c>_gMaxNotes)_gMaxNotes=_c;}
    });
    const _gMLeft=66+_gMaxAcc*8;
    const _gMW=Math.max(80,(_gvp-_gMLeft)/4,_gMaxNotes*18+30);
    // Render each part's notes into its own svg
    this.parts.forEach((p,i)=>{
      const psvg=container.querySelector(`svg[data-part-idx="${i}"]`);
      if(!psvg)return;
      const isActive=i===this._activePart;
      const _pv=partView(p,p.clef||this._legacyClef,p.keysig||this._legacyKeysig,this._viewTransposed||this._partView!=null);
      CmpSheet.render(psvg,{notes:_pv.notes,ts:this.ts,totalMeasures:this.totalMeasures,selMeasures:this._selMeasuresFor(i),surpriseMeasures:isActive?this._surpriseMeasures:[],clef:_pv.clef,keysig:_pv.keysig,harmonies:(harmonyMode&&isActive)?this._harmonies:null,harmonyTab:harmonyMode&&isActive,pickup:this._pickup8||0,forceMW:_gMW,forceMLeft:_gMLeft});
      // Phase 9F: apply zoom to per-part svg height
      const z=this._zoom||1;
      psvg.style.height=(108*z)+'px';
    });
    // Restore horizontal scroll now that SVG widths exist (prevents snap-to-start flicker).
    if(_wrapScrollEl&&_savedScrollLeft)_wrapScrollEl.scrollLeft=_savedScrollLeft;
    // Never leave the staff scroll-locked when we're not actively playing (fixes stuck/un-scrollable staff).
    if(!this.playing&&_wrapScrollEl)_wrapScrollEl.classList.remove('locked');
    this._refreshSelectionHighlight();
    // Phase 9F: overlay playhead bar that spans all parts (innerHTML wiped above, so re-append)
    let phBar=document.getElementById('cmp-playhead-bar');
    if(!phBar){
      phBar=document.createElement('div');
      phBar.id='cmp-playhead-bar';
      container.appendChild(phBar);
    }
    // Restore position so playhead doesn't snap to start on every control toggle during playback
    if(_savedPhTx) phBar.style.transform=_savedPhTx;
    // Add-part button: pinned to left edge of staff-wrap (under the clef column), never scrolls
    let addBtn=document.getElementById('cmp-add-part-btn');
    if(!addBtn){
      addBtn=document.createElement('button');
      addBtn.id='cmp-add-part-btn';
      addBtn.title='Add part';
      addBtn.setAttribute('aria-label','Add part');
      addBtn.textContent='＋';
      addBtn.style.cssText='position:sticky;left:0;display:flex;align-items:center;justify-content:center;margin:-30px 0 4px 14px;width:36px;height:36px;border-radius:50%;border:2px dashed color-mix(in oklch,var(--accent) 40%,transparent);background:color-mix(in oklch,var(--accent) 06%,transparent);cursor:pointer;font-size:22px;color:color-mix(in oklch,var(--accent) 70%,transparent);line-height:1;z-index:4;flex-shrink:0;';
      addBtn.onclick=()=>Cmp.addPart();
      const wrap2=document.querySelector('.cmp-staff-wrap');
      if(wrap2) wrap2.appendChild(addBtn);
    }
    // Phase 9G: dynamic staff-wrap height — scales with number of parts so single-part
    // view is compact and multi-part view grows. No oversized floor.
    const wrap=document.querySelector('.cmp-staff-wrap');
    if(wrap){
      const z=this._zoom||1;
      const partH=108*z+28+26+12;
      const desired=this.parts.length*partH+28+22;
      const cap=Math.floor(window.innerHeight*0.52);
      wrap.style.height=Math.min(desired,cap)+'px';
      wrap.style.maxHeight=cap+'px';
    }
    // Mirror active part into legacy #cmp-svg so existing playhead/scroll code keeps working
    const svg=svgLegacy;
    if(svg){
      CmpSheet.render(svg,{notes:this.notes,ts:this.ts,totalMeasures:this.totalMeasures,selMeasures:this._selMeasuresFor(this._activePart),surpriseMeasures:this._surpriseMeasures,clef:this._clef,keysig:this._keysig,harmonies:this._harmonies,harmonyTab:this._tab==='harmony',pickup:this._pickup8||0});
    }
    // If a note/playback edit happened mid-playback, re-sync audio + playhead without disruption.
    if(this.playing) this._syncLivePlayback();
    if(!this._tapInstalled&&svg){
      this._tapInstalled=true;
      // Delegated taps on per-part svgs
      const cont=document.getElementById('cmp-staves-container');
      if(cont){
        cont.addEventListener('click',e=>{
          const psvg=e.target.closest('svg[data-part-idx]');
          if(!psvg)return;
          const pi=parseInt(psvg.getAttribute('data-part-idx'));
          if(pi!==this._activePart){
            this._activePart=pi;
            this.render();
            return;
          }
          const cdel=e.target.closest('[data-chord-del]');
          if(cdel&&this._tab==='harmony'){const mi=parseInt(cdel.getAttribute('data-chord-del'));this.removeHarmonyChord(mi);Toast.show({ic:'🗑',title:'Chord removed',sub:'Measure '+(mi+1)});return;}
          const cidx=e.target.closest('[data-chord-idx]');
          if(cidx&&this._tab==='harmony'){this.placeHarmonyChord(parseInt(cidx.getAttribute('data-chord-idx')));return;}
          // Forward to legacy logic via same code path on active part svg
          const mg=e.target.closest('[data-measure-idx]');
          if(mg){
            const mi=parseInt(mg.getAttribute('data-measure-idx'));
            if(this._tab==='harmony'){this.placeHarmonyChord(mi);return;}
            // Per-tap toggle. Loop ON: global set across all parts. Loop OFF: this part's set.
            this._toggleMeasure(pi,mi);
            this.deselectNote();this._refreshSelectionHighlight();
            return;
          }
          const g=e.target.closest('[data-note-idx]');
          if(g){this.selectedMeasure=null;this.selectedMeasureEnd=null;this._surpriseMeasures=[];this._loopSel=[];if(this._partSel)delete this._partSel[this._activePart];this.selectNote(parseInt(g.getAttribute('data-note-idx')));}
          else{this.selectedMeasure=null;this.selectedMeasureEnd=null;this._surpriseMeasures=[];this._loopSel=[];if(this._partSel)delete this._partSel[this._activePart];this.deselectNote();}
        });
      }
      svg.addEventListener('click',e=>{
        const cdel=e.target.closest('[data-chord-del]');
        if(cdel&&this._tab==='harmony'){const mi=parseInt(cdel.getAttribute('data-chord-del'));this.removeHarmonyChord(mi);Toast.show({ic:'🗑',title:'Chord removed',sub:'Measure '+(mi+1)});return;}
        const cidx=e.target.closest('[data-chord-idx]');
        if(cidx&&this._tab==='harmony'){this.placeHarmonyChord(parseInt(cidx.getAttribute('data-chord-idx')));return;}
        const mg=e.target.closest('[data-measure-idx]');
        if(mg){
          const mi=parseInt(mg.getAttribute('data-measure-idx'));
          if(this._tab==='harmony'){this.placeHarmonyChord(mi);return;}
          // Per-tap toggle. Loop ON: global set. Loop OFF: active part's set.
          this._toggleMeasure(this._activePart,mi);
          this.deselectNote();
          this.render();
          requestAnimationFrame(()=>{
            const wrap=document.querySelector('.cmp-staff-wrap');
            const svgEl=document.getElementById('cmp-svg');
            if(wrap&&svgEl){
              const W=parseFloat(svgEl.style.width||svgEl.getAttribute('width')||600);
              const numAcc=(this._keysig?.acc||0);
              const mLeft=this._clef?(66+numAcc*8):68;
              const mW=(W-mLeft)/Math.max(1,this.totalMeasures);
              const x=mLeft+mi*mW;
              wrap.scrollTo({left:Math.max(0,x-wrap.clientWidth/2+mW/2),behavior:'smooth'});
            }
          });
          return;
        }
        const g=e.target.closest('[data-note-idx]');
        if(g){this.selectedMeasure=null;this.selectedMeasureEnd=null;this._surpriseMeasures=[];this._loopSel=[];if(this._partSel)delete this._partSel[this._activePart];this.selectNote(parseInt(g.getAttribute('data-note-idx')));}
        else{this.selectedMeasure=null;this.selectedMeasureEnd=null;this._surpriseMeasures=[];this._loopSel=[];if(this._partSel)delete this._partSel[this._activePart];this.deselectNote();}
      });
    }
  },

  // FEATURE 3 — WebAudio violin D4 synthesis with proper pause/stop
  _wac:null,   // WebAudioContext
  _wStart:0,   // audioCtx time when playback started
  _wPauseAt:0, // audioCtx time when paused
  _wPaused:false,
  _wNodes:[],  // all oscillator nodes (to cancel on stop)
  _wTimer:null,
  _laInterval:null,  // lookahead scheduler interval
  _laCursor:0,       // dur8 units scheduled ahead from range start
  _laCursorT:0,      // audioCtx time corresponding to _laCursor
  _laBarCursor:0,    // bar index for drum/metro scheduling
  _laBarT:0,         // audioCtx time of _laBarCursor bar start
  _pkOff:0,          // pickup lead offset (sec) so metro/drum bar grid lands on real downbeats
  _LA_AHEAD:0.25,    // schedule 250ms ahead
  _LA_TICK:50,       // scheduler fires every 50ms

  // Call after any change that should be heard immediately during playback
});
