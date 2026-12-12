// Mojo Studios: Learn: diagrams drawn for lessons, module swipe.
// Methods of the main app object (Cmp); `this` is Cmp.
import { S } from '../../core/storage.js';
import { Cmp, extend } from '../../app/cmp.js';

extend(Cmp, {
  _diagramSVG(key){
    if(!key) return '';
    if(key.indexOf('vis-ks-')===0){
      const rest=key.slice(7);
      const parts=rest.split('-');
      const name=parts[0];
      const clefType=parts[1]||'treble';
      const W='#f4f4f6';
      const fmf='font-family="Bravura,\'Times New Roman\',serif"';
      const KEYS={C:{t:'',n:0},G:{t:'#',n:1},D:{t:'#',n:2},A:{t:'#',n:3},E:{t:'#',n:4},B:{t:'#',n:5},Fs:{t:'#',n:6},Cs:{t:'#',n:7},F:{t:'b',n:1},Bb:{t:'b',n:2},Eb:{t:'b',n:3},Ab:{t:'b',n:4},Db:{t:'b',n:5},Gb:{t:'b',n:6},Cb:{t:'b',n:7}};
      // Staff lines now at y=40,60,80,100,120 (gap=20). Treble lines top→bottom: F5,D5,B4,G4,E4.
      // Accidental arrays store (note_center_y + rendering_offset):
      // Sharp ♯ at font-size 44: visual center ≈ baseline-19; rendered at SY[i]+14 → center at SY[i]-5; so SY[i]=note_y+5
      // Flat ♭ at font-size 44: belly center ≈ baseline-9; rendered at FY[i]+10 → belly at FY[i]+1; so FY[i]=note_y-1
      // Treble lines (top→bot): F5=40 D5=60 B4=80 G4=100 E4=120; spaces: G5=30(above) E5=50 C5=70 A4=90 F4=110
      const SY_T=[45,75,35,65,95,55,85];  // treble sharps: F#=F5 C#=C5 G#=G5 D#=D5 A#=A4 E#=E5 B#=B4
      const FY_T=[79,49,89,59,99,69,109]; // treble flats:  Bb=B4 Eb=E5 Ab=A4 Db=D5 Gb=G4 Cb=C5 Fb=F4
      // Bass lines (top→bot): A3=40 F3=60 D3=80 B2=100 G2=120; spaces: G3=50 E3=70 C3=90 A2=110
      const SY_B=[65,95,55,85,115,75,105];// bass sharps:  F#=F3 C#=C3 G#=G3 D#=D3 A#=A2 E#=E3 B#=B2
      const FY_B=[99,69,109,79,119,89,59];// bass flats:   Bb=B2 Eb=E3 Ab=A2 Db=D3 Gb=G2 Cb=C3 Fb=F3
      const SY = clefType==='bass' ? SY_B : SY_T;
      const FY = clefType==='bass' ? FY_B : FY_T;
      const k=KEYS[name]; if(!k) return '';
      const staff5=`<g stroke="${W}" stroke-width="2" fill="none" stroke-linecap="round"><line x1="60" y1="40" x2="380" y2="40"/><line x1="60" y1="60" x2="380" y2="60"/><line x1="60" y1="80" x2="380" y2="80"/><line x1="60" y1="100" x2="380" y2="100"/><line x1="60" y1="120" x2="380" y2="120"/></g>`;
      const barL=`<line x1="61" y1="40" x2="61" y2="120" stroke="${W}" stroke-width="2.5"/>`;
      const barR=`<line x1="378" y1="40" x2="378" y2="120" stroke="${W}" stroke-width="2.5"/>`;
      const clefSVG = clefType==='bass'
        ? `<text x="68" y="108" fill="${W}" font-size="84" ${fmf}>𝄢</text>`
        : `<text x="64" y="132" fill="${W}" font-size="120" ${fmf}>𝄞</text>`;
      let acc='';
      const x0=170, xs=22;
      if(k.t==='#') for(let i=0;i<k.n;i++) acc+=`<text x="${x0+i*xs}" y="${SY[i]+14}" fill="#f5c518" font-size="44" font-weight="900" ${fmf}>♯</text>`;
      else if(k.t==='b') for(let i=0;i<k.n;i++) acc+=`<text x="${x0+i*xs}" y="${FY[i]+10}" fill="#f5c518" font-size="44" font-weight="900" ${fmf}>♭</text>`;
      return `<svg viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg">${staff5}${barL}${barR}${clefSVG}${acc}</svg>`;
    }
    if(key.indexOf('vis-note-')===0 || key.indexOf('vis-int-')===0 || key.indexOf('vis-word-')===0){
      const WC='#f4f4f6';
      const fmf2='font-family="Bravura,\'Times New Roman\',serif"';
      const isInt = key.indexOf('vis-int-')===0;
      const isWord = key.indexOf('vis-word-')===0;
      const rest = key.slice(isInt?8:9);
      const parts = rest.split('-');
      const clefType = parts[parts.length-1];
      const noteStrs = parts.slice(0, parts.length-1);
      const LS={C:0,D:1,E:2,F:3,G:4,A:5,B:6};
      const baseAbs = clefType==='bass'?18 : clefType==='alto'?24 : clefType==='tenor'?22 : 30; // bottom line: bass G2, alto F3, tenor D3, treble E4
      const parse=(t)=>{ const m=t.match(/^([A-G])([sb]?)(\d)$/); return m?{l:m[1],acc:m[2],oct:parseInt(m[3],10)}:null; };
      const yFor=(n)=>{ const abs=n.oct*7+LS[n.l]; return 120-(abs-baseAbs)*10; };
      const staff5=`<g stroke="${WC}" stroke-width="2" fill="none" stroke-linecap="round"><line x1="60" y1="40" x2="380" y2="40"/><line x1="60" y1="60" x2="380" y2="60"/><line x1="60" y1="80" x2="380" y2="80"/><line x1="60" y1="100" x2="380" y2="100"/><line x1="60" y1="120" x2="380" y2="120"/></g>`;
      const barL=`<line x1="61" y1="40" x2="61" y2="120" stroke="${WC}" stroke-width="2.5"/>`;
      const barR=`<line x1="378" y1="40" x2="378" y2="120" stroke="${WC}" stroke-width="2.5"/>`;
      const clefSVG = clefType==='bass'
        ? `<text x="68" y="108" fill="${WC}" font-size="84" ${fmf2}>𝄢</text>`
        : (clefType==='alto'||clefType==='tenor')
          ? `<text x="60" y="${clefType==='alto'?115:95}" fill="${WC}" font-size="84" ${fmf2}>𝄡</text>`
          : `<text x="64" y="132" fill="${WC}" font-size="120" ${fmf2}>𝄞</text>`;
      const drawNote=(n,cx)=>{
        if(!n) return '';
        const ny=yFor(n); let s='';
        if(ny<40){ for(let ly=20; ly>=ny; ly-=20) s+=`<line x1="${cx-15}" y1="${ly}" x2="${cx+15}" y2="${ly}" stroke="${WC}" stroke-width="2"/>`; }
        if(ny>120){ for(let ly=140; ly<=ny; ly+=20) s+=`<line x1="${cx-15}" y1="${ly}" x2="${cx+15}" y2="${ly}" stroke="${WC}" stroke-width="2"/>`; }
        if(n.acc==='s') s+=`<text x="${cx-32}" y="${ny+14}" fill="#f5c518" font-size="40" font-weight="900" ${fmf2}>♯</text>`;
        else if(n.acc==='b') s+=`<text x="${cx-30}" y="${ny+11}" fill="#f5c518" font-size="40" font-weight="900" ${fmf2}>♭</text>`;
        s+=`<ellipse cx="${cx}" cy="${ny}" rx="9" ry="6.5" fill="${WC}" transform="rotate(-20 ${cx} ${ny})"/>`;
        if(ny<=80) s+=`<line x1="${cx-8}" y1="${ny}" x2="${cx-8}" y2="${ny+40}" stroke="${WC}" stroke-width="2.2"/>`;
        else s+=`<line x1="${cx+8}" y1="${ny}" x2="${cx+8}" y2="${ny-40}" stroke="${WC}" stroke-width="2.2"/>`;
        return s;
      };
      let body='';
      if(isInt){ body=drawNote(parse(noteStrs[0]),185)+drawNote(parse(noteStrs[1]),265); }
      else if(isWord){
        const n=noteStrs.length, x0=158, x1=362;
        body=noteStrs.map((t,i)=>`<g class="vw-n" data-i="${i}">${drawNote(parse(t), n<2?260:Math.round(x0+i*(x1-x0)/(n-1)))}</g>`).join('');
      }
      else { body=drawNote(parse(noteStrs[0]),215); }
      return `<svg viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg">${staff5}${barL}${barR}${clefSVG}${body}</svg>`;
    }
    if(key.indexOf('vis-dur-')===0){
      const WC='#f4f4f6';
      const fmf2='font-family="Bravura,\'Times New Roman\',serif"';
      const name=key.slice(8);
      const cx=200, cy=98;
      const headFilled=`<ellipse cx="${cx}" cy="${cy}" rx="13" ry="9.5" fill="${WC}" transform="rotate(-20 ${cx} ${cy})"/>`;
      const headHalf=`<ellipse cx="${cx}" cy="${cy}" rx="13" ry="9.5" fill="none" stroke="${WC}" stroke-width="4" transform="rotate(-20 ${cx} ${cy})"/>`;
      const headWhole=`<ellipse cx="${cx}" cy="${cy}" rx="16" ry="9.5" fill="none" stroke="${WC}" stroke-width="4.5"/>`;
      const stem=`<line x1="${cx+12}" y1="${cy-3}" x2="${cx+12}" y2="${cy-62}" stroke="${WC}" stroke-width="3"/>`;
      const flag1=`<path d="M${cx+12} ${cy-62} q22 6 18 30 q8 -20 -18 -24 z" fill="${WC}"/>`;
      const flag2=`<path d="M${cx+12} ${cy-46} q22 6 18 30 q8 -20 -18 -24 z" fill="${WC}"/>`;
      const dot=`<circle cx="${cx+28}" cy="${cy}" r="4.5" fill="${WC}"/>`;
      const wrapN=(c)=>`<svg viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg">${c}</svg>`;
      const restG=(g)=>wrapN(`<text x="200" y="120" fill="${WC}" font-size="110" ${fmf2} text-anchor="middle">${g}</text>`);
      switch(name){
        case 'whole':      return wrapN(headWhole);
        case 'half':       return wrapN(headHalf+stem);
        case 'quarter':    return wrapN(headFilled+stem);
        case 'eighth':     return wrapN(headFilled+stem+flag1);
        case 'sixteenth':  return wrapN(headFilled+stem+flag1+flag2);
        case 'dotquarter': return wrapN(headFilled+stem+dot);
        case 'dothalf':    return wrapN(headHalf+stem+dot);
        case 'wholerest':  return restG('𝄻');
        case 'halfrest':   return restG('𝄼');
        case 'quarterrest':return restG('𝄽');
        case 'eighthrest': return restG('𝄾');
        default: return '';
      }
    }
    if(key.indexOf('vis-tri-')===0){
      const WC='#f4f4f6';
      const fmf2='font-family="Bravura,\'Times New Roman\',serif"';
      const rest=key.slice(8); const parts=rest.split('-');
      const clefType=parts[parts.length-1]; const ns=parts.slice(0,parts.length-1);
      const LS={C:0,D:1,E:2,F:3,G:4,A:5,B:6};
      const baseAbs = clefType==='bass' ? 18 : 30;
      const parse=(t)=>{ const m=t.match(/^([A-G])([sb]?)(\d)$/); return m?{l:m[1],acc:m[2],oct:parseInt(m[3],10)}:null; };
      const yFor=(n)=>{ const abs=n.oct*7+LS[n.l]; return 120-(abs-baseAbs)*10; };
      const staff5=`<g stroke="${WC}" stroke-width="2" fill="none" stroke-linecap="round"><line x1="60" y1="40" x2="380" y2="40"/><line x1="60" y1="60" x2="380" y2="60"/><line x1="60" y1="80" x2="380" y2="80"/><line x1="60" y1="100" x2="380" y2="100"/><line x1="60" y1="120" x2="380" y2="120"/></g>`;
      const barL=`<line x1="61" y1="40" x2="61" y2="120" stroke="${WC}" stroke-width="2.5"/>`;
      const barR=`<line x1="378" y1="40" x2="378" y2="120" stroke="${WC}" stroke-width="2.5"/>`;
      const clefSVG = clefType==='bass' ? `<text x="68" y="108" fill="${WC}" font-size="84" ${fmf2}>𝄢</text>` : `<text x="64" y="132" fill="${WC}" font-size="120" ${fmf2}>𝄞</text>`;
      const cx=210; let body='';
      ns.forEach((t)=>{ const n=parse(t); if(!n) return; const ny=yFor(n);
        if(ny<40){ for(let ly=20; ly>=ny; ly-=20) body+=`<line x1="${cx-15}" y1="${ly}" x2="${cx+15}" y2="${ly}" stroke="${WC}" stroke-width="2"/>`; }
        if(ny>120){ for(let ly=140; ly<=ny; ly+=20) body+=`<line x1="${cx-15}" y1="${ly}" x2="${cx+15}" y2="${ly}" stroke="${WC}" stroke-width="2"/>`; }
        if(n.acc==='s') body+=`<text x="${cx-34}" y="${ny+14}" fill="#f5c518" font-size="38" font-weight="900" ${fmf2}>♯</text>`;
        else if(n.acc==='b') body+=`<text x="${cx-32}" y="${ny+11}" fill="#f5c518" font-size="38" font-weight="900" ${fmf2}>♭</text>`;
        body+=`<ellipse cx="${cx}" cy="${ny}" rx="9" ry="6.5" fill="${WC}" transform="rotate(-20 ${cx} ${ny})"/>`;
      });
      return `<svg viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg">${staff5}${barL}${barR}${clefSVG}${body}</svg>`;
    }
    if(key.indexOf('vis-dyn-')===0){
      const WC='#f4f4f6'; const name=key.slice(8);
      const wrapN=(c)=>`<svg viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg">${c}</svg>`;
      if(name==='cresc') return wrapN(`<line x1="80" y1="80" x2="320" y2="48" stroke="${WC}" stroke-width="4" stroke-linecap="round"/><line x1="80" y1="80" x2="320" y2="112" stroke="${WC}" stroke-width="4" stroke-linecap="round"/>`);
      if(name==='dim') return wrapN(`<line x1="320" y1="80" x2="80" y2="48" stroke="${WC}" stroke-width="4" stroke-linecap="round"/><line x1="320" y1="80" x2="80" y2="112" stroke="${WC}" stroke-width="4" stroke-linecap="round"/>`);
      return wrapN(`<text x="200" y="118" fill="${WC}" font-size="76" font-style="italic" font-weight="900" font-family="'Times New Roman',serif" text-anchor="middle">${name}</text>`);
    }
    if(key.indexOf('vis-art-')===0){
      const WC='#f4f4f6';
      const fmf2='font-family="Bravura,\'Times New Roman\',serif"';
      const name=key.slice(8);
      const wrapN=(c)=>`<svg viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg">${c}</svg>`;
      const cy=98;
      const noteAt=(x,yy)=>`<ellipse cx="${x}" cy="${yy}" rx="13" ry="9.5" fill="${WC}" transform="rotate(-20 ${x} ${yy})"/><line x1="${x-12}" y1="${yy+3}" x2="${x-12}" y2="${yy+56}" stroke="${WC}" stroke-width="3"/>`;
      if(name==='slur'){ const x1=150,x2=250; return wrapN(noteAt(x1,cy)+noteAt(x2,cy-30)+`<path d="M${x1} ${cy-20} Q200 ${cy-58} ${x2} ${cy-50}" stroke="${WC}" stroke-width="3" fill="none"/>`); }
      if(name==='tie'){ const x1=160,x2=240; return wrapN(noteAt(x1,cy)+noteAt(x2,cy)+`<path d="M${x1} ${cy+16} Q200 ${cy+46} ${x2} ${cy+16}" stroke="${WC}" stroke-width="3" fill="none"/>`); }
      const cx=200; const ay=cy-30; let mark='';
      if(name==='staccato') mark=`<circle cx="${cx}" cy="${ay+6}" r="4.5" fill="${WC}"/>`;
      else if(name==='accent') mark=`<path d="M${cx-13} ${ay-7} L${cx+11} ${ay+2} L${cx-13} ${ay+11}" stroke="${WC}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      else if(name==='tenuto') mark=`<line x1="${cx-13}" y1="${ay+4}" x2="${cx+13}" y2="${ay+4}" stroke="${WC}" stroke-width="4" stroke-linecap="round"/>`;
      else if(name==='marcato') mark=`<path d="M${cx-11} ${ay+9} L${cx} ${ay-9} L${cx+11} ${ay+9}" stroke="${WC}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      else if(name==='fermata') mark=`<path d="M${cx-20} ${ay+8} Q${cx} ${ay-22} ${cx+20} ${ay+8}" stroke="${WC}" stroke-width="3" fill="none"/><circle cx="${cx}" cy="${ay-2}" r="3.2" fill="${WC}"/>`;
      return wrapN(noteAt(cx,cy)+mark);
    }
    if(key.indexOf('vis-meas-')===0){
      const WC='#f4f4f6', GG='#f5c518';
      const fmf2='font-family="Bravura,\'Times New Roman\',serif"';
      const seg=key.slice(9).split('-');            // [num, den, tokensCSV]
      const num=seg[0]||'4', den=seg[1]||'4';
      const toks=(seg[2]||'').split(',').filter(Boolean);
      const cy=92;
      const drawNote=(cx,kind)=>{
        const hF=`<ellipse cx="${cx}" cy="${cy}" rx="12" ry="9" fill="${WC}" transform="rotate(-20 ${cx} ${cy})"/>`;
        const hH=`<ellipse cx="${cx}" cy="${cy}" rx="12" ry="9" fill="none" stroke="${WC}" stroke-width="3.5" transform="rotate(-20 ${cx} ${cy})"/>`;
        const hW=`<ellipse cx="${cx}" cy="${cy}" rx="15" ry="9" fill="none" stroke="${WC}" stroke-width="4"/>`;
        const st=`<line x1="${cx+11}" y1="${cy-3}" x2="${cx+11}" y2="${cy-54}" stroke="${WC}" stroke-width="2.8"/>`;
        const f1=`<path d="M${cx+11} ${cy-54} q20 6 16 27 q7 -18 -16 -22 z" fill="${WC}"/>`;
        const f2=`<path d="M${cx+11} ${cy-40} q20 6 16 27 q7 -18 -16 -22 z" fill="${WC}"/>`;
        const dt=`<circle cx="${cx+26}" cy="${cy}" r="4" fill="${WC}"/>`;
        switch(kind){
          case 'w':return hW; case 'h':return hH+st; case 'q':return hF+st;
          case 'e':return hF+st+f1; case 's':return hF+st+f1+f2;
          case 'hd':return hH+st+dt; case 'qd':return hF+st+dt; case 'ed':return hF+st+f1+dt;
          default:return '';
        }
      };
      const restGly={W:'𝄻',H:'𝄼',Q:'𝄽',E:'𝄾',S:'𝄿'};
      const line=`<line x1="56" y1="${cy}" x2="404" y2="${cy}" stroke="${WC}" stroke-width="2"/>`;
      const barL=`<line x1="57" y1="${cy-36}" x2="57" y2="${cy+20}" stroke="${WC}" stroke-width="2.5"/>`;
      const barR=`<line x1="403" y1="${cy-36}" x2="403" y2="${cy+20}" stroke="${WC}" stroke-width="2.5"/>`;
      const ts=`<text x="76" y="${cy-8}" fill="${WC}" font-size="26" font-weight="900" text-anchor="middle" font-family="Georgia,serif">${num}</text><text x="76" y="${cy+18}" fill="${WC}" font-size="26" font-weight="900" text-anchor="middle" font-family="Georgia,serif">${den}</text>`;
      const n=Math.max(1,toks.length);
      const x0=104, x1=392, step=(x1-x0)/n;
      let body='';
      toks.forEach((t,i)=>{
        const cx=x0+step*i+step/2;
        if(t==='x'){
          body+=`<rect x="${cx-19}" y="${cy-30}" width="38" height="52" rx="8" fill="rgba(245,197,24,0.08)" stroke="${GG}" stroke-width="2.5" stroke-dasharray="5 4"/><text x="${cx}" y="${cy+12}" fill="${GG}" font-size="30" font-weight="900" text-anchor="middle" font-family="Georgia,serif">?</text>`;
        } else if(restGly[t]){
          body+=`<text x="${cx}" y="${cy+12}" fill="${WC}" font-size="60" ${fmf2} text-anchor="middle">${restGly[t]}</text>`;
        } else { body+=drawNote(cx,t); }
      });
      return `<svg viewBox="0 0 460 150" xmlns="http://www.w3.org/2000/svg">${line}${barL}${barR}${ts}${body}</svg>`;
    }
    const W='#f4f4f6', G='#f5c518', R='#ef4444', V='#22c55e', M='#a89878';
    const fmf='font-family="Bravura,\'Times New Roman\',serif"';
    const head='<defs><marker id="lmah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="'+G+'"/></marker><marker id="lmahr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="'+R+'"/></marker><marker id="lmahg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="'+V+'"/></marker></defs>';
    const wrap=(c,h=140)=>`<svg viewBox="0 0 320 ${h}" xmlns="http://www.w3.org/2000/svg">${head}${c}</svg>`;
    const staff=(x,y,w)=>`<g stroke="${W}" stroke-width="1.4" fill="none"><line x1="${x}" y1="${y}" x2="${x+w}" y2="${y}"/><line x1="${x}" y1="${y+12}" x2="${x+w}" y2="${y+12}"/><line x1="${x}" y1="${y+24}" x2="${x+w}" y2="${y+24}"/><line x1="${x}" y1="${y+36}" x2="${x+w}" y2="${y+36}"/><line x1="${x}" y1="${y+48}" x2="${x+w}" y2="${y+48}"/></g>`;
    switch(key){
      case 'staff-lines':
        return wrap(
          staff(110,30,180)+
          `<path d="M105,30 L100,30 L100,78 L105,78" stroke="${G}" stroke-width="1.8" fill="none"/>`+
          `<text x="94" y="59" fill="${G}" font-size="13" font-weight="900" text-anchor="end">5 LINES</text>`+
          `<line x1="240" y1="120" x2="220" y2="62" stroke="${G}" stroke-width="1.6" marker-end="url(#lmah)"/>`+
          `<text x="245" y="128" fill="${G}" font-size="13" font-weight="900">4 SPACES</text>`
        );
      case 'clef-start':
        return wrap(
          staff(80,42,210)+
          `<text x="95" y="98" fill="${W}" font-size="58" ${fmf}>𝄞</text>`+
          `<line x1="115" y1="20" x2="115" y2="40" stroke="${G}" stroke-width="1.8" marker-end="url(#lmah)"/>`+
          `<text x="135" y="20" fill="${G}" font-size="13" font-weight="900">CLEF goes at the START</text>`+
          `<text x="135" y="36" fill="${G}" font-size="11" font-weight="700">(first thing on every staff)</text>`
        );
      case 'treble-clef':
        return wrap(
          `<text x="50" y="86" fill="${W}" font-size="50" ${fmf} text-anchor="middle">𝄢</text>`+
          `<text x="125" y="86" fill="${W}" font-size="50" ${fmf} text-anchor="middle">𝄞</text>`+
          `<text x="200" y="86" fill="${W}" font-size="50" ${fmf} text-anchor="middle">♯</text>`+
          `<text x="270" y="86" fill="${W}" font-size="50" ${fmf} text-anchor="middle">♭</text>`+
          `<ellipse cx="125" cy="72" rx="34" ry="38" stroke="${G}" stroke-width="2.2" fill="none"/>`+
          `<text x="125" y="130" fill="${G}" font-size="14" font-weight="900" text-anchor="middle">TREBLE CLEF</text>`
        );
      case 'sharp-symbol':
        return wrap(
          `<text x="140" y="110" fill="${W}" font-size="92" ${fmf} text-anchor="middle">♯</text>`+
          `<line x1="240" y1="60" x2="195" y2="72" stroke="${G}" stroke-width="1.8" marker-end="url(#lmah)"/>`+
          `<text x="245" y="56" fill="${G}" font-size="15" font-weight="900">SHARP</text>`+
          `<text x="245" y="76" fill="${G}" font-size="12" font-weight="700">raises a note</text>`+
          `<text x="245" y="92" fill="${G}" font-size="12" font-weight="700">a half step</text>`
        );
      case 'sharp-raises':
        return wrap(
          `<text x="100" y="105" fill="${G}" font-size="78" ${fmf} text-anchor="middle">♯</text>`+
          `<line x1="220" y1="110" x2="220" y2="40" stroke="${G}" stroke-width="3" marker-end="url(#lmah)"/>`+
          `<text x="220" y="28" fill="${G}" font-size="15" font-weight="900" text-anchor="middle">RAISES</text>`+
          `<text x="220" y="130" fill="${G}" font-size="12" font-weight="700" text-anchor="middle">½ step UP</text>`
        );
      case 'flat-symbol':
        return wrap(
          `<text x="140" y="110" fill="${W}" font-size="92" ${fmf} text-anchor="middle">♭</text>`+
          `<line x1="240" y1="60" x2="195" y2="72" stroke="${G}" stroke-width="1.8" marker-end="url(#lmah)"/>`+
          `<text x="245" y="56" fill="${G}" font-size="15" font-weight="900">FLAT</text>`+
          `<text x="245" y="76" fill="${G}" font-size="12" font-weight="700">lowers a note</text>`+
          `<text x="245" y="92" fill="${G}" font-size="12" font-weight="700">a half step</text>`
        );
      case 'flat-lowers':
        return wrap(
          `<text x="100" y="105" fill="${G}" font-size="78" ${fmf} text-anchor="middle">♭</text>`+
          `<line x1="220" y1="40" x2="220" y2="110" stroke="${G}" stroke-width="3" marker-end="url(#lmah)"/>`+
          `<text x="220" y="28" fill="${G}" font-size="15" font-weight="900" text-anchor="middle">LOWERS</text>`+
          `<text x="220" y="130" fill="${G}" font-size="12" font-weight="700" text-anchor="middle">½ step DOWN</text>`
        );
      case 'lines-spaces':
        return wrap(
          staff(80,40,200)+
          `<ellipse cx="130" cy="64" rx="9" ry="6" fill="${W}"/>`+
          `<line x1="139" y1="64" x2="139" y2="30" stroke="${W}" stroke-width="1.5"/>`+
          `<ellipse cx="220" cy="46" rx="9" ry="6" fill="${W}"/>`+
          `<line x1="229" y1="46" x2="229" y2="14" stroke="${W}" stroke-width="1.5"/>`+
          `<line x1="130" y1="110" x2="130" y2="75" stroke="${G}" stroke-width="1.6" marker-end="url(#lmah)"/>`+
          `<text x="130" y="124" fill="${G}" font-size="12" font-weight="900" text-anchor="middle">ON A LINE</text>`+
          `<line x1="240" y1="110" x2="225" y2="58" stroke="${G}" stroke-width="1.6" marker-end="url(#lmah)"/>`+
          `<text x="248" y="124" fill="${G}" font-size="12" font-weight="900" text-anchor="middle">IN A SPACE</text>`
        );
      case 'keysig-after-clef':
        return wrap(
          staff(60,50,230)+
          `<text x="72" y="106" fill="${W}" font-size="54" ${fmf}>𝄞</text>`+
          `<text x="128" y="68" fill="${W}" font-size="24" ${fmf}>♯</text>`+
          `<text x="144" y="80" fill="${W}" font-size="24" ${fmf}>♯</text>`+
          `<line x1="140" y1="20" x2="140" y2="50" stroke="${G}" stroke-width="1.8" marker-end="url(#lmah)"/>`+
          `<text x="160" y="20" fill="${G}" font-size="13" font-weight="900">KEY SIGNATURE</text>`+
          `<text x="160" y="36" fill="${G}" font-size="11" font-weight="700">(right after the clef)</text>`
        );
      case 'keysig-sharps-or-flats':
        return wrap(
          staff(60,20,200)+
          `<text x="68" y="76" fill="${W}" font-size="40" ${fmf}>𝄞</text>`+
          `<text x="112" y="38" fill="${W}" font-size="18" ${fmf}>♯</text>`+
          `<text x="125" y="48" fill="${W}" font-size="18" ${fmf}>♯</text>`+
          `<text x="138" y="38" fill="${W}" font-size="18" ${fmf}>♯</text>`+
          `<text x="270" y="48" fill="${G}" font-size="13" font-weight="900">SHARPS</text>`+
          staff(60,100,200)+
          `<text x="68" y="156" fill="${W}" font-size="40" ${fmf}>𝄞</text>`+
          `<text x="114" y="118" fill="${W}" font-size="18" ${fmf}>♭</text>`+
          `<text x="128" y="126" fill="${W}" font-size="18" ${fmf}>♭</text>`+
          `<text x="270" y="128" fill="${G}" font-size="13" font-weight="900">FLATS</text>`+
          `<text x="160" y="180" fill="${G}" font-size="13" font-weight="900" text-anchor="middle">a key signature = SHARPS or FLATS</text>`,
          200
        );
      case 'keysig-no-mix':
        return wrap(
          `<text x="60" y="48" fill="${V}" font-size="26" font-weight="900" text-anchor="middle">✓</text>`+
          `<text x="60" y="92" fill="${W}" font-size="32" ${fmf} text-anchor="middle">♯♯♯</text>`+
          `<text x="160" y="48" fill="${V}" font-size="26" font-weight="900" text-anchor="middle">✓</text>`+
          `<text x="160" y="92" fill="${W}" font-size="32" ${fmf} text-anchor="middle">♭♭</text>`+
          `<text x="260" y="48" fill="${R}" font-size="26" font-weight="900" text-anchor="middle">✗</text>`+
          `<text x="260" y="92" fill="${W}" font-size="32" ${fmf} text-anchor="middle">♯♭♯</text>`+
          `<text x="160" y="125" fill="${G}" font-size="13" font-weight="900" text-anchor="middle">Sharps OR Flats — NEVER both</text>`
        );
      case 'keysig-applies-all':
        return wrap(
          staff(40,40,260)+
          `<text x="50" y="96" fill="${W}" font-size="50" ${fmf}>𝄞</text>`+
          `<text x="108" y="50" fill="${G}" font-size="22" ${fmf}>♯</text>`+
          `<ellipse cx="155" cy="40" rx="7" ry="5" fill="${W}"/>`+
          `<line x1="162" y1="40" x2="162" y2="74" stroke="${W}" stroke-width="1.4"/>`+
          `<ellipse cx="195" cy="40" rx="7" ry="5" fill="${W}"/>`+
          `<line x1="202" y1="40" x2="202" y2="74" stroke="${W}" stroke-width="1.4"/>`+
          `<ellipse cx="235" cy="40" rx="7" ry="5" fill="${W}"/>`+
          `<line x1="242" y1="40" x2="242" y2="74" stroke="${W}" stroke-width="1.4"/>`+
          `<ellipse cx="275" cy="40" rx="7" ry="5" fill="${W}"/>`+
          `<line x1="282" y1="40" x2="282" y2="74" stroke="${W}" stroke-width="1.4"/>`+
          `<line x1="118" y1="20" x2="118" y2="46" stroke="${G}" stroke-width="1.6" marker-end="url(#lmah)"/>`+
          `<text x="135" y="22" fill="${G}" font-size="12" font-weight="900">F♯ here means…</text>`+
          `<text x="170" y="120" fill="${G}" font-size="13" font-weight="900" text-anchor="middle">…every F is played F♯ — all song</text>`
        );
      case 'keysig-clean':
        return wrap(
          staff(40,18,260)+
          `<text x="48" y="62" fill="${W}" font-size="34" ${fmf}>𝄞</text>`+
          `<text x="92" y="36" fill="${W}" font-size="16" ${fmf}>♯</text>`+
          `<ellipse cx="110" cy="36" rx="5" ry="4" fill="${W}"/>`+
          `<text x="128" y="36" fill="${W}" font-size="16" ${fmf}>♯</text>`+
          `<ellipse cx="146" cy="36" rx="5" ry="4" fill="${W}"/>`+
          `<text x="164" y="36" fill="${W}" font-size="16" ${fmf}>♯</text>`+
          `<ellipse cx="182" cy="36" rx="5" ry="4" fill="${W}"/>`+
          `<text x="200" y="36" fill="${W}" font-size="16" ${fmf}>♯</text>`+
          `<ellipse cx="218" cy="36" rx="5" ry="4" fill="${W}"/>`+
          `<text x="236" y="36" fill="${W}" font-size="16" ${fmf}>♯</text>`+
          `<ellipse cx="254" cy="36" rx="5" ry="4" fill="${W}"/>`+
          `<text x="278" y="42" fill="${R}" font-size="11" font-weight="900">✗ cluttered</text>`+
          staff(40,98,260)+
          `<text x="48" y="142" fill="${W}" font-size="34" ${fmf}>𝄞</text>`+
          `<text x="84" y="116" fill="${W}" font-size="16" ${fmf}>♯</text>`+
          `<ellipse cx="120" cy="116" rx="5" ry="4" fill="${W}"/>`+
          `<ellipse cx="150" cy="116" rx="5" ry="4" fill="${W}"/>`+
          `<ellipse cx="180" cy="116" rx="5" ry="4" fill="${W}"/>`+
          `<ellipse cx="210" cy="116" rx="5" ry="4" fill="${W}"/>`+
          `<ellipse cx="240" cy="116" rx="5" ry="4" fill="${W}"/>`+
          `<text x="278" y="122" fill="${V}" font-size="11" font-weight="900">✓ clean</text>`+
          `<text x="160" y="178" fill="${G}" font-size="13" font-weight="900" text-anchor="middle">key signature saves time + clutter</text>`,
          195
        );
      case 'three-flats-named':
        return wrap(
          staff(60,50,230)+
          `<text x="68" y="106" fill="${W}" font-size="54" ${fmf}>𝄞</text>`+
          `<text x="128" y="68" fill="${W}" font-size="24" ${fmf}>♭</text>`+
          `<text x="148" y="84" fill="${W}" font-size="24" ${fmf}>♭</text>`+
          `<text x="168" y="100" fill="${W}" font-size="24" ${fmf}>♭</text>`+
          `<text x="132" y="22" fill="${G}" font-size="13" font-weight="900" text-anchor="middle">B♭</text>`+
          `<text x="155" y="22" fill="${G}" font-size="13" font-weight="900" text-anchor="middle">E♭</text>`+
          `<text x="178" y="22" fill="${G}" font-size="13" font-weight="900" text-anchor="middle">A♭</text>`+
          `<line x1="132" y1="28" x2="132" y2="58" stroke="${G}" stroke-width="1.2"/>`+
          `<line x1="155" y1="28" x2="155" y2="74" stroke="${G}" stroke-width="1.2"/>`+
          `<line x1="178" y1="28" x2="178" y2="90" stroke="${G}" stroke-width="1.2"/>`+
          `<text x="160" y="132" fill="${G}" font-size="12" font-weight="700" text-anchor="middle">3 specific notes flatted — all song</text>`
        );
      case 'keysig-not-tempo':
        return wrap(
          staff(60,55,220)+
          `<text x="68" y="111" fill="${W}" font-size="54" ${fmf}>𝄞</text>`+
          `<text x="128" y="73" fill="${W}" font-size="22" ${fmf}>♯</text>`+
          `<text x="144" y="85" fill="${W}" font-size="22" ${fmf}>♯</text>`+
          `<text x="60" y="34" fill="${W}" font-size="15" font-style="italic" font-weight="700">Allegro ♩=120</text>`+
          `<line x1="290" y1="74" x2="170" y2="74" stroke="${V}" stroke-width="1.6" marker-end="url(#lmahg)"/>`+
          `<text x="296" y="62" fill="${V}" font-size="11" font-weight="900" text-anchor="end">✓ key signature</text>`+
          `<line x1="270" y1="34" x2="170" y2="34" stroke="${R}" stroke-width="1.6" marker-end="url(#lmahr)"/>`+
          `<text x="280" y="22" fill="${R}" font-size="11" font-weight="900" text-anchor="end">✗ tempo (separate)</text>`
        );
    }
    return '';
  },

  _wireModuleSwipe(){
    document.querySelectorAll('.learn-modules').forEach(panel=>{
      const handle=panel.querySelector('.lm-handle');
      if(!handle || handle._wired) return;
      handle._wired=true;
      let startX=0, dx=0, dragging=false, didDrag=false;
      const onStart=(e)=>{
        const t=e.touches?e.touches[0]:e;
        startX=t.clientX; dx=0; dragging=true; didDrag=false;
        panel.style.transition='none';
      };
      const onMove=(e)=>{
        if(!dragging) return;
        const t=e.touches?e.touches[0]:e;
        dx=Math.max(0,t.clientX-startX);
        if(dx>4) didDrag=true;
        panel.style.transform='translateX('+dx+'px)';
      };
      const onEnd=()=>{
        if(!dragging) return;
        dragging=false;
        panel.style.transition='';
        panel.style.transform='';
        if(dx>80) Cmp.closeLesson();
      };
      handle.addEventListener('touchstart',onStart,{passive:true});
      handle.addEventListener('touchmove',onMove,{passive:true});
      handle.addEventListener('touchend',onEnd);
      handle.addEventListener('touchcancel',onEnd);
      handle.addEventListener('click',(e)=>{ if(!didDrag) Cmp.closeLesson(); });
    });
    // Round picker swipe-handle
    const pickers=[
      {h:'lm-picker-handle', p:'lm-picker-panel', close:()=>Cmp.closeRoundPicker()},
      {h:'lh-topic-handle', p:'lh-topic-panel', close:()=>Cmp.closeTopic()}
    ];
    pickers.forEach(cfg=>{
      const handle=document.getElementById(cfg.h);
      const panel=document.getElementById(cfg.p);
      if(!handle || !panel || handle._wired) return;
      handle._wired=true;
      let sx=0, dx=0, drag=false, didDrag=false;
      const ps=(e)=>{ const t=e.touches?e.touches[0]:e; sx=t.clientX; dx=0; drag=true; didDrag=false; panel.style.transition='none'; };
      const pm=(e)=>{ if(!drag) return; const t=e.touches?e.touches[0]:e; dx=Math.max(0,t.clientX-sx); if(dx>4) didDrag=true; panel.style.transform='translateX('+dx+'px)'; };
      const pe=()=>{ if(!drag) return; drag=false; panel.style.transition=''; panel.style.transform=''; if(dx>80) cfg.close(); };
      handle.addEventListener('touchstart',ps,{passive:true});
      handle.addEventListener('touchmove',pm,{passive:true});
      handle.addEventListener('touchend',pe);
      handle.addEventListener('touchcancel',pe);
      handle.addEventListener('click',()=>{ if(!didDrag) cfg.close(); });
    });
  },
});
