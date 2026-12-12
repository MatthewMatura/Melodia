// Mojo Studios: Shop screen: colour sorting and the clothes shop render (replaces the older one in bux-bank-shop.js).
import { Cmp } from '../app/cmp.js';

  Cmp._emojiColor=function(e){
    const cache=this._emojiColCache||(this._emojiColCache={});
    if(cache[e])return cache[e];
    let hex='#808080';
    try{
      const cv=document.createElement('canvas'); cv.width=cv.height=24;
      const ctx=cv.getContext('2d',{willReadFrequently:true});
      ctx.font='20px "Apple Color Emoji","Segoe UI Emoji",system-ui,sans-serif';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(e,12,13);
      const d=ctx.getImageData(0,0,24,24).data, buckets={};
      for(let i=0;i<d.length;i+=4){
        if(d[i+3]<160)continue;
        const r=d[i],g=d[i+1],b=d[i+2];
        const k=((r>>5)<<10)|((g>>5)<<5)|(b>>5);
        const o=buckets[k]||(buckets[k]={n:0,r:0,g:0,b:0});
        o.n++; o.r+=r; o.g+=g; o.b+=b;
      }
      let best=null;
      Object.keys(buckets).forEach(k=>{
        const o=buckets[k], rr=o.r/o.n, gg=o.g/o.n, bb=o.b/o.n;
        const mx=Math.max(rr,gg,bb), mn=Math.min(rr,gg,bb);
        const sat=mx===0?0:(mx-mn)/mx;
        const score=o.n*(0.35+sat); // favor saturated regions over big neutral fills
        if(!best||score>best.score)best={score,rr,gg,bb};
      });
      if(best)hex='#'+[best.rr,best.gg,best.bb].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
    }catch(err){}
    cache[e]=hex; return hex;
  };
  // [achromatic?, hue, lightness] — greys/blacks/whites sort after the rainbow.
  Cmp._colorKey=function(e){
    const cache=this._colorKeyCache||(this._colorKeyCache={});
    if(cache[e])return cache[e];
    const hex=this._emojiColor(e);
    const r=parseInt(hex.substr(1,2),16)/255,g=parseInt(hex.substr(3,2),16)/255,b=parseInt(hex.substr(5,2),16)/255;
    const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;
    let h=0;
    if(d>0.0001){
      if(mx===r)h=((g-b)/d+(g<b?6:0));
      else if(mx===g)h=(b-r)/d+2;
      else h=(r-g)/d+4;
      h*=60;
    }
    // HSV chroma (not HSL saturation) + lightness guards: near-whites and near-blacks
    // report high HSL saturation and would otherwise sort into the middle of the rainbow.
    const sat=mx===0?0:d/mx;
    const achro=(sat<0.16||l<0.12||l>0.90)?1:0;
    const key=[achro,achro?0:h,l]; // neutrals ignore their noise hue and order dark → light
    cache[e]=key; return key;
  };
  Cmp._applyShopSort=function(rows){
    const m=this._shopSort||'def';
    const cmp={
      plh:(a,b)=>a.price-b.price||a.name.localeCompare(b.name),
      phl:(a,b)=>b.price-a.price||a.name.localeCompare(b.name),
      az:(a,b)=>a.name.localeCompare(b.name),
      za:(a,b)=>b.name.localeCompare(a.name),
      col:(a,b)=>{const x=this._colorKey(a.e),y=this._colorKey(b.e);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]||a.name.localeCompare(b.name);}
    }[m];
    if(cmp)rows.sort(cmp);
    return rows;
  };
  Cmp.setShopSort=function(v){ this._shopSort=v; this.renderShop(); };
  // ================= Assignments (earn Bux à la carte for completing composing goals) =================
  Cmp.renderShop=function(){
    this._refreshBux();
    const cats=document.getElementById('shop-cats'),grid=document.getElementById('shop-grid');
    if(!cats||!grid)return;
    this._shopSection='clothes';
    if(typeof this._shopSub!=='number')this._shopSub=0;
    const sec=this._shopSection;
    if(typeof this._shopSort!=='string')this._shopSort='def';
    const sortHtml=`<div class="shop-sortrow"><span class="shop-sort-lbl">Sort</span><select class="shop-sort" onchange="Cmp.setShopSort(this.value)">`
      +[['def','Featured'],['plh','💵 Price: Low → High'],['phl','💵 Price: High → Low'],['az','🔤 Name: A → Z'],['za','🔤 Name: Z → A'],['col','🎨 Color']]
        .map(o=>`<option value="${o[0]}"${this._shopSort===o[0]?' selected':''}>${o[1]}</option>`).join('')
      +`</select></div>`;
    cats.style.display='block'; cats.style.overflow='visible';
    let head='';
      const cc=this._clothesCats();
      if(this._shopSub>=cc.length)this._shopSub=0;
      let row='<div class="shop-subrow">',lastG='';
      cc.forEach((c,i)=>{ if(c.group!==lastG){ row+=`<span class="shop-grouplabel">${c.group}</span>`; lastG=c.group; } row+=`<button class="shop-cat${i===this._shopSub?' on':''}" onclick="Cmp.shopSub(${i})"><span>${c.ic}</span><span>${c.label}</span></button>`; });
      row+='</div>'; cats.innerHTML=head+row+sortHtml;
      const cat=cc[this._shopSub],W=window.MOJO_WARDROBE,owned=this._mojoOwned(),eq=this._mojoEquip();
      const hint = `<div class="mojo-shop-hint">Tap <b>Buy</b> — Mojo wears it instantly. Swap looks in <b style="cursor:pointer;text-decoration:underline" onclick="Cmp.navTo('me')">Me ▸ Closet</b>.</div>`;
      const preview_md=`<div class="mojo-shop-preview">${this._mojoPreviewWithDice(118)}${hint}</div>`;
      const crows=this._applyShopSort(cat.items.map(it=>({id:it[0],e:it[2],name:(W.idx[it[0]]||{}).name||it[1],price:(W.idx[it[0]]||{}).price||0})));
      const cards=crows.map(r=>{const id=r.id,info=W.idx[id],own=owned.indexOf(id)>=0,on=eq[info.slot]===id;let action;
        if(!own)action=`<button class="shop-buy" onclick="Cmp.buyMojo('${id}')"><span><i class="coin"></i></span>${info.price}</button>`;
        else if(on)action=`<button class="shop-buy on" onclick="Cmp.equipMojo('${id}')">✓ Worn</button>`;
        else action=`<button class="shop-buy alt" onclick="Cmp.equipMojo('${id}')">Wear</button>`;
        const art=this._wardrobeThumb(id,60);
        return `<div class="shop-card"><div class="shop-card-emoji">${art}</div><div class="shop-card-name">${info.name}</div>${action}</div>`;
      }).join('');
      const ownCt=cat.items.filter(it=>owned.indexOf(it[0])>=0).length;
      const catLbl=`<div class="shop-cat-lbl">${cat.ic} ${cat.label}<span class="mojo-cat-ct">${ownCt}/${cat.items.length}</span></div>`;
      grid.innerHTML=preview_md+catLbl+cards;
    

  };
