// Mojo Studios: Play song library: cards, search, favourites, flags, Easy mode, opening a song.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { CmpSheet } from '../../notation/sheet.js';
import { Cmp } from '../../app/cmp.js';

Object.assign(Cmp,{
    _songDurMap:{w:[1,false,8],'h.':[2,true,6],h:[2,false,4],'q.':[4,true,3],q:[4,false,2],'e.':[8,true,1.5],e:[8,false,1],s:[16,false,0.5],'s.':[16,true,0.75]},
    _buildSongNotes(spec,clef){
      const M=this._songDurMap;
      return (spec||[]).map(tok=>{
        const p=tok[0], du=tok[1], m=M[du]||M.q, d=m[0],dot=m[1],dur8=m[2];
        if(p==='R')return{p:'REST',d,dot,dur8,rest:true,triplet:false,tripletPos:null,tied:false,current:false,staffPos:0,acc:null};
        const L=p[0], oc=parseInt(p[p.length-1],10), ac=p.length>2?p[1]:'';
        const acc=ac==='#'?1:ac==='b'?-1:null;
        let sp=0; try{sp=CmpSheet._staffPosForLetter(L,oc,clef);}catch(e){sp=0;}
        return{p:L+oc,d,dot,dur8,rest:false,triplet:false,tripletPos:null,tied:tok[2]==='~',current:false,staffPos:sp,acc,pitched:true};
      });
    },
    _songPlays(){ try{return JSON.parse(localStorage.getItem('melodia:songplays')||'{}');}catch(e){return{};} },
    _bumpSongPlay(id){ try{const p=this._songPlays(); p[id]=(p[id]||0)+1; localStorage.setItem('melodia:songplays',JSON.stringify(p));}catch(e){} },
    playCat(c){ this._playCat=c; this.renderPlayLibrary(); },
    _updateEasyBtn(song){ const b=document.querySelector('#cmp-s3 .cmp-easy-btn'); if(b)b.innerHTML=this._songEasy?'🎵 Full version':'🎚️ Easy version'; },
    toggleEasy(){ if(!this._currentSongId)return; this._songEasy=!this._songEasy; this.openSong(this._currentSongId,true); },
    _favs(){ try{return JSON.parse(localStorage.getItem('melodia:favs')||'[]');}catch(e){return[];} },
    _isFav(id){ return this._favs().includes(id); },
    toggleFav(id){ let f=this._favs(); f=f.includes(id)?f.filter(x=>x!==id):f.concat(id); try{localStorage.setItem('melodia:favs',JSON.stringify(f));}catch(e){} this.renderPlayLibrary(); },
    _flags(){ try{return JSON.parse(localStorage.getItem('melodia:flags')||'[]');}catch(e){return[];} },
    _recents(){ try{return JSON.parse(localStorage.getItem('melodia:recents')||'[]');}catch(e){return[];} },
    _bumpRecent(id){ try{let r=this._recents().filter(x=>x!==id); r.unshift(id); r=r.slice(0,20); localStorage.setItem('melodia:recents',JSON.stringify(r));}catch(e){} },
    _byId(){ if(!this.__byId){ this.__byId={}; (window.SONG_LIBRARY||[]).forEach(s=>this.__byId[s.id]=s); } return this.__byId; },
    _recentSongs(n){ const m=this._byId(); return this._recents().map(id=>m[id]).filter(Boolean).slice(0,n||5); },
    _favSongs(n){ const m=this._byId(); return this._favs().map(id=>m[id]).filter(Boolean).slice(0,n||5); },
    _quickSongs(n){ if(!this._quickCache){ const lib=window.SONG_LIBRARY||[]; const len=s=>{const sp=s.spec; if(typeof sp==='string')return sp.trim().split(/\s+/).filter(Boolean).length; if(Array.isArray(sp))return sp.length; return 999;}; this._quickCache=lib.slice().sort((a,b)=>len(a)-len(b)); } return this._quickCache.slice(0,n||5); },
    _todaysPicks(n){ const lib=window.SONG_LIBRARY||[]; if(!lib.length)return[]; const d=new Date(); const seed=`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; let h=2166136261; for(let i=0;i<seed.length;i++){h^=seed.charCodeAt(i);h=Math.imul(h,16777619);} let a=h>>>0; const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}; const idx=new Set(); const cnt=Math.min(n||5,lib.length); let guard=0; while(idx.size<cnt&&guard++<999){ idx.add(Math.floor(rnd()*lib.length)); } return [...idx].map(i=>lib[i]); },
    _surpriseSong(){ const lib=window.SONG_LIBRARY||[]; if(!lib.length)return; const s=lib[Math.floor(Math.random()*lib.length)]; this.openSong(s.id); },
    _approved(){ try{return JSON.parse(localStorage.getItem('melodia:approved')||'[]');}catch(e){return[];} },
    _isApproved(id){ return this._approved().includes(id); },
    toggleApprove(id){ let a=this._approved(); a=a.includes(id)?a.filter(x=>x!==id):a.concat(id); try{localStorage.setItem('melodia:approved',JSON.stringify(a));}catch(e){} this._updateApproveBtn(); },
    toggleApproveCurrent(){ if(this._currentSongId)this.toggleApprove(this._currentSongId); },
    _updateApproveBtn(){ const b=document.querySelector('#cmp-s3 .cmp-approve-btn'); if(b&&this._currentSongId)b.classList.toggle('on',this._isApproved(this._currentSongId)); },
    _isFlagged(id){ return this._flags().includes(id); },
    toggleFlag(id){ let f=this._flags(); f=f.includes(id)?f.filter(x=>x!==id):f.concat(id); try{localStorage.setItem('melodia:flags',JSON.stringify(f));}catch(e){} this._updateFlagBtn(); if(document.getElementById('view-play')?.classList.contains('active'))this.renderPlayLibrary(); },
    toggleFlagCurrent(){
      if(!this._currentSongId)return;
      if(this._isFlagged(this._currentSongId)){
        this.toggleFlag(this._currentSongId);
        const all=this._flagReasons(); delete all[this._currentSongId];
        try{localStorage.setItem('melodia:flagreasons',JSON.stringify(all));}catch(e){}
      } else { this.openFlagModal(); }
    },
    _flagReasons(){ try{return JSON.parse(localStorage.getItem('melodia:flagreasons')||'{}');}catch(e){return{};} },
    openFlagModal(){
      if(!this._currentSongId)return;
      this._flagSel=new Set();
      const ex=this._flagReasons()[this._currentSongId];
      if(ex&&ex.reasons)ex.reasons.forEach(r=>this._flagSel.add(r));
      const chips=[['note','Wrong note'],['rhythm','Wrong rhythm'],['key','Wrong key'],['tempo','Wrong tempo'],['length','Wrong length'],['other','Other']];
      const wrap=document.getElementById('cmp-flag-reasons');
      if(wrap)wrap.innerHTML=chips.map(c=>`<button class="cmp-flag-chip${this._flagSel.has(c[0])?' on':''}" onclick="Cmp._toggleFlagReason('${c[0]}',this)">${c[1]}</button>`).join('');
      const note=document.getElementById('cmp-flag-note'); if(note)note.value=(ex&&ex.note)||'';
      document.getElementById('cmp-flag-modal')?.classList.add('on');
    },
    _toggleFlagReason(r,el){ if(this._flagSel.has(r)){this._flagSel.delete(r);el.classList.remove('on');}else{this._flagSel.add(r);el.classList.add('on');} },
    closeFlagModal(){ document.getElementById('cmp-flag-modal')?.classList.remove('on'); },
    submitFlag(){
      const id=this._currentSongId; if(!id)return;
      const reasons=[...(this._flagSel||[])];
      const noteEl=document.getElementById('cmp-flag-note'); const note=noteEl?noteEl.value.trim():'';
      const all=this._flagReasons(); all[id]={reasons,note,ts:Date.now()};
      try{localStorage.setItem('melodia:flagreasons',JSON.stringify(all));}catch(e){}
      if(!this._isFlagged(id)){ let f=this._flags(); f=f.concat(id); try{localStorage.setItem('melodia:flags',JSON.stringify(f));}catch(e){} }
      this._updateFlagBtn();
      if(document.getElementById('view-play')?.classList.contains('active'))this.renderPlayLibrary();
      this.closeFlagModal();
      if(window.Toast)Toast.show({ic:'🚩',title:'Flag saved',sub:'Shows in the 🛡️ admin dashboard'});
    },
    _adminRenderFlags(){
      const body=document.getElementById('cmp-admin-body'); if(!body)return;
      const flags=this._flags(); const reasons=this._flagReasons(); const m=this._byId();
      if(!flags.length){ body.innerHTML=`<div style="text-align:center;padding:40px 0;color:rgba(244,244,246,.35)"><div style="font-size:40px;margin-bottom:12px">🚩</div><div style="font-size:14px;font-weight:700;color:rgba(245,197,24,.6)">No flagged songs</div><div style="font-size:11px;margin-top:6px">Flag a song and the reason shows up here.</div></div>`; return; }
      const lbl={note:'Wrong note',rhythm:'Wrong rhythm',key:'Wrong key',tempo:'Wrong tempo',length:'Wrong length',other:'Other'};
      const sorted=flags.slice().sort((a,b)=>((reasons[b]&&reasons[b].ts)||0)-((reasons[a]&&reasons[a].ts)||0));
      let h=`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px"><div style="font-size:12px;color:rgba(244,244,246,.55)"><b style="color:#f5c518">${flags.length}</b> song${flags.length===1?'':'s'} flagged for review.</div><button onclick="Cmp._adminExportFlags()" style="background:rgba(245,197,24,.14);border:1px solid rgba(245,197,24,.45);color:#f5c518;font-size:11px;font-weight:600;padding:5px 13px;border-radius:8px;cursor:pointer;flex-shrink:0">⧉ Copy / Export</button></div>`;
      sorted.forEach(id=>{
        const s=m[id]; const r=reasons[id]||{};
        const tags=(r.reasons||[]).map(x=>`<span style="font-size:10px;font-weight:600;background:rgba(255,90,90,.16);border:1px solid rgba(255,90,90,.4);color:#ffb0b0;border-radius:10px;padding:2px 8px">${lbl[x]||x}</span>`).join(' ');
        const when=r.ts?new Date(r.ts).toLocaleDateString():'';
        h+=`<div style="background:rgba(245,197,24,.05);border:1px solid rgba(245,197,24,.14);border-radius:10px;padding:10px 12px;margin-bottom:8px">`
          +`<div style="display:flex;align-items:center;gap:8px;margin-bottom:${(tags||r.note)?'6px':'0'}"><span style="font-size:18px">${(s&&s.emoji)||'🎵'}</span><span style="font-size:13px;font-weight:600;color:#f4f4f6;flex:1">${(s&&s.title)||id}</span><button onclick="Cmp._adminUnflag('${id}')" style="background:rgba(255,68,68,.12);border:1px solid rgba(255,68,68,.35);color:#ff8080;font-size:10px;font-weight:600;padding:3px 9px;border-radius:7px;cursor:pointer">Clear</button></div>`
          +(tags?`<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:${r.note?'6px':'0'}">${tags}</div>`:'')
          +(r.note?`<div style="font-size:12px;color:rgba(244,244,246,.8);line-height:1.4">“${String(r.note).replace(/</g,'&lt;')}”</div>`:'')
          +(when?`<div style="font-size:10px;color:rgba(244,244,246,.35);margin-top:5px">${when}</div>`:'')
          +`</div>`;
      });
      body.innerHTML=h;
    },
    _adminUnflag(id){
      const f=this._flags().filter(x=>x!==id); try{localStorage.setItem('melodia:flags',JSON.stringify(f));}catch(e){}
      const all=this._flagReasons(); delete all[id]; try{localStorage.setItem('melodia:flagreasons',JSON.stringify(all));}catch(e){}
      this._adminRender(); this._updateFlagBtn();
      if(document.getElementById('view-play')?.classList.contains('active'))this.renderPlayLibrary();
    },
    _exportFlagsText(){
      const flags=this._flags(); const reasons=this._flagReasons(); const m=this._byId();
      const lbl={note:'Wrong note',rhythm:'Wrong rhythm',key:'Wrong key',tempo:'Wrong tempo',length:'Wrong length',other:'Other'};
      const sorted=flags.slice().sort((a,b)=>((reasons[b]&&reasons[b].ts)||0)-((reasons[a]&&reasons[a].ts)||0));
      let out=`MOJO STUDIOS — FLAGGED SONGS (${flags.length})\nExported ${new Date().toLocaleString()}\n`;
      sorted.forEach((id,i)=>{
        const s=m[id]; const r=reasons[id]||{};
        const issues=(r.reasons||[]).map(x=>lbl[x]||x).join(', ')||'(none specified)';
        out+=`\n${i+1}. ${(s&&s.title)||id} [id: ${id}]\n   Issues: ${issues}\n   Note: ${r.note?r.note:'—'}\n`;
      });
      return out;
    },
    _adminExportFlags(){
      const txt=this._exportFlagsText();
      const done=()=>{ if(window.Toast)Toast.show({ic:'⧉',title:'Flags copied',sub:'Paste into Claude to fix them'}); };
      const fallback=()=>{ try{const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.focus();ta.select();document.execCommand('copy');document.body.removeChild(ta);done();}catch(e){ if(window.Toast)Toast.show({ic:'⚠️',title:'Copy failed',sub:'Long-press to select instead'}); } };
      if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done).catch(fallback); }
      else fallback();
    },
    _updateFlagBtn(){ const b=document.querySelector('#cmp-s3 .cmp-flag-btn'); if(b&&this._currentSongId)b.classList.toggle('on',this._isFlagged(this._currentSongId)); },
    setSort(v){ this._playSort=v; this.renderPlayLibrary(); },
    _songDiff(song){ const sp=song.spec||[]; let e=false,s=false,a=false,d=false;
      sp.forEach(t=>{const v=t[1]||'',p=t[0]||''; if(v==='e'||v==='e.')e=true; if(v==='s'||v==='s.')s=true; if(v.indexOf('.')>=0)d=true; if(p.length>2&&(p[1]==='#'||p[1]==='b'))a=true;});
      if(s||a)return 3; if(e||d||song.pickup)return 2; return 1; },
    setSearch(v){ this._playSearch=(v||'').toLowerCase().trim(); this.renderPlayLibrary(); },
    setDiff(d){ this._playDiff=d; this.renderPlayLibrary(); },
    playCat(c){ this._playCat=c; this.renderPlayLibrary(); },
    renderPlayLibrary(){
      const lib=window.SONG_LIBRARY||[];
      // --- Most Played leaderboard ---
      const plays=this._songPlays();
      const lb=document.getElementById('play-leaderboard');
      if(lb){
        const most=lib.map(s=>({s,n:plays[s.id]||0})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n).slice(0,5);
        const li=(s,extra)=>`<button class="play-mini-row" onclick="Cmp.openSong('${s.id}')"><span class="play-mini-emoji">${s.emoji||'🎵'}</span><span class="play-mini-name">${s.title}</span>${extra||''}</button>`;
        const col=(icon,title,items,empty)=>`<div class="play-mini"><div class="play-mini-title">${icon} ${title}</div>${items.length?items.join(''):`<div class="play-mini-empty">${empty}</div>`}</div>`;
        lb.innerHTML=
           col('🏆','Most Played', most.map(x=>li(x.s,`<span class="play-mini-n">▶${x.n}</span>`)), 'Play a song to start')
          +col('🕐','Recent', this._recentSongs(5).map(s=>li(s)), 'Nothing yet')
          +col('🎲',"Today's Picks", this._todaysPicks(5).map(s=>li(s)), '')
          +col('♥','Favorites', this._favSongs(5).map(s=>li(s)), 'Tap ♥ on any song')
          +col('⚡','Quick Practice', this._quickSongs(5).map(s=>li(s)), '');
      }
      // --- category tabs with genre counts (incl. Favorites + Flagged) ---
      const catCount=(c)=> c==='all'?lib.length : c==='fav'?lib.filter(s=>this._isFav(s.id)).length : c==='flag'?lib.filter(s=>this._isFlagged(s.id)).length : lib.filter(s=>s.cat===c).length;
      const cats=[['all','All'],['fav','♥'],['flag','🚩'],['blues','Blues'],['classical','Classical'],['folk','Folk'],['gospel','Gospel'],['holiday','Holiday'],['jazz','Jazz'],['kids','Kids'],['patriotic','Patriotic'],['mine','🎧 Mine']];
      const cur=this._playCat||'all';
      const catEl=document.getElementById('play-cats');
      if(catEl)catEl.innerHTML=cats.map(c=>`<button class="play-cat${c[0]===cur?' on':''}" onclick="Cmp.playCat('${c[0]}')">${c[1]} <span class="play-cat-n">${catCount(c[0])}</span></button>`).join('');
      // --- difficulty filter + A–Z sort ---
      const diffs=[['all','All'],[1,'★'],[2,'★★'],[3,'★★★']];
      const curD=this._playDiff||'all';
      const az=this._playSort==='az';
      const dEl=document.getElementById('play-diffs');
      if(dEl)dEl.innerHTML=`<span class="play-diff-lbl">Level:</span>`+diffs.map(d=>`<button class="play-diffbtn${d[0]===curD?' on':''}" onclick="Cmp.setDiff(${typeof d[0]==='string'?`'${d[0]}'`:d[0]})">${d[1]}</button>`).join('')
        +`<span class="play-sort-sep"></span><button class="play-sortbtn${az?' on':''}" onclick="Cmp.setSort('${az?'default':'az'}')">⇅ A–Z</button>`;
      // --- filtered grid ---
      const grid=document.getElementById('play-grid'); if(!grid)return;
      const q=this._playSearch||'';
      let list=lib.filter(s=>{
        const catOk = cur==='all' ? true : (cur==='fav' ? this._isFav(s.id) : cur==='flag' ? this._isFlagged(s.id) : s.cat===cur);
        const diffOk = curD==='all' ? true : this._songDiff(s)===curD;
        const qOk = !q || (s.title+' '+(s.sub||'')).toLowerCase().includes(q);
        return catOk && diffOk && qOk;
      });
      if(az)list=list.slice().sort((a,b)=>a.title.localeCompare(b.title,undefined,{sensitivity:'base'}));
      if(!list.length){ grid.innerHTML=`<div class="play-empty">No songs match. Try another filter or search.</div>`; this._playList=[]; this._playShown=0; if(this._playObserver)this._playObserver.disconnect(); return; }
      this._playList=list; this._playShown=0; grid.innerHTML='';
      this._appendPlayCards();
      this._setupPlayLazy();
    },
    _playCardHTML(s){
      const fav=this._isFav(s.id), flg=this._isFlagged(s.id), d=this._songDiff(s);
      return `<div class="play-card${flg?' flagged':''}" onclick="Cmp.openSong('${s.id}')">`
        +`<button class="play-flag${flg?' on':''}" onclick="event.stopPropagation();Cmp.toggleFlag('${s.id}')" aria-label="Flag wrong note" title="Flag a wrong note">🚩</button>`
        +`<button class="play-fav${fav?' on':''}" onclick="event.stopPropagation();Cmp.toggleFav('${s.id}')" aria-label="Favorite">${fav?'♥':'♡'}</button>`
        +`<div class="play-card-emoji">${s.emoji||'🎵'}</div>`
        +`<div class="play-card-title">${s.title}</div>`
        +`<div class="play-card-sub">${s.sub||''}</div>`
        +`<div class="play-card-badges"><span class="play-badge">${s.ts||'4/4'}</span><span class="play-badge play-stars">${'★'.repeat(d)}</span>${s.easy?'<span class="play-badge play-easybadge">Easy ✓</span>':''}</div>`
        +`</div>`;
    },
    _appendPlayCards(){
      const grid=document.getElementById('play-grid'); if(!grid||!this._playList)return;
      const BATCH=60, start=this._playShown||0;
      const next=this._playList.slice(start,start+BATCH);
      if(!next.length)return;
      grid.insertAdjacentHTML('beforeend', next.map(s=>this._playCardHTML(s)).join(''));
      this._playShown=start+next.length;
    },
    _setupPlayLazy(){
      const sent=document.getElementById('play-sentinel'); if(!sent)return;
      const root=document.getElementById('view-play')||null;
      if(this._playObserver)this._playObserver.disconnect();
      if(typeof IntersectionObserver==='undefined'){ // fallback: render all
        while((this._playShown||0)<((this._playList||[]).length))this._appendPlayCards();
        return;
      }
      this._playObserver=new IntersectionObserver((entries)=>{
        if(entries.some(e=>e.isIntersecting)){
          this._appendPlayCards();
          if((this._playShown||0)>=((this._playList||[]).length))this._playObserver.disconnect();
        }
      },{root,rootMargin:'400px 0px'});
      this._playObserver.observe(sent);
    },
    _setPlayEditLabel(on){const b=document.querySelector('#cmp-s3 .cmp-play-edit'); if(b)b.innerHTML=on?'▶️ Play view':'✏️ Edit';},
    togglePlayEdit(){
      const s3=document.getElementById('cmp-s3'); if(!s3)return;
      const on=!s3.classList.contains('editing');
      s3.classList.toggle('editing',on);
      this._setPlayEditLabel(on);
      if(on&&this.setTab)this.setTab('rhythm');
      this.render&&this.render();
    },
    openSong(id, fromToggle){
      const lib=window.SONG_LIBRARY||[], song=lib.find(s=>s.id===id); if(!song)return;
      if(!fromToggle){ this._bumpSongPlay(id); this._songEasy=false; this._bumpRecent(id); }
      this._currentSongId=id;
      if(this.playing)this.stop(true);
      if(!fromToggle){
        if(this._mode==='compose')this._composeStash=this._captureState();
        else if(this._mode==='sightread')this._sightStash=this._captureState();
      }
      this._mode='play'; this._sightRead=false;
      const useEasy=!!(this._songEasy&&song.easy);
      const v=useEasy?song.easy:song;
      const tsLabel=v.ts||song.ts||'4/4';
      const ts=(this.TIME_SIGS||[]).find(t=>t.label===tsLabel)||{b:4,v:4,cap:8,label:tsLabel};
      this.ts=JSON.parse(JSON.stringify(ts));
      this.tempo=v.tempo||song.tempo||100; this._updTempoDisp&&this._updTempoDisp();
      this._legacyClef=song.clef||'treble';
      this._legacyKeysig=song.key||{name:'C',acc:0,type:'#'};
      this._clef=this._legacyClef;
      const _sk=song.key||{name:'C',acc:0,type:'#'};
      this._keysig={idx:0,name:_sk.name||'C',major:true,acc:_sk.acc||0,type:_sk.type||'#'};
      this._playSemi=0; this._playOct=0;
      const notes=this._buildSongNotes(useEasy?song.easy.spec:song.spec,this._legacyClef);
      this.parts=[{notes,clef:this._legacyClef,keysig:this._legacyKeysig,tone:song.tone||'piano',mute:false,solo:false}];
      this._activePart=0; this._tab='rhythm'; this._harmonies=song.harmonies||[];
      this._loopSel=[]; this._partSel={}; this._selectedIdx=null; this.selectedMeasure=null; this.selectedMeasureEnd=null; this._surpriseMeasures=[];
      const pk=(useEasy?(song.easy.pickup||0):(song.pickup||0)); this._pickup8=pk;
      const total=notes.reduce((a,n)=>a+(n.dur8||0),0);
      const shift=pk>0?(this.ts.cap-pk):0;
      this.totalMeasures=Math.max(1,Math.round((total+shift)/this.ts.cap));
      const s3=document.getElementById('cmp-s3');
      if(s3){ s3.classList.remove('sightread','editing','tab-melody','tab-harmony','repsmode'); s3.classList.add('playmode','tab-rhythm'); s3.classList.toggle('has-easy',!!song.easy); }
      const ttl=document.querySelector('#cmp-s3 .cmp-compose-title'); if(ttl)ttl.textContent='Play';
      const sheetTtl=document.getElementById('cmp-sheet-title'); if(sheetTtl)sheetTtl.textContent=song.title;
      const tin=document.getElementById('c-title'); if(tin)tin.value=song.title;
      this._setPlayEditLabel(false);
      this._updateEasyBtn(song);
      this._updateFlagBtn();
      this._updateApproveBtn();
      this._updatePlayToolbox();
      ['view-play','view-learn','view-shop','view-me'].forEach(vw=>document.getElementById(vw)?.classList.remove('active'));
      document.getElementById('view-compose')?.classList.add('active');
      this.closeMenu&&this.closeMenu();
      this.render(); requestAnimationFrame(()=>this.render());
      this._dressMascots&&this._dressMascots();
    }
});
