// Mojo Studios: Print / PDF of the score, or of one part when Part view is on.
// Uses the browser's own print (Save as PDF): systems of a few bars each, every part stacked.
import { CmpSheet } from '../../notation/sheet.js';
import { instOf, partView } from '../../notation/instruments.js';
import { Cmp, extend } from '../../app/cmp.js';

const PAGE_W = 720; // printable width in CSS px (A4 / Letter with ~12mm margins)

extend(Cmp, {
  printScore(){
    if(!this.ts||!this.parts||!this.parts.length)return;
    const solo=this._partView!=null?this._partView:null;
    const idxs=solo!=null?[solo]:this.parts.map((_,i)=>i);
    const written=this._viewTransposed||solo!=null;
    const views=idxs.map(i=>{const p=this.parts[i];return {p,i,v:partView(p,p.clef||this._legacyClef,p.keysig||this._legacyKeysig,written)};});
    const total=this.totalMeasures, pickup=this._pickup8||0;
    // Split every part into measures once; size bars by the densest one
    let maxAcc=0,maxNotes=0;
    views.forEach(o=>{
      o.ms=CmpSheet._getMeasures(o.v.notes,this.ts.cap,total,this.ts,pickup);
      if(o.v.keysig&&o.v.keysig.acc>maxAcc)maxAcc=o.v.keysig.acc;
      o.ms.forEach(m=>{if(m.length>maxNotes)maxNotes=m.length;});
    });
    const mLeft=66+maxAcc*8;
    const per=Math.max(1,Math.min(4,Math.floor((PAGE_W-mLeft)/Math.max(140,maxNotes*18+30))));
    const mW=(PAGE_W-mLeft)/per;
    const name=o=>{const inst=instOf(o.p);return o.p.name||(inst?inst.name:('Part '+(o.i+1)));};
    const title=(document.getElementById('c-title')?.value||'').trim()||'Untitled';
    const sub=solo!=null?name(views[0]):(written?'Score (transposed)':'Score (concert pitch)');
    let html=`<header><h1>${title.replace(/</g,'&lt;')}</h1><p>${sub}</p></header>`;
    const host=document.createElement('div');host.id='print-sheet';
    for(let a=0;a<total;a+=per){
      const n=Math.min(per,total-a);
      html+=`<section class="ps-sys">`+views.map(o=>{
        const notes=[].concat(...o.ms.slice(a,a+n)).map(x=>({...x,current:false}));
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        CmpSheet.render(svg,{notes,ts:this.ts,totalMeasures:n,selMeasures:[],surpriseMeasures:[],clef:o.v.clef,keysig:o.v.keysig,
          harmonies:null,harmonyTab:false,pickup:a===0?pickup:0,forceMW:mW,forceMLeft:mLeft,noTs:a>0,mNumBase:a});
        svg.querySelector('#cmp-playhead')?.remove();
        if(o!==views[0])svg.querySelectorAll('g[data-measure-idx] > text').forEach(t=>t.remove()); // bar numbers on the top staff only
        svg.removeAttribute('style');svg.setAttribute('width','100%');
        if(n<per)svg.style.width=((mLeft+n*mW)/PAGE_W*100)+'%';
        return `<div class="ps-staff">${views.length>1&&a===0?`<span class="ps-name">${name(o)}</span>`:''}${svg.outerHTML}</div>`;
      }).join('')+`</section>`;
    }
    host.innerHTML=html;
    document.getElementById('print-sheet')?.remove();
    document.body.appendChild(host);
    const done=()=>{host.remove();window.removeEventListener('afterprint',done);};
    window.addEventListener('afterprint',done);
    window.print();
  },
});
