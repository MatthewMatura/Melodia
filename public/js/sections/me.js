// Mojo Studios: Me page: name, voice setting.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  // ---- Me / profile page ----
  _avatars:['🦫','🦒','🐶','🐱','🦊','🐼','🐯','🦁','🐵','🐸','🦉','🐧','🦄','🐢','🐲'],
  get _profileName(){ try{return localStorage.getItem('melodia:name')||'';}catch(e){return '';} },
  saveName(v){ try{localStorage.setItem('melodia:name',v||'');}catch(e){} },
  get _avatar(){ try{return localStorage.getItem('melodia:avatar')||'🦫';}catch(e){return '🦫';} },
  cycleAvatar(){ const a=this._avatars, nx=a[(a.indexOf(this._avatar)+1)%a.length]; try{localStorage.setItem('melodia:avatar',nx);}catch(e){} const el=document.getElementById('me-avatar'); if(el)el.textContent=nx; },
  get _voiceOn(){ try{return localStorage.getItem('melodia:voice')!=='off';}catch(e){return true;} },
  toggleVoiceSetting(){
    const on=!this._voiceOn;
    try{localStorage.setItem('melodia:voice',on?'on':'off');}catch(e){}
    Toast.muted=!on;
    document.getElementById('me-voice-toggle')?.classList.toggle('on',on);
    if(on)Toast.show({ic:'🔊',title:'Sage Voice on',sub:'I will speak each message aloud.',farLeft:true});
  },
  resetStickers(){ try{localStorage.setItem('melodia:stickers','[]');localStorage.setItem('melodia:stickerpos','{}');localStorage.setItem('melodia:stickerboard','[]');}catch(e){} this._boardWork=null; this._boardDirty=false; this.renderMe(); if(document.getElementById('sb-modal')?.classList.contains('on'))this._renderStickerBoard(); Toast.show({ic:'🧹',title:'Sticker board cleared',sub:'Your collection has been reset.',farLeft:true}); },
  renderMe(){
    this._refreshBux();
    const nm=document.getElementById('me-name'); if(nm&&document.activeElement!==nm)nm.value=this._profileName;
    const av=document.getElementById('me-avatar'); if(av)av.textContent=this._avatar;
    const bx=document.getElementById('me-bux'); if(bx)bx.textContent=this._bux;
    const oc=document.getElementById('me-owned'); if(oc)oc.textContent=(this._mojoOwned?this._mojoOwned():[]).length;
    document.getElementById('me-voice-toggle')?.classList.toggle('on',this._voiceOn);
  },
});
