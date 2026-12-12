// Mojo Studios: Mojo closet: owned and equipped items, outfit preview, dice, buying, drawing Mojo in his outfit.
import { S } from '../core/storage.js';
import { Toast } from '../ui/toast.js';
import { Cmp } from '../app/cmp.js';

  Object.assign(Cmp,{
    _mojoOwned(){try{return JSON.parse(localStorage.getItem('mojo:owned')||'[]');}catch(e){return[];}},
    _mojoSaveOwned(a){try{localStorage.setItem('mojo:owned',JSON.stringify(a));}catch(e){}},
    _mojoEquip(){try{return JSON.parse(localStorage.getItem('mojo:equip')||'{}');}catch(e){return{};}},
    _previewMode:false, _previewEquip:null,
    _effEquip(){ return (this._previewMode && this._previewEquip) ? this._previewEquip : this._mojoEquip(); },
    toggleMojoPreview(){
      this._previewMode=!this._previewMode;
      this._previewEquip=this._previewMode?Object.assign({},this._mojoEquip()):null;
      this._dressMascots(); this.renderShop&&this.renderShop(); this._renderMojoCloset&&this._renderMojoCloset();
    },
    _clearPreview(){ if(this._previewMode){ this._previewMode=false; this._previewEquip=null; } },
    surpriseMojo(){
      const W=window.MOJO_WARDROBE; if(!W)return;
      const preview=this._previewMode;
      const source = preview ? Object.keys(W.idx) : this._mojoOwned().filter(id=>W.idx[id]);
      if(!source.length){ if(window.Toast)Toast.show({ic:'🎲',title:'Nothing to surprise with yet',sub:'Buy a few items, or turn on Try Anything in the Shop.',farLeft:true}); return; }
      const bySlot={}; source.forEach(id=>{const s=W.idx[id].slot;(bySlot[s]=bySlot[s]||[]).push(id);});
      const pick=a=>a[Math.floor(Math.random()*a.length)];
      const out={};
      const useOnesie = bySlot.onesie && Math.random()<0.25;
      const slots = useOnesie ? ['onesie','hat','glasses','face','neck','held'] : ['hat','glasses','face','neck','shirt','pants','shoes','held'];
      slots.forEach(s=>{ if(bySlot[s] && Math.random()<0.72) out[s]=pick(bySlot[s]); });
      if(!Object.keys(out).length){ const ks=Object.keys(bySlot); if(ks.length){const rs=pick(ks); out[rs]=pick(bySlot[rs]);} }
      if(preview){ this._previewEquip=out; this._dressMascots(); this._refreshPreviewButtons(); }
      else { this._mojoSaveEquip(out); this._dressMascots(); this.renderShop&&this.renderShop(); this._renderMojoCloset&&this._renderMojoCloset(); }
      this._spinDice();
      if(window.Toast)Toast.show({ic:'🎲',title:'Surprise outfit!',farLeft:true});
    },
    _refreshPreviewButtons(){
      const W=window.MOJO_WARDROBE; if(!W)return;
      const eq=this._effEquip();
      const grid=document.getElementById('shop-grid'); if(!grid)return;
      grid.querySelectorAll('.shop-buy[data-mojo-id]').forEach(btn=>{
        const id=btn.getAttribute('data-mojo-id'), it=W.idx[id]; if(!it)return;
        const on=eq[it.slot]===id;
        btn.className='shop-buy '+(on?'on':'alt'); btn.textContent=on?'✓ On':'Try';
      });
      this._updateKeepBtn();
    },
    _updateKeepBtn(){
      const W=window.MOJO_WARDROBE, owned=this._mojoOwned(), look=this._previewEquip||{};
      const ids=Object.keys(look).map(s=>look[s]).filter(id=>W.idx[id]);
      const unowned=ids.filter(id=>owned.indexOf(id)<0);
      const cost=unowned.reduce((a,id)=>a+(W.idx[id].price||0),0);
      const b=document.getElementById('mojo-keep-btn');
      if(b){ if(!ids.length){b.style.display='none';} else { b.style.display=''; b.textContent = cost>0 ? (this._bux>=cost?`💾 Keep · ${cost} 💵`:'💾 Keep owned') : '💾 Keep look'; } }
      const v=document.getElementById('mojo-look-val');
      if(v){ if(!ids.length){v.textContent='';} else { const ownN=ids.length-unowned.length; v.innerHTML=`This look: ${ownN} owned${unowned.length?` · <b style="color:#f5c518">${unowned.length} new = ${cost} <i class="coin"></i></b>`:''}`; } }
    },
    _spinDice(){ const b=document.querySelector('.mojo-dice-btn'); if(!b)return; b.classList.remove('wiggle'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin'); },
    _armDiceIdle(){
      clearTimeout(this._diceIdleT); clearTimeout(this._diceIdleT2); clearTimeout(this._diceIdleT3);
      const dice=()=>document.querySelector('.mojo-dice-btn');
      const vis=b=>b&&b.offsetParent!==null;
      const play=cls=>{const b=dice(); if(vis(b)){b.classList.remove('spin');b.classList.remove('wiggle');void b.offsetWidth;b.classList.add(cls);}};
      this._diceIdleT=setTimeout(()=>play('wiggle'),20000);
      this._diceIdleT2=setTimeout(()=>play('wiggle'),40000);
      this._diceIdleT3=setTimeout(()=>play('spin'),60000);
    },
    keepPreviewLook(){
      const W=window.MOJO_WARDROBE; if(!W||!this._previewMode||!this._previewEquip)return;
      const look=Object.assign({},this._previewEquip);
      if(!Object.keys(look).length){ this._clearPreview(); this.renderShop&&this.renderShop(); return; }
      let owned=this._mojoOwned();
      const unowned=Object.keys(look).map(s=>look[s]).filter(id=>W.idx[id]&&owned.indexOf(id)<0);
      const cost=unowned.reduce((a,id)=>a+(W.idx[id].price||0),0);
      let boughtN=0;
      if(cost>0 && this._bux>=cost){
        if(cost>50 && !window.confirm(`Buy ${unowned.length} new piece${unowned.length>1?'s':''} for ${cost} 💵?`)) return;
        unowned.forEach(id=>{ this._bux=this._bux-(W.idx[id].price||0); this._logBux(-(W.idx[id].price||0),W.idx[id].name); owned.push(id); boughtN++; });
        this._mojoSaveOwned(owned);
      }
      const finalEq={};
      Object.keys(look).forEach(s=>{ const id=look[s]; if(owned.indexOf(id)>=0){ finalEq[s]=id; this._bumpWear(id); } });
      this._mojoSaveEquip(finalEq);
      this._clearPreview();
      this._dressMascots(); this.renderShop&&this.renderShop(); this._renderMojoCloset&&this._renderMojoCloset();
      if(window.Toast){
        if(boughtN) Toast.show({ic:'✨',title:'Look saved!',sub:`Bought ${boughtN} new piece${boughtN>1?'s':''} · −${cost} 💵`,farLeft:true});
        else if(cost>0) Toast.show({ic:'✨',title:'Saved the pieces you own',sub:`Skipped ${unowned.length} you can't afford yet`,farLeft:true});
        else Toast.show({ic:'✨',title:'Look saved!',farLeft:true});
      }
    },
    _mojoPreviewWithDice(size){
      return `<div class="mojo-mascot-wrap">${this._mojoPreviewMarkup(size)}<button class="mojo-dice-btn" onclick="Cmp.surpriseMojo()" aria-label="Surprise outfit" title="Surprise outfit">🎲</button></div>`;
    },
    equipMojo(id){
      const W=window.MOJO_WARDROBE,it=W&&W.idx[id]; if(!it)return;
      if(this._previewMode){
        const eq=this._previewEquip||(this._previewEquip=Object.assign({},this._mojoEquip()));
        if(eq[it.slot]===id)delete eq[it.slot]; else eq[it.slot]=id;
        this._dressMascots(); this._refreshPreviewButtons();
        return;
      }
      if(this._mojoOwned().indexOf(id)<0)return;
      const eq=this._mojoEquip();
      if(eq[it.slot]===id)delete eq[it.slot]; else {eq[it.slot]=id;this._bumpWear(id);}
      this._mojoSaveEquip(eq); this._dressMascots(); this.renderShop(); this._renderMojoCloset();
    },
    _mojoSaveEquip(o){try{localStorage.setItem('mojo:equip',JSON.stringify(o));}catch(e){}},
    _mojoGearInner(){
      const W=window.MOJO_WARDROBE; if(!W)return'';
      const eq=this._effEquip(),items=[];
      Object.keys(eq).forEach(slot=>{const it=W.idx[eq[slot]];if(!it)return;const s=W.SLOTS[it.slot];if(!s)return;
        if(it.slot==='onesie')items.push({layer:s.layer,svg:this._onesieSVG(eq[slot],it.e)});
        else if(it.slot==='glasses'){const art=(window.MOJO_EYEWEAR_ART||{})[eq[slot]];items.push({layer:s.layer,svg:art||`<text x="50" y="43" font-size="26" text-anchor="middle" dominant-baseline="central">${it.e}</text>`});}
        else if(it.slot==='held'){const art=(window.MOJO_HELD_ART||{})[eq[slot]];items.push({layer:s.layer,svg:art||`<text x="80" y="46" font-size="20" text-anchor="middle" dominant-baseline="central">${it.e}</text><circle cx="80" cy="55" r="6.5" fill="#7a4a25"/><circle cx="80" cy="55" r="3.6" fill="#a86d3d"/>`});}
        else if(it.slot==='hat'){const art=(window.MOJO_HAT_ART||{})[eq[slot]];items.push({layer:s.layer,svg:art||this._emojiHat(it.e,eq[slot],s)});}
        else if(it.slot==='neck'){const art=(window.MOJO_NECK_ART||{})[eq[slot]];items.push({layer:s.layer,svg:art||`<text x="${s.cx}" y="${s.cy}" font-size="${s.z}" text-anchor="middle" dominant-baseline="central">${it.e}</text>`});}
        else if(it.slot==='shoes'){const art=(window.MOJO_SHOE_ART||{})[eq[slot]];items.push({layer:s.layer,svg:art||`<text x="37" y="118" font-size="15" text-anchor="middle" dominant-baseline="central">${it.e}</text><text x="63" y="118" font-size="15" text-anchor="middle" dominant-baseline="central">${it.e}</text>`});}
        else if(it.slot==='shirt'){const art=(window.MOJO_SHIRT_ART||{})[eq[slot]];items.push({layer:s.layer,svg:art||`<text x="${s.cx}" y="${s.cy}" font-size="${s.z}" text-anchor="middle" dominant-baseline="central">${it.e}</text>`});}
        else if(it.slot==='pants'){const art=(window.MOJO_PANTS_ART||{})[eq[slot]];items.push({layer:s.layer,svg:art||`<text x="${s.cx}" y="${s.cy}" font-size="${s.z}" text-anchor="middle" dominant-baseline="central">${it.e}</text>`});}
        else if(it.slot==='face'){const art=(window.MOJO_FACE_ART||{})[eq[slot]];if(art)items.push({layer:s.layer,svg:art});else{const p=(window.MOJO_FACE_POS||{})[eq[slot]]||{x:50,y:49,z:20};items.push({layer:s.layer,svg:`<text x="${p.x}" y="${p.y}" font-size="${p.z}" text-anchor="middle" dominant-baseline="central">${it.e}</text>`});}}
        else items.push({layer:s.layer,svg:`<text x="${s.cx}" y="${s.cy}" font-size="${s.z}" text-anchor="middle" dominant-baseline="central">${it.e}</text>`});
      });
      items.sort((a,b)=>a.layer-b.layer);
      return items.map(o=>o.svg).join('');
    },
    _COSTUME_COL:{'🦖':'#6fae57','🐝':'#f2c200','🦈':'#9fb6c4','🌮':'#e0a64e','🤖':'#8fa3b0','👽':'#8bd17c','⛄':'#e6eef5','🌵':'#5f9e4a','🌭':'#e0954e','🐼':'#ededed','🐯':'#f2a93b','🐔':'#f3e7c0','🐙':'#d77ba8','🌯':'#e2c089','🍩':'#d8a25e','🧁':'#f3c6d6','🍉':'#f2607a','🥑':'#8cae54','🐞':'#d84b3a','👻':'#eef0f5','🐶':'#d6a86a','🐱':'#e8b86a','🐭':'#cfcfcf','🐹':'#e6c79a','🐰':'#f0e3e0','🦊':'#e08a3e','🐻':'#9c6a3f','🐨':'#b8c0c4','🐮':'#f0ead9','🐷':'#f4b9c4','🐸':'#74b84a','🐵':'#b07a4a','🦁':'#e2a23e','🦄':'#f3d6ef','🐴':'#b07a4a','🦓':'#e8e8e8','🦒':'#e8c06a','🐘':'#b6b6c0','🐊':'#6f9e58','🐍':'#7bb06a','🐢':'#6fa05a','🐳':'#6aa6d6','🐬':'#7fb6e0','🐡':'#f0a24a','🦑':'#e0a0b8','🦀':'#e0623e','🐌':'#c9a86a','🕷️':'#4a4a55','🦉':'#b08a5a','🦚':'#4aa0a0','🦥':'#b7a07a','🦦':'#a0825a','🦘':'#c98a4a','🐺':'#8a8a96','🦝':'#9a9aa4','🦢':'#f0f0f5','🍎':'#e0473a','🍊':'#f0913a','🍋':'#f2d23a','🍇':'#8a5aa0','🍓':'#e0473a','🍍':'#e0c04a','🥥':'#b07a4a','🍅':'#e0473a','🍆':'#8a5aa0','🥦':'#5f9e4a','🌶️':'#d8423a','🥔':'#d2b07a','🧀':'#f0c84a','🥚':'#f0ead9','🥞':'#e0a85a','🥓':'#e07a8a','🍟':'#f0b84a','🍣':'#f0a07a','🍜':'#e0b06a','🍪':'#c89a5a'},
    _costumeColor(e){return this._COSTUME_COL[e]||'#c9a36a';},
    _shade(hex,amt){try{let h=hex.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);let r=Math.max(0,Math.min(255,(n>>16)+amt)),g=Math.max(0,Math.min(255,((n>>8)&255)+amt)),b=Math.max(0,Math.min(255,(n&255)+amt));return '#'+((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');}catch(e){return hex;}},
    // Emoji hats used to float above the crown as a bare picture. This seats them so they read
    // as worn: real headwear (top hat, crown, cap...) drops onto the crown with a contact shadow;
    // creature/object hats get a fitted cap base hugging the head, tinted to their theme colour,
    // with the emoji as the topper. Head center is (50,40) r22, so the crown contour is ~y18–28.
    _HAT_SHAPED:{h_top:1,h_cap:1,h_sun:1,h_grad:1,h_hard:1,h_crown:1,h_helm:1,h_cow:1,h_party:1,h_pump:1,h_ghost:1,h_dino:1,h_dragon:1,h_rain:1,h_umb:1,h_brain:1,h_tree:1,h_uni:1,h_rocket:1,h_star:1,h_moon:1,h_shine:1},
    _emojiHat(e,id,s){
      if(this._HAT_SHAPED[id]){
        return `<path d="M31 26 Q50 32 69 26" fill="none" stroke="rgba(0,0,0,0.30)" stroke-width="4.5" stroke-linecap="round"/>`
          +`<text x="50" y="18" font-size="30" text-anchor="middle" dominant-baseline="central">${e}</text>`;
      }
      const c=this._costumeColor(e),dk=this._shade(c,-42),lt=this._shade(c,30);
      return `<g style="pointer-events:none">`
        +`<path d="M31 33 Q50 37 69 33" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="3" stroke-linecap="round"/>`
        +`<path d="M31 28 Q31 12 50 11 Q69 12 69 28 Q50 33 31 28 Z" fill="${c}" stroke="${dk}" stroke-width="1"/>`
        +`<path d="M32 15 Q50 11.5 68 15 Q50 19 32 15 Z" fill="${lt}" opacity="0.5"/>`
        +`<path d="M29 27 Q50 32 71 27 L71 30.5 Q50 35.5 29 30.5 Z" fill="${dk}"/>`
        +`<text x="50" y="18" font-size="19" text-anchor="middle" dominant-baseline="central">${e}</text>`
        +`</g>`;
    },
    _onesieSVG(id,e){const art=(window.MOJO_COSTUME_ART||{})[id];return art||this._genericOnesie(e);},
    _genericOnesie(e){
      const c=this._costumeColor(e),dk=this._shade(c,-34),lt=this._shade(c,28);
      return `<g class="mojo-onesie" style="pointer-events:none">`
        +`<path d="M28 61 Q28 56 50 56 Q72 56 72 61 L75 102 Q75 111 50 111 Q25 111 25 102 Z" fill="${c}" stroke="${dk}" stroke-width="1"/>`+`<rect x="76.5" y="56" width="9.5" height="17" rx="4.7" fill="${c}" stroke="${dk}" stroke-width="1"/><rect x="14" y="56" width="9.5" height="17" rx="4.7" fill="${c}" stroke="${dk}" stroke-width="1"/><path d="M65 61.5 Q75 54 85 63 Q89 71.5 81 75.5 Q72 75 65.5 70 Z" fill="${c}" stroke="${dk}" stroke-width="1"/><path d="M35 61.5 Q25 54 15 63 Q11 71.5 19 75.5 Q28 75 34.5 70 Z" fill="${c}" stroke="${dk}" stroke-width="1"/>`
        +`<path d="M28 61 Q28 56 50 56 Q72 56 72 61 L72 66 Q50 61 28 66 Z" fill="${lt}" opacity="0.55"/>`
        +`<line x1="50" y1="58" x2="50" y2="108" stroke="${dk}" stroke-width="1.3" opacity="0.6"/>`
        +`<circle cx="50" cy="72" r="1.4" fill="${dk}"/><circle cx="50" cy="84" r="1.4" fill="${dk}"/><circle cx="50" cy="96" r="1.4" fill="${dk}"/>`
        +`<path d="M26 42 Q22 11 50 11 Q78 11 74 42" fill="none" stroke="${c}" stroke-width="9.5" stroke-linecap="round"/>`
        +`<path d="M26 42 Q22 11 50 11 Q78 11 74 42" fill="none" stroke="${lt}" stroke-width="3" stroke-linecap="round" opacity="0.5"/>`
        +`<circle cx="32" cy="14" r="6" fill="${c}" stroke="${dk}" stroke-width="0.8"/><circle cx="68" cy="14" r="6" fill="${c}" stroke="${dk}" stroke-width="0.8"/>`
        +`<circle cx="32" cy="14" r="2.6" fill="${dk}" opacity="0.55"/><circle cx="68" cy="14" r="2.6" fill="${dk}" opacity="0.55"/>`
        +`<circle cx="50" cy="82" r="9" fill="#fff" opacity="0.92"/>`
        +`<text x="50" y="82.5" font-size="13" text-anchor="middle" dominant-baseline="central">${e}</text>`
        +`</g>`;
    },
    _dressMascots(){
      const inner=this._mojoGearInner();
      document.querySelectorAll('.cmp-beaver').forEach(svg=>{
        const old=svg.querySelector('.mojo-gear'); if(old)old.remove();
        if(inner){try{svg.insertAdjacentHTML('beforeend',`<g class="mojo-gear" style="pointer-events:none">${inner}</g>`);}catch(e){}}
      });
    },
    _mojoPreviewMarkup(size){
      if(!this._beaverInner)this._beaverInner=((document.querySelector('.cmp-beaver-big')||{}).innerHTML)||((document.querySelector('.cmp-beaver')||{}).innerHTML)||'';
      return `<svg class="cmp-beaver" viewBox="0 0 100 130" width="${size}" height="${Math.round(size*1.3)}" xmlns="http://www.w3.org/2000/svg">${this._beaverInner}<g class="mojo-gear" style="pointer-events:none">${this._mojoGearInner()}</g></svg>`;
    },
    _wardrobeThumb(id,size){
      const W=window.MOJO_WARDROBE, it=W&&W.idx[id]; if(!it)return '';
      size=size||44;
      let art=null;
      if(it.slot==='onesie') art=this._onesieSVG?this._onesieSVG(id,it.e):null;
      else { const m={hat:window.MOJO_HAT_ART,neck:window.MOJO_NECK_ART,shoes:window.MOJO_SHOE_ART,shirt:window.MOJO_SHIRT_ART,pants:window.MOJO_PANTS_ART,glasses:window.MOJO_EYEWEAR_ART,held:window.MOJO_HELD_ART,face:window.MOJO_FACE_ART}[it.slot]; art=m&&m[id]; if(!art&&it.slot==='hat')art=this._emojiHat(it.e,id,W.SLOTS.hat); }
      if(!art) return `<span class="mojo-thumb-e" style="font-size:${Math.round(size*0.6)}px;line-height:1">${it.e}</span>`;
      const vb={hat:'19 -5 62 42',neck:'30 48 40 40',shirt:'12 50 76 64',pants:'22 88 56 32',shoes:'49.6 96 37 30',glasses:'27 32 46 24',held:'69 18 32 38',face:'30 36 40 26'}[it.slot]||'8 4 84 122';
      const behind = it.slot==='shoes' ? '' : it.slot==='onesie' ? (this._beaverInner||'') : `<g opacity="0.2" fill="#8b7565"><ellipse cx="35" cy="116" rx="11.5" ry="6.5"/><ellipse cx="65" cy="116" rx="11.5" ry="6.5"/><rect x="30" y="95" width="15" height="19" rx="6.5"/><rect x="55" y="95" width="15" height="19" rx="6.5"/><path d="M26 64 Q50 53 74 64 Q77 73 71 85 Q66 97 62 105 L38 105 Q34 97 29 85 Q23 73 26 64 Z"/><path d="M65 61.5 Q75 54 85 63 Q89 71.5 81 75.5 Q72 75 65.5 70 Z"/><path d="M35 61.5 Q25 54 15 63 Q11 71.5 19 75.5 Q28 75 34.5 70 Z"/><rect x="76.5" y="53" width="9.5" height="20" rx="4.7"/><rect x="14" y="53" width="9.5" height="20" rx="4.7"/><circle cx="81.3" cy="50" r="7"/><circle cx="18.7" cy="50" r="7"/><path d="M28 40 Q28 18 50 18 Q72 18 72 40 Q72 58 50 61 Q28 58 28 40 Z"/></g>`;
      return `<svg class="mojo-thumb-svg" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${behind}${art}</svg>`;
    },
    buyMojo(id){
      const W=window.MOJO_WARDROBE,it=W&&W.idx[id]; if(!it)return;
      const owned=this._mojoOwned();
      if(owned.indexOf(id)>=0){this.equipMojo(id);return;}
      if(this._bux<it.price){Toast.show({ic:'💵',title:'Not enough Bux',sub:`${it.name} costs ${it.price} Bux — earn a few more.`,farLeft:true});return;}
      this._bux=this._bux-it.price;
      this._onSpend();
      this._logBux(-it.price,it.name);
      owned.push(id); this._mojoSaveOwned(owned);
      const eq=this._mojoEquip(); eq[it.slot]=id; this._mojoSaveEquip(eq); this._bumpWear(id);
      this._dressMascots(); this.renderShop();
      Toast.show({ic:'🎉',title:`Mojo got the ${it.name}!`,sub:'Equipped instantly — looking sharp.',farLeft:true});
    },
    _wearCounts(){try{return JSON.parse(localStorage.getItem('mojo:wearcount')||'{}');}catch(e){return{};}},
    _bumpWear(id){const c=this._wearCounts();c[id]=(c[id]||0)+1;try{localStorage.setItem('mojo:wearcount',JSON.stringify(c));}catch(e){}},
    unequipSlot(slot){
      if(this._previewMode){ const eq=this._previewEquip||(this._previewEquip=Object.assign({},this._mojoEquip())); delete eq[slot]; this._dressMascots(); this.renderShop&&this.renderShop(); this._renderMojoCloset(); return; }
      const eq=this._mojoEquip();delete eq[slot];this._mojoSaveEquip(eq);this._dressMascots();this.renderShop();this._renderMojoCloset();
    },
    _shopCatList(){
      const list=[];
      if(typeof STICKER_SHOP!=='undefined')STICKER_SHOP.forEach((c,i)=>list.push({type:'sticker',ic:c.ic,name:c.name,si:i}));
      const W=window.MOJO_WARDROBE; if(W)W.groups.forEach(g=>g.cats.forEach(c=>list.push({type:'mojo',ic:(c.name.match(/^\S+/)||['🎩'])[0],name:c.name,slot:c.slot,items:c.items})));
      return list;
    },
    _renderBuxLog(){
      const wrap=document.querySelector('#view-me .me-wrap'); if(!wrap)return;
      let sec=document.getElementById('me-buxlog');
      if(!sec){sec=document.createElement('div');sec.className='me-section';sec.id='me-buxlog';wrap.appendChild(sec);}
      const log=this._buxLog().slice(0,15);
      const day=t=>{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate();};
      sec.innerHTML=`<div class="me-section-hdr">Bux History</div>`+(log.length
        ? `<div class="me-buxlog-list">`+log.map(e=>`<div class="me-buxlog-row"><span class="me-buxlog-lbl">${String(e.l||'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}</span><span class="me-buxlog-day">${day(e.t)}</span><span class="me-buxlog-amt ${e.d>=0?'plus':'minus'}">${e.d>=0?'+':''}${e.d} <i class="coin"></i></span></div>`).join('')+`</div>`
        : `<div class="mojo-equipped-empty">No Bux activity yet — earn some in the Music Dojo!</div>`);
    },
    _renderMojoCloset(){
      const wrap=document.querySelector('#view-me .me-wrap'); if(!wrap)return;
      const W=window.MOJO_WARDROBE; if(!W)return;
      let sec=document.getElementById('me-mojo');
      if(!sec){sec=document.createElement('div');sec.className='me-section';sec.id='me-mojo';wrap.insertBefore(sec,wrap.children[1]||null);}
      const owned=this._mojoOwned(),eq=this._effEquip();
      const worn=Object.keys(eq).map(s=>eq[s]).filter(id=>W.idx[id]);
      let h=`<div class="me-section-hdr">Mojo’s Closet</div><div class="mojo-closet-layout"><div class="mojo-closet-left">${this._mojoPreviewWithDice(140)}</div><div class="mojo-closet-right"><div class="mojo-equipped">`;
      if(!worn.length)h+=`<div class="mojo-equipped-empty">Nothing on yet — tap items below to dress up Mojo.</div>`;
      else worn.forEach(id=>{const it=W.idx[id];h+=`<div class="mojo-eq-item"><button class="mojo-own worn" onclick="Cmp.unequipSlot('${it.slot}')" title="${it.name}">${this._wardrobeThumb(id,44)}</button><button class="mojo-eq-x" onclick="Cmp.unequipSlot('${it.slot}')" title="Take off ${it.name}">✕</button></div>`;});
      h+=`</div>`;
      if(owned.length){
        const wc=this._wearCounts();
        const ownedSet=owned.filter(id=>W.idx[id]);
        const cats=[]; W.groups.forEach(g=>g.cats.forEach(c=>cats.push(c)));
        const col=this._closetCollapsed||(this._closetCollapsed={});
        h+='<div class="mojo-closet-cats">'+cats.map(c=>{
          const ids=ownedSet.filter(id=>W.idx[id].slot===c.slot).sort((a,b)=>(wc[b]||0)-(wc[a]||0));
          if(!ids.length)return '';
          const cl=col[c.slot]?' collapsed':'';
          return `<div class="mojo-closet-cat${cl}"><button class="mojo-cat-lbl" onclick="Cmp.toggleClosetCat('${c.slot}')"><span class="mojo-cat-caret">▾</span>${c.name}<span class="mojo-cat-ct">${ids.length}</span></button><div class="mojo-closet-grid">`+ids.map(id=>{const it=W.idx[id];const on=eq[it.slot]===id;return `<button class="mojo-own${on?' worn':''}" onclick="Cmp.equipMojo('${id}')" title="${it.name}">${this._wardrobeThumb(id,40)}${on?'<span class="mojo-own-tick">✓</span>':''}</button>`;}).join('')+`</div></div>`;
        }).join('')+'</div>';
      }
      else h+=`<div class="me-board-empty">Mojo’s closet is empty.<br><button onclick="Cmp.navTo('shop')">Go shopping</button></div>`;
      h+=`</div></div>`;
      sec.innerHTML=h;
    }
  });

  // Shop = two clear sections: Stickers and Mojo's Clothes (with grouped sub-tabs)
  Cmp.shopSection=function(s){ if(this._shopSection===s)return; this._shopSection=s; this._shopSub=0; this.renderShop(); };
  Cmp.shopSub=function(i){ this._shopSub=i; this.renderShop(); };
  Cmp.shopCategory=function(i){ this._shopSub=i; this.renderShop(); };
  Cmp._clothesCats=function(){ const W=window.MOJO_WARDROBE,out=[]; if(W)W.groups.forEach(g=>g.cats.forEach(c=>out.push({group:g.name,ic:(c.name.match(/^\S+/)||['🎩'])[0],label:c.name.replace(/^\S+\s/,''),slot:c.slot,items:c.items}))); return out; };
  Cmp.toggleClosetCat=function(slot){ const c=this._closetCollapsed||(this._closetCollapsed={}); c[slot]=!c[slot]; this._renderMojoCloset(); };
