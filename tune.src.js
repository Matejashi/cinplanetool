/* Tune: starting values for the motors. Figures are in gimbal-data.json (tune), copied from the makers' manuals. */
const el=(t,p={},...c)=>{const n=Object.assign(document.createElement(t),p);n.append(...c);return n},f=(n,d=2)=>String(+n.toFixed(d));
const host=u=>{try{return new URL(u).hostname.replace(/^www\./i,'').toLowerCase()}catch(e){return''}};
export const MOUNTS=[['hand','Handheld'],['car','Car mount'],['air','Air (drone)'],['crane','Crane or dolly'],['static','Tripod or static']];
const MN=k=>(MOUNTS.find(m=>m[0]==k)||MOUNTS[0]);
export const CSST=`
#gbTb button{padding-left:4px;padding-right:4px}#gbCn .tn{width:100%;border-collapse:collapse;font-size:14.5px;margin:0 0 8px}.tn td,.tn th{padding:8px 4px;border-bottom:1px solid var(--line);text-align:right;font-weight:600}.tn th{font-weight:400;color:var(--soft-ink);font-size:13px}.tn td:first-child,.tn th:first-child{text-align:left;font-weight:400}
#gbCn .fl{display:grid;gap:4px;font-size:13.5px;color:var(--soft-ink);margin:0 0 8px}#gbCn .fl select{width:100%;min-height:42px}#gbCn .sy{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 8px}.sy button{min-height:44px;padding:4px;font-size:13.5px}.sy .on{background:var(--ink);color:var(--panel)}`;
export const SY=['Fast buzz','Slow rocking','Too loose'];
/* b = {m payload in kg, off distance of the centre of gravity in mm, miss weights missing} */
export function tuning(D,st,b){const t=(D.tune||{})[st.head.n],mt=MN(st.mt),m=b.m,cols=[],rows=[],why=[],warn=[],src=[];let sy,lead='',title='Start with these values';
  const over=st.head.max&&m>st.head.max;
  if(b.miss)warn.push(['w','Weight missing','Fill in every weight first. The values depend on the payload.']);
  if(over)warn.push(['no','Too heavy for this head','Do not tune it. Take weight off first.']);
  else if(b.off>=5)warn.push(['w','Fix the balance first','The rig is '+Math.round(b.off)+' mm off. More motor power does not replace balance.']);
  if(!t){title='No published values for this head';why.push(['','How to find them','Run the automatic tuning of the head. Then raise stiffness one axis at a time until it starts to vibrate, and go back to the last calm value.']);
    sy=['Tighten all clamps. Then lower stiffness on that axis.','Lower stiffness on that axis.','Check the balance, then raise stiffness a little.']}
  else if(t.rows){const T=t.rows,i=T.findIndex(r=>m<=r[0]),r=T[i];sy=t.sy;
    if(r&&m>0){cols.push('Pan','Tilt','Roll');['Stiffness','Strength','Filter','Control'].forEach((n,k)=>rows.push([n,...r[k+1]]));const lo=i?T[i-1][0]:0,nx=T[i+1];
      why.push(['ok','Row '+f(lo,1)+' to '+f(r[0],1)+' kg of the '+t.by+' table','Your payload is '+f(m)+' kg. '+t.adj+(nx&&r[0]-m<.5?' You are '+f(r[0]-m)+' kg below the next row, which starts with stiffness '+nx[1].join(', ')+'.':''),t.src,t.pg]);
      why.push(['',t.keep[0],t.keep[1],t.src,t.pg])}
    const g=t.grade[mt[0]];lead=g?'Auto Tune: choose '+g+'% for '+mt[1].toLowerCase()+'.':'Auto Tune: DJI gives no grade for '+mt[1].toLowerCase()+'.';if(rows.length)lead+=' Or set these by hand, by weight:';if(g)why.push(['ok','Auto Tune grade for '+mt[1].toLowerCase()+': '+g+'%',t.gx,t.src,t.gp]);else why.push(['','Auto Tune grade for '+mt[1].toLowerCase()+': not published',t.gn,t.src,t.gp])}
  else if(t.auto){sy=t.sy;rows.push(['Autotune',t.auto+'%'],['Stiffness and filters','set by Autotune'],['Hold strength','leave as it is']);t.why.forEach(w=>why.push(w));why.push(['','No values by type of mount','The manual does not give any for '+mt[1].toLowerCase()+'. Start with '+t.auto+'% and test it on the real mount.'])}
  else{sy=t.sy;const p=t.pre.find(x=>m<=x[1]),low=m<t.pre[0][2];if(p&&m>0)rows.push(['Quick Setup, camera weight',p[0]]);const md=mt[0]=='crane'||mt[0]=='static'?'Angle':mt[0]=='car'?'Speed':'';if(md)rows.push(['Motor mode, pan and tilt',md]);rows.push(['PID, by hand','D at least 5 above P']);
    if(p&&m>0)why.push([low?'w':'ok',p[0]+' covers '+p[2]+' to '+p[1]+' kg','Your payload is '+f(m)+' kg'+(low?', below the lightest preset, so expect to lower Power':'')+'. ARRI does not publish the motor values behind the preset.',t.src,t.pg]);
    why.push(['',md?md+' mode':'Motor mode: your choice',(md=='Angle'?'ARRI gives it for cranes, dollies, static setups and very long lenses.':md=='Speed'?'ARRI gives it for fast shots. A car mount is usually that, but the manual does not name it.':'The manual says nothing about '+mt[1].toLowerCase()+'. Speed is for fast shots, Angle for calm ones and very long lenses.')+' It also depends on the control: joystick uses Speed, wheels and encoder head use Angle.',t.src,t.mp]);
    t.why.forEach(w=>why.push(w))}
  if(over){rows.length=0;cols.length=0;lead='';why.length=0;title='No values above the payload limit'}
  return{title,lead,cols,rows,why,warn,sy,mount:mt[1],t}}
export function tune(box,D,st,b,save,redraw){const T=tuning(D,st,b),card=(k,t,x,u,pg)=>{const d=el('div',{className:'cn '+k});if(k)d.append(el('em',{textContent:{ok:'OK',no:'Not allowed',w:'Careful'}[k]}));d.append(el('b',{textContent:t}),el('span',{textContent:x}));if(u)d.append(el('small',{},'Source: ',el('a',{href:u+(pg&&/\.pdf$/.test(u)?'#page='+pg:''),target:'_blank',rel:'noopener',textContent:host(u)}),pg?', page '+pg:''));return d};
  const s=el('select',{id:'gbMt'},...MOUNTS.map(m=>new Option(m[1],m[0])));s.value=MN(st.mt)[0];s.onchange=()=>{st.mt=s.value;save();redraw();box.querySelector('#gbMt').focus()};
  box.append(el('label',{className:'fl'},'How is it mounted?',s),...T.warn.map(w=>card(...w)),el('h3',{textContent:T.title}));
  if(T.lead)box.append(el('p',{style:'font-weight:600',textContent:T.lead}));
  if(T.rows.length){const t=el('table',{className:'tn'});if(T.cols.length)t.append(el('tr',{},el('th'),...T.cols.map(c=>el('th',{scope:'col',textContent:c}))));T.rows.forEach(r=>t.append(el('tr',{},...r.map(c=>el('td',{textContent:c})))));box.append(t)}
  if(T.why.length)box.append(el('h3',{textContent:T.t?'Why these values':'What to do'}),...T.why.map(w=>card(...w)));
  if(T.t&&T.t.chk&&T.rows.length)box.append(card('ok','Double check',T.t.chk+' Compared on '+T.t.at+'.',T.t.src2));
  const out=el('p',{textContent:'Choose one to see what to change.'});out.setAttribute('aria-live','polite');const g=el('div',{className:'sy'},...SY.map((n,i)=>{const b=el('button',{type:'button',className:'b',textContent:n});b.setAttribute('aria-pressed',false);b.onclick=()=>{[...g.children].forEach(x=>{x.classList.toggle('on',x==b);x.setAttribute('aria-pressed',x==b)});out.textContent=T.sy[i]};return b}));
  box.append(el('h3',{textContent:'What do you see?'}),g,out,el('p',{className:'muted',textContent:'Starting values only. Test them with nobody close to the head, slow moves first.',style:'margin-top:10px'}))}
