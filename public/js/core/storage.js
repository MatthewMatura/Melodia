// Mojo Studios: storage helpers. S = JSON in localStorage under "pb_" keys; U = the user record (XP, badges, streak).
import { BADGES } from '../data/badges.js';
import { Toast } from '../ui/toast.js';

export const S = {
  get(k,d=null){try{return JSON.parse(localStorage.getItem('pb_'+k))??d;}catch{return d;}},
  set(k,v){try{localStorage.setItem('pb_'+k,JSON.stringify(v));}catch{}},
};

export const U = {
  _c:null,
  blank(){return{mascot:'panda',xp:0,streak:0,lastPractice:null,songsPlayed:0,songsCompleted:[],badges:[],totalPerfect:0,drillSessions:0};},
  get(){return this._c||(this._c=S.get('user',this.blank()));},
  save(){S.set('user',this._c);},
  up(fn){fn(this.get());this.save();return this._c;},
  addXP(n){this.up(u=>u.xp=(u.xp||0)+n);},
  badge(id){
    const u=this.get();
    if(u.badges.includes(id))return false;
    const b=BADGES.find(x=>x.id===id);
    this.up(u=>{u.badges.push(id);u.xp=(u.xp||0)+(b?.xp||0);});
    if(b)Toast.show({ic:b.ic,title:'Badge Unlocked!',sub:b.name});
    return true;
  },
};

window.S = S; // also global: inline onclick="..." handlers and other scripts use it
window.U = U; // also global: inline onclick="..." handlers and other scripts use it
