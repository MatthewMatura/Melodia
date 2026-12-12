// Mojo Studios: start-up: set up the user record and run Cmp.init() once the page has loaded.
import { U } from '../core/storage.js';
import { Cmp } from './cmp.js';

// ─────────────────────────────────────────
// INIT
// ─────────────────────────────────────────

document.addEventListener('DOMContentLoaded',()=>{
  U.up(u=>{
    if(!u.badges)u.badges=[];
    if(!u.songsCompleted)u.songsCompleted=[];
  });
  Cmp.init();
  Cmp._adminUpdateBadge();
});
