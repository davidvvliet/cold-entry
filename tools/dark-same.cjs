// node tools/dark-same.cjs <folder>   For pairs <name>_v0.png and <name>_v1.png from hd-shot --variants: how bright the second is against the first, by brightness of the first. Below .012 it must be 1.00: there one hides.
const sharp=require('sharp');const fs=require('fs');const L=process.argv[2];
const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
(async()=>{for(const f of fs.readdirSync(L).filter(f=>/_v0\.png$/.test(f))){const g=f.replace('_v0','_v1');if(!fs.existsSync(L+'/'+g))continue;
const r=async p=>(await sharp(L+'/'+p).removeAlpha().resize(200,112,{kernel:'cubic'}).raw().toBuffer());const a=await r(f),b=await r(g);const bins=[[0,.003],[.003,.006],[.006,.012],[.012,.03],[.03,.1],[.1,1]].map(q=>({q,n:0,x:0,y:0}));
for(let i=0;i<a.length;i+=3){const l=(p)=>.2126*lin(p[i])+.7152*lin(p[i+1])+.0722*lin(p[i+2]);const u=l(a),v=l(b);const k=bins.find(k=>u>=k.q[0]&&u<k.q[1]);if(k){k.n++;k.x+=u;k.y+=v}}
console.log(f.replace('_v0.png','').padEnd(18),bins.map(k=>k.n<200?'  -  ':(k.y/k.x).toFixed(2)).join('  '))}})()
