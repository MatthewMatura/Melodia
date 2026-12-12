// Mojo Studios: admin panel (logs, stats, flags).
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { CmpSheet } from '../notation/sheet.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  _adminLog(ts,notes,errors,success){
    let log=[];
    try{log=JSON.parse(localStorage.getItem('melodia:errors')||'[]');}catch(e){}
    const errorTypes=errors.map(e=>{
      if(e.includes('sums to'))return'beat_sum';
      if(e.includes('triplet group has'))return'triplet_count';
      if(e.includes('triplet group sums'))return'triplet_fill';
      if(e.includes('not a valid triplet'))return'triplet_value';
      if(e.includes('crosses'))return'triplet_barline';
      if(e.includes('not a standard'))return'nonstandard_dur';
      return'other';
    });
    const pattern=notes.map(n=>({
      d:n.d,dot:n.dot,dur8:parseFloat(n.dur8.toFixed(4)),
      rest:n.rest,triplet:n.triplet,tripletPos:n.tripletPos
    }));
    log.push({
      ts:ts.sub||`${ts.b}/${ts.v}`,cap:ts.cap,den:ts.v,num:ts.b,
      ts_label:ts.label||ts.sub||`${ts.b}/${ts.v}`,
      success,errors,errorTypes,pattern,at:Date.now()
    });
    if(log.length>500)log=log.slice(-500);
    try{localStorage.setItem('melodia:errors',JSON.stringify(log));}catch(e){}
    // Track rhythm usage separately
    this._trackRhythmUsage(notes);
  },

  _trackRhythmUsage(notes){
    let usage={};
    try{usage=JSON.parse(localStorage.getItem('melodia:rhythmUsage')||'{}');}catch(e){}
    const inc=(k)=>{usage[k]=(usage[k]||0)+1;};
    let i=0;
    while(i<notes.length){
      const n=notes[i];
      if(n.triplet&&n.tripletPos===0){
        // Count entire group of 3 as one entry
        const d=n.d; // 4=TQ, 8=TE, 16=TS
        const key=d===4?'tripletQ':d===8?'tripletE':'tripletS';
        inc(key);
        // Skip the rest of the group
        let skip=1;
        while(i+skip<notes.length&&notes[i+skip].triplet&&notes[i+skip].tripletPos!==0&&skip<3)skip++;
        i+=skip;
      } else {
        if(n.rest){
          const rk=n.d===1?'restWhole':n.d===2?'restHalf':n.d===4?'restQtr':n.d===8?'restEighth':'restSixteenth';
          inc(rk);
        } else {
          const nk=n.dot?(n.d===2?'dotHalf':n.d===4?'dotQtr':n.d===8?'dotEighth':'dot'+n.d)
                       :(n.d===1?'whole':n.d===2?'half':n.d===4?'qtr':n.d===8?'eighth':'sixteenth');
          inc(nk);
        }
        i++;
      }
    }
    try{localStorage.setItem('melodia:rhythmUsage',JSON.stringify(usage));}catch(e){}
  },

  _adminTab:'errors',

  _adminSetTab(tab){
    this._adminTab=tab;
    const tabs=['errors','rhythm','sage','sightread','flags'];
    tabs.forEach(t=>{
      const btn=document.getElementById(`cmp-admin-tab-${t}`);
      if(!btn)return;
      if(t===tab){
        btn.style.background='rgba(245,197,24,.12)';
        btn.style.color='#f5c518';
        btn.style.borderBottom='2px solid #f5c518';
      } else {
        btn.style.background='transparent';
        btn.style.color='rgba(244,244,246,.4)';
        btn.style.borderBottom='2px solid transparent';
      }
    });
    this._adminRender();
  },

  _adminNoteSymbol(key){
    // Returns a small inline SVG string for each note/rest type
    const W=32,H=44,cx=16,ny=28,r=5;
    const stem=`<line x1="${cx+r}" y1="${ny}" x2="${cx+r}" y2="${ny-22}" stroke="#f4f4f6" stroke-width="1.5"/>`;
    const stemD=`<line x1="${cx+r}" y1="${ny}" x2="${cx+r}" y2="${ny-22}" stroke="#f4f4f6" stroke-width="1.5"/>`;
    const dot=`<circle cx="${cx+r+4}" cy="${ny}" r="2" fill="#f4f4f6"/>`;
    const open=`<ellipse cx="${cx}" cy="${ny}" rx="${r}" ry="3.5" fill="none" stroke="#f4f4f6" stroke-width="1.5" transform="rotate(-15 ${cx} ${ny})"/>`;
    const filled=`<ellipse cx="${cx}" cy="${ny}" rx="${r}" ry="3.5" fill="#f4f4f6" transform="rotate(-15 ${cx} ${ny})"/>`;
    const flag1=`<path d="M${cx+r} ${ny-22} Q${cx+r+10} ${ny-16} ${cx+r+8} ${ny-12}" stroke="#f4f4f6" stroke-width="1.5" fill="none"/>`;
    const flag2=flag1+`<path d="M${cx+r} ${ny-17} Q${cx+r+10} ${ny-11} ${cx+r+8} ${ny-7}" stroke="#f4f4f6" stroke-width="1.5" fill="none"/>`;
    // Triplet bracket  
    const tripBracket=(label)=>`<line x1="4" y1="10" x2="4" y2="16" stroke="#f5c518" stroke-width="1.2"/><line x1="4" y1="10" x2="${W/2-4}" y2="10" stroke="#f5c518" stroke-width="1.2"/><line x1="${W/2+4}" y1="10" x2="${W-4}" y2="10" stroke="#f5c518" stroke-width="1.2"/><line x1="${W-4}" y1="10" x2="${W-4}" y2="16" stroke="#f5c518" stroke-width="1.2"/><text x="${W/2}" y="9" font-size="8" fill="#f5c518" text-anchor="middle" font-style="italic" font-family="serif">${label}</text>`;

    const svgStart=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
    const svgEnd=`</svg>`;
    const SYMS={
      whole:     svgStart+`<ellipse cx="${cx}" cy="${ny}" rx="${r+1}" ry="4" fill="none" stroke="#f4f4f6" stroke-width="1.8" transform="rotate(-15 ${cx} ${ny})"/>`+svgEnd,
      half:      svgStart+open+stem+svgEnd,
      dotHalf:   svgStart+open+stem+dot+svgEnd,
      qtr:       svgStart+filled+stem+svgEnd,
      dotQtr:    svgStart+filled+stem+dot+svgEnd,
      eighth:    svgStart+filled+stem+flag1+svgEnd,
      dotEighth: svgStart+filled+stem+flag1+dot+svgEnd,
      sixteenth: svgStart+filled+stem+flag2+svgEnd,
      tripletQ:  svgStart+tripBracket('3')+filled+`<line x1="${cx+r}" y1="${ny}" x2="${cx+r}" y2="${ny-22}" stroke="#f4f4f6" stroke-width="1.5"/>`+svgEnd,
      tripletE:  svgStart+tripBracket('3')+filled+`<line x1="${cx+r}" y1="${ny}" x2="${cx+r}" y2="${ny-22}" stroke="#f4f4f6" stroke-width="1.5"/>`+flag1+svgEnd,
      tripletS:  svgStart+tripBracket('3')+filled+`<line x1="${cx+r}" y1="${ny}" x2="${cx+r}" y2="${ny-22}" stroke="#f4f4f6" stroke-width="1.5"/>`+flag2+svgEnd,
      restWhole:    svgStart+`<rect x="${cx-7}" y="${ny-2}" width="14" height="5" fill="#f4f4f6"/>`+svgEnd,
      restHalf:     svgStart+`<rect x="${cx-7}" y="${ny+1}" width="14" height="5" fill="#f4f4f6"/>`+svgEnd,
      restQtr:      svgStart+`<text x="${cx}" y="${ny+4}" font-size="22" fill="#f4f4f6" text-anchor="middle" font-family="serif">𝄽</text>`+svgEnd,
      restEighth:   svgStart+`<text x="${cx}" y="${ny+4}" font-size="20" fill="#f4f4f6" text-anchor="middle" font-family="serif">𝄾</text>`+svgEnd,
      restSixteenth:svgStart+`<text x="${cx}" y="${ny+4}" font-size="20" fill="#f4f4f6" text-anchor="middle" font-family="serif">𝄿</text>`+svgEnd,
    };
    return SYMS[key]||`<span style="font-size:10px;color:rgba(244,244,246,.5)">${key}</span>`;
  },

  _adminRenderSightRead(){
    const body=document.getElementById('cmp-admin-body');
    if(!body)return;
    let s={};
    try{s=JSON.parse(localStorage.getItem('melodia:srStats')||'{}');}catch(e){}
    const total=s._total||0;
    if(!total){
      body.innerHTML=`<div style="text-align:center;padding:40px 0;color:rgba(244,244,246,.35)">No Surprise taps recorded yet on the Sight-Read page.</div>`;
      return;
    }
    const cats=[['clef','Clef'],['tonic','Tonic / Key'],['ts','Time Signature'],['bars','Length (bars)'],['scale','Pitch Class']];
    let h=`<div style="font-size:12px;color:rgba(244,244,246,.55);margin-bottom:4px">Parameters produced across <b style="color:#f5c518">${total}</b> Surprise tap${total===1?'':'s'}. Use this to confirm the Random options stay evenly spread.</div>`;
    h+=`<div style="text-align:right;margin:6px 0 10px"><button onclick="Cmp._adminResetSr()" style="background:rgba(232,20,42,.12);border:1px solid rgba(232,20,42,.4);color:#ff6b6b;font-size:11px;font-weight:600;padding:5px 12px;border-radius:8px;cursor:pointer">Reset stats</button></div>`;
    cats.forEach(([key,label])=>{
      const obj=s[key]||{};
      const entries=Object.entries(obj).sort((a,b)=>b[1]-a[1]);
      const catTotal=entries.reduce((a,kv)=>a+kv[1],0);
      h+=`<div style="margin-top:12px"><div style="font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#f5c518;margin-bottom:6px">${label} <span style="color:rgba(244,244,246,.4)">(${entries.length})</span></div>`;
      if(!entries.length){ h+=`<div style="font-size:12px;color:rgba(244,244,246,.35)">—</div>`; }
      entries.forEach(kv=>{
        const k=kv[0],n=kv[1];
        const pct=catTotal?Math.round(n/catTotal*100):0;
        h+=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:5px"><span style="width:104px;flex-shrink:0;font-size:12px;color:rgba(244,244,246,.85)">${String(k).replace(/</g,'&lt;')}</span><div style="flex:1;height:16px;background:rgba(245,197,24,.08);border-radius:4px;overflow:hidden"><div style="height:100%;width:${pct}%;background:rgba(245,197,24,.55)"></div></div><span style="width:66px;text-align:right;flex-shrink:0;font-size:11px;color:rgba(244,244,246,.6)">${n} · ${pct}%</span></div>`;
      });
      h+=`</div>`;
    });
    body.innerHTML=h;
  },
  _adminResetSr(){
    try{localStorage.removeItem('melodia:srStats');}catch(e){}
    this._adminRender();
    Toast.show({ic:'🗑',title:'Sight-Read stats cleared',sub:''});
  },
  _adminRenderSage(){    const body=document.getElementById('cmp-admin-body');
    if(!body)return;
    const labels={oneMeasure:'When deleting the last measure',noPitches:'Pitch button with no pitches',quizWrong:'Quiz — wrong-answer banter'};
    const cats=Object.keys(this.SAGE_QUOTES||{});
    let total=0; cats.forEach(c=>total+=this.SAGE_QUOTES[c].length);
    let h=`<div style="font-size:12px;color:rgba(244,244,246,.55);margin-bottom:4px">Every Sage Master line (${total} total). Each list cycles with no repeats until all are shown in a session.</div>`;
    cats.forEach(c=>{
      const list=this.SAGE_QUOTES[c]||[];
      h+=`<div style="margin-top:10px"><div style="font-size:11px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#f5c518;margin-bottom:6px">${labels[c]||c} <span style="color:rgba(244,244,246,.4)">(${list.length})</span></div>`;
      h+=list.map((q,i)=>`<div style="display:flex;gap:8px;padding:7px 9px;margin-bottom:5px;background:rgba(245,197,24,.05);border:1px solid rgba(245,197,24,.12);border-radius:8px"><span style="color:rgba(245,197,24,.6);font-weight:600;font-size:11px;flex-shrink:0">${i+1}.</span><span style="font-size:12px;color:rgba(244,244,246,.85);line-height:1.4">${q.replace(/</g,'&lt;')}</span></div>`).join('');
      h+=`</div>`;
    });
    body.innerHTML=h;
  },
  _adminRenderRhythm(){
    const body=document.getElementById('cmp-admin-body');
    if(!body)return;
    let usage={};
    try{usage=JSON.parse(localStorage.getItem('melodia:rhythmUsage')||'{}');}catch(e){}
    const total=Object.values(usage).reduce((a,b)=>a+b,0);
    if(!total){
      body.innerHTML=`<div style="text-align:center;padding:40px 0;color:rgba(244,244,246,.35)">
        <div style="font-size:36px;margin-bottom:12px">🎵</div>
        <div style="font-size:13px;font-weight:700;color:rgba(245,197,24,.6)">No rhythm data yet</div>
        <div style="font-size:11px;margin-top:6px">Tap Surprise to generate rhythms.</div>
      </div>`;
      return;
    }
    // Order: notes first, then rests, then triplets
    const ORDER=['whole','half','dotHalf','qtr','dotQtr','eighth','dotEighth','sixteenth',
                 'tripletQ','tripletE','tripletS',
                 'restWhole','restHalf','restQtr','restEighth','restSixteenth'];
    const LABELS={whole:'Whole',half:'Half',dotHalf:'Dot. Half',qtr:'Quarter',dotQtr:'Dot. Qtr',
                  eighth:'Eighth',dotEighth:'Dot. 8th',sixteenth:'16th',
                  tripletQ:'Qtr Triplet',tripletE:'8th Triplet',tripletS:'16th Triplet',
                  restWhole:'Whole Rest',restHalf:'Half Rest',restQtr:'Qtr Rest',
                  restEighth:'8th Rest',restSixteenth:'16th Rest'};
    const GROUPS=[
      {title:'Notes',keys:['whole','half','dotHalf','qtr','dotQtr','eighth','dotEighth','sixteenth']},
      {title:'Triplet Groups',keys:['tripletQ','tripletE','tripletS']},
      {title:'Rests',keys:['restWhole','restHalf','restQtr','restEighth','restSixteenth']},
    ];
    const maxCount=Math.max(...Object.values(usage));
    let h=`<div style="font-size:10px;color:rgba(244,244,246,.35);text-align:right;margin-bottom:4px">${total.toLocaleString()} total note events</div>`;
    for(const {title,keys} of GROUPS){
      const groupKeys=keys.filter(k=>usage[k]);
      if(!groupKeys.length)continue;
      h+=`<div style="background:rgba(255,255,255,.03);border:1px solid rgba(245,197,24,.12);border-radius:10px;padding:14px">
        <div style="font-size:11px;font-weight:700;color:rgba(245,197,24,.7);letter-spacing:.1em;text-transform:uppercase;margin-bottom:12px">${title}</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:10px">`;
      for(const k of keys){
        const count=usage[k]||0;
        const pct=maxCount>0?Math.round(count/maxCount*100):0;
        const opacity=count>0?1:0.2;
        h+=`<div style="display:flex;flex-direction:column;align-items:center;gap:4px;opacity:${opacity}">
          <div style="width:32px;height:44px;display:flex;align-items:center;justify-content:center">${this._adminNoteSymbol(k)}</div>
          <div style="font-size:9px;color:rgba(244,244,246,.5);text-align:center;line-height:1.2">${LABELS[k]}</div>
          <div style="font-size:16px;font-weight:700;color:${count>0?'#f5c518':'rgba(244,244,246,.2)'}">${count}</div>
          <div style="width:100%;background:rgba(255,255,255,.06);border-radius:3px;height:3px;overflow:hidden">
            <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#f5c518,#f5a623);border-radius:3px"></div>
          </div>
        </div>`;
      }
      h+=`</div></div>`;
    }
    body.innerHTML=h;
  },



  _adminUpdateBadge(){
    let log=[];
    try{log=JSON.parse(localStorage.getItem('melodia:errors')||'[]');}catch(e){}
    const failCount=log.filter(e=>!e.success).length;
    const badge=document.getElementById('cmp-admin-badge');
    const btn=document.getElementById('cmp-admin-btn');
    if(!badge)return;
    if(failCount>0){
      badge.style.display='block';
      badge.textContent=failCount>99?'99+':String(failCount);
      if(btn)btn.style.opacity='1';
    } else {
      badge.style.display='none';
      if(btn)btn.style.opacity='0.7';
    }
  },

  openAdmin(){
    // Migrate legacy labels in stored log
    try{
      let log=JSON.parse(localStorage.getItem('melodia:errors')||'[]');
      let dirty=false;
      for(const e of log){
        if(e.ts==='4/4'&&e.ts_label==='Common'){e.ts_label='4/4';dirty=true;}
        if(e.ts==='2/2'&&e.ts_label==='Cut Time'){e.ts_label='2/2';dirty=true;}
      }
      if(dirty)localStorage.setItem('melodia:errors',JSON.stringify(log));
    }catch(e){}
    this._adminUpdateBadge();
    this._adminRender();
    document.getElementById('cmp-admin-modal')?.classList.add('on');
  },
  closeAdmin(){document.getElementById('cmp-admin-modal')?.classList.remove('on');},

  _adminClearLog(){
    localStorage.removeItem('melodia:errors');
    localStorage.removeItem('melodia:rhythmUsage');
    this._adminUpdateBadge();
    this._adminRender();
  },

  _adminCopyPattern(idx){
    let log=[];
    try{log=JSON.parse(localStorage.getItem('melodia:errors')||'[]');}catch(e){}
    const fails=log.filter(e=>!e.success);
    const entry=fails[idx];
    if(!entry)return;
    const txt=`// Time sig: ${entry.ts} (cap=${entry.cap})\n// Errors: ${entry.errors.join(' | ')}\n${JSON.stringify(entry.pattern.map(n=>n.dur8))}`;
    navigator.clipboard?.writeText(txt).then(()=>Toast.show({ic:'📋',title:'Pattern Copied',sub:'Paste into chat to fix.'})).catch(()=>Toast.show({ic:'⚠',title:'Copy failed',sub:'Long-press to copy manually.',type:'e'}));
  },

  _adminSelectedTs:null,

  _adminViewPattern(idx){
    let log=[];
    try{log=JSON.parse(localStorage.getItem('melodia:errors')||'[]');}catch(e){}
    const fails=log.filter(e=>!e.success);
    const entry=fails[idx];
    if(!entry||!entry.pattern)return;
    const container=document.getElementById(`cmp-admin-svg-${idx}`);
    if(!container)return;
    if(container.style.display!=='none'){container.style.display='none';return;}

    // Reconstruct note array from stored pattern
    const notes=entry.pattern.map(n=>({
      p:n.rest?'REST':'D4',d:n.d,dot:n.dot,dur8:n.dur8,
      rest:n.rest,triplet:n.triplet||false,
      tripletPos:n.tripletPos??null,tied:false,current:false,
      staffPos:0,acc:null
    }));

    // Build a minimal ts object from stored cap/num/den
    const ts={b:entry.num,v:entry.den,cap:entry.cap,sub:entry.ts};

    // Create SVG element and render
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.style.cssText='width:100%;display:block';
    container.innerHTML='';
    container.appendChild(svg);
    container.style.display='block';

    try{
      const totalDur=notes.reduce((a,n)=>a+n.dur8,0);
      const measuresNeeded=Math.ceil(totalDur/ts.cap);
      CmpSheet.render(svg,{
        notes,ts,totalMeasures:Math.max(4,measuresNeeded),
        selectedMeasure:null,selectedMeasureEnd:null,
        clef:'treble',keysig:null
      });
      const w=parseFloat(svg.getAttribute('width')||svg.style.width||600);
      const h=parseFloat(svg.getAttribute('height')||108);
      svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
      svg.setAttribute('width','100%');
      svg.style.cssText=`display:block;width:100%;height:auto;aspect-ratio:${w}/${h}`;
    }catch(e){
      container.innerHTML=`<div style="color:#ff8a80;font-size:10px;padding:8px">Failed to render: ${e.message}</div>`;
    }
  },

  _adminFilterTs(ts){
    this._adminSelectedTs=this._adminSelectedTs===ts?null:ts;
    this._adminRender();
  },

  _adminRender(){
    if(this._adminTab==='flags'){this._adminRenderFlags();return;}
    if(this._adminTab==='rhythm'){this._adminRenderRhythm();return;}
    if(this._adminTab==='sage'){this._adminRenderSage();return;}
    if(this._adminTab==='sightread'){this._adminRenderSightRead();return;}
    const body=document.getElementById('cmp-admin-body');
    if(!body)return;
    let log=[];
    try{log=JSON.parse(localStorage.getItem('melodia:errors')||'[]');}catch(e){}

    if(!log.length){
      body.innerHTML=`<div style="text-align:center;padding:40px 0;color:rgba(244,244,246,.35)">
        <div style="font-size:40px;margin-bottom:12px">🎯</div>
        <div style="font-size:14px;font-weight:700;color:rgba(245,197,24,.6)">No data yet</div>
        <div style="font-size:11px;margin-top:6px">Tap Surprise to start generating rhythms.</div>
      </div>`;
      return;
    }

    const fails=log.filter(e=>!e.success);
    const passes=log.filter(e=>e.success);
    const total=log.length;
    const failCount=fails.length;
    const passCount=passes.length;
    const failRate=total?Math.round(failCount/total*100):0;

    // By time signature: pass + fail counts
    const byTs={};
    for(const e of log){
      if(!byTs[e.ts])byTs[e.ts]={ts:e.ts||e.ts_label||'?',label:e.ts_label||e.ts||'?',pass:0,fail:0};
      if(e.success)byTs[e.ts].pass++; else byTs[e.ts].fail++;
    }
    const tsSorted=Object.values(byTs).sort((a,b)=>(b.fail/(b.fail+b.pass))-(a.fail/(a.fail+a.pass)));

    // Error type breakdown
    const typeMap={beat_sum:'Beat Sum Wrong',triplet_count:'Triplet Count ≠ 3',triplet_fill:'Triplet Fill Wrong',triplet_value:'Invalid Triplet Value',triplet_barline:'Triplet Crosses Barline',nonstandard_dur:'Non-Standard Duration',other:'Other'};
    const typeCounts={};
    for(const e of fails){for(const t of(e.errorTypes||[])){typeCounts[t]=(typeCounts[t]||0)+1;}}
    const typesSorted=Object.entries(typeCounts).sort((a,b)=>b[1]-a[1]);

    // Worst offender
    const worst=tsSorted.find(t=>t.fail>0);

    let h='';

    // ── Top stats ──
    h+=`<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">
      <div style="background:rgba(255,68,68,.1);border:1px solid rgba(255,68,68,.3);border-radius:10px;padding:12px;text-align:center">
        <div style="font-size:26px;font-weight:700;color:#ff6b6b">${failCount}</div>
        <div style="font-size:9px;color:rgba(244,244,246,.5);margin-top:2px;text-transform:uppercase;letter-spacing:.08em">Failures</div>
      </div>
      <div style="background:rgba(76,175,80,.1);border:1px solid rgba(76,175,80,.3);border-radius:10px;padding:12px;text-align:center">
        <div style="font-size:26px;font-weight:700;color:#81c784">${passCount}</div>
        <div style="font-size:9px;color:rgba(244,244,246,.5);margin-top:2px;text-transform:uppercase;letter-spacing:.08em">Passes</div>
      </div>
    </div>`;

    // ── Failure rate meter ──
    const rateColor=failRate>30?'#ff4444':failRate>10?'#ffa726':'#66bb6a';
    h+=`<div style="background:rgba(255,255,255,.03);border:1px solid rgba(245,197,24,.12);border-radius:10px;padding:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span style="font-size:11px;font-weight:700;color:rgba(245,197,24,.7);letter-spacing:.1em;text-transform:uppercase">Overall Failure Rate</span>
        <span style="font-size:18px;font-weight:700;color:${rateColor}">${failRate}%</span>
      </div>
      <div style="background:rgba(255,255,255,.06);border-radius:6px;height:10px;overflow:hidden">
        <div style="width:${failRate}%;height:100%;background:linear-gradient(90deg,${rateColor},${rateColor}aa);border-radius:6px"></div>
      </div>
      <div style="font-size:9px;color:rgba(244,244,246,.35);margin-top:6px;text-align:right">${total} total Surprise${total!==1?'s':''} generated</div>
    </div>`;

    // ── By time signature ──
    const sel=this._adminSelectedTs;
    h+=`<div style="background:rgba(255,255,255,.03);border:1px solid rgba(245,197,24,.12);border-radius:10px;padding:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <span style="font-size:11px;font-weight:700;color:rgba(245,197,24,.7);letter-spacing:.1em;text-transform:uppercase">Pass vs Fail by Time Signature</span>
        ${sel?`<button onclick="Cmp._adminFilterTs(null)" style="background:rgba(245,197,24,.15);border:1px solid rgba(245,197,24,.4);color:#f5c518;font-size:9px;font-weight:700;padding:2px 8px;border-radius:5px;cursor:pointer">✕ Clear Filter</button>`:'<span style="font-size:9px;color:rgba(244,244,246,.35)">Tap a row to filter</span>'}
      </div>`;
    for(const row of tsSorted){
      const tot=row.pass+row.fail;
      const fPct=Math.round(row.fail/tot*100);
      const pPct=100-fPct;
      const isSelected=sel===row.ts;
      const dimmed=sel&&!isSelected;
      h+=`<div onclick="Cmp._adminFilterTs('${row.ts}')" style="margin-bottom:10px;cursor:pointer;opacity:${dimmed?0.35:1};padding:6px 8px;border-radius:8px;border:1px solid ${isSelected?'rgba(245,197,24,.5)':'transparent'};background:${isSelected?'rgba(245,197,24,.06)':'transparent'};transition:all .2s">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <span style="font-size:14px;font-weight:700;color:${isSelected?'#f5c518':'#f4f4f6'}">${row.label}${isSelected?' 🔍':''}</span>
          <span style="font-size:10px;color:rgba(244,244,246,.5)">${row.pass}✓ ${row.fail}✗ of ${tot}</span>
        </div>
        <div style="display:flex;height:8px;border-radius:6px;overflow:hidden;gap:1px">
          <div style="width:${pPct}%;background:linear-gradient(90deg,#2e7d32,#66bb6a);border-radius:6px 0 0 6px"></div>
          <div style="width:${fPct}%;background:linear-gradient(90deg,#ff4444,#ff6b6b);border-radius:0 6px 6px 0"></div>
        </div>
      </div>`;
    }
    h+=`</div>`;

    // ── Error type breakdown (filtered) ──
    const filteredFails=sel?fails.filter(e=>e.ts===sel):fails;
    const filteredTypeCounts={};
    for(const e of filteredFails){for(const t of(e.errorTypes||[])){filteredTypeCounts[t]=(filteredTypeCounts[t]||0)+1;}}
    const filteredTypesSorted=Object.entries(filteredTypeCounts).sort((a,b)=>b[1]-a[1]);
    if(filteredTypesSorted.length){
      h+=`<div style="background:rgba(255,255,255,.03);border:1px solid rgba(245,197,24,.12);border-radius:10px;padding:14px">
        <div style="font-size:11px;font-weight:700;color:rgba(245,197,24,.7);letter-spacing:.1em;text-transform:uppercase;margin-bottom:10px">Error Type Breakdown${sel?` · ${sel}`:''}</div>`;
      const maxT=filteredTypesSorted[0][1];
      for(const [type,count] of filteredTypesSorted){
        const w=Math.round(count/maxT*100);
        h+=`<div style="margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;margin-bottom:3px">
            <span style="font-size:11px;color:#ffcc80">${typeMap[type]||type}</span>
            <span style="font-size:11px;font-weight:700;color:#ff8a80">${count}</span>
          </div>
          <div style="background:rgba(255,255,255,.06);border-radius:4px;height:5px;overflow:hidden">
            <div style="width:${w}%;height:100%;background:linear-gradient(90deg,#ff6f00,#ffa726);border-radius:4px"></div>
          </div>
        </div>`;
      }
      h+=`</div>`;
    }

    // ── Recent failures (filtered) ──
    if(filteredFails.length){
      const recentFiltered=filteredFails.slice(-15).reverse();
      h+=`<div style="background:rgba(255,255,255,.03);border:1px solid rgba(245,197,24,.12);border-radius:10px;padding:14px">
        <div style="font-size:11px;font-weight:700;color:rgba(245,197,24,.7);letter-spacing:.1em;text-transform:uppercase;margin-bottom:10px">Recent Failures${sel?` · ${sel}`:''} (${recentFiltered.length})</div>`;
      recentFiltered.forEach((entry,ri)=>{
        const globalIdx=fails.indexOf(entry);
        const d=new Date(entry.at);
        const time=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
        const patStr=entry.pattern?entry.pattern.map(n=>n.dur8).join(', '):'';
        h+=`<div style="border-bottom:1px solid rgba(255,255,255,.05);padding:10px 0">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
            <span style="font-size:13px;font-weight:700;color:#ce93d8">${entry.ts}</span>
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:9px;color:rgba(244,244,246,.3)">${time}</span>
              <button onclick="Cmp._adminCopyPattern(${globalIdx})" style="background:rgba(245,197,24,.12);border:1px solid rgba(245,197,24,.3);color:#f5c518;font-size:9px;font-weight:700;padding:2px 8px;border-radius:5px;cursor:pointer">📋 Copy</button>
              <button onclick="Cmp._adminViewPattern(${globalIdx})" style="background:rgba(100,181,246,.12);border:1px solid rgba(100,181,246,.3);color:#90caf9;font-size:9px;font-weight:700;padding:2px 8px;border-radius:5px;cursor:pointer">🎵 View</button>
            </div>
          </div>`;
        for(const err of entry.errors){
          h+=`<div style="font-size:10px;color:#ff8a80;padding:2px 0 2px 8px;border-left:2px solid rgba(255,68,68,.4);margin-bottom:2px">⚠ ${err}</div>`;
        }
        if(patStr){
          h+=`<div style="font-size:9px;color:rgba(244,244,246,.3);margin-top:4px;font-family:monospace;word-break:break-all">[${patStr}]</div>`;
        }
        h+=`<div id="cmp-admin-svg-${globalIdx}" style="display:none;margin-top:8px;border-radius:8px;overflow-x:auto;overflow-y:hidden;border:1px solid rgba(100,181,246,.2)"></div>`;
        h+=`</div>`;
      });
      h+=`</div>`;
    }

    body.innerHTML=h;
  },
});
