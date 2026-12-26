// Random imperfect playing, with and without room echo. Run: node tests/ear-random.mjs <seed>. A miss or two is normal.
import {synth} from './synth.mjs';import {Hearing} from '../public/js/coach/hear.js';import {partNotes} from '../public/js/coach/follow.js';import {diagnose,describe} from '../public/js/coach/diagnose.js';import {sampleScore} from '../public/js/score.js';
const mu=partNotes(sampleScore());let q=+process.argv[2];const R=()=>{q=(q*16807)%2147483647;return q/2147483647};
const reverb=(x,sr,g)=>{const y=Float32Array.from(x);for(const [d,k] of [[.031,.5],[.047,.42],[.071,.33],[.113,.25]]){const D=d*sr|0;for(let i=D;i<x.length;i++)y[i]+=g*k*(x[i-D]+.5*(y[i-D]-x[i-D]))}return y};
const T={clean:[0,0],wrong:[0,0],stop:[0,0],back:[0,0],skip:[0,0]};const miss=[];
for(let k=0;k<6;k++)for(const kind of Object.keys(T)){const at=3+(R()*22|0);let l=mu.map(n=>({m:n.midi-12+(R()-.5)*.3,d:n.len/32*.85*(1+(R()-.5)*.16)}));
if(kind=='wrong')l[at].m+=R()<.5?-1:-2;if(kind=='stop')l.splice(at,0,{m:null,d:1+R()});if(kind=='back'){const b=Math.max(0,at-2-(R()*6|0));l=[...l.slice(0,at),{m:null,d:.4+R()*.6},...l.slice(b).map(e=>({...e}))]}if(kind=='skip')l.splice(at,1);
let x=synth(l,48000,{gap:R()*.05,noise:.001+R()*.002,vib:R()*.3,seed:k*99+at,level:.04+R()*.2});if(k%2)x=reverb(x,48000,.6);
const h=new Hearing(48000);for(let i=0;i<x.length;i+=2048)h.push(x.subarray(i,i+2048));const r=diagnose(mu,h.all());
const near=kind=='clean'?r.kind=='clean':r.troubles.some(t=>Math.abs(t.at-at)<=1)&&r.from<=at&&r.to>=at-1;T[kind][1]++;if(near)T[kind][0]++;else miss.push(`${kind}@${at} rev${k%2} n${h.all().length}/${l.filter(e=>e.m!=null).length} -> ${r.kind} ${r.what||r.say||''} [${r.troubles.map(t=>t.at+t.kind+(t.cents||'')).join()}]`)}
console.log(JSON.stringify(T));console.log(miss.join('\n'))
