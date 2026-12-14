'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const C=window.RB_CONFIG,DB=window.RB_DB,OWNER=C.OWNER_EMAIL.toLowerCase(),FPS=24;
const SRC='https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
const jget=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch{return d}},jset=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.i);toast.i=setTimeout(()=>t.classList.remove('on'),2200)};
const tc=s=>{const f=Math.floor(s*FPS+1e-4),t=Math.floor(f/FPS);return[t/3600|0,(t/60|0)%60,t%60,f%FPS].map(n=>String(n).padStart(2,'0')).join(':')};
const bytes=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':n>=1e6?Math.round(n/1e6)+' MB':Math.max(1,Math.round(n/1e3))+' KB';
const ROLES={videographer:'Videographer',editor:'Video Editor',pr:'PR & Marketer'};
let sess=null;try{sess=JSON.parse(sessionStorage.getItem('rb_sess'))}catch{}
const saveSess=()=>sessionStorage.setItem('rb_sess',JSON.stringify(sess));
async function sha(s){if(!(window.crypto&&crypto.subtle))throw'Open RenderBox over https or localhost so passwords can be hashed.';return[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('')}

/* Analytics tracker (local by default, Supabase when configured). Owner activity is never tracked. */
function track(type,detail={}){if(sess&&sess.isOwner)return;const e={ts:Date.now(),type,user:sess?sess.email:'anonymous',detail};
 if(DB.enabled)DB.insert(e).catch(()=>{});else{const a=jget('rb_events',[]);a.push(e);jset('rb_events',a.slice(-5000))}}
const getEv=async()=>DB.enabled?DB.fetchAll():jget('rb_events',[]);
document.addEventListener('click',e=>{const b=e.target.closest('button,.role');if(!b||b.disabled)return;track('click',{feature:b.dataset.f||'',label:(b.dataset.f||b.textContent.trim()).slice(0,40)})});

/* Preloader */
$('#wm').innerHTML=[...'RenderBox'].map((c,i)=>`<i style="--i:${i}">${c}</i>`).join('');
setTimeout(()=>{$('#pre').classList.add('out');setTimeout(()=>$('#pre').remove(),260)},1200);

/* Screens */
const vid=$('#vid');
function go(v){if(v==='owner'&&!(sess&&sess.isOwner))v='login';if(v!=='login'&&!sess)v='login';
 $$('.view').forEach(e=>e.classList.toggle('on',e.id===v));$('#hd').hidden=v==='login';$('#tabs').hidden=v!=='app';$('#who').textContent=sess?sess.email:'';
 if(v==='owner')renderOwner();if(v!=='app')vid.pause()}
function openRole(r,count=true){sess.role=r;saveSess();if(count)track('role_select',{role:r});
 $$('.ws').forEach(w=>w.hidden=w.id!=='w-'+r);$$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.role===r));go('app');({videographer:renderV,editor:renderEd,pr:renderPR})[r]()}
$$('.role').forEach(b=>b.onclick=()=>openRole(b.dataset.role));$$('#tabs button').forEach(b=>b.onclick=()=>openRole(b.dataset.role));

/* Auth */
let mode='in';
function setMode(m){mode=m;$('#at').textContent=m==='in'?'Welcome back':'Create your account';$('#as').textContent=m==='in'?'Sign in to your RenderBox workspace.':'Start reviewing and delivering video in minutes.';$('#go').textContent=m==='in'?'Sign in':'Create account';$('#tog').textContent=m==='in'?'Create account':'I have an account'}
$('#tog').onclick=()=>setMode(mode==='in'?'up':'in');
async function auth(m,email,pw){email=email.trim().toLowerCase();
 if(!/^\S+@\S+\.\S+$/.test(email))throw'Enter a valid email address.';if(pw.length<6)throw'Password must be at least 6 characters.';
 if(DB.enabled){if(m==='up'){if(!(await DB.signUp(email,pw)))throw'Check your inbox to confirm your email, then sign in.'}else await DB.signIn(email,pw)}
 else{const h=await sha(pw),u=jget('rb_users',{});
  if(email===OWNER){if(m==='up')throw'That email is reserved.';if(h!==C.OWNER_PASSWORD_SHA256)throw'Incorrect email or password.'}
  else if(m==='up'){if(u[email])throw'An account with this email exists. Sign in instead.';u[email]=h;jset('rb_users',u)}
  else if(u[email]!==h)throw'Incorrect email or password.'}
 sess={email,isOwner:email===OWNER,role:null};saveSess();track(m==='up'?'signup':'login');go(sess.isOwner?'owner':'roles')}
async function doAuth(m,email,pw){const er=$('#err');er.hidden=true;try{await auth(m,email,pw)}catch(x){er.textContent=String(x.message||x);er.hidden=false}}
$('#form').onsubmit=e=>{e.preventDefault();doAuth(mode,$('#em').value,$('#pw').value)};
$('#demo').onclick=async()=>{$('#em').value='demo@creator.io';$('#pw').value='demo1234';try{await auth('in','demo@creator.io','demo1234')}catch{await doAuth('up','demo@creator.io','demo1234')}};
$('#out').onclick=()=>{if(DB.enabled)DB.signOut().catch(()=>{});sess=null;sessionStorage.removeItem('rb_sess');$('#pw').value='';setMode('in');go('login')};

/* Videographer */
const PD=[{name:'Coastal Campaign Dailies',cam:'Sony FX6 • S-Log3',lens:'24-70mm f/2.8 GM',raw:'40.0 GB',proxy:'1.0 GB',link:''},{name:'Founders Documentary B-Roll',cam:'ARRI Alexa Mini • LogC',lens:'Cooke S4 35mm',raw:'112.4 GB',proxy:'2.8 GB',link:''},{name:'Product Launch Reel',cam:'Blackmagic URSA 12K • BRAW',lens:'Sigma 18-35mm T2',raw:'58.2 GB',proxy:'1.5 GB',link:''}];
function renderV(){const p=jget('rb_proj',PD);$('#pcards').innerHTML=p.map((x,i)=>`<div class="card"><h3>${esc(x.name)}</h3><div class="tags"><span class="tag mono">${esc(x.cam)}</span><span class="tag mono">${esc(x.lens)}</span></div><div class="mono muted small">${x.raw} RAW → ${x.proxy} web proxy</div>${x.link?`<div class="linkout mono small">${x.link}</div>`:''}<button class="btn ghost small" style="margin-top:10px" data-f="Client Review Link" data-i="${i}">${x.link?'Copy delivery link':'Create delivery link'}</button></div>`).join('');
 $$('#pcards button').forEach(b=>b.onclick=async()=>{const a=jget('rb_proj',PD),x=a[b.dataset.i];if(!x.link)x.link='https://renderbox.app/d/'+Math.random().toString(36).slice(2,8);jset('rb_proj',a);try{await navigator.clipboard.writeText(x.link);toast('Link copied')}catch{toast('Link created')}renderV()})}
const drop=$('#drop');drop.onclick=e=>{if(e.target.id!=='sim')$('#file').click()};drop.onkeydown=e=>{if(e.key==='Enter')$('#file').click()};
['dragover','dragenter'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}));['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,()=>drop.classList.remove('over')));
const fileIn=f=>{if(!f)return;track('click',{feature:'Proxy Upload',label:'Proxy Upload'});job(f.name,f.size)};
drop.ondrop=e=>{e.preventDefault();fileIn(e.dataTransfer.files[0])};$('#file').onchange=e=>fileIn(e.target.files[0]);$('#sim').onclick=()=>job('Demo_RAW_4K.mov',40e9);
let busy=false;
function job(name,raw){if(busy)return;busy=true;const prox=raw*.025;let p=0;$('#job').hidden=false;$('#jobName').textContent=name;
 const iv=setInterval(()=>{p=Math.min(100,p+Math.random()*6+2);$('#jobBar').style.width=p+'%';$('#jobPct').textContent=Math.round(p)+'%';$('#jobTxt').textContent=`${bytes(raw)} RAW → ${bytes(raw-(raw-prox)*p/100)} web proxy · H.264 1080p`;
  if(p>=100){clearInterval(iv);busy=false;const a=jget('rb_proj',PD);a.unshift({name:name.replace(/\.[^.]+$/,''),cam:'Uploaded clip • 1080p proxy',lens:'Metadata pending',raw:bytes(raw),proxy:bytes(prox),link:''});jset('rb_proj',a);$('#jobTxt').textContent=`Done: ${bytes(raw)} RAW → ${bytes(prox)} web proxy`;renderV();toast('Proxy ready. Create a delivery link')}},120)}

/* Editor */
vid.src=SRC;
const step=d=>{vid.pause();vid.currentTime=Math.max(0,Math.min(vid.duration||0,vid.currentTime+d/FPS+(d>0?.001:-.001)))};
$('#play').onclick=()=>vid.paused?vid.play():vid.pause();vid.onclick=$('#play').onclick;$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#speed').onchange=e=>vid.playbackRate=+e.target.value;
vid.onplay=()=>$('#play').textContent='⏸';vid.onpause=()=>$('#play').textContent='▶';vid.onerror=()=>$('#verr').hidden=false;
vid.onloadedmetadata=()=>{$('#tcDur').textContent=tc(vid.duration);$('#verr').hidden=true;renderPins()};
const tick=()=>{const d=vid.duration||0;$('#tcNow').textContent=tc(vid.currentTime);$('#fill').style.width=d?vid.currentTime/d*100+'%':0;$('#post').textContent='Post at '+tc(vid.currentTime)};
vid.ontimeupdate=tick;(function raf(){if(!vid.paused)tick();requestAnimationFrame(raf)})();
const seek=e=>{const r=$('#bar').getBoundingClientRect();if(vid.duration)vid.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*vid.duration};
let drag=false;$('#bar').onpointerdown=e=>{if(e.target.classList.contains('pin'))return;drag=true;$('#bar').setPointerCapture(e.pointerId);seek(e)};$('#bar').onpointermove=e=>drag&&seek(e);$('#bar').onpointerup=()=>drag=false;
$('#local').onchange=e=>{const f=e.target.files[0];if(!f)return;vid.src=URL.createObjectURL(f);vid.load();toast('Loaded '+f.name)};
document.addEventListener('keydown',e=>{if(!$('#w-editor').offsetParent||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();$('#play').click()}if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
const cms=()=>jget('rb_cm',[]);
function renderPins(){const d=vid.duration;$('#pins').innerHTML=d?cms().map(c=>`<button class="pin" style="left:${c.t/d*100}%" data-t="${c.t}" title="${esc(c.text)}"></button>`).join(''):'';$$('.pin').forEach(p=>p.onclick=()=>{vid.currentTime=+p.dataset.t})}
function renderEd(){const cs=[...cms()].sort((a,b)=>a.t-b.t);$('#cnt').textContent=cs.length;
 $('#list').innerHTML=cs.length?cs.map(c=>`<div class="c" data-t="${c.t}"><span class="t mono">${tc(c.t)}</span><div><b>${esc(c.author)}</b><p>${esc(c.text)}</p></div><button class="x" data-id="${c.id}" title="Delete">✕</button></div>`).join(''):'<p class="muted">No feedback yet. Pause the video and add the first note.</p>';
 $$('.c').forEach(c=>c.onclick=e=>{if(e.target.classList.contains('x'))return;vid.pause();vid.currentTime=+c.dataset.t});
 $$('.c .x').forEach(x=>x.onclick=()=>{jset('rb_cm',cms().filter(c=>c.id!=x.dataset.id));renderEd()});renderPins();
 const ok=jget('rb_ok',false);$('#stat').className='badge '+(ok?'s-Ap':'s-In');$('#stat').textContent=ok?'Approved':'In review';$('#dl').disabled=!ok;$('#dl').textContent=(ok?'':'🔒 ')+'Download Original 4K (40 GB)';$('#ok').disabled=ok;$('#unok').hidden=!ok;if(!ok)$('#chk').hidden=true}
$('#txt').onfocus=()=>vid.pause();
const post=()=>{const t=$('#txt').value.trim();if(!t){toast('Type a note first');return}const a=cms();a.push({id:Date.now(),t:vid.currentTime,author:$('#auth').value.trim()||'Client',text:t});jset('rb_cm',a);$('#txt').value='';renderEd();toast('Posted at '+tc(vid.currentTime))};
$('#post').onclick=post;$('#txt').onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))post()};
$('#ok').onclick=()=>{jset('rb_ok',true);renderEd();toast('Cut approved. 4K master unlocked')};$('#unok').onclick=()=>{jset('rb_ok',false);renderEd()};
$('#dl').onclick=async()=>{const k=$('#chk');k.hidden=false;k.style.color='';k.textContent='Verifying checksum…';await new Promise(r=>setTimeout(r,800));let h;try{h=await sha('renderbox|original-4k|40GB')}catch(x){k.textContent=x;return}
 k.style.color='var(--ok)';k.textContent='✓ SHA-256 verified  '+h;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([`RenderBox 4K master manifest\nSHA-256: ${h}\n(Demo: connect storage to serve the real file.)\n`],{type:'text/plain'}));a.download='renderbox-4k-manifest.txt';a.click()};

/* PR */
const KD=[{id:1,name:'Spring Campaign Press Kit',assets:12,link:'',opens:0,dl:0},{id:2,name:'Product Launch Media Pack',assets:8,link:'',opens:0,dl:0}];
const kits=()=>jget('rb_kits',KD),setKits=a=>{jset('rb_kits',a);renderPR()};
function renderPR(){$('#kits').innerHTML=kits().map(k=>`<div class="card"><h3>${esc(k.name)}</h3><div class="mono muted small">${k.assets} assets</div><div class="kn" style="margin:12px 0"><span>Opens <b>${k.opens}</b></span><span>Downloads <b>${k.dl}</b></span></div>${k.link?`<div class="linkout mono small">${k.link}</div>`:''}
 <div class="row wrap"><button class="btn ghost small" data-f="Press Kit Share" data-k="${k.id}" data-a="share">${k.link?'Copy link':'Create tracking link'}</button><button class="btn ghost small" data-f="Media Open" data-k="${k.id}" data-a="open">Simulate open</button><button class="btn ghost small" data-f="Media Download" data-k="${k.id}" data-a="dl">Simulate download</button></div></div>`).join('');
 $$('#kits button').forEach(b=>b.onclick=async()=>{const a=kits(),k=a.find(x=>x.id==b.dataset.k);if(b.dataset.a==='open')k.opens++;if(b.dataset.a==='dl')k.dl++;
  if(b.dataset.a==='share'){if(!k.link)k.link='https://renderbox.app/p/'+Math.random().toString(36).slice(2,8);try{await navigator.clipboard.writeText(k.link);toast('Link copied')}catch{toast('Link created')}}setKits(a)})}
$('#newkit').onclick=()=>{const a=kits();a.push({id:Date.now(),name:'Untitled Press Kit '+(a.length+1),assets:0,link:'',opens:0,dl:0});setKits(a)};

/* Owner dashboard */
const LBL={visit:'Visited the site',login:'Signed in',signup:'Created an account'};
const desc=e=>e.type==='role_select'?'Chose role: '+(ROLES[e.detail.role]||e.detail.role):e.type==='click'?'Clicked “'+(e.detail.label||'button')+'”':LBL[e.type]||e.type;
async function renderOwner(){let ev;try{ev=await getEv();$('#oerr').hidden=true}catch(x){$('#oerr').textContent='Could not load analytics: '+(x.message||x);$('#oerr').hidden=false;return}
 const real=ev.filter(e=>e.user!=='anonymous'),n=t=>ev.filter(e=>e.type===t).length;
 const reg=new Set(real.filter(e=>e.type==='signup'||e.type==='login').map(e=>e.user)).size,dau=new Set(real.filter(e=>Date.now()-e.ts<864e5).map(e=>e.user)).size;
 $('#mx').innerHTML=[['Total website visits',n('visit')],['Total button clicks',n('click')],['Registered creators',reg],['Daily active users',dau]].map(([a,b])=>`<div class="m"><span>${a}</span><b class="mono">${b}</b></div>`).join('');
 const last={};[...ev].sort((a,b)=>a.ts-b.ts).filter(e=>e.type==='role_select').forEach(e=>last[e.user]=e.detail.role);
 const rc={videographer:0,editor:0,pr:0};Object.values(last).forEach(r=>{if(r in rc)rc[r]++});const tot=rc.videographer+rc.editor+rc.pr,col=['#6366f1','#22d3ee','#a78bfa'];let acc=0;
 $('#donut').style.background=tot?`conic-gradient(${Object.keys(rc).map((r,i)=>{const s=acc/tot*100;acc+=rc[r];return`${col[i]} ${s}% ${acc/tot*100}%`}).join(',')})`:'#26262e';
 $('#roleLg').innerHTML=Object.keys(rc).map((r,i)=>{const p=tot?Math.round(rc[r]/tot*1000)/10:0;return`<div class="lr" title="${rc[r]} users (${p}%)"><span>${ROLES[r]}</span><div class="tr"><i style="width:${p}%;background:${col[i]}"></i></div><span class="mono">${rc[r]} · ${p}%</span></div>`}).join('')+(tot?'':'<p class="muted small">No role selections yet. Sign in as a creator and pick a role.</p>');
 const fm={};ev.filter(e=>e.type==='click'&&e.detail.feature).forEach(e=>fm[e.detail.feature]=(fm[e.detail.feature]||0)+1);const fr=Object.entries(fm).sort((a,b)=>b[1]-a[1]),mx=fr.length?fr[0][1]:1;
 $('#feat').innerHTML=fr.length?fr.map(([f,c])=>`<tr><td>${esc(f)}</td><td class="mono">${c}</td><td><div class="tr" style="height:8px;background:#1d1d25;border-radius:8px"><i style="display:block;height:100%;width:${c/mx*100}%;background:linear-gradient(90deg,#6366f1,#22d3ee);border-radius:8px"></i></div></td></tr>`).join(''):'<tr><td colspan="3" class="muted">No feature clicks yet.</td></tr>';
 $('#feed').innerHTML=[...ev].sort((a,b)=>b.ts-a.ts).slice(0,40).map(e=>`<div class="fr"><span class="mono">${new Date(e.ts).toLocaleTimeString()}</span><span class="muted">${esc(e.user)}</span><span>${esc(desc(e))}</span></div>`).join('')||'<p class="muted">Activity will appear here.</p>'}
$('#csv').onclick=async()=>{const ev=await getEv(),q=s=>'"'+String(s).replace(/"/g,'""')+'"';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['timestamp,type,user,detail',...ev.map(e=>[new Date(e.ts).toISOString(),e.type,e.user,JSON.stringify(e.detail)].map(q).join(','))].join('\n')],{type:'text/csv'}));a.download='renderbox-analytics.csv';a.click()};
let armed=0;$('#reset').onclick=async()=>{const b=$('#reset');if(!armed){armed=1;b.textContent='Click again to confirm';setTimeout(()=>{armed=0;b.textContent='Reset Demo Data'},3000);return}armed=0;b.textContent='Reset Demo Data';try{DB.enabled?await DB.reset():localStorage.removeItem('rb_events');toast('Analytics reset');renderOwner()}catch(x){toast('Reset failed: '+(x.message||x))}};
setInterval(()=>{if($('#owner').classList.contains('on'))renderOwner()},1500);
window.addEventListener('storage',e=>{if(e.key==='rb_events'&&$('#owner').classList.contains('on'))renderOwner()});

/* Start */
(async()=>{try{await DB.init()}catch{toast('Supabase unavailable. Using local mode')}track('visit');setMode('in');
 if(sess)sess.isOwner?go('owner'):sess.role?openRole(sess.role,false):go('roles');else go('login')})();
