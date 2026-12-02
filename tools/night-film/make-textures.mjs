import { createRequire } from 'module'; const sharp = createRequire(new URL('../../package.json', import.meta.url))('sharp');
import fs from 'fs';
const T=(process.env.FILM_WORK ?? 'work') + '/tex/';
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(T+f).toString('base64');
const font = 'font-family="SF Pro Display, -apple-system, Helvetica Neue, sans-serif"';
const wall = (W,H) => `
 <defs>
  <radialGradient id="a" cx="22%" cy="78%" r="70%"><stop offset="0" stop-color="#3b2a6e"/><stop offset=".55" stop-color="#1a1638" stop-opacity=".6"/><stop offset="1" stop-color="#0b0b16" stop-opacity="0"/></radialGradient>
  <radialGradient id="b" cx="82%" cy="20%" r="65%"><stop offset="0" stop-color="#1f5a7a"/><stop offset=".5" stop-color="#14304a" stop-opacity=".5"/><stop offset="1" stop-color="#0b0b16" stop-opacity="0"/></radialGradient>
  <radialGradient id="c" cx="55%" cy="60%" r="50%"><stop offset="0" stop-color="#7a3d5c" stop-opacity=".55"/><stop offset="1" stop-color="#0b0b16" stop-opacity="0"/></radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="${W/58}"/></filter>
 </defs>
 <rect width="${W}" height="${H}" fill="#0a0a14"/>
 <g filter="url(#blur)"><rect width="${W}" height="${H}" fill="url(#a)"/><rect width="${W}" height="${H}" fill="url(#b)"/><rect width="${W}" height="${H}" fill="url(#c)"/>
 <path d="M-200 ${H*0.75} C ${W*0.3} ${H*0.45}, ${W*0.6} ${H*0.95}, ${W+200} ${H*0.5}" stroke="#8f7cff" stroke-opacity=".35" stroke-width="${W/22}" fill="none"/>
 <path d="M-200 ${H*0.9} C ${W*0.35} ${H*0.6}, ${W*0.7} ${H*1.05}, ${W+200} ${H*0.7}" stroke="#4fc3ff" stroke-opacity=".22" stroke-width="${W/29}" fill="none"/></g>`;
const svg = (W,H,body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">${body}</svg>`;
// TV lock screen 3840x2160
{ const W=3840,H=2160,k=W/3456;
  const body = wall(W,H) + `<rect width="${W}" height="${H}" fill="#000" fill-opacity=".28"/>
  <text x="${W/2}" y="${300*k}" text-anchor="middle" ${font} font-size="${80*k}" font-weight="600" fill="#fff" fill-opacity=".85">Tuesday 1 December</text>
  <text x="${W/2}" y="${610*k}" text-anchor="middle" ${font} font-size="${300*k}" font-weight="700" fill="#fff" fill-opacity=".92" letter-spacing="-6">23:40</text>
  <circle cx="${W/2}" cy="${H-520*k}" r="${86*k}" fill="#8e8e98"/><circle cx="${W/2}" cy="${H-546*k}" r="${32*k}" fill="#d8d8de"/><path d="M${W/2-54*k} ${H-462*k} a${54*k} ${46*k} 0 0 1 ${108*k} 0 z" fill="#d8d8de"/>
  <text x="${W/2}" y="${H-372*k}" text-anchor="middle" ${font} font-size="${48*k}" font-weight="600" fill="#fff">Sam</text>
  <rect x="${W/2-200*k}" y="${H-330*k}" width="${400*k}" height="${70*k}" rx="${35*k}" fill="#fff" fill-opacity=".18"/>
  <text x="${W/2}" y="${H-283*k}" text-anchor="middle" ${font} font-size="${36*k}" fill="#fff" fill-opacity=".6">Enter Password</text>`;
  await sharp(Buffer.from(svg(W,H,body))).png().toFile(T+'tv_lock.png'); }
// MacBook while locked (secondary display): wallpaper, dimmed
{ const W=3456,H=2234; await sharp(Buffer.from(svg(W,H, wall(W,H)+`<rect width="${W}" height="${H}" fill="#000" fill-opacity=".45"/>`))).png().toFile(T+'mac_wall.png'); }
// MacBook unlocked: menu bar + dock over wallpaper
{ const W=3456,H=2234; let dock=''; const cols=['#3a7bd5','#e94e3c','#f5a623','#7ed321','#9b59b6','#50e3c2','#ffffff','#4a4a4a'];
  const n=cols.length, s=150, g=26, dw=n*(s+g)+g; for(let i=0;i<n;i++) dock+=`<rect x="${(W-dw)/2+g+i*(s+g)}" y="${H-205}" width="${s}" height="${s}" rx="34" fill="${cols[i]}" fill-opacity=".9"/>`;
  const body = wall(W,H)+`<rect width="${W}" height="70" fill="#101018" fill-opacity=".5"/>
  <text x="70" y="48" ${font} font-size="36" font-weight="700" fill="#fff">Safari</text><text x="230" y="48" ${font} font-size="36" fill="#fff" fill-opacity=".9">File   Edit   View   History   Bookmarks   Window   Help</text>
  <text x="${W-60}" y="48" text-anchor="end" ${font} font-size="36" fill="#fff">Tue 1 Dec  23:41</text>
  <rect x="${(W-dw)/2}" y="${H-230}" width="${dw}" height="${s+50}" rx="56" fill="#fff" fill-opacity=".16"/>${dock}`;
  await sharp(Buffer.from(svg(W,H,body))).png().toFile(T+'mac_desk.png'); }
// TV: browser on a video site, playing
{ const W=3840,H=2160; const bg='#0f0f10', fg='#f1f1f1', mute='#3a3a3d';
  const px=250, py=230, pw=2640, ph=Math.round(pw*9/16);
  const bar=(x,y,w,h=26,c=mute)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h/2}" fill="${c}"/>`;
  let side=''; for(let i=0;i<7;i++) side+=`<rect x="62" y="${270+i*170}" width="64" height="64" rx="16" fill="#5a5a5e"/>`+bar(40,350+i*170,108,14,'#3a3a3d');
  let next=''; const thumbs=['vf_90.png','vf_0.png','vf_90.png','vf_0.png','vf_90.png'];
  for(let i=0;i<5;i++){ const y=py+i*330; next+=`<clipPath id="t${i}"><rect x="2990" y="${y}" width="500" height="281" rx="22"/></clipPath><image href="${b64(thumbs[i])}" x="2990" y="${y}" width="500" height="281" preserveAspectRatio="xMidYMid slice" clip-path="url(#t${i})" style="filter:hue-rotate(${i*40}deg)"/>`+bar(3520,y+20,280,28,'#d0d0d0')+bar(3520,y+70,220)+bar(3520,y+112,160); }
  const body = `<rect width="${W}" height="${H}" fill="${bg}"/>
  <rect width="${W}" height="130" fill="#1c1c1e"/>
  <circle cx="60" cy="65" r="17" fill="#ff5f57"/><circle cx="112" cy="65" r="17" fill="#febc2e"/><circle cx="164" cy="65" r="17" fill="#28c840"/>
  <rect x="${W/2-700}" y="32" width="1400" height="66" rx="18" fill="#2c2c2e"/>${bar(W/2-180,54,360,22,'#8e8e93')}
  ${side}
  <rect x="${W/2-600}" y="150" width="1200" height="0" />
  <clipPath id="pv"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="30"/></clipPath>
  <image href="${b64('vf_main.png')}" x="${px}" y="${py}" width="${pw}" height="${ph}" preserveAspectRatio="xMidYMid slice" clip-path="url(#pv)"/>
  <rect x="${px+40}" y="${py+ph-60}" width="${pw-80}" height="10" rx="5" fill="#fff" fill-opacity=".35"/><rect x="${px+40}" y="${py+ph-60}" width="${(pw-80)*0.08}" height="10" rx="5" fill="#fff"/><circle cx="${px+40+(pw-80)*0.08}" cy="${py+ph-55}" r="16" fill="#fff"/>
  <text x="${px}" y="${py+ph+120}" ${font} font-size="76" font-weight="700" fill="${fg}">Coastline at dusk · 4K</text>
  <circle cx="${px+55}" cy="${py+ph+250}" r="55" fill="#c58a5a"/>${bar(px+140,py+ph+215,340,30,'#d0d0d0')}${bar(px+140,py+ph+262,220,22)}
  <rect x="${px+560}" y="${py+ph+200}" width="260" height="96" rx="48" fill="#f1f1f1"/>${bar(px+610,py+ph+236,160,24,'#0f0f10')}
  <rect x="${px+pw-700}" y="${py+ph+200}" width="700" height="96" rx="48" fill="#272729"/>
  ${next}`;
  await sharp(Buffer.from(svg(W,H,body))).png().toFile(T+'tv_video.png'); }
console.log('ok');
