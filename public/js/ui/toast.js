// Mojo Studios: toast messages (and the mascot speech bubble).

// ─────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────

// Emoji passed by callers -> line icon from the sprite in index.html (anything else shows as text)
const TOAST_IC={'⚠':'warn','⚠️':'warn','🚫':'x','🎲':'dice','🗑':'trash','💣':'trash','🎼':'staff','📋':'clip','⧉':'clip','🎵':'note','⏱':'metro','🥁':'drum',
  '😏':'star','🎉':'star','🥋':'star','🎯':'star','🕐':'clock','🔢':'count','🔁':'loop','👆':'edit','✏️':'edit','🗣️':'voice','🔠':'abc','🔊':'sound',
  '📏':'staff','🎚️':'staff','📂':'folder','💾':'save','✓':'check','↩':'undo','⬆️':'up','⬇️':'down'};
const toastIc=ic=>TOAST_IC[ic]?`<svg class="ic" aria-hidden="true"><use href="#i-${TOAST_IC[ic]}"/></svg>`:ic;

export const Toast = {
  _anchor: null,
  _active: [],
  show({ic='🎵',title='',sub='',type='',cat='',farLeft=false}){
    // Phase 5: Mascot speech-bubble mode. Find FIRST visible mascot in DOM.
    let mascot=null;
    const candidates=document.querySelectorAll('.cmp-mascot-slot .cmp-beaver, .cmp-mascot-slot .cmp-giraffe, .cmp-conductor .cmp-beaver');
    for(const c of candidates){
      if(c.offsetParent!==null && c.getBoundingClientRect().width>0){mascot=c;break;}
    }
    if(!mascot){return;}
    // Replacement rule: a new toast removes ALL existing toasts EXCEPT in the
    // special beat↔counting pair, which is allowed to coexist side-by-side.
    this._active=this._active.filter(x=>x.el.isConnected);
    this._active=this._active.filter(x=>{
      const pair=(cat==='beat'&&x.cat==='counting')||(cat==='counting'&&x.cat==='beat');
      if(pair)return true;
      try{x.el.remove();}catch(e){}
      return false;
    });
    const el=document.createElement('div');
    el.className=`toast bubble${type==='e'?' e':type==='s'?' s':''}`;
    el.innerHTML=`<span class="t-ic">${toastIc(ic)}</span><div class="t-body"><div class="t-title" style="white-space:nowrap">${title}</div><div class="t-sub">${sub}</div></div>`;
    el.style.position='fixed';
    el.style.width='auto';
    el.style.maxWidth='min(400px,92vw)';
    el.style.zIndex='9999';
    el.style.pointerEvents='none';
    el.style.left='-9999px';el.style.top='-9999px';
    el.style.boxSizing='border-box';
    el.dataset.toastV='v5';
    document.body.appendChild(el);
    const tr=el.getBoundingClientRect();
    // Get BOTH mascot SVG rect and parent slot rect; use leftmost edge as the anchor
    // so transformed/laying-down beavers don't fool the math.
    const slotEl = mascot.closest('.cmp-mascot-slot') || mascot.closest('.cmp-conductor') || mascot;
    const mr = mascot.getBoundingClientRect();
    const sr = slotEl.getBoundingClientRect();
    const mascotLeft = Math.min(mr.left, sr.left);
    const mascotRight = Math.max(mr.right, sr.right);
    const mascotTop = Math.min(mr.top, sr.top);
    const mascotHeight = Math.max(mr.bottom, sr.bottom) - mascotTop;
    const r = {left:mascotLeft, right:mascotRight, top:mascotTop, height:mascotHeight, width:mascotRight-mascotLeft};
    const VW=window.innerWidth, VH=window.innerHeight;
    const GAP=90;
    const PAD=8;
    // Decide side based on actual room available
    const roomLeft = r.left - PAD;
    const roomRight = VW - r.right - PAD;
    let side, L, T;
    if(roomLeft >= tr.width + GAP){
      side='bub-left';
      L=r.left - tr.width - GAP;
      T=r.top + r.height/2 - tr.height/2;
    } else if(roomRight >= tr.width + GAP){
      side='bub-right';
      L=r.right + GAP;
      T=r.top + r.height/2 - tr.height/2;
    } else {
      side='bub-up';
      L=r.left + r.width/2 - tr.width/2;
      T=r.top - GAP - tr.height;
    }
    // (Mascot-clearance is enforced as an absolute final rule below.)
    if(side==='bub-right' && L < r.right + 60) L = r.right + 60;
    // Stack additional toasts vertically (above first)
    const slot=this._active.length;
    if(slot>=1) T -= slot*(tr.height+10);
    // Final clamp to viewport
    L=Math.max(PAD,Math.min(VW-tr.width-PAD,L));
    T=Math.max(PAD,Math.min(VH-tr.height-PAD,T));
    // ABSOLUTE RULE — a toast must NEVER cover the mascot, no matter how much text it holds.
    // The mascot art bleeds left of its measured box AND bobs slightly, so its reported edge
    // can't be trusted as the limit. Enforce a hard ceiling: the toast's right edge (plus tail)
    // can never pass 76% of the viewport width — always left of the mascot, which lives in the
    // rightmost ~16%. If the measured mascot edge is even further left, respect that too. This
    // runs last, so nothing can override it.
    if(side==='bub-left'){
      const TAIL=24;
      const capRight=VW*0.76;
      const rectLeft=(r.left>PAD && r.left<VW)?r.left:VW;
      const safeRight=Math.min(capRight,rectLeft)-TAIL;
      if(L+tr.width > safeRight) L=Math.max(PAD, safeRight - tr.width);
    }
    el.classList.add(side);
    el.style.left=L+'px';
    el.style.top=T+'px';
    this._active.push({el,cat});
    this._speak(title,sub);
    setTimeout(()=>{el.style.animation='t-out .28s ease-in forwards';setTimeout(()=>el.remove(),280);},5200);
  },
  muted:false,
  _voice:null,
  _pickVoice(){
    try{
      const vs=(window.speechSynthesis&&window.speechSynthesis.getVoices())||[];
      if(!vs.length)return null;
      // Prefer deeper, resonant English male voices for the "wise master" feel
      const pref=['Daniel','Arthur','Aaron','Fred','Rishi','Albert','Google UK English Male','Microsoft Guy'];
      for(const name of pref){ const v=vs.find(x=>x.name&&x.name.toLowerCase().includes(name.toLowerCase())); if(v)return v; }
      const enMale=vs.find(x=>/^en/i.test(x.lang)&&/male|daniel|arthur|fred|aaron|guy|alex|albert/i.test(x.name));
      if(enMale)return enMale;
      const en=vs.find(x=>/^en/i.test(x.lang));
      return en||vs[0];
    }catch(e){return null;}
  },
  _speak(title,sub){
    try{
      if(this.muted||!('speechSynthesis'in window))return;
      const strip=h=>{const d=document.createElement('div');d.innerHTML=String(h).replace(/<br\s*\/?>/gi,'. ');return (d.textContent||'').replace(/\s+/g,' ').trim();};
      const text=[strip(title),strip(sub)].filter(Boolean).join('. ');
      if(!text)return;
      const synth=window.speechSynthesis;
      try{synth.resume();}catch(e){}
      synth.cancel();
      const u=new SpeechSynthesisUtterance(text);
      const v=this._voice||(this._voice=this._pickVoice());
      if(v)u.voice=v;
      u.lang=(v&&v.lang)||'en-US';
      u.pitch=0.6;  // deep
      u.rate=0.86;  // slow, deliberate
      u.volume=1;
      synth.speak(u);
    }catch(e){}
  },
};

window.Toast = Toast; // also global: inline onclick="..." handlers and other scripts use it
