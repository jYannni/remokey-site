import { createRequire } from 'module'; const sharp = createRequire(new URL('../../package.json', import.meta.url))('sharp');
import fs from 'fs';
const S=(process.env.FILM_WORK ?? 'work');
const norm = (i,o) => sharp(i).resize(1170).extract({left:0,top:0,width:1170,height:2532}).jpeg({quality:90}).toFile(o);
for (const n of ['01-trackpad','02-switch-app','03-open-app','04-quit-menu','05-keyboard','06-media','07-save-prompt']) await norm(S+'/shots/'+n+'.png', S+'/film/src/'+n+'.jpg');
const clean = fs.readdirSync(S+'/rec/clean').sort();
for (const [i,f] of clean.entries()) await sharp(S+'/rec/clean/'+f).jpeg({quality:90}).toFile(S+'/film/src/fid'+String(i+1).padStart(3,'0')+'.jpg');
// TV states
const W=3840,H=2160;
const px=250,py=230,pw=2640,ph=1485;
await sharp(S+'/tex/tv_video.png').composite([{input:Buffer.from(`<svg width="${W}" height="${H}"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="30" fill="#000" fill-opacity=".45"/><circle cx="${px+pw/2}" cy="${py+ph/2}" r="150" fill="#000" fill-opacity=".55"/><path d="M${px+pw/2-45} ${py+ph/2-80} L${px+pw/2+85} ${py+ph/2} L${px+pw/2-45} ${py+ph/2+80}Z" fill="#fff"/><rect x="${px+40}" y="${py+ph-60}" width="${pw-80}" height="10" rx="5" fill="#fff" fill-opacity=".35"/></svg>`)}]).png().toFile(S+'/film/src/tv_paused.png');
await sharp(S+'/tex/mac_desk.png').resize(W,H,{fit:'cover'}).png().toFile(S+'/film/src/tv_desk.png');
console.log('prepped', clean.length);
