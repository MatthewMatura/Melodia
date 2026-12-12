// Mojo Studios: start-up hooks: Learn review card on navigation, app version stamp, home render after load.
import { Cmp } from './cmp.js';

  const navO=Cmp.navTo.bind(Cmp); Cmp.navTo=function(d){navO(d);if(d==='learn')this._renderLearnReviewCard&&this._renderLearnReviewCard();};
  window.APP_VERSION='2026.07.09 · 0900';
  try{ const _vs=document.getElementById('app-version-stamp'); if(_vs)_vs.textContent='Mojo Studios · v'+window.APP_VERSION; }catch(e){}
  try{Cmp._renderLearnReviewCard&&Cmp._renderLearnReviewCard();}catch(e){}

  function boot(){try{Cmp._beaverInner=((document.querySelector('.cmp-beaver-big')||{}).innerHTML)||((document.querySelector('.cmp-beaver')||{}).innerHTML)||'';}catch(e){}
    try{ Cmp.renderHome&&Cmp.renderHome(); }catch(e){}
  }
  document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,250)); // modules run before DOMContentLoaded, as the old inline script did
