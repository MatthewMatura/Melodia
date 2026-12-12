// Mojo Studios: sticker board (left over: stickers were removed from the Shop; nothing opens this now).
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  _stickerMap(){ const map={}; if(typeof STICKER_SHOP!=='undefined')STICKER_SHOP.forEach(c=>c.items.forEach((it,i)=>{map[c.id+i]={e:it[0],cat:c.id,idx:i};})); return map; },
  _boardStored(){ try{return JSON.parse(localStorage.getItem('melodia:stickerboard')||'[]');}catch(e){return [];} },
  _boardPlaced(){ return this._boardWork || this._boardStored(); },
  _saveBoardPlaced(a){ this._boardWork=a; this._boardDirty=true; },
  openStickerBoard(){ this._boardWork=JSON.parse(JSON.stringify(this._boardStored())); this._boardDirty=false; this.closeBoardConfirm(); this._renderStickerBoard(); document.getElementById('sb-modal')?.classList.add('on'); },
  _commitBoard(){ try{localStorage.setItem('melodia:stickerboard',JSON.stringify(this._boardWork||[]));}catch(e){} this._boardDirty=false; },
  saveBoard(){ this._commitBoard(); this._closeBoardModal(); this.renderMe(); if(window.Toast)Toast.show({ic:'💾',title:'Sticker board saved'}); },
  exitNoSave(){ this._closeBoardModal(); },
  backStickerBoard(){ if(this._boardDirty){ document.getElementById('sb-confirm')?.classList.add('on'); } else { this._closeBoardModal(); } },
  closeBoardConfirm(){ document.getElementById('sb-confirm')?.classList.remove('on'); },
  boardToShop(){ this._commitBoard(); this._closeBoardModal(); this.renderMe(); this.navTo('shop'); },
  _closeBoardModal(){ this.closeBoardConfirm(); document.getElementById('sb-modal')?.classList.remove('on'); this._boardWork=null; this._boardDirty=false; },
  closeStickerBoard(){ this._closeBoardModal(); },
  _renderStickerBoard(){
    const owned=this._ownedStickers(), map=this._stickerMap();
    const tray=document.getElementById('sb-tray');
    if(tray){
      const chipFor=id=>{const m=map[id];const art=m?StickerArt.svg(id,m.e,this.shopPrice(m.idx),m.cat,42):'⭐';return `<button class="sb-tray-chip" data-sid="${id}" title="Tap or drag onto the board">${art}</button>`;};
      const packs=(typeof STICKER_SHOP!=='undefined')?STICKER_SHOP:[];
      const seen={};
      let groups=packs.map(c=>{
        const ids=owned.filter(id=>map[id]&&map[id].cat===c.id);
        if(!ids.length)return '';
        ids.forEach(id=>{seen[id]=1;});
        return `<div class="sb-tray-group"><div class="sb-tray-lbl">${c.ic||''} ${c.name}<span class="mojo-cat-ct">${ids.length}</span></div>${ids.map(chipFor).join('')}</div>`;
      }).join('');
      const rest=owned.filter(id=>!seen[id]); // never drop a sticker whose pack is missing
      if(rest.length)groups+=`<div class="sb-tray-group"><div class="sb-tray-lbl">⭐ Other<span class="mojo-cat-ct">${rest.length}</span></div>${rest.map(chipFor).join('')}</div>`;
      tray.innerHTML = owned.length ? groups : `<div class="sb-tray-empty">No stickers yet — tap 🛍️ Shop to buy some!</div>`;
    }
    const canvas=document.getElementById('sb-canvas');
    if(canvas){
      const placed=this._boardPlaced(); const vh=window.innerHeight||700;
      let maxY=0; placed.forEach(p=>{ if((p.y||0)+110>maxY)maxY=(p.y||0)+110; });
      const h=Math.max(vh*1.25, 360+owned.length*60, maxY+160);
      canvas.style.height=h+'px';
      canvas.innerHTML = placed.map(p=>{const m=map[p.sid];if(!m)return'';const art=StickerArt.svg(p.sid,m.e,this.shopPrice(m.idx),m.cat,100);return `<div class="sb-placed" data-iid="${p.iid}" style="left:${(p.xf*100).toFixed(2)}%;top:${p.y}px;--r:${p.r||0}deg;--s:${p.s||1};transform:translate(-50%,0) rotate(var(--r)) scale(var(--s))">${art}</div>`;}).join('')
        + (placed.length?'':`<div class="sb-hint">${owned.length?'Tap a sticker in the tray, or drag it down ✋ — drop it anywhere. Pinch with two fingers to resize &amp; rotate. Drag it back up to peel it off.':'Buy stickers in the Shop, then drag them here.'}</div>`);
      this._wireStickerInteractions();
    }
  },
  _removePlaced(iid){ this._saveBoardPlaced(this._boardPlaced().filter(p=>p.iid!==iid)); this._renderStickerBoard(); },
  _sparkleAt(x,y){
    const n=8;
    for(let i=0;i<n;i++){
      const s=document.createElement('div'); s.className='sb-spark';
      const ang=(Math.PI*2*i/n)+Math.random()*0.6, dist=24+Math.random()*24;
      s.style.left=x+'px'; s.style.top=y+'px';
      s.style.setProperty('--dx',(Math.cos(ang)*dist).toFixed(1)+'px');
      s.style.setProperty('--dy',(Math.sin(ang)*dist).toFixed(1)+'px');
      document.body.appendChild(s); setTimeout(()=>s.remove(),540);
    }
  },
  _popSticker(iid){ const el=document.querySelector('.sb-placed[data-iid="'+iid+'"]'); if(el){el.classList.add('sb-pop'); setTimeout(()=>el.classList.remove('sb-pop'),360);} },
  _wireStickerInteractions(){
    if(this._sbWired)return; this._sbWired=true;
    const modal=document.getElementById('sb-modal'); if(!modal)return;
    const canvasEl=()=>document.getElementById('sb-canvas');
    const wrapEl=()=>document.getElementById('sb-canvas-wrap');
    let nd=null;  // tray placement drag
    let g=null;   // placed-sticker gesture
    const baseline1=()=>{ const p=[...g.ptrs.values()][0]; const tr=g.el.getBoundingClientRect(); g.ox=p.x-(tr.left+tr.width/2); g.oy=p.y-tr.top; g.mode='drag'; };
    const baseline2=()=>{ const pts=[...g.ptrs.values()]; g.startDist=Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y)||1; g.startAng=Math.atan2(pts[1].y-pts[0].y,pts[1].x-pts[0].x)*180/Math.PI; g.baseS=parseFloat(g.el.style.getPropertyValue('--s'))||1; g.baseR=parseFloat(g.el.style.getPropertyValue('--r'))||0; g.mode='xform'; };
    modal.addEventListener('pointerdown',(e)=>{
      const chip=e.target.closest&&e.target.closest('.sb-tray-chip');
      const placed=e.target.closest&&e.target.closest('.sb-placed');
      if(chip&&chip.dataset.sid&&!g){
        const ghost=document.createElement('div'); ghost.className='sb-ghost'; ghost.innerHTML=chip.innerHTML;
        ghost.style.left=e.clientX+'px'; ghost.style.top=e.clientY+'px'; document.body.appendChild(ghost);
        nd={sid:chip.dataset.sid,ghost,sx:e.clientX,sy:e.clientY,moved:false}; try{modal.setPointerCapture(e.pointerId);}catch(_){}
        e.preventDefault(); return;
      }
      if(placed){
        if(g&&g.el!==placed)return;
        if(!g){ g={el:placed,iid:placed.dataset.iid,ptrs:new Map(),moved:false}; placed.classList.add('dragging'); }
        g.ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
        try{modal.setPointerCapture(e.pointerId);}catch(_){}
        if(g.ptrs.size===1)baseline1(); else if(g.ptrs.size===2)baseline2();
        e.preventDefault();
      }
    });
    modal.addEventListener('pointermove',(e)=>{
      if(nd){ if(Math.hypot(e.clientX-nd.sx,e.clientY-nd.sy)>8)nd.moved=true; nd.ghost.style.left=e.clientX+'px'; nd.ghost.style.top=e.clientY+'px'; e.preventDefault(); return; }
      if(g&&g.ptrs.has(e.pointerId)){
        const pt=g.ptrs.get(e.pointerId); pt.x=e.clientX; pt.y=e.clientY; g.moved=true;
        if(g.mode==='drag'){
          const cv=canvasEl().getBoundingClientRect();
          let xf=(e.clientX-g.ox-cv.left)/cv.width, y=(e.clientY-g.oy-cv.top);
          xf=Math.max(0.04,Math.min(0.96,xf)); y=Math.max(6,Math.min(canvasEl().offsetHeight-60,y));
          g.el.style.left=(xf*100).toFixed(2)+'%'; g.el.style.top=y+'px'; g._xf=xf; g._y=y;
        } else if(g.mode==='xform'){
          const pts=[...g.ptrs.values()];
          const dist=Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y);
          const ang=Math.atan2(pts[1].y-pts[0].y,pts[1].x-pts[0].x)*180/Math.PI;
          const s=Math.max(0.4,Math.min(3.2,g.baseS*(dist/g.startDist)));
          const r=g.baseR+(ang-g.startAng);
          g.el.style.setProperty('--s',s.toFixed(3)); g.el.style.setProperty('--r',r.toFixed(1)+'deg');
          g._s=s; g._r=r;
        }
        e.preventDefault();
      }
    });
    const finishNew=(e)=>{
      const wr=wrapEl().getBoundingClientRect(), cv=canvasEl().getBoundingClientRect();
      if(nd.ghost)nd.ghost.remove();
      const over=e.clientX>=wr.left&&e.clientX<=wr.right&&e.clientY>=wr.top&&e.clientY<=wr.bottom;
      // Tap-to-place fallback: a tap on a tray chip (no drag) drops the sticker onto the board.
      // A deliberate drag that ends outside the board still cancels, as before.
      const tap=!nd.moved&&!over;
      if(over||tap){
        const px=tap?(wr.left+wr.width/2):e.clientX, py=tap?(wr.top+Math.min(wr.height*0.4,200)):e.clientY;
        let xf=(px-cv.left)/cv.width, y=(py-cv.top);
        xf=Math.max(0.04,Math.min(0.96,xf)); y=Math.max(6,Math.min(canvasEl().offsetHeight-60,y));
        const iid='s'+Date.now()+Math.floor(Math.random()*1000);
        const arr=this._boardPlaced(); arr.push({iid,sid:nd.sid,xf,y,r:Math.floor(Math.random()*15)-7,s:1}); this._saveBoardPlaced(arr); this._renderStickerBoard();
        this._sparkleAt(px,py); this._popSticker(iid);
      }
      nd=null;
    };
    modal.addEventListener('pointerup',(e)=>{
      if(nd){ finishNew(e); return; }
      if(g&&g.ptrs.has(e.pointerId)){
        g.ptrs.delete(e.pointerId);
        if(g.ptrs.size===1){ baseline1(); return; }
        if(g.ptrs.size===0){
          const wr=wrapEl().getBoundingClientRect();
          const over=e.clientX>=wr.left&&e.clientX<=wr.right&&e.clientY>=wr.top&&e.clientY<=wr.bottom;
          const iid=g.iid; g.el.classList.remove('dragging');
          if(g.mode==='drag'&&!over){ this._removePlaced(iid); this._sparkleAt(e.clientX,e.clientY); g=null; return; }
          const arr=this._boardPlaced(); const it=arr.find(p=>p.iid===iid);
          if(it){ if(g._xf!=null){it.xf=g._xf;it.y=g._y;} if(g._s!=null)it.s=g._s; if(g._r!=null)it.r=g._r; this._saveBoardPlaced(arr); }
          if(g.moved){ this._sparkleAt(e.clientX,e.clientY); this._popSticker(iid); }
          g=null;
        }
      }
    });
    modal.addEventListener('pointercancel',(e)=>{
      if(nd){ if(nd.ghost)nd.ghost.remove(); nd=null; }
      if(g&&g.ptrs.has(e.pointerId)){ g.ptrs.delete(e.pointerId); if(g.ptrs.size===0){ g.el.classList.remove('dragging'); g=null; } else if(g.ptrs.size===1){ baseline1(); } }
    });
  },
});
