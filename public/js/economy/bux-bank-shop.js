// Mojo Studios: Bux currency, savings bank and the Shop.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  // ---- Bux currency + Sticker Shop ----
  get _bux(){ try{const v=localStorage.getItem('melodia:bux'); return v==null?500:(parseInt(v,10)||0);}catch(e){return 0;} },
  set _bux(v){ try{localStorage.setItem('melodia:bux',String(Math.max(0,Math.floor(v))));}catch(e){} this._refreshBux(); },
  _refreshBux(){ const n=this._bux; document.querySelectorAll('.cmp-bux-n').forEach(el=>el.textContent=n); },
  addBux(n,label,opts){ opts=opts||{}; this._bux=this._bux+n; if(n)this._logBux(n,label||'Earned'); if(n>0&&!opts.silent){ try{ Toast.show({ic:opts.ic||'💵',title:opts.title||('+'+n+' Bux!'),sub:opts.sub||label||'Earned',farLeft:true}); }catch(e){} } },
  // ---- Savings bank: daily-compounding interest (teaches APY / compound interest) ----
  // Rate is classroom-wide (global key); accrual + streak are per-student (melodia: keys, namespaced).
  _bankRate(){ return 0.005; },
  // Daily "lock-in": interest posts at the end of the local day. A live countdown motivates kids
  // to earn/save more before it, since the interest is figured on their balance when time runs out.
  _msToLockIn(){ const n=new Date(); const mid=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,0,0,0,0); return Math.max(0, mid-n); },
  _fmtCountdown(ms){ const s=Math.floor(ms/1000), h=Math.floor(s/3600), m=Math.floor((s%3600)/60), sec=s%60; if(h>0) return h+'h '+m+'m'; if(m>0) return m+'m '+String(sec).padStart(2,'0')+'s'; return sec+'s'; },
  _bankProjected(){ const streak=parseInt(localStorage.getItem('melodia:bankStreak'),10)||0; const carry=parseFloat(localStorage.getItem('melodia:bankCarry'))||0; return Math.floor(this._bux*this._effRate(this._bux,streak+1)+carry); },
  _bankTick(){
    const el=document.getElementById('bank-timer');
    if(!el){ if(this._bankTimerIv){clearInterval(this._bankTimerIv);this._bankTimerIv=null;} return; }
    if(this._bankDay && this._todayStr()!==this._bankDay){ clearInterval(this._bankTimerIv); this._bankTimerIv=null; try{this._accrueInterest();}catch(e){} return; } // day rolled over → lock it in
    el.textContent=this._fmtCountdown(this._msToLockIn());
    const amt=document.getElementById('bank-lock-amt'); if(amt) amt.textContent='+'+this._bankProjected();
  },
  _bankStartTimer(){ if(this._bankTimerIv)clearInterval(this._bankTimerIv); this._bankDay=this._todayStr(); this._bankTick(); this._bankTimerIv=setInterval(()=>this._bankTick(), 1000); },
  _bankAPY(){ const r=this._bankRate(); return Math.round((Math.pow(1+r,365)-1)*100); },
  _apyOf(r){ return Math.round((Math.pow(1+r,365)-1)*100); },
  // Real-bank style: the bigger the balance, the higher the rate multiplier.
  _bankTiers:[{min:0,name:'Starter',mult:1,ic:'🌱'},{min:200,name:'Saver',mult:1.5,ic:'🐣'},{min:500,name:'Silver',mult:2,ic:'🥈'},{min:1000,name:'Gold',mult:2.5,ic:'🥇'},{min:2500,name:'Platinum',mult:3,ic:'💎'}],
  _tierFor(bal){ let t=this._bankTiers[0]; for(let i=0;i<this._bankTiers.length;i++){ if(bal>=this._bankTiers[i].min)t=this._bankTiers[i]; } return t; },
  // Effective daily rate = base × balance-tier × (1 + streak bonus), hard-capped so it can't run away.
  _effRate(bal,streak){ const base=this._bankRate(); const mult=this._tierFor(bal).mult; const sb=Math.min(Math.max(streak,0),30)*0.02; return Math.min(base*mult*(1+sb), 0.03); },
  _bankDaysBetween(a,b){ const pa=a.split('-').map(Number),pb=b.split('-').map(Number); return Math.floor((Date.UTC(pb[0],pb[1]-1,pb[2])-Date.UTC(pa[0],pa[1]-1,pa[2]))/86400000); },
  _accrueInterest(silent){
    try{
      const today=this._todayStr();
      let last=localStorage.getItem('melodia:bankLast');
      // First accrual — and a one-time migration from older builds that stamped "today" and paid
      // nothing — keeps the existing anchor or starts today.
      if(!localStorage.getItem('melodia:bankInit')){
        localStorage.setItem('melodia:bankInit','1');
        last = last || today;
        localStorage.setItem('melodia:bankLast', last);
      }
      if(!last){ last=today; localStorage.setItem('melodia:bankLast',today); }
      let days=this._bankDaysBetween(last,today);
      if(days<=0) return 0;
      if(days>366) days=366;
      let bal=this._bux;
      let carry=parseFloat(localStorage.getItem('melodia:bankCarry'))||0;
      let streak=parseInt(localStorage.getItem('melodia:bankStreak'),10)||0;
      let paid=0;
      // Day by day so the tier (balance-based) and streak bonus update as they grow.
      for(let d=0; d<days; d++){
        streak++;
        const gross=bal*this._effRate(bal,streak)+carry;
        const whole=Math.floor(gross);
        carry=gross-whole;
        if(whole>0){ bal+=whole; paid+=whole; }
      }
      localStorage.setItem('melodia:bankCarry',String(carry));
      localStorage.setItem('melodia:bankLast',today);
      localStorage.setItem('melodia:bankStreak',String(streak));
      if(paid>0){
        this._bux=bal;
        this._logBux(paid,'🏦 Savings interest');
        localStorage.setItem('melodia:bankTotal',String((parseInt(localStorage.getItem('melodia:bankTotal'),10)||0)+paid));
        try{ let led=JSON.parse(localStorage.getItem('melodia:bankLedger')||'[]')||[]; led.push({d:today, t:Date.now(), amt:paid, bal:bal, days:days}); if(led.length>60) led=led.slice(led.length-60); localStorage.setItem('melodia:bankLedger',JSON.stringify(led)); }catch(e){}
        if(!silent){ try{ const _pi=paid; setTimeout(function(){ try{Toast.show({ic:'🏦',title:'+'+_pi+' Bux interest!',sub:'Your savings grew while you were away!',farLeft:true});}catch(e){} },750); }catch(e){} }
      }
      this._renderBank&&this._renderBank();
      return paid;
    }catch(e){ return 0; }
  },
  _onSpend(){
    try{ localStorage.setItem('melodia:bankStreak','0'); localStorage.setItem('melodia:bankSpendDay',this._todayStr()); }catch(e){}
    this._renderBank&&this._renderBank();
  },
  _bankStatementHTML(){
    let led=[]; try{ led=JSON.parse(localStorage.getItem('melodia:bankLedger')||'[]')||[]; }catch(e){ led=[]; }
    if(!led.length) return `<div class="bank-stmt"><div class="bank-stmt-hd">📄 Interest Statement</div><div class="bank-stmt-empty">No interest paid yet. Save your Bux and check back tomorrow!</div></div>`;
    const MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const parts=e=>{
      if(e.t){ const dt=new Date(e.t); let h=dt.getHours(); const m=dt.getMinutes(); const ap=h<12?'AM':'PM'; h=h%12||12; return {ds:MO[dt.getMonth()]+' '+dt.getDate(), ts:h+':'+String(m).padStart(2,'0')+' '+ap}; }
      const p=String(e.d).split('-'); return {ds:MO[(parseInt(p[1],10)||1)-1]+' '+(p[2]||''), ts:''};
    };
    const rows=led.slice().reverse().map(e=>{ const pt=parts(e); return `<div class="bank-stmt-row"><span class="bank-stmt-d">${pt.ds}${pt.ts?`<span class="bank-stmt-tm">${pt.ts}</span>`:''}</span><span class="bank-stmt-days">${e.days>1?('over '+e.days+' days'):'daily'}</span><span class="bank-stmt-amt">+<i class="coin"></i> ${e.amt}</span><span class="bank-stmt-bal"><i class="coin"></i> ${e.bal}</span></div>`; }).join('');
    const total=led.reduce((s,e)=>s+(e.amt||0),0);
    return `<div class="bank-stmt"><div class="bank-stmt-hd">📄 Interest Statement <span class="bank-stmt-total">💰 ${total} total</span></div>`
      +`<div class="bank-stmt-cols"><span>Date &amp; time</span><span>Period</span><span>Interest</span><span>Balance</span></div>`
      +`<div class="bank-stmt-list">${rows}</div></div>`;
  },
  _renderBank(){
    const wrap=document.querySelector('#view-me .me-wrap'); if(!wrap) return;
    let sec=document.getElementById('me-bank');
    if(!sec){ sec=document.createElement('div'); sec.className='me-section'; sec.id='me-bank'; const mojo=document.getElementById('me-mojo'); wrap.insertBefore(sec, mojo||wrap.children[1]||null); }
    const bal=this._bux;
    const streak=parseInt(localStorage.getItem('melodia:bankStreak'),10)||0;
    const total=parseInt(localStorage.getItem('melodia:bankTotal'),10)||0;
    const carry=parseFloat(localStorage.getItem('melodia:bankCarry'))||0;
    const tiers=this._bankTiers, tier=this._tierFor(bal);
    const eff=this._effRate(bal,streak+1), eff100=Math.round(eff*1000)/10;
    const next=Math.floor(bal*eff+carry);
    const ladder=tiers.map(t=>{ const have=bal>=t.min, cur=(t===tier); const right=cur?'⭐ You are here':(have?'✓ unlocked':('save '+(t.min-bal)+' more')); return `<div class="bank-tier${cur?' on':''}"><span class="bank-tier-n">${t.ic} ${t.name}</span><span class="bank-tier-m">${right}</span></div>`; }).join('');
    sec.innerHTML=`<div class="me-section-hdr">Savings Bank</div><div class="bank-card">`
      +`<div class="bank-tierhero"><span class="bank-tierbadge">${tier.ic} ${tier.name}</span><span class="bank-tierrate"><i class="coin"></i> ${bal}</span></div>`
      +`<div class="bank-lock"><div class="bank-lock-top">⏰ Interest locks in in <b id="bank-timer">${this._fmtCountdown(this._msToLockIn())}</b></div>`
      +`<div class="bank-lock-mid">You'll earn <span class="bank-lock-amt" id="bank-lock-amt">+${next}</span> Bux when it locks in</div>`
      +`<div class="bank-lock-tip">💡 The more Bux you save before the timer ends, the more you earn!</div></div>`
      +`<div class="bank-grid"><div class="bank-stat"><div class="bank-stat-n">🔥 ${streak}</div><div class="bank-stat-l">day saving streak</div></div>`
      +`<div class="bank-stat"><div class="bank-stat-n">💰 ${total}</div><div class="bank-stat-l">earned by saving</div></div>`
      +`<div class="bank-stat"><div class="bank-stat-n">📈 ${eff100}%</div><div class="bank-stat-l">grows each day</div></div></div>`
      +`<div class="bank-ladder-hd">Saving levels — the more you save, the faster it grows</div>`
      +`<div class="bank-ladder">${ladder}</div>`
      +`<div class="bank-note">Money you <b>don't spend</b> grows a little every day — and the more you save, the faster it grows. That's called <b>compound interest</b>! Keep your saving streak going for a bonus.</div>`
      +this._bankStatementHTML()
      +`</div>`;
    this._bankStartTimer&&this._bankStartTimer();
  },
  _buxLog(){ try{return JSON.parse(localStorage.getItem('melodia:buxlog')||'[]');}catch(e){return [];} },
  _logBux(d,l){ try{const a=this._buxLog();a.unshift({t:Date.now(),d:d,l:String(l).slice(0,48)});localStorage.setItem('melodia:buxlog',JSON.stringify(a.slice(0,50)));}catch(e){} },
  _ownedStickers(){ try{return JSON.parse(localStorage.getItem('melodia:stickers')||'[]');}catch(e){return [];} },
  _shopCat:0,
  shopPrice(i){ return 10+(i%5)*10; },
  renderShop(){
    this._refreshBux();
    const cats=document.getElementById('shop-cats'), grid=document.getElementById('shop-grid');
    if(!cats||!grid||typeof STICKER_SHOP==='undefined')return;
    if(this._shopCat>=STICKER_SHOP.length)this._shopCat=0;
    cats.innerHTML=STICKER_SHOP.map((c,ci)=>`<button class="shop-cat${ci===this._shopCat?' on':''}" onclick="Cmp.shopCategory(${ci})"><span>${c.ic}</span><span>${c.name}</span></button>`).join('');
    const cat=STICKER_SHOP[this._shopCat]; if(!cat){grid.innerHTML='';return;}
    const owned=this._ownedStickers();
    grid.innerHTML=cat.items.map((it,i)=>{
      const id=cat.id+i, price=this.shopPrice(i), own=owned.indexOf(id)>=0;
      const action=own?`<span class="shop-owned">✓ Owned</span>`:`<button class="shop-buy" onclick="Cmp.buySticker('${id}',${price})"><span><i class="coin"></i></span>${price}</button>`;
      const tilt=((i*53)%15)-7;
      return `<div class="shop-card"><div class="shop-card-emoji" style="transform:rotate(${tilt}deg)">${StickerArt.svg(id,it[0],price,cat.id,84)}</div><div class="shop-card-name">${it[1]}</div>${action}</div>`;
    }).join('');
  },
  shopCategory(ci){ this._shopCat=ci; this.renderShop(); },
  buySticker(id,price){
    if(this._ownedStickers().indexOf(id)>=0)return;
    if(this._bux<price){ Toast.show({ic:'💵',title:'Not enough Bux',sub:`That sticker costs ${price} Bux — earn a few more and come back.`,farLeft:true}); return; }
    this._bux=this._bux-price;
    this._onSpend();
    let snm='Sticker'; try{STICKER_SHOP.forEach(c=>c.items.forEach((it,i)=>{if(c.id+i===id)snm=it[1];}));}catch(e){}
    this._logBux(-price,snm+' sticker');
    const o=this._ownedStickers(); o.push(id); try{localStorage.setItem('melodia:stickers',JSON.stringify(o));}catch(e){}
    this.renderShop();
    Toast.show({ic:'🎉',title:'Sticker unlocked!',sub:"It's yours — added to your collection.",farLeft:true});
  },
});
