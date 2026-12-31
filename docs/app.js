// LinkedIn Year in Review. No libraries, no network requests. See CLAUDE.md for a map of this file.
'use strict';
const $=id=>document.getElementById(id);
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>Math.round(n).toLocaleString('en-US');
const sum=a=>a.reduce((x,y)=>x+y,0);

/* ---------- 1. Read the .xlsx (a zip of XML files) with no libraries ---------- */
async function unzip(buf){
  const v=new DataView(buf),u=new Uint8Array(buf),td=new TextDecoder(),out={};
  let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw Error('This is not an .xlsx file. Use the file LinkedIn gave you, without converting it.');
  let p=v.getUint32(e+16,true);
  for(let n=v.getUint16(e+10,true);n--;){
    const method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),lo=v.getUint32(p+42,true);
    const name=td.decode(u.subarray(p+46,p+46+nl));
    const start=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true),raw=u.subarray(start,start+size);
    if(name.endsWith('.xml')||name.endsWith('.rels'))out[name]=method?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():td.decode(raw);
    p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  }
  return out;
}
async function readWorkbook(buf){
  const z=await unzip(buf),xml=s=>new DOMParser().parseFromString(s,'application/xml'),all=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
  if(!z['xl/workbook.xml'])throw Error('This file is not an Excel workbook.');
  const shared=z['xl/sharedStrings.xml']?all(xml(z['xl/sharedStrings.xml']),'si').map(si=>all(si,'t').map(t=>t.textContent).join('')):[];
  const rel={};all(xml(z['xl/_rels/workbook.xml.rels']),'Relationship').forEach(r=>rel[r.getAttribute('Id')]=r.getAttribute('Target').replace(/^\/?(xl\/)?/,'xl/'));
  const sheets={};
  for(const s of all(xml(z['xl/workbook.xml']),'sheet')){
    const id=s.getAttribute('r:id')||s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
    sheets[s.getAttribute('name').trim().toUpperCase()]=all(xml(z[rel[id]]),'row').map(r=>{
      const row=[];
      all(r,'c').forEach((c,i)=>{
        const ref=(c.getAttribute('r')||'').match(/^[A-Z]+/),col=ref?[...ref[0]].reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1:i;
        const val=all(c,'v')[0],t=c.getAttribute('t');
        row[col]=t==='s'?shared[+val.textContent]:t==='inlineStr'?all(c,'t').map(x=>x.textContent).join(''):val?val.textContent:'';
      });
      return Array.from(row,x=>(x??'').trim());
    });
  }
  return sheets;
}

/* ---------- 2. Turn the sheets into numbers. Nothing here estimates or fills gaps. ---------- */
const DAY=864e5;
const toNum=s=>{const n=Number(String(s??'').replace(/[,\s]/g,''));return s===''||s==null||!Number.isFinite(n)?null:n};
function dateReader(samples){ // LinkedIn writes 1/31/2026 or 31/1/2026 depending on region
  const p=samples.map(s=>s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)).filter(Boolean);
  const build=(m,dmy)=>{const d=+m[dmy?1:2],mo=+m[dmy?2:1];return mo>12||d>31?NaN:Date.UTC(+m[3],mo-1,d)};
  const score=dmy=>{const t=p.map(m=>build(m,dmy));return t.filter((x,i)=>i&&Math.abs(x-t[i-1])===DAY).length-1000*t.filter(isNaN).length};
  const dmy=score(true)>score(false);
  return s=>{
    s=String(s??'');let m;
    if(m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))return build(m,dmy);
    if(m=s.match(/^(\d{4})-(\d{2})-(\d{2})/))return Date.UTC(+m[1],m[2]-1,+m[3]);
    if(/^\d{5}(\.\d+)?$/.test(s))return Date.UTC(1899,11,30)+Math.floor(+s)*DAY;
    return NaN;
  };
}
const dayText=t=>{const d=new Date(t);return MON[d.getUTCMonth()]+' '+d.getUTCDate()};
function analyse(sheets){
  const need=n=>{if(!sheets[n])throw Error(`This file has no "${n}" sheet, so it does not look like LinkedIn's post analytics export in English. The file you need has a name starting with AggregateAnalytics.`);return sheets[n]};
  const table=(rows,...heads)=>{const h=rows.findIndex(r=>heads.every(x=>r.some(c=>c.toLowerCase()===x)));if(h<0)throw Error('Could not find the columns '+heads.join(', ')+' in this export.');return{at:heads.map(x=>rows[h].findIndex(c=>c.toLowerCase()===x)),rows:rows.slice(h+1)}};
  const E=table(need('ENGAGEMENT'),'date','impressions','engagements'),F=table(need('FOLLOWERS'),'date','new followers');
  const rd=dateReader(E.rows.map(r=>r[E.at[0]]??'')),notes=[];
  const days=new Map(),months=new Map();let blank=0,negative=0;
  const add=(t,key,n)=>{const d=new Date(t),k=d.getUTCFullYear()*12+d.getUTCMonth();if(!months.has(k))months.set(k,{imp:0,eng:0,fol:0});months.get(k)[key]+=n};
  for(const r of E.rows){const t=rd(r[E.at[0]]);if(isNaN(t))continue;const i=toNum(r[E.at[1]]),e=toNum(r[E.at[2]]);days.set(t,1);
    if(i==null)blank++;else add(t,'imp',i);if(e==null)blank++;else{add(t,'eng',e);if(e<0)negative++}}
  if(!days.size)throw Error('No daily numbers were found in the ENGAGEMENT sheet.');
  for(const r of F.rows){const t=rd(r[F.at[0]]),n=toNum(r[F.at[1]]);if(isNaN(t))continue;if(n==null)blank++;else add(t,'fol',n)}
  const ts=[...days.keys()],from=Math.min(...ts),to=Math.max(...ts),missing=Math.round((to-from)/DAY)+1-days.size;
  const keys=[...months.keys()].sort((a,b)=>a-b),list=[];
  for(let k=keys[0];k<=keys.at(-1);k++)list.push({m:k%12,...(months.get(k)||{imp:0,eng:0,fol:0})});
  if(list.length<2)throw Error('This export covers only one month. The graphs need at least two, so export a longer period.');

  // TOP POSTS holds two lists side by side: by engagements, then by impressions.
  const posts=new Map(),T=need('TOP POSTS'),h=T.findIndex(r=>r.some(c=>/^post url$/i.test(c)));let listed=0,floor=0;
  if(h>=0)T[h].forEach((c,x)=>{
    if(!/^post url$/i.test(c))return;
    const kind=/^impressions$/i.test(T[h][x+2]||'')?'i':/^engagements$/i.test(T[h][x+2]||'')?'e':null;if(!kind)return;
    const rows=T.slice(h+1).filter(r=>r[x]&&toNum(r[x+2])!=null);
    rows.forEach(r=>{const p=posts.get(r[x])||{url:r[x],date:rd(r[x+1])};p[kind]=toNum(r[x+2]);posts.set(r[x],p)});
    if(kind==='i'){listed=rows.length;floor=Math.min(...rows.map(r=>toNum(r[x+2])))}
  });
  // Older posts can still earn impressions this year. Only posts published in the period count as top posts.
  const all=[...posts.values()],P=all.filter(p=>p.date>=from&&p.date<=to),older=all.length-P.length,tot={imp:sum(list.map(m=>m.imp)),eng:sum(list.map(m=>m.eng)),fol:sum(list.map(m=>m.fol))};
  const top={impressions:P.filter(p=>p.i!=null).sort((a,b)=>b.i-a.i).slice(0,2),engagements:P.filter(p=>p.e!=null).sort((a,b)=>b.e-a.e).slice(0,2)};
  const disc=(sheets.DISCOVERY||[]).find(r=>/^impressions$/i.test(r[0]||'')),official=disc?toNum(disc[1]):null;
  const over=P.filter(p=>p.i>=1e4).length;

  if(missing)notes.push(`${missing} day${missing>1?'s are':' is'} missing between the first and last date. The totals leave ${missing>1?'them':'it'} out.`);
  if(blank)notes.push(`${blank} daily value${blank>1?'s are':' is'} blank or unreadable and left out of the totals.`);
  if(official!=null&&official!==tot.imp)notes.push(`The daily impressions add up to ${fmt(tot.imp)}, but the DISCOVERY sheet says ${fmt(official)}. The card uses the daily sum.`);
  if(older)notes.push(`${older} listed post${older>1?'s were':' was'} published outside these dates and left out of the top posts and the 10,000+ count.`);
  if(negative)notes.push(`${negative} day${negative>1?'s have':' has'} negative engagements. LinkedIn's file doesn't say why. The total includes them, so the engagement line can dip.`);
  const yr=t=>new Date(t).getUTCFullYear(),range=yr(from)===yr(to)?`${dayText(from)} to ${dayText(to)}, ${yr(to)}`:`${dayText(from)}, ${yr(from)} to ${dayText(to)}, ${yr(to)}`;
  return{months:list,top,range,year:yr(from)===yr(to)?yr(to):null,notes,checks:[
    ['Dates',range,`${fmt(days.size)} days of data`],
    ['Impressions',fmt(tot.imp),official===tot.imp?'ENGAGEMENT sheet, matches the DISCOVERY total':'ENGAGEMENT sheet, daily sum'],
    ['New followers',fmt(tot.fol),'FOLLOWERS sheet, daily sum'],
    ['Engagements',fmt(tot.eng),'ENGAGEMENT sheet, daily sum'],
    ['Posts at 10,000+ impressions',listed?(floor>=1e4?'At least ':'')+over:'Not in file',`TOP POSTS sheet, ${P.length} posts from this period listed`]]};
}

/* ---------- 3. The card ---------- */
const PRESETS={'Navy and tan':['#1d3d5e','#e8c898'],'Cream and navy':['#f4ecdc','#1d3d5e'],'Forest and gold':['#1f4a3c','#f0c75e'],'Plum and peach':['#4a2545','#f7b28c'],'Charcoal and sky':['#2a2f36','#8cc8f2'],'White and teal':['#ffffff','#0b6b6b']};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,p)=>{a=rgb(a);b=rgb(b);return'#'+a.map((x,i)=>Math.round(x+(b[i]-x)*p).toString(16).padStart(2,'0')).join('')};
const lum=h=>{const c=rgb(h).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const contrast=(a,b)=>{a=lum(a);b=lum(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
const card=$('card'),NS='http://www.w3.org/2000/svg';
const LENGTH=9,FPS=30,ANIM_END=5.5; // seconds, frames per second, when everything has settled
let anim=[],data=null,S=null,raf=0,busy=false;
const probe=document.createElementNS(NS,'svg');probe.setAttribute('class','probe');document.body.append(probe);
const TAB='class="tab"';
// A picture made from the card is a separate document, so it needs its own copy of the font and styles.
const EXPORT_CSS=`@font-face{font-family:Figtree;font-weight:300 900;src:url(data:font/woff2;base64,${FONT}) format('woff2')}svg{font-family:Figtree,system-ui,sans-serif}.tab{font-variant-numeric:tabular-nums}`;
const width=(s,z,w=500,x='')=>{probe.innerHTML=`<text font-size="${z}" font-weight="${w}" ${x}>${esc(s)}</text>`;return probe.firstChild.getComputedTextLength()};
const fit=(s,z,w,max,min=16)=>Math.max(min,Math.min(z,z*max/(width(s,z,w)||1)));
function wrap(s,z,w,max){ // at most two lines; shrinks the text if two are not enough
  for(;z>16;z-=1){const words=s.split(/\s+/).filter(Boolean),lines=[''];
    for(const x of words){const t=(lines.at(-1)+' '+x).trim();if(!lines.at(-1)||width(t,z,w)<=max)lines[lines.length-1]=t;else lines.push(x)}
    if(lines.length<3&&lines.every(l=>width(l,z,w)<=max))return{lines,z}}
  let t=s;while(t.length>1&&width(t+'…',18,w)>max)t=t.slice(0,-1);return{lines:[t+'…'],z:18};
}
function build(){
  anim=[];
  const bg=S.background,ac=S.accent,dark=lum(bg)<.35,fg=dark?'#ffffff':'#14202c',soft=mix(fg,bg,.24),rule=mix(bg,fg,.25);
  const panel=mix(bg,'#000000',dark?.4:.07),shade=mix(bg,'#000000',dark?.45:.18),light=mix(bg,dark?'#ffffff':'#000000',.14);
  const tx=(x,y,s,z,o={})=>`<text x="${x}" y="${y}" font-size="${z}" font-weight="${o.w||500}" fill="${o.c||fg}" text-anchor="${o.a||'start'}" ${o.id?`id="${o.id}"`:''} ${o.tab?TAB:''}>${esc(s)}</text>`;
  const ease=p=>1-(1-p)**3,el=id=>card.querySelector('#'+id);
  const count=(id,to,a,b,suf='')=>anim.push([a,b,p=>el(id).textContent=fmt(to*ease(p))+suf]);
  const fade=(id,a,b)=>anim.push([a,b,p=>el(id).setAttribute('opacity',p)]);
  const line=(id,v,x,y,w,h,a,b,sw)=>{
    const max=Math.max(...v,1),min=Math.min(...v,0),X=i=>x+i*w/(v.length-1),Y=n=>y+h-(n-min)/(max-min)*h,p=v.map((n,i)=>X(i).toFixed(1)+','+Y(n).toFixed(1));
    anim.push([a,b,q=>el(id+'c').setAttribute('width',(w+24)*q)]);
    return{X,Y,svg:`<clipPath id="${id}p"><rect id="${id}c" x="${x-12}" y="${y-20}" width="0" height="${h+40}"/></clipPath><line x1="${x}" x2="${x+w}" y1="${Y(0)}" y2="${Y(0)}" stroke="${rule}" stroke-width="2"/><g clip-path="url(#${id}p)"><path d="M${X(0)},${Y(0)}L${p.join('L')}L${X(v.length-1)},${Y(0)}Z" fill="url(#ar)"/><path d="M${p.join('L')}" fill="none" stroke="${ac}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/></g>`};
  };
  const M=data.months,imp=M.map(m=>m.imp),posts=data.top[S.rankBy],topics=S.topics.slice(0,6);
  // Sections you leave empty disappear, and the graphs grow into the space.
  const extra=(topics.length?0:200)+(posts.length?0:188)+(S.tagline?0:46),h1=150+extra*.55,h2=74+extra*.45,d1=h1-150,d2=d1+h2-74;
  let s=`<defs>
  <linearGradient id="bg" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${mix(bg,'#ffffff',dark?.12:.3)}"/><stop offset=".42" stop-color="${bg}"/><stop offset="1" stop-color="${mix(bg,'#000000',dark?.27:.04)}"/></linearGradient>
  <linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(ac,'#ffffff',.15)}"/><stop offset="1" stop-color="${mix(ac,'#000000',.2)}"/></linearGradient>
  <linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ac}" stop-opacity=".34"/><stop offset="1" stop-color="${ac}" stop-opacity=".04"/></linearGradient>
  <clipPath id="ph"><circle cx="146" cy="146" r="90"/></clipPath></defs>
  <rect width="1080" height="1350" fill="url(#bg)"/>
  <path d="M1080 118L962 0H1004L1080 76Z" fill="${shade}"/><path d="M1080 100L980 0H1080Z" fill="${light}"/>
  <path d="M800 0H890L1080 190V280Z" fill="url(#bm)"/><path d="M800 0L1080 280V296L784 0Z" fill="${shade}"/>
  <circle cx="146" cy="146" r="97" fill="${dark?'#ffffff':ac}"/>`;
  s+=S.photo?`<image href="${S.photo}" x="56" y="56" width="180" height="180" clip-path="url(#ph)"/>`
    :`<circle cx="146" cy="146" r="90" fill="${panel}"/>`+tx(146,170,S.name.split(/\s+/).map(w=>w[0]||'').slice(0,2).join('').toUpperCase(),70,{w:700,a:'middle',c:ac});
  // The diagonal band limits the width of the header lines.
  const nz=fit(S.name,56,800,S.credentials?Math.min(520,588-width(S.credentials,22)):520,28),nw=width(S.name,nz,800),head=wrap(S.headline,28,500,600);
  s+=tx(274,84,S.heading,30,{w:600,c:ac})+tx(274,140,S.name,nz,{w:800});
  if(S.credentials){const room=880-(274+nw+18);if(room>60)s+=tx(274+nw+18,140,S.credentials,fit(S.credentials,28,500,room,14),{c:soft})}
  head.lines.forEach((l,i)=>s+=tx(274,184+i*36,l,head.z,{c:soft}));
  if(data.sample)s+=`<rect x="640" y="50" width="190" height="42" rx="21" fill="${ac}"/>`+tx(735,79,'SAMPLE DATA',24,{w:700,a:'middle',c:contrast(ac,'#14202c')>contrast(ac,'#ffffff')?'#14202c':'#ffffff'});
  // impressions, by month
  const total=sum(imp),mt=width('Monthly totals',28);let z=118;while(z>60&&width(fmt(total),z,800,TAB)+26+width('impressions',44,600)+30+mt>960)z-=2;
  s+=tx(54,372,'0',z,{w:800,id:'nI',tab:1})+tx(54+width(fmt(total),z,800,TAB)+24,372,'impressions',44,{w:600})+tx(1020,372,'Monthly totals',28,{c:soft,a:'end'});
  count('nI',total,.3,3.3);
  const a=line('gI',imp,60,434,960,h1-6,.3,3.3,6),pk=imp.indexOf(Math.max(...imp)),pt=MON[M[pk].m]+' '+fmt(imp[pk]),half=width(pt,28,700)/2;
  s+=a.svg+`<g id="pk" opacity="0"><circle cx="${a.X(pk)}" cy="${a.Y(imp[pk])}" r="10" fill="${ac}" stroke="${bg}" stroke-width="4"/>${tx(Math.min(1020-half,Math.max(60+half,a.X(pk))),a.Y(imp[pk])-20,pt,28,{w:700,a:'middle'})}</g>`;fade('pk',2.9,3.3);
  M.forEach((m,i)=>s+=tx(a.X(i),612+d1,MON[m.m],24,{c:soft,a:i?i===M.length-1?'end':'middle':'start'}));
  // followers and engagements, cumulative
  [['F','new followers','fol',60,1.2],['E','engagements','eng',570,1.6]].forEach(([k,l,key,x,t])=>{
    let r=0;const c=M.map(m=>r+=m[key]),g=line('g'+k,c,x,726+d1,450,h2,t,t+2.6,5),nz=fit(fmt(r),60,800,450-24-width(l,30,600));
    s+=tx(x,700+d1,'0',nz,{w:800,id:'n'+k,tab:1})+tx(x+width(fmt(r),nz,800,TAB)+14,700+d1,l,30,{w:600})+g.svg
      +tx(x,832+d2,MON[M[0].m],24,{c:soft})+tx(x+225,832+d2,'Cumulative by month',24,{c:soft,a:'middle'})+tx(x+450,832+d2,MON[M.at(-1).m],24,{c:soft,a:'end'});
    count('n'+k,r,t,t+2.6);
  });
  // top posts
  if(posts.length){
    const by=S.rankBy==='impressions'?'impressions':'engagements',y=d2;
    s+=`<rect y="${852+y}" width="1080" height="188" fill="${panel}"/>`+tx(60,892+y,posts.length>1?`My top two posts by ${by}`:`My top post by ${by}`,28,{w:700,c:ac});
    posts.forEach((p,i)=>{const x=i?570:60,when=isNaN(p.date)||p.date==null?'':dayText(p.date),t=wrap(S.postTitles[p.url]||(when?'My post from '+when:'My post'),30,700,450);
      t.lines.forEach((l,j)=>s+=tx(x,933+y+j*34,l,t.z,{w:700}));
      const parts=[p.i!=null&&['pi'+i,p.i,' views'],p.e!=null&&['pe'+i,p.e,' engagements']].filter(Boolean);
      const full=(when?when+': ':'')+parts.map(q=>fmt(q[1])+q[2]).join(', ');
      s+=`<text x="${x}" y="${1012+y}" font-size="${fit(full,24,600,440)}" fill="${soft}" ${TAB}>${when?`<tspan>${when}: </tspan>`:''}${parts.map(([id,,u],j)=>`<tspan id="${id}" font-weight="700" fill="${fg}">0</tspan><tspan>${u}${j<parts.length-1?', ':''}</tspan>`).join('')}</text>`;
      parts.forEach(([id,n])=>count(id,n,2.6,4.4));
    });
  }
  // topics
  if(topics.length){
    s+=tx(60,1082,'What I posted about',28,{w:700,c:ac});
    topics.forEach((q,i)=>{const x=i%2?570:60,y=1122+(i>>1)*48,t=3.2+i*.12,bar=mix(bg,fg,.14);
      s+=tx(x,y,q.name,fit(q.name,26,500,370),{})+tx(x+450,y,'0%',26,{w:700,a:'end',id:'tp'+i,tab:1})+`<rect x="${x}" y="${y+9}" width="450" height="7" rx="3.5" fill="${bar}"/><rect id="tb${i}" x="${x}" y="${y+9}" width="0" height="7" rx="3.5" fill="${ac}"/>`;
      count('tp'+i,q.percent,t,t+1.4,'%');anim.push([t,t+1.4,p=>el('tb'+i).setAttribute('width',4.5*q.percent*ease(p))]);
    });
  }
  if(S.tagline){s+=`<g id="tag" opacity="0">${tx(60,1284,S.tagline,fit(S.tagline,38,800,960),{w:800})}</g>`;fade('tag',4.7,5.4)}
  s+=tx(60,1326,S.footer,fit(S.footer,20,500,960,12),{c:soft});
  card.innerHTML=s;card.setAttribute('aria-label',`${S.name}, ${S.heading}`);
}
const renderAt=t=>anim.forEach(([a,b,f])=>f(Math.min(1,Math.max(0,(t-a)/(b-a)))));
function play(){cancelAnimationFrame(raf);let t0;const step=n=>{t0??=n;const t=(n-t0)/1000;renderAt(t);if(t<ANIM_END)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)}
function show(){if(busy)return;cancelAnimationFrame(raf);build();renderAt(99);messages()}

/* ---------- 4. Image and video ---------- */
async function drawTo(ctx){
  const c=card.cloneNode(true);c.setAttribute('width',1080);c.setAttribute('height',1350);
  const st=document.createElementNS(NS,'style');st.textContent=EXPORT_CSS;c.prepend(st);
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c));
  await img.decode();ctx.drawImage(img,0,0,1080,1350);
}
function newCanvas(){const c=document.createElement('canvas');c.width=1080;c.height=1350;return c}
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const fileName=ext=>(S.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'my')+'-year-in-review.'+ext;
async function makePng(){renderAt(99);const c=newCanvas(),x=c.getContext('2d');await drawTo(x);await drawTo(x);return new Promise(r=>c.toBlob(r,'image/png'))}

async function makeMp4(progress){
  const none=Error('This browser cannot make an MP4. Open this page in a current version of Chrome, Edge or Safari, or play the preview and record your screen.');
  if(!window.VideoEncoder)throw none;
  let cfg;for(const codec of['avc1.640028','avc1.4d0028','avc1.42e028','avc1.420028']){
    const c={codec,width:1080,height:1350,bitrate:8e6,framerate:FPS,avc:{format:'avc'}};
    if((await VideoEncoder.isConfigSupported(c).catch(()=>({}))).supported){cfg=c;break}}
  if(!cfg)throw none;
  const samples=[];let meta,fail;
  const enc=new VideoEncoder({error:e=>fail=e,output(ch,m){const d=new Uint8Array(ch.byteLength);ch.copyTo(d);samples.push({d,key:ch.type==='key',ts:Math.round(ch.timestamp*FPS/1e6)});if(m?.decoderConfig)meta=m.decoderConfig}});
  enc.configure(cfg);
  const c=newCanvas(),x=c.getContext('2d'),N=LENGTH*FPS;renderAt(0);await drawTo(x);
  for(let i=0;i<N;i++){
    if(fail)throw fail;
    if(i/FPS<=ANIM_END+.1){renderAt(i/FPS);await drawTo(x)}
    const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:i%(FPS*2)===0});f.close();
    while(enc.encodeQueueSize>8)await new Promise(r=>setTimeout(r,5));
    if(i%5===0){progress(i/N);await new Promise(r=>setTimeout(r))}
  }
  await enc.flush();enc.close();if(fail)throw fail;
  return new Blob([mux(samples,meta)],{type:'video/mp4'});
}
// Writes the MP4 container around the encoded frames.
function mux(samples,meta){
  const cat=a=>{const o=new Uint8Array(sum(a.map(x=>x.length)));let p=0;a.forEach(x=>{o.set(x,p);p+=x.length});return o};
  const u32=(...n)=>{const b=new Uint8Array(n.length*4),v=new DataView(b.buffer);n.forEach((x,i)=>v.setUint32(i*4,x>>>0));return b},u16=(...n)=>{const b=new Uint8Array(n.length*2),v=new DataView(b.buffer);n.forEach((x,i)=>v.setUint16(i*2,x));return b};
  const str=s=>new TextEncoder().encode(s),zero=n=>new Uint8Array(n),box=(t,...c)=>{const b=cat(c);return cat([u32(b.length+8),str(t),b])};
  const n=samples.length,ts=FPS*1000,dur=n*1000,matrix=u32(0x10000,0,0,0,0x10000,0,0,0,0x40000000);
  const shift=Math.max(0,...samples.map((s,i)=>i-s.ts)),desc=meta.description,avcC=new Uint8Array(ArrayBuffer.isView(desc)?desc.buffer.slice(desc.byteOffset,desc.byteOffset+desc.byteLength):desc);
  const cs=meta.colorSpace||{},prim={bt709:1,bt470bg:5,smpte170m:6}[cs.primaries],tr={bt709:1,smpte170m:6,'iec61966-2-1':13}[cs.transfer],mx={bt709:1,bt470bg:5,smpte170m:6}[cs.matrix];
  const colr=prim&&tr&&mx?box('colr',str('nclx'),u16(prim,tr,mx),new Uint8Array([cs.fullRange?128:0])):zero(0);
  const avc1=box('avc1',zero(6),u16(1),zero(16),u16(1080,1350),u32(0x480000,0x480000,0),u16(1),zero(32),u16(24,0xffff),box('avcC',avcC),colr);
  const stbl=off=>box('stbl',box('stsd',u32(0,1),avc1),box('stts',u32(0,1,n,1000)),
    shift?box('ctts',u32(0,n,...samples.flatMap((s,i)=>[1,(s.ts-i+shift)*1000]))):zero(0),
    box('stss',u32(0,samples.filter(s=>s.key).length,...samples.flatMap((s,i)=>s.key?[i+1]:[]))),
    box('stsc',u32(0,1,1,n,1)),box('stsz',u32(0,0,n,...samples.map(s=>s.d.length))),box('stco',u32(0,1,off)));
  const moov=off=>box('moov',box('mvhd',u32(0,0,0,ts,dur,0x10000),u16(0x100),zero(10),matrix,zero(24),u32(2)),
    box('trak',box('tkhd',u32(3,0,0,1,0,dur),zero(8),u16(0,0,0,0),matrix,u32(1080<<16,1350<<16)),
      shift?box('edts',box('elst',u32(0,1,dur,shift*1000,0x10000))):zero(0),
      box('mdia',box('mdhd',u32(0,0,0,ts,dur),u16(0x55c4,0)),box('hdlr',u32(0,0),str('vide'),zero(12),str('Video\0')),
        box('minf',box('vmhd',u32(1),zero(8)),box('dinf',box('dref',u32(0,1),box('url ',u32(1)))),stbl(off)))));
  const ftyp=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41')),off=ftyp.length+moov(0).length+8;
  return cat([ftyp,moov(off),box('mdat',...samples.map(s=>s.d))]);
}

/* ---------- 5. The form ---------- */
const TEXT=['name','credentials','headline','tagline','heading','footer'];
const parseTopics=s=>s.split('\n').map(l=>l.match(/^\s*(.+?)[\s,:]+(\d+(?:\.\d+)?)\s*%?\s*$/)).filter(Boolean).map(m=>({name:m[1],percent:Math.min(100,+m[2])}));
function fillForm(){
  TEXT.forEach(k=>$(k).value=S[k]);$('rankBy').value=S.rankBy;$('topics').value=S.topics.map(t=>`${t.name}, ${t.percent}`).join('\n');
  $('background').value=S.background;$('accent').value=S.accent;const pre=Object.entries(PRESETS).find(([,c])=>c[0]===S.background&&c[1]===S.accent);$('preset').value=pre?pre[0]:'';fillTitles();
}
function fillTitles(){[0,1].forEach(i=>{const p=data.top[S.rankBy][i];$('t'+i).disabled=!p;$('t'+i).value=p?S.postTitles[p.url]||'':'';$('l'+i).textContent=`Title for top post ${i+1}`+(p&&p.date?` (${dayText(p.date)})`:'')})}
const note=(t,e)=>`<div class="note${e?' err':''}">${esc(t)}</div>`;
function messages(){
  const lines=$('topics').value.split('\n').filter(l=>l.trim()).length,total=sum(S.topics.map(t=>t.percent));let m='';
  if(lines>S.topics.length)m+=note('Each topic line needs a name, a comma and a number.');
  if(S.topics.length>6)m+=note('Only the first six topics are on the card.');
  if(S.topics.length&&Math.abs(total-100)>2)m+=note(`These topics add up to ${total}%.`);
  $('topicmsg').innerHTML=m;$('colormsg').innerHTML=contrast(S.background,S.accent)<3?note('These two colors are close, so accent text may be hard to read.'):'';
}
const sizeSvgText=o=>typeof o==='string'?o.slice(0,300):'';
function applySettings(o){
  if(!o||typeof o!=='object'||Array.isArray(o))throw Error('The settings block should start with { and end with }.');
  TEXT.forEach(k=>{if(typeof o[k]==='string')S[k]=sizeSvgText(o[k])});
  if(['impressions','engagements'].includes(o.rankBy))S.rankBy=o.rankBy;
  if(Array.isArray(o.topics))S.topics=o.topics.filter(t=>t&&typeof t.name==='string'&&Number.isFinite(+t.percent)).map(t=>({name:sizeSvgText(t.name),percent:Math.max(0,Math.min(100,+t.percent))}));
  if(o.postTitles&&typeof o.postTitles==='object')for(const[k,v]of Object.entries(o.postTitles))if(typeof v==='string')S.postTitles[k]=sizeSvgText(v);
  for(const k of['background','accent'])if(/^#[0-9a-f]{6}$/i.test(o[k]||''))S[k]=o[k].toLowerCase();
}
function useData(d){
  const wasSample=data?.sample,keep=S&&!wasSample?S:{};data=d;
  S={name:'Your name',credentials:'',headline:'',tagline:'',topics:[],postTitles:{},rankBy:'impressions',background:S?.background||'#1d3d5e',accent:S?.accent||'#e8c898',photo:S?.photo||'',...keep,
    heading:d.year?`${d.year} in review`:'My year in review',footer:`Based on my LinkedIn analytics export, ${d.range}`};
  $('checks').innerHTML=d.checks.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('');
  $('notes').innerHTML=d.notes.map(n=>note(n)).join('');
}
$('xlsx').onchange=async e=>{const f=e.target.files[0];if(!f)return;
  try{useData(analyse(await readWorkbook(await f.arrayBuffer())));fillForm();show();play()}catch(x){$('notes').innerHTML=note(x.message,1)}};
let pic=null;
function crop(){if(!pic)return;const c=document.createElement('canvas');c.width=c.height=360;const side=Math.min(pic.width,pic.height)/$('zoom').value;
  c.getContext('2d').drawImage(pic,(pic.width-side)/2,(pic.height-side)*$('py').value,side,side,0,0,360,360);S.photo=c.toDataURL('image/jpeg',.92);show()}
$('photo').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{pic=await createImageBitmap(f);$('crop').hidden=false;crop()}catch{$('status').textContent='That photo could not be opened. Try a JPG or PNG.'}};
$('zoom').oninput=$('py').oninput=crop;
TEXT.forEach(k=>$(k).oninput=()=>{S[k]=$(k).value;show()});
$('topics').oninput=()=>{S.topics=parseTopics($('topics').value);show()};
$('rankBy').onchange=()=>{S.rankBy=$('rankBy').value;fillTitles();show()};
[0,1].forEach(i=>$('t'+i).oninput=()=>{S.postTitles[data.top[S.rankBy][i].url]=$('t'+i).value;show()});
$('preset').innerHTML='<option value="">Custom</option>'+Object.keys(PRESETS).map(p=>`<option>${p}</option>`).join('');
$('preset').onchange=()=>{const p=PRESETS[$('preset').value];if(p){[S.background,S.accent]=p;fillForm();show()}};
['background','accent'].forEach(k=>$(k).oninput=()=>{S[k]=$(k).value;$('preset').value='';show()});
$('apply').onclick=()=>{try{
  const t=$('json').value,a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw Error('Paste the whole settings block, from { to }.');
  if(data.sample){$('jsonmsg').innerHTML=note('Add your analytics export in step 1 first. The card is still showing made-up sample data.');return}
  let o;try{o=JSON.parse(t.slice(a,b+1))}catch{throw Error('That settings block is not valid JSON. Ask your assistant to send it again as valid JSON.')}
  applySettings(o);fillForm();show();play();$('jsonmsg').innerHTML=note('Settings added. Check the card.');
}catch(x){$('jsonmsg').innerHTML=note(x.message,1)}};
$('save').onclick=()=>{const{photo,...o}=S;save(new Blob([JSON.stringify(o,null,2)],{type:'application/json'}),'my-settings.json')};
$('replay').onclick=play;
async function exporting(fn,ext,label){if(busy)return;busy=true;cancelAnimationFrame(raf);const bs=document.querySelectorAll('button,input,select,textarea');const was=[...bs].map(b=>b.disabled);bs.forEach(b=>b.disabled=true);
  try{const b=await fn(p=>$('status').textContent=`Making your video: ${Math.round(p*100)}%. Keep this tab open.`);save(b,fileName(ext));$('status').textContent=label}
  catch(x){$('status').textContent=x.message}finally{bs.forEach((b,i)=>b.disabled=was[i]);busy=false;renderAt(99)}}
$('png').onclick=()=>exporting(makePng,'png','Image saved to your downloads.');
$('mp4').onclick=()=>exporting(makeMp4,'mp4','Video saved to your downloads.');

/* ---------- 6. Start with the made-up sample ---------- */
const face=new FontFace('Figtree',Uint8Array.from(atob(FONT),c=>c.charCodeAt(0)),{weight:'300 900'});
document.fonts.add(face);
face.load().catch(()=>{}).then(()=>{
  useData({...SAMPLE.data,sample:true});applySettings(SAMPLE.settings);fillForm();
  build();messages();matchMedia('(prefers-reduced-motion: reduce)').matches?renderAt(99):play();
});
