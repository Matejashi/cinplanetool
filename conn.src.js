/* Connections: power, video, mount and the check before power-up. All facts come from gimbal-data.json. */
import {tune} from './tune.src.js';
const el=(t,p={},...c)=>{const n=Object.assign(document.createElement(t),p);n.append(...c);return n};
const r1=n=>String(Math.round(n*10)/10),vt=v=>v[0]==v[1]?r1(v[0])+' V':r1(v[0])+' to '+r1(v[1])+' V';
const host=u=>{try{return new URL(u).hostname.replace(/^www\./i,'').toLowerCase()}catch(e){return''}};
export const CSSC=`
#gbTb{margin-bottom:12px;flex:none}#gbTb button{min-height:42px;border:0;background:transparent;font-weight:700}#gbTb .on{background:var(--ink);color:var(--panel)}
#gbCn h3{font:700 15.5px/1.3 var(--bf);margin:16px 0 6px}#gbCn h3:first-child{margin-top:0}#gbCn p{margin:0 0 6px;font-size:14px}#gbCn a{color:inherit}
.cn{border:1px solid var(--line);border-left:6px solid var(--soft-ink);border-radius:var(--cr);padding:9px 11px;margin:0 0 8px;font-size:14px;display:grid;gap:4px;background:var(--field)}.cn.ok{border-left-color:var(--ok)}.cn.no{border-left-color:var(--bad)}.cn.w{border-left-color:var(--warn,var(--brand))}.cn em{font:700 12px/1.2 var(--bf);justify-self:start}.cn.no em{color:var(--bad)}.cn.ok em{color:var(--ok)}.cn b{font-size:14.5px}.cn small{font-size:12.5px;color:var(--soft-ink)}
.ck{display:grid;grid-template-columns:24px minmax(0,1fr);gap:8px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px;cursor:pointer}.ck input{width:20px;height:20px;margin:0;accent-color:var(--brand)}`;
/* which outputs of the head sit fully inside what a device accepts */
export const fits=(outs,win)=>outs.filter(o=>win.some(w=>o.v[0]>=w[0]&&o.v[1]<=w[1]));
export function advice(D,st,ga){const head=D.heads.find(h=>h[0]==st.head.n),io=(D.io||{})[st.head.n],cam=st.items.find(o=>o.t=='cam'),lens=st.items.find(o=>o.t=='lens'),pw=(D.pw||{})[cam.n],out=[],R=(D.rules||[]).filter(r=>r.h==st.head.n&&r.c.includes(cam.n));
  const add=(sec,k,t,x,src)=>out.push({sec,k,t,x,src});
  if(!io){add('Camera power','','No connector data for this head','Check the voltage of its outputs in the manual before you plug anything in.');return{out,io:null,load:null}}
  const own=st.items.some(o=>!o.t&&/battery|akumulator/i.test(o.n));let via=null;const cap=o=>o&&o.a?o.a*o.v[0]:0;
  if(!pw)add('Camera power','w','Input of this camera is not in the list','Check the voltage range on the camera and compare it with the outputs below.');
  else{const f=fits(io.outs.filter(o=>!o.far&&!o.acc),pw.v).sort((a,b)=>cap(b)-cap(a));
    if(R.length){R.forEach(r=>add('Camera power',r.k,r.t,r.x,r.src));const c=R.find(r=>r.cage);if(c)via=io.outs.find(o=>o.n==c.cage)||io.outs[0]}
    else if(f.length){via=f[0];add('Camera power','ok',cam.n+' accepts '+pw.v.map(vt).join(' or '),'Use '+f.map(o=>o.n+' ('+vt(o.v)+')').join(' or ')+' and a cable to the camera input'+(pw.c?', '+pw.c:'')+'.',pw.src)}
    else add('Camera power','no','This head has no output for '+cam.n,'The camera needs '+pw.v.map(vt).join(' or ')+'. The head gives '+io.outs.map(o=>vt(o.v)).join(', ')+'. Use a battery on the camera or a converter made for it.',pw.src)}
  if(own)add('Camera power','','A battery is already on the rig','You do not need power from the head as well, unless you want to swap batteries without switching off.');
  /* load on the shared outputs: only devices with a published figure are counted */
  const src=via||io.outs[0],C=cap(src);let W=0;const miss=[];if(via&&pw.W)W+=pw.W[1];
  st.items.filter(o=>!o.t).forEach(o=>{const g=ga(o);if(g?.w)W+=g.w;else if(g?.k=='tx'||g?.k=='hub'||/cforce|motor|focusbug|monitor|video/i.test(o.n))miss.push(o.n)});
  const mt=miss.length?' Not counted, no published figure: '+[...new Set(miss)].join(', ')+'.':'';
  if(via&&!pw.W)add('Power budget','w','The draw of '+cam.n+' is not in the list',(C?'This output gives '+Math.floor(C)+' W at most. ':'The limit of this output is not published. ')+'Compare it with the camera manual.'+mt);
  else if(!C&&via)add('Power budget','w',r1(W)+' W counted','The current limit of '+src.n+' is not published, so ask before you load it.'+mt);
  else if(W&&C){const p=W/C*100;add('Power budget',p>100?'no':p>80?'w':'ok',r1(W)+' W of '+Math.floor(C)+' W on '+src.n,(p>100?'That is more than it can give. Move something to another source.':p>80?'That is close to the limit. Leave room for start-up peaks.':'There is room left.')+(via?'':' The camera is not on this output.')+mt,io.src)}
  st.items.filter(o=>!o.t).forEach(o=>{const g=ga(o);if(!g?.v)return;if(g.k=='hub'&&st.head.n.includes('MoVI')){add('Accessories','ok',o.n,'Use its own MoVI port.',g.src);return}const f=fits(io.outs.filter(q=>!q.far),[g.v]),bad=io.outs.filter(q=>q.v[1]>g.v[1]);add('Accessories',f.length?'ok':'no',o.n+' takes '+vt(g.v),(f.length?'Use '+f.map(q=>q.n).join(' or ')+'.':'No output of this head fits. Use a regulated adapter.')+(bad.length?' Never use '+bad.map(q=>q.n).join(' or ')+'.':''),g.src)});
  if(st.items.some(o=>/focusbug/i.test(o.n))&&/ALEXA 35/.test(cam.n)&&!/Xtreme/.test(cam.n))add('Accessories','ok','Focusbug and ALEXA 35','Its data can go into the SERIAL connector of the camera. The cable comes only from Focusbug.','https://www.arri.com:443/resource/blob/347588/e0f1580f7535ea82e30746406f12bd54/4-1-3-ria-1-cable-guide-data.pdf');
  const tx=st.items.find(o=>ga(o)?.k=='tx');add('Video',io.sdi?'ok':tx?'ok':'w',io.vt,io.vx+(tx?' '+tx.n+' is on the rig, so the picture also leaves by radio.':io.sdi?'':' Add a wireless transmitter.'),io.src);
  io.mount.forEach(m=>add('Mount on crane, car or dolly','',m[0],m[1],m[2]));
  if(head&&head[2]){const a=st.items.reduce((s,o)=>s+(o.m||0),0)+(st.S.cw||0);if(a>head[2]*.9&&a<=head[2])add('Power budget','w','Payload is above 90% of the limit','Expect hotter motors and shorter battery time. Go easy on speed and wind.')}
  return{out,io,load:W}}
export function connect(ctx){const{root,state,data,ga,save}=ctx,card=root.querySelector('#gbCt'),tb=root.querySelector('#gbTb'),mv=root.querySelector('#gbMvs'),box=root.querySelector('#gbCn');let tab='move';
  const show=t=>{tab=t;for(const b of tb.children){const o=b.dataset.t==t;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)}mv.hidden=t!='move';box.hidden=t=='move';if(t!='move')draw();card.scrollTop=0};
  tb.onclick=e=>{const t=e.target.dataset.t;if(t)show(t)};
  function draw(){if(tab=='move')return;box.textContent='';const st=state(),A=advice(data,st,ga);
    if(tab=='tune'){tune(box,data,st,ctx.bal(),save,draw);return}
    if(tab=='plug'){let sec='';A.out.forEach(a=>{if(a.sec!=sec){sec=a.sec;box.append(el('h3',{textContent:sec}))}const d=el('div',{className:'cn '+a.k});if(a.k)d.append(el('em',{textContent:{ok:'OK',no:'Not allowed',w:'Careful'}[a.k]}));d.append(el('b',{textContent:a.t}),el('span',{textContent:a.x}));if(a.src)d.append(el('small',{},'Source: ',el('a',{href:a.src,target:'_blank',rel:'noopener',textContent:host(a.src)})));box.append(d)});
      if(A.io){box.append(el('h3',{textContent:'Outputs on this head'}));A.io.outs.forEach(o=>box.append(el('div',{className:'cn'},el('b',{textContent:o.n}),el('span',{textContent:vt(o.v)+(o.a?', up to '+o.a+' A'+(o.sh?' together':''):'')+(o.c?', '+o.c:'')+(o.t?'. '+o.t:'')}))))}
      box.append(el('p',{className:'muted',textContent:'Published figures. Check the plug, the polarity and the revision of your own unit before the first power-up.',style:'margin-top:10px'}))}
    else{const L=[...(A.io?.steps||['Lock all axes and keep head and camera switched off.','Fit everything that will be on the rig, cables included. Take the lens cap off.','Balance tilt, then roll, then pan.']),'Camera and accessories are wired as the Connect tab says, and the voltage at the camera plug is measured.',...A.out.filter(a=>a.k=='no'&&a.sec!='Camera power').map(a=>'Solved: '+a.t+'.'),'Every screw, clamp and rod is tight. Safety line is on, if the rig is above people or on a vehicle.','Move the head by hand through its whole range. No cable pulls and nothing touches the frame.',...(A.io?.on||['Unlock all axes before you switch on.']),'Fingers and loose clothes are clear. Switch on and watch the first movement.'],C=st.chk||(st.chk={});
      box.append(el('h3',{textContent:'Before power-up'}));L.forEach(t=>{const i=el('input',{type:'checkbox',checked:!!C[t]});i.onchange=()=>{C[t]=i.checked?1:0;save();cnt()};box.append(el('label',{className:'ck'},i,el('span',{textContent:t})))});const p=el('p',{style:'margin-top:10px;font-weight:700'}),b=el('button',{type:'button',className:'b',textContent:'Clear all marks'}),cnt=()=>{const n=L.filter(t=>C[t]).length;p.textContent=n+' of '+L.length+' done'};b.onclick=()=>{st.chk={};save();draw()};box.append(p,b);cnt()}}
  return{draw,show}}
