// Mojo Studios: hooks Mojo into navigation, Me and tabs; app version stamp; start-up (copies Mojo markup, renders home).
import { Cmp } from '../app/cmp.js';

  const navO=Cmp.navTo.bind(Cmp); Cmp.navTo=function(d){if(d!=='shop')this._clearPreview&&this._clearPreview();navO(d);this._dressMascots();if(d==='me')this._renderMojoCloset();if(d==='learn')this._renderLearnReviewCard&&this._renderLearnReviewCard();};
  window.APP_VERSION='2026.07.09 · 0900';
  try{ const _vs=document.getElementById('app-version-stamp'); if(_vs)_vs.textContent='Mojo Studios · v'+window.APP_VERSION; }catch(e){}
  const meO=Cmp.renderMe.bind(Cmp); Cmp.renderMe=function(){meO();this._renderBank();this._renderMojoCloset();};
  try{Cmp._renderLearnReviewCard&&Cmp._renderLearnReviewCard();}catch(e){}
  if(Cmp.setTab){const tabO=Cmp.setTab.bind(Cmp); Cmp.setTab=function(t){tabO(t);this._dressMascots();};}

  function boot(){try{Cmp._beaverInner=((document.querySelector('.cmp-beaver-big')||{}).innerHTML)||((document.querySelector('.cmp-beaver')||{}).innerHTML)||'';Cmp._dressMascots();}catch(e){}
    try{ Cmp.renderHome&&Cmp.renderHome(); }catch(e){}
    try{ ['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{Cmp._armDiceIdle&&Cmp._armDiceIdle();},{passive:true})); Cmp._armDiceIdle&&Cmp._armDiceIdle(); }catch(e){}
  }
  document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,250)); // modules run before DOMContentLoaded, as the old inline script did
