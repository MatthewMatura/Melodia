// fake bowed string
export function synth(evs,sr=48000,{noise=.0008,vib=.15,seed=1,gap=.03,level=.12,click=0}={}){let T=evs.reduce((a,e)=>a+e.d,0)+1.5;const x=new Float32Array(Math.ceil(T*sr));let r=seed;const rnd=()=>{r=(r*16807)%2147483647;return r/2147483647*2-1};
let t=.5;for(const e of evs){if(e.m!=null){const n=Math.floor((e.d-gap)*sr),o=Math.floor(t*sr);let ph=0;for(let i=0;i<n;i++){const s=i/sr;const f=440*2**((e.m-69+vib*Math.sin(2*Math.PI*5.5*s)*Math.min(1,s*3))/12);ph+=f/sr;let v=0;for(let h=1;h<=10&&h*f<sr/2;h++)v+=Math.sin(2*Math.PI*ph*h)*[1,.8,.55,.6,.35,.25,.2,.15,.1,.08][h-1];const env=Math.min(1,s/.05,(n-i)/sr/.05);x[o+i]+=v*env*level*(1+.06*rnd()*(s<.05?3:1))/2}}t+=e.d}
if(click)for(let c=.5;c<T;c+=click){const o=c*sr|0;for(let i=0;i<.03*sr&&o+i<x.length;i++)x[o+i]+=.2*Math.exp(-i/sr*200)*Math.sin(2*Math.PI*4500*i/sr)}
for(let i=0;i<x.length;i++)x[i]+=rnd()*noise;return x}
