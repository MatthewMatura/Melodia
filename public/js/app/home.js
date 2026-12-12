// Mojo Studios: home screen render.
import { Cmp } from './cmp.js';

  Cmp.renderHome=function(){
    try{ const m=document.getElementById('home-mascot'); if(m&&this._mojoPreviewMarkup) m.innerHTML=this._mojoPreviewMarkup(184); }catch(e){}
  };
