/* Gimbal test page. Built into gimbal.js with: esbuild gimbal.src.js --bundle --minify --format=esm --outfile=gimbal.js (needs three) */
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
/* weights and sizes live in gimbal-data.json: heads [name, kg, payload, space], cams [name, kg, L, H, W, estimate, source], lens {set:{d,src,f:{focal:[kg, L, estimate, front]}}} */
let HEADS=[],CAMS=[],LENS={};
const ACC=[['cforce mini',.17,'right'],['cforce mini RF',.21,'right'],['cforce plus (no clamp)',.33,'right'],['Focusbug (horns only)',.17,'top'],['Focusbug OV.1',.28,'top'],['Plate, rods, cables',.4,'bottom'],['Battery',null,'back'],['Wireless video',null,'camtop'],['Matte box',null,'front'],['Monitor',null,'camtop']];
const POS={front:'Front of lens',top:'Above lens',left:'Lens, left',right:'Lens, right',bottom:'Under camera',camtop:'Top of camera',back:'Behind camera'};
const CSS=`
#gbPg{flex:1;min-height:0;width:100%;max-width:1700px;margin:0 auto;display:grid;grid-template-columns:minmax(290px,350px) minmax(0,1fr) minmax(260px,310px);gap:14px;padding:8px 24px 66px}
#gbPg .card{padding:14px;overflow:hidden auto}#gbPg h2{font:600 19px/1.2 var(--hf);margin:0 0 8px}#gbPg h2:not(:first-child){margin-top:16px}
#gbPg button.b{min-height:40px;padding:0 14px;border:1px solid var(--line);border-radius:var(--cr);background:var(--panel);color:var(--ink);font-weight:700;font-size:14px;white-space:nowrap}#gbPg button.b:hover{border-color:var(--brand);color:var(--brand)}#gbPg button.b.p{background:var(--brand);color:var(--btxt);border-color:transparent}
#gbPg input[type=text],#gbPg input[type=number],#gbPg select{min-height:38px;padding:4px 8px;font-size:15px}
.gbS{background:var(--panel);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow);display:flex;flex-direction:column;min-height:0;overflow:hidden;position:relative}
#gbV{margin:0;padding:11px 16px;font-size:15.5px;border-bottom:1px solid var(--line);border-left:6px solid var(--soft-ink)}#gbV b{display:block;font-size:17px}#gbV.ok{border-left-color:var(--ok)}#gbV.w{border-left-color:var(--warn,var(--brand))}#gbV.x{border-left-color:var(--bad)}
#gbC{flex:1;min-height:0;position:relative}#gbC canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:pan-y}
#gbW{position:absolute;right:10px;top:10px;display:flex;gap:4px;z-index:1}#gbW button{min-height:34px;padding:0 10px;font-size:13px;border:1px solid var(--line);border-radius:var(--cr);background:var(--panel);font-weight:700}
#gbL{position:absolute;left:12px;bottom:8px;font-size:13px;display:flex;gap:14px;flex-wrap:wrap;pointer-events:none}#gbL i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px}
#gbM{display:grid;grid-template-columns:repeat(6,1fr);border-top:1px solid var(--line)}#gbM div{padding:8px 12px;border-right:1px solid var(--line)}#gbM div:last-child{border:0}#gbM small{display:block;font-size:12.5px;color:var(--soft-ink)}#gbM b{font:600 18px/1.3 var(--bf);font-variant-numeric:tabular-nums;white-space:nowrap}
#gbA{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line);flex-wrap:wrap}
.gbR{display:grid;grid-template-columns:minmax(0,1fr) 78px 34px;gap:6px;margin:0 0 6px}.gbR>button{border:1px solid var(--line);border-radius:var(--cr);background:transparent;font-size:16px;padding:0}.gbR>button[aria-expanded=true]{background:var(--ink);color:var(--panel)}
.gbR .bad{border:2px solid var(--bad)!important}.gbR label{grid-column:1/-1;font-size:13px;color:var(--soft-ink);margin-bottom:-3px}
.gbD{grid-column:1/-1;border:1px solid var(--line);border-radius:var(--cr);padding:9px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;background:var(--field)}.gbD>label{grid-column:auto;margin:0}.gbD>.f{grid-column:1/-1}.gbD .f.fx{display:flex;gap:6px;flex-wrap:wrap}.gbD .muted{font-size:12.5px}
.gbT{display:grid;column-gap:8px;grid-template-columns:minmax(0,1fr) auto;font-size:14px;margin-top:4px}.gbT b{font-variant-numeric:tabular-nums}.gbT input{grid-column:1/-1}
#gbE{color:var(--bad);font-size:13.5px;margin:4px 0;font-weight:600}#gbE:empty{display:none}.gbH{display:flex;gap:6px;margin-top:6px}.gbH>*{flex:1}
#gbP{display:none}
@media(max-width:1250px) and (min-width:901px){#gbPg{grid-template-columns:270px minmax(0,1fr) 230px;gap:10px;padding-inline:14px}#gbM{grid-template-columns:repeat(3,1fr)}}
@media(max-width:900px){#gbPg{display:flex;flex-direction:column;gap:10px;overflow:hidden auto;padding:8px 10px 60px}#gbPg>*{flex:none}#gbEq{order:1}#gbPg>.card:not(#gbEq){order:2}#gbPg .card{overflow:visible}#gbC{flex:none;height:300px}#gbM{grid-template-columns:repeat(3,1fr)}#gbM div:nth-child(3){border-right:0}#gbM b{font-size:16px}#gbM div{padding:6px 10px}#gbA .b{flex:1 1 40%;padding:0 8px}#gbPg input[type=range]{height:34px}#gbPg input[type=text],#gbPg input[type=number],#gbPg select{font-size:16px;min-height:42px}#gbL{font-size:12px;gap:9px}}
@media print{body.gbl>*:not(#gbP){display:none!important}html,body.gbl{height:auto!important;overflow:visible!important;zoom:1!important;background:#fff!important}body.gbl #gbP{display:block;color:#111;font:13px/1.45 system-ui,sans-serif;padding:0}#gbP img{width:100%;max-height:95mm;object-fit:contain}#gbP h1{font-size:20px;margin:0 0 4px}#gbP table{width:100%;border-collapse:collapse;margin:8px 0}#gbP td,#gbP th{border-bottom:1px solid #bbb;text-align:left;padding:4px 6px}#gbP td:nth-child(n+2),#gbP th:nth-child(n+2){text-align:right}#gbP .n{font-size:11px;color:#444}}`;
const K='cp_gimbal_v1',rd=()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(x){return{}}};
const f=(n,d)=>(Math.abs(n)<Math.pow(10,-d)/2?0:n).toFixed(d),norm=s=>s.toLowerCase().replace(/[^a-z0-9.\-]+/g,' ').trim(),G=9.81,R=Math.PI/180;
const el=(t,p={},...c)=>{const n=Object.assign(document.createElement(t),p);n.append(...c);return n};
export async function mount(root,api){
const DATA=await fetch('gimbal-data.json?t='+Math.floor(Date.now()/36e5)).then(r=>{if(!r.ok)throw Error('data');return r.json()});HEADS=DATA.heads;CAMS=DATA.cams;LENS=DATA.lens;
const $=i=>root.querySelector('#'+i);document.head.append(el('style',{textContent:CSS}));
root.innerHTML=`<div class="card" id="gbEq"><h2>Equipment</h2><div id="gbI"></div><p id="gbE" aria-live="polite"></p><select id="gbAdd" aria-label="Add equipment"></select><h2>Saved setups</h2><select id="gbSet" aria-label="Open a saved setup"></select><div class="gbH"><button class="b" type="button" id="gbSave">Save setup</button><button class="b" type="button" id="gbDel">Delete</button></div><p class="muted" style="margin:6px 0 0">Setups are kept on this device.</p><p class="muted" id="gbN" style="margin:12px 0 0"></p></div>
<div class="gbS"><div id="gbV" aria-live="polite" aria-atomic="true"></div><div id="gbC"><canvas role="img"></canvas><div id="gbW"><button type="button" data-a=".38,.3">3D</button><button type="button" data-a="0,.02">Side</button><button type="button" data-a="1.571,.02">Front</button><button type="button" data-a="0,1.45">Top</button></div><div id="gbL"><span><i style="background:#2f8fe8"></i>Head axis</span><span><i style="background:#e5484d"></i>Centre of gravity</span><span><i style="background:#f0a020"></i>Counterweight</span></div></div>
<div id="gbM"></div><div id="gbA"><button class="b p" type="button" id="gbBal">Balance</button><button class="b" type="button" id="gbTest">Movement test</button><button class="b" type="button" id="gbRes">Start over</button><button class="b" type="button" id="gbPdf">Print / PDF</button></div></div>
<div class="card"><h2>Move the head</h2><div id="gbMv"></div><h2>Plate</h2><div id="gbPl"></div><h2>Counterweight</h2><div id="gbCw"></div><h2>Check with the real rig</h2><p class="muted" style="margin:0 0 6px">Balance it by hand once, then type what you measured.</p><div class="gbD" id="gbK"></div><p id="gbKr" aria-live="polite" style="font-size:14px;margin:8px 0"></p><button class="b" type="button" id="gbKu">Use the real numbers</button></div><input type="file" accept=".glb,.obj" id="gbF" hidden><datalist id="gbDl"></datalist>`;
const pr=el('div',{id:'gbP'});document.body.append(pr);
const ZERO={pan:0,tilt:0,roll:0,lean:0,x:0,y:0,z:0,cw:0,lim:100,reach:200};
const D0=()=>({head:{n:'DJI Ronin 2',m:5,max:13.6},items:[mk('cam','ARRI ALEXA 35'),mk('lens','ARRI Signature Prime 25 T1.8'),{n:'cforce mini (focus)',m:.17,p:'right'},{n:'cforce mini (iris)',m:.17,p:'left'},{n:'Focusbug (horns only)',m:.17,p:'top'},{n:'Plate, rods, cables',m:.4,p:'bottom'}],S:{...ZERO},wp:[0,0,0]});
let db=rd();db.sets=db.sets||{};db.w=db.w||{};
let app={cams:CAMS.map(c=>c[0]),lens:[]};
function known(t,n){const q=norm(n);if(db.w[t+q])return{...db.w[t+q],own:1,src:null};
  if(t=='cam'){const c=CAMS.filter(c=>q==norm(c[0])).concat(CAMS.filter(c=>q.includes(norm(c[0]).replace(/^(arri|sony) /,''))).sort((a,b)=>b[0].length-a[0].length))[0];return c&&{m:c[1],L:c[2],H:c[3],W:c[4],est:c[5],src:c[6]}}
  if(t=='lens')for(const s of Object.keys(LENS).sort((a,b)=>b.length-a.length)){const D=LENS[s],k=norm(s).replace(/^(arri|cooke|leitz|atlas|angenieux|tribe7|zeiss|sigma|sony) /,'');if(!q.includes(k)||(k=='optimo'&&q.includes('ultra')))continue;const r=' '+q.slice(q.indexOf(k)+k.length)+' ',fo=Object.keys(D.f).sort((a,b)=>b.includes(' ')-a.includes(' ')).find(x=>new RegExp('[^0-9.\\-t]'+x.toLowerCase().replaceAll('.','\\.').replace(' ','(mm)? ')+'(mm)?(?![0-9.\\-])').test(r));if(fo){const v=D.f[fo];return{m:v[0],L:v[1],H:v[3]||D.d,W:v[3]||D.d,est:v[2]||0,src:D.src}}}
  return null}
function mk(t,n){const k=known(t,n),d=t=='cam'?{L:200,H:145,W:145}:{L:150,H:114,W:114};return{t,n,m:null,...d,est:1,src:null,own:0,...(k||{})}}
let st=db.last&&db.last.items?db.last:D0();const fix=()=>{st.S={...ZERO,...st.S,pan:0,tilt:0,roll:0,lean:0};st.wp=st.wp||[0,0,0]};fix();
let open=-2,anim=0,target=null,note='',models=new Map();
const save=()=>{db.last=st;try{localStorage.setItem(K,JSON.stringify(db))}catch(x){}};
fetch('data.json').then(r=>r.json()).then(d=>{app.cams=[...new Set([...CAMS.map(c=>c[0]),...d.cameras.map(c=>c.n)])];
  app.lens=d.lenses.slice().sort((a,b)=>(b.cp||0)-(a.cp||0)).flatMap(s=>s.l.map(l=>s.s+' '+(Array.isArray(l.f)?l.f.join('-'):l.f)+' '+(l.t||'')))}).catch(()=>{}).finally(()=>{if(!app.lens.length)app.lens=Object.entries(LENS).flatMap(([s,v])=>Object.keys(v.f).map(x=>s+' '+x));else app.lens.push(...['24-70 F2.8','16-35 F2.8'].map(x=>'Sony FE GM II '+x));cover()});
function suggest(t,v){const w=norm(v).split(' ').filter(Boolean),L=t=='head'?HEADS.map(h=>h[0]):t=='cam'?app.cams:t=='lens'?app.lens:ACC.map(a=>a[0]);$('gbDl').replaceChildren(...L.filter(x=>{const n=norm(x);return w.every(y=>n.includes(y))}).slice(0,40).map(x=>el('option',{value:x})))}
function nm(t,v,fn,lab){const i=el('input',{type:'text',value:v,autocomplete:'off'});i.setAttribute('aria-label',lab);i.setAttribute('list','gbDl');i.onfocus=()=>{suggest(t,'');i.select()};i.oninput=()=>suggest(t,i.value);i.onchange=()=>fn(i.value.trim());return i}
function num(v,fn,lab,step=.01,min=0){const i=el('input',{type:'number',value:v??'',step,min,inputMode:min<0?'text':'decimal',placeholder:'kg?'});i.setAttribute('aria-label',lab);i.oninput=()=>{const x=parseFloat(i.value);fn(Number.isFinite(x)&&x>=min?x:null,i)};return i}
const lab=(t,n)=>el('label',{},t,n);
function rows(){const box=$('gbI');box.textContent='';
  const h=st.head,r=el('div',{className:'gbR'}),max=num(h.max,v=>{h.max=v;draw()},'Head payload in kg',.1);
  r.append(el('label',{textContent:'Head, own weight'}),nm('head',h.n,v=>{h.n=v;const k=HEADS.find(x=>norm(v)==norm(x[0]))||HEADS.filter(x=>norm(v).includes(norm(x[0]).split(' ').slice(1).join(' '))).sort((a,b)=>b[0].length-a[0].length)[0];h.m=k?k[1]:null;h.max=k?k[2]:null;err(k?'':'This head is not in the list. Type its weight and payload.');if(!k)open=-1;rows();draw()},'Head name'),num(h.m,(v,i)=>{h.m=v;i.classList.toggle('bad',v==null);draw()},'Head weight in kg',.1));
  if(h.m==null)r.lastChild.classList.add('bad');r.append(more(-1,'head'));if(open==-1)r.append(el('div',{className:'gbD'},lab('Max payload kg',max)));box.append(r);
  st.items.forEach((o,i)=>{const r=el('div',{className:'gbR'}),t=o.t||'acc';if(o.t)r.append(el('label',{textContent:o.t=='cam'?'Camera':'Lens'}));else if(!st.items[i-1]||st.items[i-1].t)r.append(el('label',{textContent:'Accessories'}));
    const w=num(o.m,(v,n)=>{o.m=v;n.classList.toggle('bad',v==null);own(o);draw()},'Weight of '+o.n+' in kg');if(o.m==null)w.classList.add('bad');
    r.append(nm(t,o.n,v=>{models.delete(o);if(o.t){Object.assign(o,{c:null},mk(o.t,v));err(o.m==null?'No published weight in the list for "'+v+'". Type it once and this device remembers it.':'')}else{o.n=v;const a=ACC.find(a=>norm(a[0])==norm(v));if(a){o.m=a[1]??o.m;o.p=a[2]}}rows();draw()},o.t=='cam'?'Camera name':o.t?'Lens name':'Accessory name'),w,more(i,o.n));
    if(open==i){const d=el('div',{className:'gbD'});
      if(o.t){for(const[k,n]of[['L','Length mm'],['H','Height mm'],['W','Width mm']])d.append(lab(n,num(o[k],v=>{if(v>0){o[k]=v;o.est=0;own(o);draw()}},n,1)));
        const cx=num(o.c??f(o.L/2,0),v=>{o.c=v;own(o);draw()},'Balance point',1);d.append(el('div',{className:'f'},lab(o.t=='cam'?'Balance point, mm from the back of the body':'Balance point, mm from the lens mount',cx)));
        d.append(el('div',{className:'f muted',textContent:(o.own?'Your own numbers. ':o.est?'Size is an estimate, check it. ':'')+'Without a measured balance point, the middle is used.'}));
        if(o.src&&!o.own){const h=new URL(o.src).hostname.replace(/^www\./i,'').toLowerCase();d.append(el('div',{className:'f muted'},'Weight from ',el('a',{href:o.src,target:'_blank',rel:'noopener',textContent:h})))}
        const a=el('button',{className:'b',type:'button',textContent:models.has(o)?'Remove 3D model':'Load 3D model'}),q=el('div',{className:'f fx'},a);a.onclick=()=>{if(models.has(o)){models.delete(o);rows();draw()}else{target=o;$('gbF').value='';$('gbF').click()}};
        if(models.has(o)){const z=el('button',{className:'b',type:'button',textContent:'Turn model'});z.onclick=()=>{models.get(o).k=(models.get(o).k+1)%16;draw()};q.append(z)}d.append(q)}
      else{const s=el('select');for(const k in POS)s.add(new Option(POS[k],k));s.value=o.p;s.setAttribute('aria-label','Position');s.onchange=()=>{o.p=s.value;o.x=o.y=o.z=null;rows();draw()};d.append(el('div',{className:'f'},s));const P=place()[i];
        ['x','y','z'].forEach((k,j)=>d.append(lab(['Forward mm','Up mm','Right mm'][j],num(f(P[j],0),v=>{if(v!=null){['x','y','z'].forEach((q,n)=>{if(o[q]==null)o[q]=P[n]});o[k]=v;draw()}},'Position',1,-2000))));
        d.append(el('div',{className:'f muted',textContent:'Measured from the middle of the camera body.'}));const b=el('button',{className:'b f',type:'button',textContent:'Remove'});b.onclick=()=>{st.items.splice(i,1);open=-2;rows();draw()};d.append(b)}
      r.append(d)}box.append(r)});
  const A=$('gbAdd');A.replaceChildren(new Option('+ Add equipment',''),...ACC.map((a,i)=>new Option(a[0]+(a[1]?' · '+a[1]+' kg':''),i)),new Option('Something else','x'));sets()}
function more(i,n){const b=el('button',{type:'button',textContent:'⋯'});b.setAttribute('aria-label','Details for '+n);b.setAttribute('aria-expanded',open==i);b.onclick=()=>{open=open==i?-2:i;rows()};return b}
function own(o){if(!o.t)return;const k=known(o.t,o.n),q=o.t+norm(o.n);if(o.m==null){delete db.w[q];return}if(k&&!k.own&&k.m==o.m&&k.L==o.L&&k.H==o.H&&k.W==o.W&&o.c==null)return;db.w[q]={m:o.m,L:o.L,H:o.H,W:o.W,c:o.c??null};o.own=1}
function err(t){$('gbE').textContent=t}
$('gbAdd').onchange=v=>{const i=v.target.value;if(i==='')return;const a=ACC[i]||['New item',null,'back'];st.items.push({n:a[0],m:a[1],p:a[2]});open=st.items.length-1;err(a[1]==null?'Type the weight of the new item.':'');rows();draw()};
function sets(cur){const s=$('gbSet'),v=cur??s.value;s.replaceChildren(new Option(Object.keys(db.sets).length?'Choose a setup':'Nothing saved yet',''),...Object.keys(db.sets).sort().map(n=>new Option(n,n)));s.value=db.sets[v]?v:''}
$('gbSet').onchange=()=>{const n=$('gbSet').value;if(!n)return;stop();st=JSON.parse(JSON.stringify(db.sets[n]));fix();models.clear();open=-2;err('');rows();sets(n);sliders();draw()};
$('gbSave').onclick=()=>{const c=st.items.find(o=>o.t=='cam').n,l=st.items.find(o=>o.t=='lens').n,n=(prompt('Name of this setup',$('gbSet').value||st.head.n+', '+c+', '+l)||'').trim();if(!n)return;db.sets[n]=JSON.parse(JSON.stringify(st));save();sets(n);api.toast?.('Setup saved on this device')};
$('gbDel').onclick=()=>{const n=$('gbSet').value;if(!n){err('Choose the saved setup to delete first.');return}if(confirm('Delete the setup "'+n+'"?')){delete db.sets[n];save();sets('')}};
$('gbF').onchange=async v=>{const file=v.target.files[0],o=target;if(!file||!o)return;const bad=()=>err('This file could not be opened. Use a .glb or .obj model.'),ok=m=>{const s=new T.Box3().setFromObject(m).getSize(new T.Vector3());if(!(Math.max(s.x,s.y,s.z)>0))return bad();models.set(o,{m,k:0});err('');rows();draw()};
  try{if(/\.glb$/i.test(file.name))new GLTFLoader().parse(await file.arrayBuffer(),'',g=>ok(g.scene),bad);else if(/\.obj$/i.test(file.name)){const m=new OBJLoader().parse(await file.text());m.traverse(q=>{if(q.isMesh)q.material=mt.grey});ok(m)}else bad()}catch(x){bad()}};
const SL=[['gbMv','pan','Pan','°',-180,180],['gbMv','tilt','Tilt','°',-60,45],['gbMv','roll','Roll','°',-40,40],['gbMv','lean','Car or crane lean','°',-20,20],['gbPl','x','Back / forward','mm',-200,200],['gbPl','y','Down / up','mm',-40,40],['gbPl','z','Left / right','mm',-30,30],['gbPl','lim','Max slide','mm',20,200],['gbCw','cw','Weight','kg',0,8,.05],['gbCw','reach','Max distance','mm',100,350,5]];
for(const[b,k,n,u,a,z,s]of SL){const i=el('input',{type:'range',min:a,max:z,step:s||1,id:'gb_'+k}),o=el('b',{id:'gbo_'+k}),l=el('label',{textContent:n});l.htmlFor=i.id;i.oninput=()=>{stop();note='';st.S[k]=+i.value;const S=st.S;if(k=='cw'&&S.cw>0&&!st.wp.some(Boolean))st.wp=[-S.reach,0,0];S.x=Math.max(-S.lim,Math.min(S.lim,S.x));draw()};$(b).append(el('div',{className:'gbT'},l,o,i))}
const KI={m:null,x:null,y:null};[['m','Payload on a scale, kg',.01,0],['x','Body middle, mm forward of the tilt axis',1,-500],['y','Body middle, mm above the tilt axis',1,-300]].forEach(([k,n,s,m])=>{const i=num(null,v=>{KI[k]=v;check()},n,s,m);i.placeholder=k=='x'?'-80':k=='y'?'5':'5.8';$('gbK').append(el('div',{className:'f'},lab(n,i)));KI['e'+k]=i});
function check(){const b=cgOf([0,0,0],false,true),p=$('gbKr'),a=[],C=cal();if(!b.m)return;if(KI.m!=null)a.push('Weight: calculated '+f(b.m,2)+' kg, real '+f(KI.m,2)+' kg.');
  if(KI.x!=null){const d=KI.x+b.c[0];a.push('Plate: calculated '+f(-b.c[0],0)+' mm, real '+f(KI.x,0)+' mm, so '+f(Math.abs(d),0)+' mm off ('+f((KI.m||b.m)*G*Math.abs(d)/1000,2)+' Nm).')}if(KI.y!=null)a.push('Height: calculated '+f(-b.c[1],0)+' mm, real '+f(KI.y,0)+' mm.');
  p.textContent=a.join(' ')||(C?'Real numbers are in use for this rig.':'Until you check, expect it to be off by about '+f(guess(),0)+' mm. That is a rough guess.');$('gbKu').textContent=C&&!a.length?'Back to calculated':'Use the real numbers'}
$('gbKu').onclick=()=>{const b=cgOf([0,0,0],false,true);if(KI.m==null&&KI.x==null&&KI.y==null){if(cal()){st.cal=null;draw();return}$('gbKr').textContent='Type at least one measured number first.';return}
  const o=cal();st.cal={sig:sig(),k:KI.m>0?KI.m/b.m:o?o.k:1,d:[KI.x!=null?-KI.x-b.c[0]:o?o.d[0]:0,KI.y!=null?-KI.y-b.c[1]:o?o.d[1]:0,0]};for(const k of['m','x','y']){KI[k]=null;KI['e'+k].value=''}draw()};
function cover(){const L=app.lens.filter(n=>!n.startsWith('Sony FE GM II')),k=L.filter(n=>known('lens',n)?.m).length;$('gbN').textContent='Weights in the list: '+HEADS.length+' heads, '+CAMS.length+' cameras, '+k+' lenses. Checked '+new Date(DATA.checked).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+'.'}
function sliders(){for(const[,k,,u]of SL){$('gb_'+k).value=st.S[k];$('gbo_'+k).textContent=k=='cw'?f(st.S[k],2)+' kg':f(st.S[k],0)+(u=='°'?'°':' '+u)}}
/* ---- maths. x forward, y up, z right, mm from the middle of the camera body ---- */
const cam=()=>st.items.find(o=>o.t=='cam'),len=()=>st.items.find(o=>o.t=='lens');
function place(){const c=cam(),l=len(),F=c.L/2,cnt={};return st.items.map(o=>{if(o.t=='cam')return[0,0,0];if(o.t=='lens')return[F+l.L/2,0,0];const k=cnt[o.p]=(cnt[o.p]||0)+1,q=(k-1)*55,a={front:[F+l.L+35+q,0,0],top:[F+l.L*.8-q*1.3,l.H/2+32,0],left:[F+l.L*.35+q,-20,-l.W/2-20],right:[F+l.L*.6-q,-20,l.W/2+20],bottom:[60,-c.H/2-10-q/3,0],camtop:[20-q*1.3,c.H/2+30,0],back:[-F-25-q,0,0]}[o.p];return a.map((v,i)=>o['xyz'[i]]??v)})}
function mass(){const P=place(),c=cam();return st.items.map((o,i)=>{const p=P[i].slice();if(o.t=='cam'&&o.c!=null)p[0]=o.c-o.L/2;if(o.t=='lens'&&o.c!=null)p[0]=c.L/2+o.c;return[o.m||0,p]})}
const sig=()=>JSON.stringify(st.items.map(o=>[o.m,o.L,o.H,o.W,o.c,o.p,o.x,o.y,o.z])),cal=()=>st.cal&&st.cal.sig==sig()?st.cal:null;
/* rough guess of the error while balance points are not measured: 5% of the body, 8% of the lens, 15 mm for accessories */
function guess(){let v=0,m=0;for(const o of st.items){const k=o.m||0;m+=k;v+=(k*(o.t?(o.c!=null?2:o.t=='cam'?o.L*.05:o.L*.08):15))**2}return m?Math.sqrt(v)/m:0}
function cgOf(t,w,raw){let m=0,s=[0,0,0];const add=(k,p)=>{m+=k;for(let i=0;i<3;i++)s[i]+=k*(p[i]+t[i])},C=raw?null:cal(),q=C?C.k:1,D=C?C.d:[0,0,0];mass().forEach(([k,p])=>add(k*q,p.map((v,i)=>v+D[i])));if(w&&st.S.cw>0)add(st.S.cw,st.wp);return{m,c:s.map(v=>m?v/m:0)}}
function solve(){const a=cgOf([0,0,0]),L=[st.S.lim,40,30],t=a.c.map((v,k)=>Math.max(-L[k],Math.min(L[k],-Math.round(v)))),r=a.c.map((v,k)=>v+t[k]),d=Math.hypot(...r);if(d<2||!a.m)return{t,w:0,p:[0,0,0]};const w=Math.max(.05,Math.ceil(a.m*d/st.S.reach*20)/20);return{t,w,p:r.map(v=>-a.m*v/w)}}
const V=T.Vector3,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),rot=(a,d)=>new T.Matrix4().makeRotationAxis(a,d*R);
function torque(c,m,q){const B=rot(Z,q.lean),BP=B.clone().multiply(rot(Y,-q.pan)),BR=BP.clone().multiply(rot(X,q.roll)),A=BR.clone().multiply(rot(Z,q.tilt)),r=new V(...c).multiplyScalar(.001).applyMatrix4(A),t=new V(r.z*m*G,0,-r.x*m*G);return{pan:t.dot(Y.clone().applyMatrix4(B)),roll:t.dot(X.clone().applyMatrix4(BP)),tilt:t.dot(Z.clone().applyMatrix4(BR)),r}}
const words=(c,W,min=2)=>{const a=[];[0,1,2].forEach(i=>{if(Math.abs(c[i])>=min)a.push(f(Math.abs(c[i]),0)+' mm '+W[i][c[i]>0?0:1])});return a.join(', ')};
const OFF=[['towards the lens','towards the back'],['above the axis','below the axis'],['to the right','to the left']],MOV=[['forward','back'],['up','down'],['right','left']],AT=[['in front','behind'],['above','below'],['to the right','to the left']];
let last={};
function draw(quiet){const S=st.S,t=[S.x,S.y,S.z],a=cgOf(t,true),q=torque(a.c,a.m,S),h=st.head,miss=st.items.filter(o=>o.m==null);sliders();
  const M=[['Payload',f(a.m,2)+' kg'],['With the head',h.m==null?'–':f(a.m+h.m,2)+' kg'],['Capacity used',h.max?f(a.m/h.max*100,0)+'%':'–'],['Tilt torque',f(q.tilt,2)+' Nm'],['Roll torque',f(q.roll,2)+' Nm'],['Pan torque',f(q.pan,2)+' Nm']];
  if(!$('gbM').children.length)$('gbM').append(...M.map(([k])=>el('div',{},el('small',{textContent:k}),el('b'))));M.forEach((m,i)=>$('gbM').children[i].lastChild.textContent=m[1]);last={M,a};
  if(!quiet){const D=words(a.c,OFF);let c='ok',b='Balanced',x='The centre of gravity sits on the head axis.'+(S.cw?' Counterweight '+f(S.cw,2)+' kg, '+(words(st.wp.map((v,i)=>v+t[i]),AT)||'on the axis')+'.':'');
    if(D){const s=solve();c='w';b='Out of balance: '+D;x='';if(Math.abs(q.tilt)>.1)x+=q.tilt<0?'The front pulls down. ':'The back pulls down. ';if(Math.abs(q.roll)>.1)x+=q.roll>0?'The right side pulls down. ':'The left side pulls down. ';
      const mv=words(s.t,MOV,1);x+=(mv?'Slide the plate '+mv+' from the start position':'Put the plate in the start position')+(s.w?', then add '+f(s.w,2)+' kg '+(words(s.p,AT)||'on the axis')+(words(s.p,AT)?', measured from the head axis':'')+'.':'. No counterweight needed.');if(h.max&&cgOf(t).m+s.w>h.max)x+=' That goes over what the head can carry.'}
    if(miss.length){c='x';b='Weight missing: '+miss.map(o=>o.n).join(', ');x='The result is not right until every weight is filled in.'}
    else if(h.max&&a.m>h.max){c='x';b='Too heavy: '+f(a.m,2)+' kg on a head for '+f(h.max,1)+' kg';x=(D?'Also out of balance: '+D+'. ':'')+x}
    const k=HEADS.find(z=>z[0]==h.n),cc=cam();if(k&&k[3]&&(cc.W>k[3][0]||cc.H>k[3][1]))x+=' Check the fit: this camera body is larger than the '+k[3][0]+' × '+k[3][1]+' mm space of the head.';
    const v=$('gbV');v.className=c;v.replaceChildren(el('b',{textContent:b}),x+(note?' '+note:''));cv.setAttribute('aria-label','3D view of the head and camera. '+b);last.v=b+'. '+x+(note?' '+note:'');save();check()}
  scene(t,a,q)}
/* ---- 3D ---- */
const cv=root.querySelector('canvas'),sc=new T.Scene(),eye=new T.PerspectiveCamera(30,1,.1,200),view={a:.38,e:.3};let ren=null;
try{ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true})}catch(x){$('gbC').append(el('p',{textContent:'This device cannot show 3D. The numbers still work.',style:'padding:16px'}))}
sc.add(new T.HemisphereLight(0xffffff,0x8a8f98,2.2));const d1=new T.DirectionalLight(0xffffff,2.4);d1.position.set(5,9,7);const d2=new T.DirectionalLight(0xffffff,.9);d2.position.set(-6,3,-5);sc.add(d1,d2);
const m_=(c,r=.55,k=.25)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:k}),mt={frame:m_(0x8a9097),dark:m_(0x4c5158),body:m_(0x5d7f9e),lens:m_(0x3a424c),ring:m_(0x6d757f),glass:m_(0x7fb4e6,.1,.1),acc:m_(0x2a9d78),wt:m_(0xf0a020),grey:m_(0x858c94)};
const u=v=>v/100;
function box(g,l,h,w,x,y,z,m,r=4){const b=new T.Mesh(new RoundedBoxGeometry(u(l),u(h),u(w),3,u(Math.min(r,l/2.1,h/2.1,w/2.1))),m);b.position.set(u(x),u(y),u(z));g.add(b);return b}
function cyl(g,r,l,x,y,z,ax,m){const b=new T.Mesh(new T.CylinderGeometry(u(r),u(r),u(l),40),m);if(ax=='x')b.rotation.z=-Math.PI/2;if(ax=='z')b.rotation.x=Math.PI/2;b.position.set(u(x),u(y),u(z));g.add(b);return b}
const base=new T.Group(),pan=new T.Group(),roll=new T.Group(),tilt=new T.Group(),load=new T.Group(),f1=new T.Group(),f2=new T.Group(),f3=new T.Group();sc.add(base);base.add(pan,f1);pan.add(roll,f2);roll.add(tilt,f3);tilt.add(load);
const ball=(c,r)=>{const b=new T.Mesh(new T.SphereGeometry(r,24,16),new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));b.renderOrder=9;tilt.add(b);return b},ax=ball(0x2f8fe8,.1),cg=ball(0xe5484d,.14);
const arr=new T.ArrowHelper(new V(0,-1,0),new V(),1.2,0xe5484d,.3,.18);arr.line.material.depthTest=arr.cone.material.depthTest=false;arr.renderOrder=9;sc.add(arr);
const grid=new T.GridHelper(16,16,0x888888,0x888888);grid.material.transparent=true;grid.material.opacity=.28;sc.add(grid);
const wipe=g=>[...g.children].forEach(o=>{g.remove(o);o.geometry?.dispose()});
let size=3;
function scene(t,a,q){if(!ren)return;[load,f1,f2,f3].forEach(wipe);const P=place(),c=cam(),l=len();
  const rear=Math.max(230,c.L/2+Math.max(0,...st.items.map((o,i)=>o.p=='back'?-P[i][0]-c.L/2+40:0))+st.S.lim+20,st.S.cw?-(st.wp[0]+t[0])+35:0),side=Math.max(c.W,l.W)/2+55+Math.abs(t[2]),top=Math.max(c.H/2+110,190);
  cyl(f1,58,26,0,top+62,0,'y',mt.dark);cyl(f1,40,46,0,top+28,0,'y',mt.frame);
  box(f2,rear+40,26,46,-rear/2+8,top,0,mt.frame,8);box(f2,28,top+10,46,-rear-12,top/2+5,0,mt.frame,8);cyl(f2,44,46,-rear,0,0,'x',mt.dark);
  box(f3,24,34,side*2+22,-rear+34,0,0,mt.frame,8);for(const s of[-1,1]){box(f3,rear,30,18,-rear/2+22,0,s*side,mt.frame,8);cyl(f3,38,28,0,0,s*(side-3),'z',mt.dark)}
  st.items.forEach((o,i)=>{const[x,y,z]=P[i];if(models.has(o)){real(o,x,y,z);return}
    if(o.t=='cam'){box(load,o.L-8,o.H,o.W,x-4,y,z,mt.body,8);box(load,o.L*.62,o.H*.62,3,x-6,y-4,z+o.W/2,mt.dark,2);box(load,o.L*.7,6,o.W*.5,x-6,y+o.H/2+2,z,mt.dark,2);cyl(load,Math.min(o.H,o.W)*.36,10,o.L/2-3,0,0,'x',mt.ring)}
    else if(o.t=='lens'){const r=o.W/2,x0=c.L/2;cyl(load,r*.62,o.L*.2,x0+o.L*.1,0,0,'x',mt.lens);cyl(load,r*.88,o.L*.65,x0+o.L*.5,0,0,'x',mt.lens);cyl(load,r*.92,o.L*.1,x0+o.L*.34,0,0,'x',mt.ring);cyl(load,r*.94,o.L*.14,x0+o.L*.6,0,0,'x',mt.ring);cyl(load,r,o.L*.16,x0+o.L*.92,0,0,'x',mt.lens);cyl(load,r*.8,2,x0+o.L+1,0,0,'x',mt.glass)}
    else if(/focusbug/i.test(o.n)){box(load,40,40,93,x,y,z,mt.acc);cyl(load,16,12,x+25,y,z-26,'x',mt.dark);cyl(load,16,12,x+25,y,z+26,'x',mt.dark)}
    else if(o.p=='bottom')box(load,c.L+70,14,80,x,y,z,mt.acc);else if(o.p=='front')box(load,30,130,160,x,y,z,mt.acc);else if(o.p=='left'||o.p=='right'){cyl(load,16,60,x,y,z,'x',mt.acc);cyl(load,21,9,x+32,y,z,'x',mt.dark)}else if(o.p=='back')box(load,45,100,80,x,y,z,mt.acc);else box(load,70,45,60,x,y,z,mt.acc)});
  if(st.S.cw>0){const r=Math.min(60,20+st.S.cw*11);cyl(load,r,30,...st.wp,'x',mt.wt)}
  load.position.set(...t.map(u));cg.position.set(...a.c.map(u));base.rotation.z=st.S.lean*R;pan.rotation.y=-st.S.pan*R;roll.rotation.x=st.S.roll*R;tilt.rotation.z=st.S.tilt*R;arr.position.copy(q.r).multiplyScalar(10);
  size=u(Math.max(rear+50,c.L/2+l.L+Math.max(0,t[0]),top+90));grid.position.y=-size*.95-.2;render()}
function real(o,x,y,z){const M=models.get(o),a=new T.Group(),h=new T.Group();a.add(M.m);a.rotation.set(Math.floor(M.k/4)*Math.PI/2,(M.k%4)*Math.PI/2,0);h.add(a);h.updateMatrixWorld(true);const b=new T.Box3().setFromObject(h),s=b.getSize(new V()),c=b.getCenter(new V());a.position.sub(c);h.scale.setScalar(u(Math.max(o.L,o.H,o.W))/Math.max(s.x,s.y,s.z));h.position.set(u(x),u(y),u(z));load.add(h)}
function render(){if(!ren)return;const w=cv.parentNode.clientWidth,h=cv.parentNode.clientHeight;if(!w||!h)return;const pr=Math.min(2,devicePixelRatio||1);if(cv.width!=Math.floor(w*pr)||cv.height!=Math.floor(h*pr)){ren.setPixelRatio(pr);ren.setSize(w,h,false)}eye.aspect=w/h;const d=size*1.18/Math.tan(15*R)*Math.max(1,1.15/(w/h));eye.position.set(Math.sin(view.a)*Math.cos(view.e)*d,Math.sin(view.e)*d,Math.cos(view.a)*Math.cos(view.e)*d);eye.lookAt(0,0,0);eye.updateProjectionMatrix();ren.render(sc,eye)}
let dr=null;cv.onpointerdown=v=>{dr=[v.clientX,v.clientY];cv.setPointerCapture(v.pointerId)};cv.onpointermove=v=>{if(!dr)return;view.a-=(v.clientX-dr[0])*.008;view.e=Math.max(-.4,Math.min(1.45,view.e+(v.clientY-dr[1])*.006));dr=[v.clientX,v.clientY];render()};cv.onpointerup=cv.onpointercancel=()=>dr=null;
$('gbW').onclick=v=>{const a=v.target.dataset.a;if(a){[view.a,view.e]=a.split(',').map(Number);render()}};
new ResizeObserver(render).observe($('gbC'));
function stop(){if(anim){cancelAnimationFrame(anim);anim=0}}
$('gbBal').onclick=()=>{stop();note='';const s=solve();[st.S.x,st.S.y,st.S.z]=s.t;st.S.cw=s.w;st.wp=s.p.map((v,k)=>v-s.t[k]);$('gb_cw').max=Math.max(8,Math.ceil(s.w));draw()};
$('gbRes').onclick=()=>{if(!confirm('Go back to the example setup? Saved setups stay.'))return;stop();note='';models.clear();st=D0();open=-2;err('');rows();draw()};
$('gbTest').onclick=()=>{stop();note='';const t0=performance.now(),S=st.S;(function go(n){const k=Math.min(1,Math.max(0,(n-t0)/7000)),s=Math.sin(k*Math.PI*2);S.pan=60*s;S.tilt=s>0?-45*s:-35*s;S.roll=20*Math.sin(k*Math.PI*4);if(k<1){draw(true);anim=requestAnimationFrame(go);return}
  anim=0;S.pan=S.tilt=S.roll=0;const a=cgOf([S.x,S.y,S.z],true);let b=0,at=0,c=0;for(let g=-60;g<=45;g++)for(let r=-40;r<=40;r+=5){const q=torque(a.c,a.m,{pan:0,roll:r,lean:S.lean,tilt:g});if(Math.abs(q.tilt)>b+1e-9){b=Math.abs(q.tilt);at=g}c=Math.max(c,Math.abs(q.roll))}
  note='Movement test: highest tilt torque '+f(b,2)+' Nm'+(b>.05?' at '+at+'° tilt':'')+', highest roll torque '+f(c,2)+' Nm.';draw()})(t0)};
$('gbPdf').onclick=()=>{stop();render();pr.replaceChildren(el('h1',{textContent:'Gimbal test: '+st.head.n}),el('div',{textContent:new Date().toLocaleDateString('en-GB')}),el('img',{src:ren?cv.toDataURL('image/png'):'',alt:''}),el('p',{textContent:last.v}));
  const tb=(H,rs)=>{const t=el('table');[H,...rs].forEach((r,i)=>t.append(el('tr',{},...r.map(c=>el(i?'td':'th',{textContent:c})))));return t},P=mass();
  pr.append(tb(['Equipment','Weight','Forward','Up','Right'],st.items.map((o,i)=>[o.n,o.m==null?'missing':f(o.m,2)+' kg',...P[i][1].map(v=>f(v,0)+' mm')]).concat(st.S.cw?[['Counterweight',f(st.S.cw,2)+' kg',...st.wp.map(v=>f(v,0)+' mm')]]:[])),tb(['Plate','Forward','Up','Right'],[['Position',f(st.S.x,0)+' mm',f(st.S.y,0)+' mm',f(st.S.z,0)+' mm']]),tb(last.M.map(m=>m[0]),[last.M.map(m=>m[1])]),el('p',{className:'n',textContent:'Distances are from the middle of the camera body. Starting point only: finish the balance on the head itself, with the motors off.'}));
  const im=pr.querySelector('img');const go=()=>window.print();im.src&&!im.complete?im.onload=go:go()};
rows();sets('');draw();
return{show(){render()},hide(){stop()},get state(){return st},set state(v){st=v;fix();rows();draw()},solve,cgOf,known,draw,torque,mass,get names(){return app}}}
