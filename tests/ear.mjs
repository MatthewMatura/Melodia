// Plays made-up violin sounds through the coach and checks its verdict. Run: node tests/ear.mjs
import {synth} from './synth.mjs';import {Hearing} from '../public/js/coach/hear.js';import {partNotes} from '../public/js/coach/follow.js';import {diagnose,describe} from '../public/js/coach/diagnose.js';import {sampleScore} from '../public/js/score.js';
const s=sampleScore();const mu=partNotes(s);const B=.75;const base=(a=0,b=mu.length,k=1,sh=-12)=>mu.slice(a,b).map(n=>({m:n.midi+sh,d:n.len/32*B*k}));
const mod=(l,f)=>{f(l);return l};
const cases={
clean:base(), cello:base(0,30,1,-24), high:base(0,30,1,0),fast:base(0,30,.45),
allFnat:base().map(e=>e.m%12==6?{...e,m:e.m-1}:e),
oneWrong:mod(base(),l=>l[5].m-=2), flatA:mod(base(),l=>l.forEach(e=>{if(e.m%12==9)e.m-=.38})),
globalFlat:base().map(e=>({...e,m:e.m-.4})),
hesitate:mod(base(),l=>l.splice(12,0,{m:null,d:1.6})),
restart:[...base(0,13),{m:null,d:.8},...base(0,30)],
backABit:[...base(0,21),{m:null,d:.6},...base(18,30)],
gaveup:base(0,17), rush:[...base(0,15),...base(15,30,.6)],
skip:mod(base(),l=>l.splice(9,1)), hunt:mod(base(),l=>l.splice(7,0,{m:l[7].m+1,d:.4})),
slurred:base(), noisyroom:base(),
clicks:base(),clicksWrong:mod(base(),l=>l[5].m-=2),ahead:base(0,30,.75),behind:base(0,30,1.3)};
const MET=['clicks','clicksWrong','ahead','behind'];
const want={clean:'clean',cello:'clean',high:'clean',fast:'clean',allFnat:'wrong',oneWrong:'wrong',flatA:'flat',globalFlat:'clean',hesitate:'stop',restart:'back',backABit:'back',gaveup:'gaveup',rush:'rush',skip:'skip',hunt:'fixed',slurred:'clean',noisyroom:'clean',clicks:'clean',clicksWrong:'wrong',ahead:'ahead',behind:'behind'};
let bad=0;for(const [n,l] of Object.entries(cases))for(const sr of [48000,44100]){const x=synth(l,sr,{gap:n=='slurred'?0:.03,noise:n=='noisyroom'?.006:.0008,seed:7+sr,click:MET.includes(n)?B:0});const h=new Hearing(sr);const t0=Date.now();for(let i=0;i<x.length;i+=1024)h.push(x.subarray(i,i+1024));const r=diagnose(mu,h.all(),MET.includes(n)?60/B:0);const ok=r.kind===want[n];if(!ok)bad++;if(sr==48000||!ok)console.log(ok?'ok ':'BAD',n,l.filter(e=>e.m!=null).length+'/'+h.all().length,r.bpm,r.tuning,'|',r.praise,r.what||r.say||'',r.next||'',ok?'':'\n   '+r.troubles.map(t=>describe(t,mu)).join('; '),(Date.now()-t0)+'ms/'+(x.length/sr|0)+'s')}
console.log('bad',bad)
