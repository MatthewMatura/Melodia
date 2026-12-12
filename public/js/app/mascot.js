// Mojo Studios: draws the Mojo mascot (copied from the inline beaver SVG in index.html).
// Methods of the main app object (Cmp); `this` is Cmp.
import { Cmp, extend } from './cmp.js';

extend(Cmp, {
  _mojoPreviewMarkup(size){
    if(!this._beaverInner)this._beaverInner=((document.querySelector('.cmp-beaver-big')||{}).innerHTML)||((document.querySelector('.cmp-beaver')||{}).innerHTML)||'';
    return `<svg class="cmp-beaver" viewBox="0 0 100 130" width="${size}" height="${Math.round(size*1.3)}" xmlns="http://www.w3.org/2000/svg">${this._beaverInner}</svg>`;
  },
});
