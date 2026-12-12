// Mojo Studios: Me page: name, voice setting.
// Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../ui/toast.js';
import { Cmp, extend } from '../app/cmp.js';

extend(Cmp, {
  // ---- Me / profile page ----
  get _profileName(){ try{return localStorage.getItem('melodia:name')||'';}catch(e){return '';} },
  saveName(v){ try{localStorage.setItem('melodia:name',v||'');}catch(e){} },
  get _voiceOn(){ try{return localStorage.getItem('melodia:voice')!=='off';}catch(e){return true;} },
  toggleVoiceSetting(){
    const on=!this._voiceOn;
    try{localStorage.setItem('melodia:voice',on?'on':'off');}catch(e){}
    Toast.muted=!on;
    document.getElementById('me-voice-toggle')?.classList.toggle('on',on);
    if(on)Toast.show({ic:'🔊',title:'Sage Voice on',sub:'I will speak each message aloud.',farLeft:true});
  },
  renderMe(){
    const nm=document.getElementById('me-name'); if(nm&&document.activeElement!==nm)nm.value=this._profileName;
    document.getElementById('me-voice-toggle')?.classList.toggle('on',this._voiceOn);
  },
});
