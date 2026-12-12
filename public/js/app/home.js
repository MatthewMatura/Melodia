// Mojo Studios: home screen render.
import { Cmp } from './cmp.js';

  Cmp.renderHome=function(){
    try{ const m=document.getElementById('home-mascot'); if(m&&this._mojoPreviewMarkup) m.innerHTML=this._mojoPreviewMarkup(184); }catch(e){}
    try{ this._refreshBux&&this._refreshBux(); }catch(e){}
  };
  // Dominant color of an emoji, sampled once on an offscreen canvas and cached.
  // Lets Color sort work for every shop item without hand-maintaining a color table.
