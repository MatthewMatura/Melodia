// Mojo Studios: app-wide listeners: button press feedback and speech warm-up.
import { Toast } from './toast.js';

document.addEventListener('pointerdown',e=>{const b=e.target.closest('button,[role="button"]');if(b)Toast._anchor=b;},true);
if('speechSynthesis'in window){
  try{ window.speechSynthesis.onvoiceschanged=()=>{ Toast._voice=Toast._pickVoice(); }; window.speechSynthesis.getVoices(); }catch(e){}
  // iOS requires speech to be unlocked by a user gesture: prime it once on the first tap.
  let _ttsUnlocked=false;
  const _unlock=()=>{ if(_ttsUnlocked)return; _ttsUnlocked=true; try{ const u=new SpeechSynthesisUtterance(' '); u.volume=0; window.speechSynthesis.speak(u); }catch(e){} };
  document.addEventListener('pointerdown',_unlock,{capture:true});
  document.addEventListener('touchend',_unlock,{capture:true});
}

// ─────────────────────────────────────────
// COMPOSE SHEET RENDERER
// ─────────────────────────────────────────
