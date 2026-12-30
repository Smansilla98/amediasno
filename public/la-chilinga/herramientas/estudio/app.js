/* ===== Estudio: proyecto, bloques, dibujo y edición. Exportar vive en salida.js. ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sinTilde=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const slug=(s,d='diseno')=>sinTilde(s||'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||d;
const coma=n=>(Math.round(n*10)/10).toString().replace('.',',');
const nid=p=>p+Date.now().toString(36)+Math.floor(Math.random()*46656).toString(36);
/* Ancho de cada vista; SOB es lo que una manga muy caída puede salirse por lado. */
const SOB=80,VW=680,GAP=20,MED=VW/2,OXG=(VW-600)/2;

/* ---------- Color ---------- */
function hex2rgb(h){const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]}
function shade(h,k){return'#'+hex2rgb(h).map(v=>Math.round(k<0?v*(1+k):v+(255-v)*k).toString(16).padStart(2,'0')).join('')}
const lum=h=>{const[r,g,b]=hex2rgb(h);return(.299*r+.587*g+.114*b)/255};

/* ---------- Opciones de los gráficos ---------- */
const FUSION=[['normal','Normal','normal'],['multiply','Multiplicar','multiply'],['screen','Aclarar (screen)','screen'],['overlay','Superponer','overlay'],['darken','Oscurecer','darken']];
const TECNICAS=[['dtf','DTF','DTF transfer print, thin film with crisp edges'],['seri','Serigrafía','screen print, flat matte ink sunk into the fabric'],['bord','Bordado','embroidery with visible raised satin-stitch threads'],['trans','Transfer','heat-transfer vinyl, smooth matte film'],['subli','Sublimación','dye-sublimation print, ink fused into the fibre with no relief']];
const TINTAS=[['#F0E8D8','Hueso'],['#15110E','Negro mate'],['#FFFFFF','Blanco'],['bloque','Color del bloque']];
const LUGARES={pechoIzq:['Pecho izquierdo','left chest'],pechoDer:['Pecho derecho','right chest'],centro:['Centro frente','front center'],nuca:['Nuca','back neck'],espAlta:['Espalda alta','upper back'],espTotal:['Espalda completa','full back'],mangaIzq:['Manga izquierda','left sleeve'],mangaDer:['Manga derecha','right sleeve'],ruedo:['Etiqueta de ruedo','hem label'],piernaIzq:['Pierna izquierda','left leg'],piernaDer:['Pierna derecha','right leg'],bolsilloAtras:['Bolsillo trasero','back pocket'],medio:['Centro','center'],medioAtras:['Centro, atrás','center, back']};

/* ---------- Estado ---------- */
const estadoDe=id=>({item:id,p:clone(ITEMS[id].p),zones:{},mat:ITEMS[id].mat,tex:1,bri:1,arr:1,stitch:'',showStitch:true,tab:TABLA_DE[id]||'',ta:'M',layers:[]});
const bloqueNuevo=(n,c)=>({id:nid('b'),n,c,esc:'',num:'10',av:0,va:[{id:nid('v'),n:'Base',st:estadoDe('remera')}]});
const docNuevo=()=>({v:2,n:'Proyecto sin título',ab:0,bl:[bloqueNuevo('Bloque 1','#145236')]});
const CHICA=matchMedia('(max-width:760px)');
let DOC=docNuevo(),ASSETS={},BL,ST,GEOM,SEL=null,ZONA='cuerpo',TAB='prenda',GRUPO='',FLOOR={},MEDIDAS={};
const UI={vista:'foto',fondo:'studio',rotulos:true,cotas:{foto:false,plano:true},guias:false,margen:false,zoom:1};
let HIST=[],FUT=[],pend=0;
function activar(){DOC.ab=Math.min(Math.max(DOC.ab,0),DOC.bl.length-1);BL=DOC.bl[DOC.ab];BL.av=Math.min(Math.max(BL.av,0),BL.va.length-1);ST=BL.va[BL.av].st;for(const i of idsUsados(DOC.bl))if(ASSETS[i]&&ASSETS[i].sac)ASSETS[i].sac=ASSETS[i].env=0;if(!ST.layers.some(l=>l.id===SEL))SEL=null}
function push(){clearTimeout(pend);pend=0;const s=JSON.stringify(DOC);if(HIST[HIST.length-1]===s)return;HIST.push(s);if(HIST.length>80)HIST.shift();FUT=[];botones();guardar()}
function pushSoon(){clearTimeout(pend);pend=setTimeout(push,400)}
function undo(){if(pend)push();if(HIST.length<2)return;FUT.push(HIST.pop());DOC=JSON.parse(HIST[HIST.length-1]);activar();renderAll();guardar()}
function redo(){if(pend)push();if(!FUT.length)return;const s=FUT.pop();HIST.push(s);DOC=JSON.parse(s);activar();renderAll();guardar()}
function botones(){$('#undo').disabled=HIST.length<2;$('#redo').disabled=!FUT.length}
const cambio=()=>{push();renderAll()};
/* Dibuja con otro estado sin tocar el proyecto. */
function con(st,bl,fn){const a=[ST,BL,GEOM,FLOOR];ST=st;BL=bl||BL;FLOOR={};try{build();return fn()}finally{[ST,BL,GEOM,FLOOR]=a}}

function zone(z){return ST.zones[z]||(ST.zones[z]={c:HW.has(z)?HWC:NEUTRAL,pat:null})}
const getP=k=>k.split('.').reduce((o,q)=>o==null?o:o[q],ST.p);
function setP(k,v,p=ST.p){const ks=k.split('.');let o=p;for(const q of ks.slice(0,-1))o=o[q]=o[q]||{};o[ks[ks.length-1]]=v}
const tinta=v=>v==='bloque'?BL.c:v;
const capa=id=>ST.layers.find(l=>l.id===id);

/* ---------- Biblioteca: archivos de la sesión y logos incluidos ---------- */
const activo=id=>{if(!id)return null;if(id.startsWith('lib:')){const k=id.slice(4);return Object.hasOwn(LIB,k)?LIBM[k]||(LIBM[k]={id,n:LIB[k].n,ext:LIB[k].ext||'png',mime:LIB[k].mime||'image/png',data:LIB[k].src,url:LIB[k].src,w:400,h:400,lib:1}):null}return Object.hasOwn(ASSETS,id)?ASSETS[id]:null};
const LIBM={};
const DATAIMG=/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/]+=*$/;
const deData=d=>{const[c,b]=d.split(','),s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type:c.slice(5).split(';')[0]})};
const cargar=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('imagen'));i.src=src});
/* Mira si la imagen tiene transparencia: cambia cómo se la tiñe. */
function opaca(im){const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,24,24);const d=x.getImageData(0,0,24,24).data;for(let i=3;i<d.length;i+=4)if(d[i]<250)return false;return true}
async function crearActivo(n,data,id){if(!DATAIMG.test(data))throw new Error('formato');const blob=deData(data),url=URL.createObjectURL(blob),im=await cargar(url).catch(e=>{URL.revokeObjectURL(url);throw e});
  const mime=blob.type,ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/svg+xml':'svg'}[mime];
  const a={id:id||nid('a'),n:String(n||'imagen').replace(/\.[^.]+$/,'').slice(0,80),ext,mime,data,url,w:im.naturalWidth||300,h:im.naturalHeight||300,kb:Math.max(1,Math.round(blob.size/1024)),op:opaca(im)};ASSETS[a.id]=a;return a}
const leer=(f,como)=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r[como](f)});
async function subir(files){const ok=[];let mal=0;for(const f of files){try{ok.push(await crearActivo(f.name,await leer(f,'readAsDataURL')))}catch(e){mal++}}
  const n=ok.length;if(mal)toast(`${mal===1?'Un archivo no se pudo leer':mal+' archivos no se pudieron leer'}: usá PNG, SVG, JPG o WebP${n?`. ${n===1?'El otro quedó':'Los otros '+n+' quedaron'} en la biblioteca`:''}`);else if(n>1)toast(`${n} archivos en la biblioteca`);guardar();return ok}
function elegir(accept,varios,cb){const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=!!varios;i.onchange=()=>i.files.length&&cb([...i.files]);i.click()}
const nombresArchivo=()=>{const usados={},m={};for(const id of idsUsados()){const a=activo(id);if(!a)continue;const b=slug(a.n,'imagen');let n=b,k=2;while(usados[n])n=b+'-'+k++;usados[n]=1;m[id]=`${n}.${a.ext}`}return m};
function idsUsados(bls=[BL]){const s=new Set();for(const b of bls){if(b.esc)s.add(b.esc);for(const v of b.va){for(const l of v.st.layers)if(l.aid)s.add(l.aid);for(const z of Object.values(v.st.zones))if(z.pat&&z.pat.aid)s.add(z.pat.aid)}}return s}

/* ---------- Geometría ---------- */
const CONCAP=new Set(['classic','detach','over','cross']);
function curP(){const it=ITEMS[ST.item],p=clone(ST.p),q=it.g==='set'?p.top:p;if(q&&['top','jump','dress','set'].includes(it.g)){q.hood=CONCAP.has(q.cap);if(q.hood)q.neck='hood';else if(q.cap==='hidden'&&!['mock','funnel','turtle'].includes(q.neck))q.neck='funnel'}return p}
function build(){GEOM=generate(ITEMS[ST.item].g,curP());if(!GEOM.cot)GEOM.cot=[];conTalle(GEOM);encuadrar(GEOM);for(const L of ST.layers)if(L.u&&L.u!=='libre')acomodar(L);return GEOM}
/* Con una tabla elegida, las cotas son las del taller y la escala del dibujo sale del ancho de ese talle. */
function conTalle(g){const t=TABLAS[ST.tab],pe=g.cot.find(c=>c.l==='Pecho');if(!t||!t.cm||!pe||ITEMS[ST.item].g!=='top')return;const e=Math.abs(pe.b[0]-pe.a[0])/t.cm.Pecho[ST.ta],k=g.ppc/e;for(const c of g.cot){c.cm=t.cm[c.l]?t.cm[c.l][ST.ta]:Math.round(c.cm*k*2)/2;if(t.centro&&c.l==='Largo')c.a[1]=g.ny+30}g.ppc=e}
/* Otro talle u otra tabla: lo estampado conserva sus centímetros; los dibujos que cubren un panel entero siguen a la prenda. */
function ponerTalle(tab,ta){const a=GEOM.ppc;ST.tab=tab;ST.ta=TABLAS[tab]&&!TABLAS[tab].t.includes(ta)?'M':ta;build();const k=GEOM.ppc/a;if(k!==1)for(const l of ST.layers)if(l.type!=='tile'&&!l.zona)l.s=Math.round(Math.max(.05,Math.min(8,l.s*k))*1000)/1000}
function sinTabla(){if(!ST.tab||!TABLAS[ST.tab].cm)return;ponerTalle('',ST.ta);toast('Cambió el calce: las medidas pasan a ser calculadas. La tabla se vuelve a elegir en Prenda')}
/* Encuadre: recorta el aire alrededor de la prenda para que ocupe el lienzo. */
function encuadrar(g){let m=0,y=999;for(const s of['F','B']){for(const q of[...g[s].parts,...g[s].det.filter(d=>d.k==='rim')])for(const t of q.d.matchAll(/[MLC]([^A-Za-z]+)/g)){const n=t[1].trim().split(/[ ,]+/).map(Number);for(let i=0;i+1<n.length;i+=2){m=Math.max(m,Math.abs(n[i]-CX));y=Math.min(y,n[i+1])}}}g.rx=Math.max(-SOB,Math.round(MED-m-64));g.y0=Math.max(0,Math.round(y-44));g.oxb=VW+GAP-2*g.rx;g.w=2*(VW-2*g.rx)+GAP}
const ppcDe=L=>GEOM.abajo&&L.y>GEOM.abajo.y-20?GEOM.abajo.ppc:GEOM.ppc;
/* Ubicaciones: siguen a la prenda cuando cambian calce, manga o largo. w en cm. */
function lugar(u){const G=GEOM,a=G.abajo||(G.Yc?G:null),ny=G.ny,W=G.W,top=!!ny,hood=ST.p.cap&&CONCAP.has(ST.p.cap)||ST.p.top&&CONCAP.has(ST.p.top.cap),bajo=G.abajo||!G.Yc?G.H:null,med=s=>{const t=G[s].top||100,b=G.h-70;return Math.round(t+(b-t)*(G.side?.72:.48))};
  if(top)switch(u){
    case'pechoIzq':return{side:'F',x:MED+W*.46,y:ny+112,w:8};case'pechoDer':return{side:'F',x:MED-W*.46,y:ny+112,w:8};
    case'centro':return{side:'F',x:MED,y:Math.min(ny+(hood?165:150),bajo-50),w:24};
    case'nuca':return hood?null:{side:'B',x:MED,y:ny+38,w:5};
    case'espAlta':return{side:'B',x:MED,y:ny+(hood?150:92),w:24};case'espTotal':return{side:'B',x:MED,y:Math.min(ny+(hood?235:200),(bajo+ny)/2+40),w:30};
    case'mangaIzq':return G.manga&&{side:'F',x:MED+G.manga.x,y:G.manga.y,r:-G.manga.ang,w:6};case'mangaDer':return G.manga&&{side:'F',x:MED-G.manga.x,y:G.manga.y,r:G.manga.ang,w:6};
    case'ruedo':return['jump','dress'].includes(ITEMS[ST.item].g)?null:{side:'F',x:MED+G.hx*.62,y:bajo-(G.rh||0)-30,w:4}}
  if(a&&a.Ox)switch(u){case'piernaIzq':case'piernaDer':{const k=u==='piernaIzq'?1:-1;return{side:'F',x:MED+k*(a.Ox+a.Ix)/2,y:a.Yc+(a.hy-a.Yc)*(a.hy-a.Yc>300?.24:.45),w:8}}case'bolsilloAtras':return{side:'B',x:MED+a.Ox*.48,y:a.Yc-70,w:7}}
  if(!top){if(u==='medio')return{side:'F',x:MED,y:med('F'),w:14};if(u==='medioAtras')return{side:'B',x:MED,y:med('B'),w:14}}
  return null}
const lugares=()=>Object.keys(LUGARES).filter(u=>lugar(u));
function acomodar(L){const q=lugar(L.u);if(!q){L.u='libre';return}L.side=q.side;L.x=Math.round(q.x);L.y=Math.round(q.y);L.r=Math.round(q.r||0)}

/* ---------- Dibujo ---------- */
const zkey=z=>encodeURIComponent(z).replace(/%/g,'_');
const fuente=(id,ex)=>{const a=activo(id);return a?(ex?a.data:a.url):''};
function patDef(id,pt,base,ex){const c2=pt.c2||shade(base,lum(base)>.5?-.25:.3),s=pt.size||24,a=pt.angle||0,op=pt.op??1;let inner='',w=s*2,h=s*2,g=0;const f=`fill="${c2}" fill-opacity="${op}"`;
  if(pt.type==='stripeH'){w=10;inner=`<rect width="10" height="${s}" ${f}/>`}
  else if(pt.type==='stripeV'||pt.type==='diag'){h=10;g=pt.type==='diag'?45:0;inner=`<rect width="${s}" height="10" ${f}/>`}
  else if(pt.type==='gingham')inner=`<rect width="${s}" height="${2*s}" fill="${c2}" fill-opacity="${op*.5}"/><rect width="${2*s}" height="${s}" fill="${c2}" fill-opacity="${op*.5}"/>`;
  else if(pt.type==='dots')inner=`<circle cx="${s/2}" cy="${s/2}" r="${s*.28}" ${f}/><circle cx="${s*1.5}" cy="${s*1.5}" r="${s*.28}" ${f}/>`;
  else if(pt.type==='chevron'){h=s;inner=`<path d="M0 ${s*.7}L${s} ${s*.2}L${2*s} ${s*.7}" fill="none" stroke="${c2}" stroke-opacity="${op}" stroke-width="${s*.28}"/>`}
  else if(pt.type==='tile'&&activo(pt.aid)){w=h=s*3;inner=`<image href="${fuente(pt.aid,ex)}" x="${s*.25}" y="${s*.25}" width="${s*2.5}" height="${s*2.5}" opacity="${op}"/>`}
  return`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}" patternTransform="rotate(${g+a})">${inner}</pattern>`}
function filtroTinta(L){const c=tinta(L.tint),a=activo(L.aid);if(!c)return'';
  return`<filter id="ti-${L.id}" color-interpolation-filters="sRGB">${a&&a.op?'<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.299 -.587 -.114 0 1" result="m"/>':'<feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="m"/>'}<feFlood flood-color="${c}"/><feComposite in2="m" operator="in"/></filter>`}
/* Franja, texto, número o imagen en su propio sistema de coordenadas (centro 0,0). */
function layerSVG(L,ex){const base=`data-layer="${L.id}" transform="translate(${L.x} ${L.y}) rotate(${L.r||0}) scale(${L.s||1})"`,tec=UI.vista!=='plano'&&['bord','trans','dtf'].includes(L.tec)?` filter="url(#t-${L.tec})"`:'';let r='';
  if(L.type==='text'||L.type==='number'){const c=tinta(L.c),ff=`font-family="'${L.font}'" font-size="${L.fs}" fill="${c}"${L.sw?` stroke="${tinta(L.sc)}" stroke-width="${L.sw}" paint-order="stroke" stroke-linejoin="round"`:''}${L.ls?` letter-spacing="${L.ls}"`:''} text-anchor="middle"`;
    if(L.curve){const R=12000/Math.abs(L.curve),up=L.curve>0;r=`<defs><path id="arc${L.id}" d="M${-R} ${up?R:-R}A${R} ${R} 0 0 ${up?1:0} ${R} ${up?R:-R}"/></defs><text ${ff} dominant-baseline="${up?'auto':'hanging'}"><textPath href="#arc${L.id}" startOffset="50%">${esc(L.txt)}</textPath></text>`}
    else r=`<text ${ff} dominant-baseline="central">${esc(L.txt)}</text>`}
  else if(L.type==='image'){const a=activo(L.aid);if(!a)return'';const w=L.w,h=w*L.ih/L.iw;r=`${L.tint?`<defs>${filtroTinta(L)}</defs>`:''}<image href="${fuente(L.aid,ex)}" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}"${L.tint?` filter="url(#ti-${L.id})"`:''} preserveAspectRatio="none"/>`}
  else if(L.type==='band'){const tot=L.n*L.bw+(L.n-1)*L.gap;for(let i=0;i<L.n;i++){const q=-tot/2+i*(L.bw+L.gap),c=tinta(L.cols[i%L.cols.length]);r+=L.dir==='h'?`<rect x="${-L.len/2}" y="${q}" width="${L.len}" height="${L.bw}" fill="${c}"/>`:`<rect x="${q}" y="${-L.len/2}" width="${L.bw}" height="${L.len}" fill="${c}"/>`}}
  return`<g ${base}><g${tec}>${r}</g></g>`}
/* Imagen repetida sobre toda la prenda. */
function tramaSVG(L,side,h,ex){const a=activo(L.aid);if(!a)return'';const e=GEOM.ppc,w=L.tam*e,k=w*L.ih/L.iw,g=L.sep*e,dx=w+g,dy=k+g,im=(x,y)=>`<image href="${fuente(L.aid,ex)}" x="${x}" y="${y}" width="${w}" height="${k}"${L.tint?` filter="url(#ti-${L.id})"`:''} preserveAspectRatio="none"/>`,id=`tr-${L.id}-${side}`;
  return`<defs>${L.tint?filtroTinta(L):''}<pattern id="${id}" patternUnits="userSpaceOnUse" width="${dx}" height="${L.alt?dy*2:dy}" patternTransform="translate(${MED} ${GEOM[side].top||0}) rotate(${L.r||0})">${im(g/2,g/2)}${L.alt?im(g/2-dx/2,g/2+dy)+im(g/2+dx/2,g/2+dy):''}</pattern></defs><rect data-trama="${L.id}" x="${-SOB}" width="${VW+2*SOB}" height="${h}" fill="url(#${id})" pointer-events="none"/>`}

/* Arrugas del paño: se calculan una vez por tela y se guardan como imagen; así arrastrar un gráfico sigue siendo fluido. */
const ARRUGAS={};let faltan=0;
const altoArr=h=>h>900?1500:900,claveArr=(mat,h,bri)=>`${mat}|${altoArr(h)}|${Math.round(bri*10)}`;
function arrugas(mat,h,bri){const k=claveArr(mat,h,bri);return ARRUGAS[k]||(ARRUGAS[k]={ok:null,lista:(async()=>{const H=altoArr(h),v=[];
  for(const seed of[11,29]){const im=await cargar('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${VW+2*SOB}" height="${H}"><defs>${defsTela(mat,{bri}).replace('seed="11"',`seed="${seed}"`)}</defs><rect width="${VW+2*SOB}" height="${H}" fill="#888" filter="url(#arruga)"/></svg>`)),c=document.createElement('canvas');c.width=VW+2*SOB;c.height=H;/* willReadFrequently: por procesador; algunas placas de video dejan manchas de color en este filtro */c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0);v.push(c.toDataURL('image/webp',1))}ARRUGAS[k].ok=v;return v})()})}
function brillo(id,sh,bw){const o=(a,b)=>(a+(b-a)*Math.min(1,sh)).toFixed(3),f=(x,c,a,b)=>`<stop offset="${x}" stop-color="${c}" stop-opacity="${o(a,b)}"/>`;
  return`<linearGradient id="sh${id}" gradientUnits="userSpaceOnUse" x1="${MED-bw-20}" x2="${MED+bw+20}">${f(0,'#000',.07,.18)}${f(.2,'#fff',0,.03)}${f(.38,'#fff',.05,.34)}${f(.55,'#000',0,.03)}${f(.78,'#fff',.01,.18)}${f(1,'#000',.07,.18)}</linearGradient>`}
const interiorColor=v=>{const q=v.parts.find(q=>q.z==='capucha')||v.parts.find(q=>q.z==='capellada')||v.parts.find(q=>q.main),c=zone(q?q.z:'cuerpo').c;return shade(c,lum(c)<.25?.18:-.22)};

function viewSVG(side,ox,o){const g=GEOM,v=g[side],foto=o.vista==='foto',m=MATS[ST.mat],flip=v.flip?`translate(${VW} 0) scale(-1 1) translate(${OXG} 0)`:`translate(${OXG} 0)`,bw=v.bodyW||150,H=g.h,solidas=v.parts.filter(q=>!q.derived),enPl=(q,at='')=>`<path d="${q.d}"${at}/>`,T=` transform="${flip}"`;
  const pespunte=ST.stitch||(foto?(ST.mat==='denim'?'#C08A45':lum(zone(solidas.find(q=>q.main)?.z||'cuerpo').c)<.25?'rgba(255,255,255,.3)':'rgba(0,0,0,.36)'):'#1d1d1d');
  let s=`<g transform="translate(${ox} 0)"><clipPath id="clipIn${side}">${solidas.map(q=>enPl(q)).join('')}</clipPath><clipPath id="clip${side}">${solidas.map(q=>enPl(q,T)).join('')}</clipPath>`;
  /* Lo impreso se ve sólo donde la tela queda a la vista: ni sobre el cierre, ni los cordones, ni adentro de la capucha. */
  const mascara=(id,z)=>`<mask id="${id}" maskUnits="userSpaceOnUse" x="${-SOB}" y="0" width="${VW+2*SOB}" height="${H}"><g${T}>${v.parts.map(q=>enPl(q,` fill="${!q.derived&&!q.hw&&(!z||q.z===z)?'#fff':'#000'}"`)).join('')}${v.det.filter(d=>['rim','cord','zip'].includes(d.k)).map(d=>enPl(d,` fill="none" stroke-linecap="round" stroke-width="${d.w||8}" stroke="${d.k==='rim'&&(!z||d.z===z)?'#fff':'#000'}"`)).join('')}</g></mask>`;
  if(ST.layers.length)s+=mascara('ms'+side);for(const z of new Set(ST.layers.map(l=>l.zona).filter(Boolean)))s+=mascara(`mz${side}-${zkey(z)}`,z);
  if(!foto&&o.margen&&g.ny){const w=2*g.ppc,k=(c,a)=>`<g${T} fill="none" stroke="${c}" stroke-width="${a}" stroke-linejoin="round">${solidas.filter(q=>!q.hw).map(q=>enPl(q)).join('')}</g>`;s+=k('#C8202B',w+2.4)+k('#fff',w)}
  if(foto&&!o.suelto){const f=FLOOR[side];s+=`<ellipse id="fl${side}" cx="${MED}" cy="${f?f[0]:H-54}" rx="${f?f[1]:Math.min(280,bw*1.05)}" ry="14" fill="url(#floor)"/>`}
  s+=`<g id="gv${side}"${foto&&!o.suelto?' filter="url(#drop)"':''}><g${T}${foto&&m.op<1?` opacity="${m.op}"`:''}>`;
  const ic=interiorColor(v);
  for(const q of v.parts){if(o.suelto&&q.derived)continue;const z=q.derived?null:zone(q.z),pat=z&&z.pat?`<path d="${q.d}" fill="url(#pt-${zkey(q.z)})" pointer-events="none"/>`:'';
    s+=`<g data-z="${q.derived?'':esc(q.z)}"${foto&&!q.hw&&!o.liso?' filter="url(#inset)"':''}><path d="${q.d}" fill="${z?z.c:ic}"${foto?q.main||!z?'':` stroke="${lum(z.c)<.25?'rgba(255,255,255,.16)':'rgba(0,0,0,.16)'}" stroke-width="1"`:' stroke="#1d1d1d" stroke-width="1.4"'}/>${pat}${q.hw&&foto?`<path d="${q.d}" fill="url(#hwShine)" pointer-events="none"/>`:''}</g>`}
  for(const d of v.det){const tr=(c,w,x='')=>`<path d="${d.d}" fill="none" stroke="${c}" stroke-width="${w}"${x}/>`;
    if(foto&&m.gasta&&(d.k==='seam'||d.k==='stitch'))s+=tr('#fff',9,' stroke-opacity=".2" filter="url(#soft)"');
    if(d.k==='seam')s+=tr(foto?'rgba(0,0,0,.28)':'#1d1d1d',1.2);
    else if(d.k==='stitch'){if(ST.showStitch){s+=tr(pespunte,1.1,' stroke-dasharray="4 3"');if(m.doble)s+=tr(pespunte,1.1,' stroke-dasharray="4 3" transform="translate(3 -5)"')}}
    else if(d.k==='line')s+=tr(d.solid?zone(d.z).c:foto?`rgba(0,0,0,${d.o??.3})`:'#1d1d1d',d.w||1,d.solid?' stroke-linecap="round"':'');
    else if(d.k==='quilt')s+=tr(foto?'rgba(0,0,0,.32)':'#1d1d1d',1.4,` clip-path="url(#clipIn${side})"`);
    else if(d.k==='zip')s+=tr(shade(zone('cierre').c,-.3),d.w||5,' stroke-dasharray="2 1.6"');
    else if(d.k==='rim'||d.k==='cord'){const w=d.w||8;s+=tr(foto?'rgba(0,0,0,.22)':'#1d1d1d',w+(foto?2:2.4),' stroke-linecap="round"')+tr(zone(d.z).c,w,` data-z="${esc(d.z)}" stroke-linecap="round"`)}}
  s+='</g>';
  for(const L of ST.layers){if(L.hide||(L.type==='tile'?L.side!=='A'&&L.side!==side:L.side!==side))continue;
    const cl=L.zona?` mask="url(#mz${side}-${zkey(L.zona)})"`:L.clip===false?'':` mask="url(#ms${side})"`,mix=L.bl&&L.bl!=='normal'?`mix-blend-mode:${L.bl};`:'';
    s+=`<g${cl} style="${mix}opacity:${L.op??1}">${L.type==='tile'?tramaSVG(L,side,H,o.ex):layerSVG(L,o.ex)}</g>`}
  /* `liso`: para el 3D, que pone su propio tejido, sombras y arrugas. Sólo queda el matelaseado, que es de la prenda. */
  if(foto&&o.liso&&v.quiltY)s+=`<g clip-path="url(#clip${side})"><rect y="${v.quiltY[0]}" x="${-SOB}" width="${VW+2*SOB}" height="${H}" fill="url(#quilt)"/></g>`;
  if(foto&&!o.liso){const t=ST.tex,a=arrugas(ST.mat,H,ST.bri),full=`x="${-SOB}" width="${VW+2*SOB}" height="${H}"`;
    s+=`<g clip-path="url(#clip${side})" pointer-events="none"><rect ${full} fill="url(#tex)" opacity="${Math.min(1,t)}"/>`;
    if(t>1)s+=`<rect ${full} fill="url(#tex)" opacity="${(t-1).toFixed(2)}"/>`;
    if(a.ok&&ST.arr>0)s+=`<image href="${a.ok[side==='F'?0:1]}" width="${VW+2*SOB}" height="${altoArr(H)}" x="${-SOB}" opacity="${Math.min(1,m.wr.a*ST.arr).toFixed(2)}" preserveAspectRatio="none"/>`;
    s+=`${brillo(side,m.sh*ST.bri,bw)}<rect ${full} fill="url(#sh${side})"/><rect ${full} fill="url(#shadeV)"/>`;
    if(v.quiltY)s+=`<rect y="${v.quiltY[0]}" ${full} fill="url(#quilt)"/>`;
    for(const f of v.folds){const w=f.w*m.pl.w,k=m.pl.o*Math.min(2,ST.arr);if(!k)continue;s+=`<g fill="none" stroke-linecap="round" filter="url(#soft)"${T}><path d="${f.d}" stroke="#000" stroke-opacity="${(.12*k).toFixed(3)}" stroke-width="${w}"/><path d="${f.d}" stroke="#fff" stroke-opacity="${((.2+m.sh*.3)*k).toFixed(3)}" stroke-width="${w*.5}" transform="translate(-3 -2)"/></g>`}
    s+='</g>'}
  s+='</g>';
  if(o.cotas)s+=cotasSVG(side);if(o.guias)s+=guiasSVG(side);
  if(o.rotulos)s+=`<text x="${MED}" y="${H-8}" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="19" fill="#5F5A54">${g.side?(side==='F'?'Lateral externo':'Lateral interno'):(side==='F'?'Frente':'Espalda')}</text>`;
  return s+'</g>'}
const rotulo=(x,y,t,c='#15110E',a='middle',r=0)=>`<text x="${x}" y="${y}"${r?` transform="rotate(${r} ${x} ${y})"`:''} text-anchor="${a}" font-family="Inter,system-ui,sans-serif" font-size="17" font-weight="600" fill="${c}" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
function cotasSVG(side){let s='<g pointer-events="none">';for(const c of GEOM.cot.filter(c=>c.side===side)){const a=[c.a[0]+OXG,c.a[1]],b=[c.b[0]+OXG,c.b[1]],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l*6,(b[0]-a[0])/l*6],vert=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],q=p=>`M${r1(p[0]-n[0])} ${r1(p[1]-n[1])}L${r1(p[0]+n[0])} ${r1(p[1]+n[1])}`;
    let ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(ang>=89)ang-=180;s+=`<path d="M${a}L${b}${q(a)}${q(b)}" stroke="#1A7AA8" stroke-width="1.4" fill="none"/>${rotulo(r1(m[0]+(vert?-5:0)),r1(m[1]-(vert?0:5)),`${c.l} ${coma(c.cm)}`,'#1A7AA8','middle',vert?r1(ang):0)}`}return s+'</g>'}
function guiasSVG(side){const g=GEOM,p=g.ppc;let s='<g pointer-events="none">';
  if(g.ny&&!g.side){const w=30*p,y=g.ny+58,h=Math.min(40*p,(g.H||g.h-70)-y-20);if(h>60)s+=`<rect x="${MED-w/2}" y="${y}" width="${w}" height="${r1(h)}" fill="none" stroke="#F26A1B" stroke-dasharray="8 6" stroke-width="1.2"/>${rotulo(MED,y+h-8,`Área de estampa 30 × ${coma(h/p)} cm`,'#B4480B')}`}
  s+=`<path d="M${MED} ${g[side].top||60}V${g.h-60}" stroke="#F26A1B" stroke-width="1" stroke-dasharray="3 5"/>`;
  for(const L of ST.layers.filter(l=>l.side===side&&!l.hide&&l.type!=='tile')){const c=caja(L),e=ppcDe(L);if(!c)continue;const y=Math.max(...[[0,0],[1,0],[0,1],[1,1]].map(k=>{const X=(c.x+c.w*k[0])*L.s,Y=(c.y+c.h*k[1])*L.s,a=(L.r||0)*Math.PI/180;return X*Math.sin(a)+Y*Math.cos(a)}));
    s+=`<rect transform="translate(${L.x} ${L.y}) rotate(${L.r||0})" x="${r1(c.x*L.s)}" y="${r1(c.y*L.s)}" width="${r1(c.w*L.s)}" height="${r1(c.h*L.s)}" fill="none" stroke="#C8202B" stroke-width="1.2" stroke-dasharray="4 3"/>${rotulo(L.x,r1(L.y+y+20),`${coma(c.w*L.s/e)} × ${coma(c.h*L.s/e)} cm`,'#C8202B')}`}
  return s+'</g>'}
function defsSVG(ex){let d=`<filter id="inset" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b"/><feComposite in="SourceAlpha" in2="b" operator="arithmetic" k2="1" k3="-1" result="e"/><feFlood flood-color="#000" flood-opacity=".3"/><feComposite in2="e" operator="in" result="sh"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sh"/></feMerge></filter>
<filter id="drop" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000" flood-opacity=".12"/></filter>
<filter id="t-bord" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".035 .55" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.9 0 0 0 -.72" result="h"/><feComposite in="h" in2="SourceAlpha" operator="in" result="hilo"/><feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="b"/><feSpecularLighting in="b" surfaceScale="2.6" specularConstant=".55" specularExponent="14" lighting-color="#fff"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting><feComposite in2="SourceAlpha" operator="in" result="l"/><feOffset in="SourceAlpha" dx="1" dy="1.8"/><feGaussianBlur stdDeviation="1.1"/><feComponentTransfer result="s"><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/><feMergeNode in="hilo"/><feMergeNode in="l"/></feMerge></filter>
<filter id="t-dtf" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx=".4" dy=".7" stdDeviation=".5" flood-color="#000" flood-opacity=".28"/></filter>
<filter id="t-trans" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx=".5" dy=".9" stdDeviation=".7" flood-color="#000" flood-opacity=".35"/></filter>
<radialGradient id="floor"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="studio" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fbfbfb"/><stop offset="1" stop-color="#f7f7f7"/></radialGradient>
<linearGradient id="shadeV" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
<linearGradient id="hwShine" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
<linearGradient id="qg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".25" stop-color="#fff" stop-opacity=".05"/><stop offset=".5" stop-color="#fff" stop-opacity=".18"/><stop offset=".8" stop-color="#000" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
<pattern id="quilt" patternUnits="userSpaceOnUse" width="10" height="58" y="${GEOM.F.quiltY?GEOM.F.quiltY[0]:0}"><rect width="10" height="58" fill="url(#qg)"/></pattern>${defsTela(ST.mat,ST).replace(/<filter id="arruga"[\s\S]*?<\/filter>/,'')}`;
  for(const[z,o]of Object.entries(ST.zones))if(o.pat)d+=patDef('pt-'+zkey(z),o.pat,o.c,ex);return d}
/* o: vista foto|plano, bg, rotulos, cotas, guias, margen, ex (incrusta archivos), px (prefijo de ids), w */
function svgString(o){const W=GEOM.w,H=GEOM.h-GEOM.y0,bg=o.bg?`<rect x="${GEOM.rx}" y="${GEOM.y0}" width="${W}" height="${H}" fill="${o.bg==='studio'?'url(#studio)':'#fff'}"/>`:'';
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${GEOM.rx} ${GEOM.y0} ${W} ${H}" width="${o.w||W}" height="${o.w?o.w*H/W:H}"${o.ui?` role="img" aria-label="${esc(ITEMS[ST.item].n)}, frente y espalda"`:''}>${o.ex?`<style>${tipografias()}</style>`:''}<defs>${defsSVG(o.ex)}</defs>${bg}${viewSVG('F',0,o)}${viewSVG('B',GEOM.oxb,o)}${o.ui?'<g id="selbox"></g>':''}</svg>`;
  if(o.px)s=s.replace(/ id="/g,` id="${o.px}`).replace(/url\(#/g,`url(#${o.px}`).replace(/href="#/g,`href="#${o.px}`).replace(/data-layer=/g,'data-copia=');return s}
/* Sólo las tipografías que usa el diseño: los archivos exportados quedan livianos. */
const FAMILIAS=FONTCSS.split(/(?=@font-face)/).filter(Boolean);
function tipografias(){const u=new Set(ST.layers.filter(l=>l.font).map(l=>l.font));return FAMILIAS.filter(f=>{const m=f.match(/font-family:'([^']+)'/);return m&&u.has(m[1])}).join('')}

/* Caja de cada gráfico sin escala. El texto se mide en pantalla; el resto se calcula. */
function caja(L){if(L.type==='image'){const h=L.w*L.ih/L.iw;return{x:-L.w/2,y:-h/2,w:L.w,h}}if(L.type==='band'){const t=L.n*L.bw+(L.n-1)*L.gap,h=L.dir==='h';return h?{x:-L.len/2,y:-t/2,w:L.len,h:t}:{x:-t/2,y:-L.len/2,w:t,h:L.len}}
  if(L.type==='tile')return null;const k=[L.txt,L.font,L.fs,L.ls,L.curve,L.sw].join('|');if(MEDIDAS[k])return MEDIDAS[k];
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.style.cssText='position:absolute;left:-9999px;width:10px;height:10px';s.innerHTML=layerSVG({...L,x:0,y:0,r:0,s:1,id:'med',tec:''});document.body.appendChild(s);let b={x:-50,y:-20,width:100,height:40};try{b=s.querySelector('text').getBBox();if(!L.curve){const x=document.createElement('canvas').getContext('2d');x.font=`${L.fs}px '${L.font}'`;const m=x.measureText(L.txt||' '),base=b.y+m.fontBoundingBoxAscent,w=m.actualBoundingBoxRight+m.actualBoundingBoxLeft+L.ls*Math.max(0,L.txt.length-1),k=L.sw/2;if(w>1)b={x:b.x-m.actualBoundingBoxLeft-k,y:base-m.actualBoundingBoxAscent-k,width:w+2*k,height:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent+2*k}}}catch(e){}s.remove();return MEDIDAS[k]={x:b.x,y:b.y,w:b.width,h:b.height}}
const medida=L=>{const c=caja(L),e=ppcDe(L);return c?[c.w*L.s/e,c.h*L.s/e]:[L.tam,L.tam*L.ih/L.iw]};

function render(){build();const box=$('#canvas'),ka=claveArr(ST.mat,GEOM.h,ST.bri),a=arrugas(ST.mat,GEOM.h,ST.bri);if(!a.ok)a.lista.then(()=>{if(!drag&&ka===claveArr(ST.mat,GEOM.h,ST.bri))render()},()=>{});
  const foto={vista:'foto',ui:1,rotulos:UI.rotulos,guias:UI.guias,cotas:UI.cotas.foto},plano={vista:'plano',ui:1,rotulos:UI.rotulos,cotas:UI.cotas.plano,guias:UI.guias,margen:UI.margen};
  box.innerHTML=UI.vista==='ambas'?svgString(foto)+svgString({...plano,ui:0,px:'p-'}):svgString(UI.vista==='foto'?foto:plano);
  box.classList.toggle('chk',UI.fondo==='transp'&&UI.vista!=='plano');box.classList.toggle('plano',UI.vista==='plano');
  $$('#canvas>svg').forEach(s=>s.style.width=UI.zoom*100+'%');
  for(const id of['F','B']){const gv=$('#gv'+id),fl=$('#fl'+id);if(!gv||!fl)continue;try{const b=gv.firstElementChild.getBBox(),k=b.y+b.height+10,rx=Math.max(60,Math.min(300,b.width*.48));fl.setAttribute('cy',k);fl.setAttribute('rx',rx);FLOOR[id]=[k,rx]}catch(e){}}drawSel();updCm()}
function drawSel(){const g=$('#selbox');if(!g)return;g.innerHTML='';const L=capa(SEL);if(!L||L.hide||L.type==='tile')return;const b=caja(L),s=L.s,ox=L.side==='B'?GEOM.oxb:0,sv=g.ownerSVGElement,/* las manijas miden lo mismo en pantalla aunque la prenda se vea chica */k=Math.max(1,sv.viewBox.baseVal.width/(sv.clientWidth||1)*(CHICA.matches?1.1:1)),x=b.x*s-6,y=b.y*s-6,w=b.w*s+12,h=b.h*s+12;
  g.innerHTML=`<g transform="translate(${ox+L.x} ${L.y}) rotate(${L.r||0})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#F26A1B" stroke-width="${2*k}" stroke-dasharray="${6*k} ${4*k}" pointer-events="none"/><path d="M0 ${y}v${-22*k}" stroke="#F26A1B" stroke-width="${2*k}"/><circle data-h="r" cx="0" cy="${y-28*k}" r="${18*k}" fill="transparent"/><circle data-h="r" cx="0" cy="${y-24*k}" r="${8*k}" fill="#fff" stroke="#F26A1B" stroke-width="${2.5*k}"/><circle data-h="s" cx="${x+w+6*k}" cy="${y+h+6*k}" r="${18*k}" fill="transparent"/><rect data-h="s" x="${x+w-8*k}" y="${y+h-8*k}" width="${16*k}" height="${16*k}" rx="${3*k}" fill="#fff" stroke="#F26A1B" stroke-width="${2.5*k}"/></g>`}

/* ---------- Paneles ---------- */
/* Las prendas de A Medias No sólo se ofrecen a quien administra: pueden no haber salido todavía. */
let ADMIN=false;
function renderCat(){const q=sinTilde($('#q').value||''),re=REALES.filter(r=>ADMIN&&(!q||sinTilde(r.n+' a medias no').includes(q))),ab=$('#catlist details');$('#catlist').innerHTML=(re.length?`<details ${q||!ab||ab.open?'open':''}><summary>Hechas por A Medias No<small>${re.length}</small></summary><div class="items">${re.map(r=>`<button data-real="${r.id}">${r.n}</button>`).join('')}</div></details>`:'')+(CAT.map(([c,cl,list])=>{const it=list.filter(([,n,en])=>!q||sinTilde(n+' '+en+' '+cl).includes(q));if(!it.length)return'';
  return`<details ${q||ITEMS[ST.item].cat===c?'open':''}><summary>${cl}<small>${it.length}</small></summary><div class="items">${it.map(([id,n])=>`<button data-item="${id}" aria-pressed="${id===ST.item}">${n}</button>`).join('')}</div></details>`}).join('')||(re.length?'':'<p class="mut">No hay prendas con ese nombre.</p>'))}
const optsDe=(it=ITEMS[ST.item])=>it.g==='acc'?(it.p.type==='beanie'?[O('Detalles','x','Detalles',[['pom','Pompón','pom-pom']],'flags')]:[]):OPTDEF[it.g]||[];
/* Sólo se muestran las opciones que hacen algo en la prenda actual. */
function sirve(o,p=ST.p){const pre=o.k.includes('.')?o.k.split('.')[0]:'',q=pre?p[pre]||{}:p,k=o.k.split('.').pop(),man=q.sleeve&&q.sleeve!=='none',cap=CONCAP.has(q.cap);
  if(pre!=='bottom'&&'sleeve'in q){if((k==='sstyle'||k==='cuff')&&!man)return false;if(k==='strap'&&man)return false}if(k==='nbtn')return['buttons','snap','double'].includes(q.front);if(k==='neck')return!cap;if(k==='sw')return!!q.stripe;return true}
const pastillas=(attr,lista,v,x='')=>`<div class="pills" role="group"${x}>${lista.map(([k,l])=>`<button data-${attr}="${esc(k)}" aria-pressed="${Array.isArray(v)?v.includes(k):k===v}">${l}</button>`).join('')}</div>`;
const rango=(attr,k,l,a,b,st,v,u='')=>`<label class="f"><span>${l}: <b>${coma(v)}${u}</b></span><input type="range" data-${attr}="${k}" data-u="${u}" min="${a}" max="${b}" step="${st}" value="${v}"></label>`;
function optRow(o){const v=getP(o.k);if(o.t==='range')return rango('opt',o.k,o.l,...o.o,v??o.o[0]);
  if(o.t==='flags')return`<h4>${o.l}</h4>`+pastillas('flag',o.o,o.o.map(x=>x[0]).filter(k=>getP(k)));
  return`<h4>${o.l}</h4>`+pastillas(o.t==='multi'?'multi':'sel',o.o,o.t==='multi'?v||[]:v,` data-k="${o.k}"`)}
const zonas=()=>[...new Set(['F','B'].flatMap(s=>[...GEOM[s].parts.filter(q=>!q.derived),...GEOM[s].det.filter(d=>d.z&&d.k!=='zip')].map(q=>q.z)))].filter(z=>ZL[z]);
const muestras=(attr,l=PALETTE)=>`<div class="pal">${l.map(([c,n])=>`<button data-${attr}="${c}" title="${n}" aria-label="${n}" style="background:${tinta(c)}"${c==='bloque'?' class="blq"':''}></button>`).join('')}</div>`;
const miniatura=(id,x)=>{const a=activo(id);return a?`<img src="${a.url}" alt="${esc(a.n)}"${x||''}>`:''};
const panelTalle=it=>{const l=Object.entries(TABLAS).filter(([,t])=>t.g===it.g);if(!l.length)return'';const t=TABLAS[ST.tab];return`<h4>Tabla de talles</h4>${pastillas('tabla',[['','Medidas calculadas'],...l.map(([k,x])=>[k,x.n])],ST.tab)}${t?`<h4>Talle</h4>${pastillas('talle',t.t.map(x=>[x,x]),ST.ta)}<p class="hint">${t.cm?Object.entries(t.cm).map(([k,v])=>`${k==='Pecho'?'Ancho':k} ${v[ST.ta]} cm`).join(', '):'Equivale a '+t.ref[ST.ta]}. ${t.nota?t.nota+'.':''}</p>`:''}`};
const PANEL={
 prenda(){const it=ITEMS[ST.item],ops=optsDe().filter(o=>sirve(o)),gs=[...new Set(optsDe().map(o=>o.gr))],conAlgo=gs.filter(g=>ops.some(o=>o.gr===g)||g==='Cuello');if(!conAlgo.includes(GRUPO))GRUPO=conAlgo[0]||'';
  const q=it.g==='set'?ST.p.top:ST.p,cap=q&&CONCAP.has(q.cap);
  return`<p class="meta">${esc(it.catL)}</p><h3>${esc(it.n)}</h3>${it.g==='top'?`<h4>Transformación rápida</h4><div class="pills" role="group">${FITS.map(([n],i)=>`<button data-fit="${i}">${n}</button>`).join('')}</div>`:''}${panelTalle(it)}
  ${conAlgo.length>1?`<div class="grupos" role="group" aria-label="Parte de la prenda">${conAlgo.map(g=>`<button data-grupo="${g}" aria-pressed="${g===GRUPO}">${g}</button>`).join('')}</div>`:''}${ops.filter(o=>o.gr===GRUPO).map(optRow).join('')||(conAlgo.length?'':'<p class="hint">Esta prenda no tiene partes para cambiar. Sí podés elegir tela, colores y gráficos.</p>')}
  ${cap&&(GRUPO==='Cuello'||GRUPO==='Arriba')?'<p class="hint">Con la capucha puesta, el cuello es el de la capucha. Para elegir otro, sacala en Capucha u ocultala en el cuello.</p>':''}<button class="ghost wide" data-a="resetItem">Volver a la base de esta prenda</button>`},
 tela(){const f=k=>`<button class="tela" data-mat="${k}" aria-pressed="${k===ST.mat}"><i style="${muestra(k,zone('cuerpo').c)}"></i><span>${MATS[k].n}<small>${MATS[k].g}</small></span></button>`,m=MATS[ST.mat];
  return`<div class="telas">${MAT10.map(f).join('')}</div><details class="libd"${MAT10.includes(ST.mat)?'':' open'}><summary>Otras telas</summary><div class="telas">${Object.keys(MATS).filter(k=>!MAT10.includes(k)).map(f).join('')}</div></details>
  ${m.sug?`<h4>Lavado</h4><div class="pills">${m.sug.map(([c,n])=>`<button data-lavado="${c}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`:''}
  ${rango('num','tex','Textura',0,200,5,Math.round(ST.tex*100),'%')}${rango('num','bri','Brillo',0,200,10,Math.round(ST.bri*100),'%')}${rango('num','arr','Arrugas y pliegues',0,200,5,Math.round(ST.arr*100),'%')}
  <label class="chkl"><input type="checkbox" id="showSt" ${ST.showStitch?'checked':''}> Mostrar pespuntes</label><div class="row"><input type="color" id="stc" aria-label="Color de pespunte" value="${ST.stitch||'#3a3a3a'}"><span>Color de pespunte</span><button class="ghost" data-a="stAuto">Automático</button></div>`},
 color(){const zs=zonas();if(!zs.includes(ZONA))ZONA=zs[0];const z=zone(ZONA),pt=z.pat||{type:'none'};
  return`<div class="zones">${zs.map(k=>`<button data-zone="${esc(k)}" aria-pressed="${k===ZONA}"><i style="background:${zone(k).c}"></i>${esc(ZL[k][0])}</button>`).join('')}</div><h3>${esc(ZL[ZONA][0])}</h3>
  <div class="row"><input type="color" id="zc" value="${z.c}" aria-label="Color de ${esc(ZL[ZONA][0])}"><input id="zhex" value="${z.c.toUpperCase()}" maxlength="7" aria-label="Código de color" class="hex"><button class="ghost" data-a="zall">Usar en toda la prenda</button></div>${muestras('pc',[...PALETTE,['bloque','Color del bloque']])}
  <h4>Trama</h4>${pastillas('pat',PATS,pt.type)}${pt.type==='none'?'':`${pt.type==='tile'?selector('ptaid',pt.aid):`<div class="row"><input type="color" id="pc2" value="${pt.c2||shade(z.c,lum(z.c)>.5?-.25:.3)}" aria-label="Color de trama"><span>Color de trama</span></div>`}<div class="grid2">${rango('pt','size','Tamaño',4,120,1,pt.size||24)}${rango('pt','angle','Ángulo',-90,90,1,pt.angle||0,'°')}${rango('pt','op','Intensidad',5,100,1,Math.round((pt.op??1)*100),'%')}</div>`}`},
 graficos(){const L=capa(SEL),as=Object.values(ASSETS).filter(a=>!a.sac);
  return`<div class="addrow"><button data-a="subir">Subir archivos</button><button data-add="text">Texto</button><button data-add="number">Número</button><button data-add="band">Franjas</button></div><p class="hint">También podés soltar PNG, SVG o JPG sobre la prenda, todos los que quieras.</p>
  <details class="libd" open><summary>Biblioteca de la sesión<small>${as.length}</small></summary>${as.length?`<div class="acts">${as.map(a=>`<div class="act"><button data-usar="${a.id}" title="Poner en la prenda">${miniatura(a.id)}</button><div><input data-anom="${a.id}" value="${esc(a.n)}" aria-label="Nombre del archivo" maxlength="80"><small>${a.ext.toUpperCase()}, ${a.w} × ${a.h} px, ${a.kb>1023?coma(a.kb/1024)+' MB':a.kb+' KB'}</small></div><button data-atrama="${a.id}" title="Repetir en toda la prenda" aria-label="Repetir ${esc(a.n)} en toda la prenda">▦</button><button data-adup="${a.id}" title="Duplicar" aria-label="Duplicar ${esc(a.n)}">⧉</button><button data-adel="${a.id}" title="Borrar" aria-label="Borrar ${esc(a.n)}">✕</button></div>`).join('')}</div>`:'<p class="hint">Lo que subas queda acá para usarlo en cualquier bloque.</p>'}</details>
  <details class="libd"><summary>Logos</summary><div class="lib">${LIBK.map(k=>`<button data-usar="lib:${k}" title="${esc(LIB[k].n)}"><img src="${LIB[k].src}" alt="${esc(LIB[k].n)}" loading="lazy"></button>`).join('')}</div></details>
  <details class="libd"><summary>Dibujos de prendas hechas</summary><div class="lib">${DIBUJOSK.map(k=>`<button data-usar="lib:${k}" title="${esc(LIB[k].n)}"><img src="${LIB[k].src}" alt="${esc(LIB[k].n)}" loading="lazy"></button>`).join('')}</div></details>
  <h3>En la prenda</h3><div class="layers">${ST.layers.length?ST.layers.slice().reverse().map(l=>{const n=esc(nombre(l));return`<div class="ly" aria-selected="${l.id===SEL}"><button class="nm" data-pick="${l.id}">${n}<small>${donde(l)}</small></button><button title="Mostrar u ocultar" aria-label="${l.hide?'Mostrar':'Ocultar'} ${n}" data-hide="${l.id}">${l.hide?'◌':'●'}</button><button title="Subir" aria-label="Subir ${n}" data-up="${l.id}">↑</button><button title="Bajar" aria-label="Bajar ${n}" data-down="${l.id}">↓</button><button title="Duplicar" aria-label="Duplicar ${n}" data-dup="${l.id}">⧉</button><button title="Quitar" aria-label="Quitar ${n}" data-del="${l.id}">✕</button></div>`}).join(''):'<p class="hint">Todavía no hay gráficos en esta variante.</p>'}</div>${L?propsCapa(L):''}`},
 bloques(){const varios=DOC.bl.length>1;
  return`<h3>${esc(BL.n)}</h3><label class="f"><span>Nombre del bloque o sede</span><input data-bl="n" value="${esc(BL.n)}" maxlength="60"></label>
  <div class="grid2"><label class="f"><span>Color del bloque</span><input type="color" data-bl="c" value="${BL.c}"></label><label class="f"><span>Número</span><input data-bl="num" value="${esc(BL.num)}" maxlength="4"></label></div>${muestras('blc')}
  <h4>Escudo del bloque</h4>${selector('blesc',BL.esc)}<p class="hint">El escudo y el número entran solos en los gráficos marcados como «escudo» y «número» cuando aplicás un diseño a este bloque.</p>
  <div class="exp"><button data-a="blNuevo">Nuevo bloque</button><button data-a="blDup">Duplicar bloque</button><button data-a="blBorrar"${varios?'':' disabled'}>Borrar bloque</button></div>
  <h3>Variantes</h3><label class="f"><span>Nombre de esta variante</span><input data-va="n" value="${esc(BL.va[BL.av].n)}" maxlength="60"></label><div class="exp"><button data-a="vaDup">Duplicar variante</button><button data-a="vaBorrar"${BL.va.length>1?'':' disabled'}>Borrar variante</button><button data-a="vaBase"${BL.av?'':' disabled'}>Usar como base</button></div>
  <h3>Llevar este diseño a otros bloques</h3>${varios?`<p class="hint">Se suma como variante nueva en cada bloque elegido. Lo que ya tienen no se toca.</p><div class="chkg">${DOC.bl.map((b,i)=>i===DOC.ab?'':`<label class="chkl"><input type="checkbox" data-dest="${b.id}" checked><i style="background:${b.c}"></i>${esc(b.n)}</label>`).join('')}</div>
  <h4>Qué cambia en cada uno</h4><div class="chkg"><label class="chkl"><input type="checkbox" data-camb="esc" checked> Escudo</label><label class="chkl"><input type="checkbox" data-camb="c" checked> Color</label><label class="chkl"><input type="checkbox" data-camb="num" checked> Número</label></div><button class="dk wide" data-a="aplicar">Aplicar a los elegidos</button>`:'<p class="hint">Creá otro bloque para llevarle este diseño cambiando sólo escudo, color o número.</p>'}`},
 exportar(){return`<div class="exp"><button class="dk" data-exp="pack">Pack del bloque (.zip)</button><p class="hint ancho">Todas las variantes con imágenes, plano, ficha JSON y PDF, prompt y tus archivos originales. Se puede volver a abrir.</p>
  <button data-exp="png">Foto con fondo</button><button data-exp="pngT">Foto transparente</button><button data-exp="plano">Plano técnico</button><button data-exp="svg">SVG vectorial</button><button data-exp="pdf">Ficha PDF</button><button data-exp="fjson">Ficha JSON</button></div>
  <label class="chkl"><input type="checkbox" id="conGuias"> Incluir cotas y guías en la foto</label>
  <h3>Proyecto</h3><label class="f"><span>Nombre del proyecto</span><input id="dname" value="${esc(DOC.n)}" maxlength="80"></label><div class="exp"><button data-exp="json">Guardar proyecto</button><button data-a="abrir">Abrir proyecto o pack</button><button class="ghost" data-a="nuevo">Empezar de cero</button></div>
  <h3>Prompt para Gemini</h3><pre class="ficha" id="promptTxt" tabindex="0">${esc(prompt())}</pre><div class="exp"><button data-copy="promptTxt">Copiar prompt</button><button data-exp="adj">Descargar adjuntos (.zip)</button></div>
  <h3>Ficha técnica</h3><pre class="ficha" id="fichaTxt" tabindex="0">${esc(fichaTexto())}</pre><div class="exp"><button data-copy="fichaTxt">Copiar ficha</button></div>`}};
/* Elegir un archivo ya cargado o un logo incluido. */
function selector(attr,v){const ids=[...Object.values(ASSETS).filter(a=>!a.sac).map(a=>a.id),...LIBK.map(k=>'lib:'+k)];return`<div class="lib mini"><button data-${attr}="" aria-pressed="${!v}" title="Ninguno" aria-label="Ninguno">—</button>${ids.map(id=>`<button data-${attr}="${id}" aria-pressed="${id===v}" title="${esc(activo(id).n)}">${miniatura(id)}</button>`).join('')}</div>`}
const nombre=l=>l.type==='text'?l.txt||'Texto vacío':l.type==='number'?'Número '+l.txt:l.type==='band'?`${l.n} franjas`:(activo(l.aid)||{n:'Archivo borrado'}).n;
const donde=l=>l.type==='tile'?'Trama en toda la prenda':l.u&&l.u!=='libre'?LUGARES[l.u][0]:l.side==='F'?'Frente, posición libre':'Espalda, posición libre';
function dpi(L){const a=activo(L.aid);if(!a||a.lib||a.ext==='svg')return null;return Math.round(a.w/(medida(L)[0]/2.54))}
function propsCapa(L){const r=(k,l,a,b,st,u='',v=L[k])=>rango('lp',k,l,a,b,st,v,u),tr=L.type==='tile',tx=L.type==='text'||L.type==='number';
  let h=`<div class="props"><h3>${esc(nombre(L))}</h3>`;
  if(tx)h+=`<label class="f"><span>${L.type==='number'?'Número':'Texto'}</span><input data-lpt="txt" value="${esc(L.txt)}" maxlength="120"></label><label class="f"><span>Tipografía</span><select data-lps="font">${FONTS.map(([f])=>`<option ${f===L.font?'selected':''} style="font-family:'${f}'">${f}</option>`).join('')}</select></label><div class="row"><input type="color" data-lpk="c" value="${tinta(L.c)}" aria-label="Color"><span>Color</span>${muestras('lc',TINTAS)}</div>${r('fs','Tamaño',10,400,1)}${r('ls','Espaciado',-10,60,1)}${r('curve','Curvatura',-100,100,1)}<div class="row"><input type="color" data-lpk="sc" value="${tinta(L.sc)}" aria-label="Color del contorno"><span>Contorno</span></div>${r('sw','Grosor del contorno',0,20,.5)}`;
  if(!tr)h+=`<h4>Ubicación</h4>${pastillas('lugar',[...lugares().map(u=>[u,LUGARES[u][0]]),['libre','Libre']],L.u||'libre')}<div class="grid2">${r('x','Horizontal',0,VW,1)}${r('y','Vertical',0,GEOM.h,1)}${r('s','Escala',.05,4,.01)}${r('r','Rotación',-180,180,1,'°')}</div><p class="hint">Mide <b id="lcm"></b></p><p class="aviso" id="ldpi" hidden></p>`;
  else h+=`<h4>Dónde se repite</h4>${pastillas('ltside',[['A','Toda la prenda'],['F','Frente'],['B','Espalda']],L.side)}<div class="grid2">${r('tam','Tamaño',1,40,.5,' cm')}${r('sep','Separación',0,20,.5,' cm')}${r('r','Ángulo',-90,90,1,'°')}</div><label class="chkl"><input type="checkbox" data-lpc="alt" ${L.alt?'checked':''}> Intercalar las filas</label>`;
  if(L.type==='band')h+=`${pastillas('ldir',[['v','Verticales'],['h','Horizontales']],L.dir)}${r('n','Cantidad',1,8,1)}${r('bw','Ancho de cada franja',2,120,1)}${r('gap','Separación',0,80,1)}${r('len','Largo',40,1400,5)}<div class="pcols">${Array.from({length:L.n},(_,i)=>`<input type="color" data-bc="${i}" value="${tinta(L.cols[i%L.cols.length])}" aria-label="Color de franja ${i+1}">`).join('')}</div>`;
  if(L.aid!==undefined)h+=`<h4>Teñir a un color</h4><div class="row"><button class="ghost" data-lt="" aria-pressed="${!L.tint}">Original</button><input type="color" data-lpk="tint" value="${tinta(L.tint)||'#15110e'}" aria-label="Otro color">${muestras('lt',TINTAS)}</div>`;
  h+=`<h4>Técnica</h4>${pastillas('ltec',TECNICAS,L.tec)}<h4>Fusión con la tela</h4>${pastillas('lbl',FUSION,L.bl)}${rango('lp','op','Opacidad',5,100,1,Math.round(L.op*100),'%')}
  <label class="f"><span>Recortar a</span><select data-lps="zona"><option value="">Toda la prenda</option>${zonas().filter(z=>!HW.has(z)).map(z=>`<option value="${esc(z)}" ${z===L.zona?'selected':''}>${ZL[z][0]}</option>`).join('')}<option value="*" ${L.clip===false?'selected':''}>Sin recorte</option></select></label>
  ${L.type==='image'?`<label class="chkl"><input type="checkbox" data-lpc="escudo" ${L.rol==='escudo'?'checked':''}> Es el escudo del bloque</label>`:''}${tx?`<label class="chkl"><input type="checkbox" data-lpc="numero" ${L.rol==='numero'?'checked':''}> Es el número del bloque</label>`:''}</div>`;return h}
function updCm(){const L=capa(SEL);if(!L||!$('#lcm'))return;const[w,h]=medida(L);$('#lcm').textContent=`${coma(w)} × ${coma(h)} cm`;const d=dpi(L),e=$('#ldpi');e.hidden=!(d&&d<150);if(!e.hidden)e.textContent=`Imagen con poca resolución para este tamaño (${d} dpi). Para imprimir bien conviene 150 o más: achicala o subí una más grande.`}
function renderInsp(){const a=document.activeElement,en=$('#insp').contains(a)&&a.attributes?[...a.attributes].find(x=>x.name.startsWith('data-')&&x.name!=='data-u'||x.name==='id'):null,y=$('.insp').scrollTop;
  $$('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===TAB));$('#insp').innerHTML=PANEL[TAB]();$('.insp').scrollTop=y;if(en)$(`#insp [${en.name}="${CSS.escape(en.value)}"]`)?.focus({preventScroll:true});updCm()}
function renderBloques(){$('#bloques').innerHTML=`<div class="fila" role="group" aria-label="Bloques">${DOC.bl.map((b,i)=>`<button data-ib="${i}" aria-pressed="${i===DOC.ab}"><i style="background:${b.c}"></i>${esc(b.n)}</button>`).join('')}<button class="mas" data-a="blNuevo">Nuevo bloque</button></div><div class="fila va" role="group" aria-label="Variantes de ${esc(BL.n)}">${BL.va.map((v,i)=>`<button data-iv="${i}" aria-pressed="${i===BL.av}">${esc(v.n)}</button>`).join('')}<button class="mas" data-a="vaDup">Nueva variante</button><button class="mas" data-a="hoja">Hoja de contacto</button></div>`}
function renderAll(){$('#catN').textContent=ITEMS[ST.item].n;render();renderCat();renderBloques();renderInsp();botones();$('#title').textContent=DOC.n}

/* ---------- Cambios sobre el proyecto ---------- */
function agregar(type,x={}){const claro=lum(zone('cuerpo').c)>.5,ink=claro?'#15110E':'#F0E8D8',b={id:nid('L'),type,side:'F',x:MED,y:300,s:1,r:0,op:1,clip:true,bl:'normal',tec:'dtf',u:'libre'};
  const u=q=>lugares().includes(q)?q:lugares()[0]||'libre',L={...b,...(type==='text'?{u:u('centro'),txt:'LA CHILINGA',font:'Los Piojos',fs:44,c:ink,sc:'#15110E',sw:0,ls:0,curve:0}:type==='number'?{u:u('espTotal'),txt:BL.num,rol:'numero',font:'Chilinga Espalda',fs:180,c:ink,sc:'#15110E',sw:0,ls:0,curve:0}:type==='band'?{n:3,bw:22,gap:0,len:GEOM.h,cols:['#2BA8E0','#F26A1B','#3DAE49'],dir:'v',y:Math.round(GEOM.h/2),tec:'subli'}:{}),...x};
  ST.layers.push(L);SEL=L.id;TAB='graficos';cambio()}
function ponerImagen(id,x={}){const a=activo(id);const seguir=(w,h)=>{const u=x.u||(lugares().includes('centro')?'centro':lugares()[0])||'libre',q=lugar(u),cm=q?q.w:14,k=Math.min(1,(cm*1.2)/(cm*h/w));agregar('image',{aid:id,iw:w,ih:h,w:Math.round(GEOM.ppc*cm*k),tint:null,u,...x})};
  if(a.lib&&!a.med)cargar(a.data).then(i=>{a.w=i.naturalWidth;a.h=i.naturalHeight;a.op=opaca(i);a.med=1;seguir(a.w,a.h)});else seguir(a.w,a.h)}
async function ponerTrama(id){const a=activo(id);agregar('tile',{aid:id,iw:a.w,ih:a.h,side:'A',tam:5,sep:2,alt:true,tint:null,tec:'subli'})}
function setItem(id){ST.item=id;ST.p=clone(ITEMS[id].p);ST.mat=ITEMS[id].mat;ST.tab=TABLA_DE[id]||'';GRUPO='';for(const L of ST.layers)if(L.type!=='tile'&&L.u==='libre')L.y=Math.min(L.y,640);cambio()}
const colorEn=(st,de,a)=>{const f=c=>typeof c==='string'&&c.toLowerCase()===de.toLowerCase()?a:c;for(const z of Object.values(st.zones)){z.c=f(z.c);if(z.pat&&z.pat.c2)z.pat.c2=f(z.pat.c2)}for(const l of st.layers){for(const k of['c','sc','tint'])if(l[k])l[k]=f(l[k]);if(l.cols)l.cols=l.cols.map(f)}};
async function aplicar(){const dest=$$('[data-dest]:checked').map(x=>x.dataset.dest),q=k=>$(`[data-camb="${k}"]`).checked,o={esc:q('esc'),c:q('c'),num:q('num')};if(!dest.length)return toast('Elegí al menos un bloque');let sin=0;
  for(const b of DOC.bl.filter(b=>dest.includes(b.id))){const st=clone(ST);if(o.c)colorEn(st,BL.c,b.c);else for(const l of st.layers)for(const k of['c','sc','tint'])if(l[k]==='bloque')l[k]=BL.c;
    for(const l of st.layers){if(o.num&&l.rol==='numero')l.txt=b.num;if(o.esc&&l.rol==='escudo'){const a=activo(b.esc);if(!a){sin++;continue}if(a.lib&&!a.med){const i=await cargar(a.data);a.w=i.naturalWidth;a.h=i.naturalHeight;a.med=1}const lado=Math.max(l.w,l.w*l.ih/l.iw);l.aid=b.esc;l.iw=a.w;l.ih=a.h;l.w=Math.round(a.w>=a.h?lado:lado*a.w/a.h)}}
    b.va.push({id:nid('v'),n:BL.va[BL.av].n+' de '+BL.n,st})}
  cambio();toast(`Listo en ${dest.length} ${dest.length===1?'bloque':'bloques'}${sin?'. Hay bloques sin escudo cargado: quedó el original':''}`)}
const ACC={
 subir(){elegir('image/png,image/svg+xml,image/jpeg,image/webp',true,async fs=>{const a=await subir(fs);if(a.length===1)ponerImagen(a[0].id);else renderInsp()})},
 resetItem(){ST.p=clone(ITEMS[ST.item].p);cambio()},stAuto(){ST.stitch='';cambio()},
 zall(){const c=zone(ZONA).c;zonas().forEach(z=>{if(!HW.has(z))zone(z).c=c});cambio()},
 blNuevo(){const c=PALETTE[DOC.bl.length%8][0];const b=bloqueNuevo('Bloque '+(DOC.bl.length+1),c);DOC.bl.push(b);DOC.ab=DOC.bl.length-1;TAB='bloques';activar();cambio()},
 blDup(){const b=clone(BL);b.id=nid('b');b.n+=' (copia)';b.va.forEach(v=>v.id=nid('v'));DOC.bl.splice(DOC.ab+1,0,b);DOC.ab++;activar();cambio()},
 blBorrar(){if(DOC.bl.length<2||!confirm(`¿Borrar el bloque «${BL.n}» y sus ${BL.va.length} variantes? Se puede deshacer.`))return;DOC.bl.splice(DOC.ab,1);activar();cambio()},
 vaDup(){const v=clone(BL.va[BL.av]);v.id=nid('v');v.n='Variante '+(BL.va.length+1);BL.va.push(v);BL.av=BL.va.length-1;activar();cambio()},
 vaBorrar(){if(BL.va.length<2)return;BL.va.splice(BL.av,1);activar();cambio();toast('Variante borrada. Ctrl+Z la recupera')},
 vaBase(){const[v]=BL.va.splice(BL.av,1);BL.va.unshift(v);BL.av=0;activar();cambio();toast('Ahora es la base del bloque')},
 aplicar,hoja(){abrirHoja()},
 nuevo(){if(!confirm('¿Empezar de cero? Se borran los bloques del proyecto. Los archivos de la biblioteca quedan.'))return;DOC=docNuevo();activar();cambio()},
 catalogo(){catalogo()},
 abrir(){elegir('.json,.zip,application/json,application/zip',false,async([f])=>{try{await abrirArchivo(f)}catch(e){console.error(e);toast('Ese archivo no es un proyecto ni un pack de este estudio')}})},
 undo,redo,rotulos(b){UI.rotulos=!UI.rotulos;alternar(b,UI.rotulos)},cotas(b){const k=UI.vista==='foto'?'foto':'plano';UI.cotas[k]=!UI.cotas[k];alternar(b,UI.cotas[k])},guias(b){UI.guias=!UI.guias;alternar(b,UI.guias)},margen(b){UI.margen=!UI.margen;alternar(b,UI.margen);if(UI.margen&&UI.vista==='foto')toast('El margen de costura se ve en el plano')},
 zin(){zoom(1.2)},zout(){zoom(1/1.2)}};
const alternar=(b,v)=>{b.setAttribute('aria-pressed',v);render()};
const zoom=k=>{UI.zoom=Math.max(.5,Math.min(3,UI.zoom*k));$$('#canvas>svg').forEach(s=>s.style.width=UI.zoom*100+'%')};
/* En el celular la prenda queda fija arriba: al cambiar de pestaña, el panel arranca justo debajo. */
function alPanel(){if(!CHICA.matches)return;const c=$('.card').getBoundingClientRect(),y=$('.insp').getBoundingClientRect().top+scrollY-c.height-16;scrollTo({top:Math.max(0,y),behavior:'instant'})}
function catalogo(si=!$('#catalogo').classList.contains('abierta')){$('#catalogo').classList.toggle('abierta',si);$('#catBtn').setAttribute('aria-expanded',si)}
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),Math.max(2200,t.length*60))}

/* ---------- Eventos ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,L=capa(SEL),z=ST.zones[ZONA]||zone(ZONA),lyr=fn=>{if(L){fn(L);cambio()}};
  if(d.a)ACC[d.a](b);else if(d.item){setItem(d.item);catalogo(false)}else if(d.real){ponerReal(d.real);catalogo(false)}
  else if(d.tab){TAB=d.tab;$('.insp').scrollTop=0;renderInsp();alPanel()}
  else if(d.grupo){GRUPO=d.grupo;renderInsp()}
  else if(d.tabla!==undefined){ponerTalle(d.tabla,ST.ta);cambio()}else if(d.talle){ponerTalle(ST.tab,d.talle);cambio()}
  else if(d.fit){sinTabla();Object.assign(ST.p,clone(FITS[d.fit][1]));if(!FITS[d.fit][1].sstyle&&FITS[d.fit][1].fit&&ST.p.sstyle==='drop')ST.p.sstyle='set';cambio()}
  else if(d.sel!==undefined){if(['fit','len'].includes(b.parentNode.dataset.k))sinTabla();setP(b.parentNode.dataset.k,d.sel);cambio()}
  else if(d.multi){const k=b.parentNode.dataset.k,a=new Set(getP(k)||[]);a.has(d.multi)?a.delete(d.multi):a.add(d.multi);setP(k,[...a]);cambio()}
  else if(d.flag){setP(d.flag,!getP(d.flag));cambio()}
  else if(d.mat){ST.mat=d.mat;cambio()}
  else if(d.lavado){zonas().forEach(k=>{if(!HW.has(k))zone(k).c=d.lavado});cambio()}
  else if(d.zone){ZONA=d.zone;renderInsp()}
  else if(d.pc){z.c=tinta(d.pc);cambio()}
  else if(d.pat){z.pat=d.pat==='none'?null:{size:24,angle:0,op:1,...(z.pat||{}),type:d.pat};if(d.pat==='tile'&&!z.pat.aid)z.pat.aid='lib:'+LIBK[0];cambio()}
  else if(d.ptaid!==undefined){if(z.pat)z.pat.aid=d.ptaid;cambio()}
  else if(d.blesc!==undefined){BL.esc=d.blesc;cambio()}
  else if(d.blc){colorBloque(d.blc);cambio()}
  else if(d.add)agregar(d.add);else if(d.usar)ponerImagen(d.usar);else if(d.atrama)ponerTrama(d.atrama);
  else if(d.adup){const a=ASSETS[d.adup];crearActivo(a.n+' copia',a.data).then(()=>{guardar();renderInsp()})}
  else if(d.adel)borrarActivo(d.adel);
  else if(d.pick){SEL=d.pick;renderInsp();drawSel()}
  else if(d.hide){const l=capa(d.hide);l.hide=!l.hide;cambio()}
  else if(d.del){ST.layers=ST.layers.filter(l=>l.id!==d.del);if(SEL===d.del)SEL=null;cambio()}
  else if(d.dup){const l=capa(d.dup),c={...clone(l),id:nid('L'),u:'libre',x:l.x+20,y:l.y+20};ST.layers.push(c);SEL=c.id;cambio()}
  else if(d.up||d.down){const i=ST.layers.findIndex(l=>l.id===(d.up||d.down)),j=d.up?i+1:i-1;if(ST.layers[j]){[ST.layers[i],ST.layers[j]]=[ST.layers[j],ST.layers[i]];cambio()}}
  else if(d.lugar)lyr(l=>{l.u=d.lugar;if(d.lugar==='libre')return;acomodar(l);const q=lugar(d.lugar),c=caja(l),e=ppcDe(l);if(l.type!=='band')l.s=Math.round(Math.max(.05,Math.min(4,q.w*e/c.w,q.w*1.25*e/c.h))*100)/100});
  else if(d.ltside)lyr(l=>l.side=d.ltside);else if(d.ldir)lyr(l=>l.dir=d.ldir);
  else if(d.lt!==undefined)lyr(l=>l.tint=d.lt||null);else if(d.lc)lyr(l=>l.c=d.lc);
  else if(d.lbl)lyr(l=>l.bl=d.lbl);
  else if(d.ltec)lyr(l=>{l.tec=d.ltec;if(d.ltec==='seri'||d.ltec==='subli')l.bl=lum(zone(l.zona||'cuerpo').c)>.55?'multiply':'normal';else l.bl='normal'});
  else if(d.ib){DOC.ab=+d.ib;activar();cambio()}else if(d.iv){BL.av=+d.iv;activar();cambio()}
  else if(d.exp)exportar(d.exp,b);
  else if(d.copy)copiar($('#'+d.copy).textContent);
  else if(d.view){UI.vista=d.view;$('[data-a="cotas"]').setAttribute('aria-pressed',UI.cotas[d.view==='foto'?'foto':'plano']);$$('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));render()}
  else if(d.bg){UI.fondo=d.bg;$$('[data-bg]').forEach(x=>x.setAttribute('aria-pressed',x===b));render()}});
function copiar(t){const ok=()=>toast('Copiado'),viejo=()=>{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let r=false;try{r=document.execCommand('copy')}catch(e){}a.remove();r?ok():toast('No se pudo copiar: seleccioná el texto y copialo')};navigator.clipboard?navigator.clipboard.writeText(t).then(ok,viejo):viejo()}
function colorBloque(c){const de=BL.c;for(const v of BL.va)colorEn(v.st,de,c);BL.c=c}
function borrarActivo(id){let usos=0;for(const b of DOC.bl)if(idsUsados([b]).has(id))usos++;if(usos&&!confirm(`«${ASSETS[id].n}» está en uso. ¿Borrarlo también de los diseños?`))return;
  for(const b of DOC.bl){if(b.esc===id)b.esc='';for(const v of b.va){v.st.layers=v.st.layers.filter(l=>l.aid!==id);for(const z of Object.values(v.st.zones))if(z.pat&&z.pat.aid===id)z.pat=null}}ASSETS[id].sac=1;cambio();renderInsp();guardar()}
const num=t=>{const b=t.closest('label')?.querySelector('b');if(b)b.textContent=coma(+t.value)+(t.dataset.u||'')};
document.addEventListener('input',e=>{const t=e.target,d=t.dataset,L=capa(SEL),ya=()=>{render();pushSoon()};
  if(d.opt){setP(d.opt,+t.value);num(t);ya()}
  else if(d.num){ST[d.num]=t.value/100;num(t);ya()}
  else if(d.pt){const p=zone(ZONA).pat;if(p){p[d.pt]=d.pt==='op'?t.value/100:+t.value;num(t);ya()}}
  else if(t.id==='dname'){DOC.n=t.value;$('#title').textContent=t.value;pushSoon()}
  else if(t.id==='zc'||t.id==='zhex'){let v=t.value.trim();if(t.id==='zhex'){if(!/^#?[0-9a-f]{6}$/i.test(v))return;if(v[0]!=='#')v='#'+v}zone(ZONA).c=v.toLowerCase();$(t.id==='zc'?'#zhex':'#zc').value=t.id==='zc'?v.toUpperCase():v.toLowerCase();const i=$(`[data-zone="${CSS.escape(ZONA)}"] i`);if(i)i.style.background=v;ya()}
  else if(t.id==='pc2'){zone(ZONA).pat.c2=t.value;ya()}
  else if(t.id==='showSt'){ST.showStitch=t.checked;ya()}else if(t.id==='stc'){ST.stitch=t.value;ya()}
  else if(t.id==='q')renderCat();
  else if(d.bl){if(d.bl==='c')colorBloque(t.value);else{BL[d.bl]=t.value;if(d.bl==='num')for(const v of BL.va)for(const l of v.st.layers)if(l.rol==='numero')l.txt=t.value}renderBloques();ya()}
  else if(d.va){BL.va[BL.av].n=t.value;renderBloques();pushSoon()}
  else if(d.anom){ASSETS[d.anom].n=t.value.slice(0,80);ASSETS[d.anom].env=0;guardar()}
  else if(L){if(d.lp){const v=d.lp==='op'?t.value/100:+t.value;L[d.lp]=v;if(['x','y','r'].includes(d.lp)&&L.type!=='tile')L.u='libre';num(t);if(d.lp==='n'){while(L.cols.length<v)L.cols.push(L.cols[L.cols.length%3]);render();renderInsp();pushSoon()}else ya()}
    else if(d.lps){if(d.lps==='zona'){L.clip=t.value!=='*';L.zona=t.value==='*'?'':t.value}else L[d.lps]=t.value;ya()}
    else if(d.lpt){L.txt=t.value;const b=$(`[data-pick="${L.id}"]`);if(b)b.firstChild.textContent=nombre(L);ya()}
    else if(d.lpk){L[d.lpk]=t.value;ya()}
    else if(d.lpc){if(d.lpc==='alt')L.alt=t.checked;else L.rol=t.checked?d.lpc:'';if(L.rol==='escudo'&&!BL.esc)BL.esc=L.aid;ya()}
    else if(d.bc!==undefined){L.cols[+d.bc]=t.value;ya()}}});
/* Arrastrar, escalar y girar en el lienzo; tocar una zona la elige para pintar. */
let drag=null;const lienzo=$('#canvas');
const punto=(e,m)=>new DOMPoint(e.clientX,e.clientY).matrixTransform(m);
lienzo.addEventListener('pointerdown',e=>{const svg=$('#canvas>svg');if(!svg||e.button)return;const h=e.target.closest('[data-h]'),ly=e.target.closest('[data-layer]');
  if(h||ly){const L=h?capa(SEL):capa(ly.dataset.layer);if(!L)return;const m=svg.getScreenCTM().inverse(),p=punto(e,m),ox=L.side==='B'?GEOM.oxb:0,c=[ox+L.x,L.y];drag={L,m,q:h?h.dataset.h:'m',ox:L.x-p.x,oy:L.y-p.y,c,d0:Math.hypot(p.x-c[0],p.y-c[1])||1,s0:L.s};lienzo.setPointerCapture(e.pointerId);if(!h&&SEL!==L.id||TAB!=='graficos'){SEL=L.id;TAB='graficos';renderInsp();drawSel()}e.preventDefault();return}
  if(!svg.contains(e.target))return;const zg=e.target.closest('[data-z]');SEL=null;drawSel();if(zg&&zg.dataset.z){ZONA=zg.dataset.z;TAB='color';renderInsp()}else if(TAB==='graficos')renderInsp()});
lienzo.addEventListener('pointermove',e=>{if(!drag)return;const{L,q,c}=drag,p=punto(e,drag.m);drag.mov=true;
  if(q==='s')L.s=Math.max(.05,Math.min(4,Math.round(drag.s0*Math.hypot(p.x-c[0],p.y-c[1])/drag.d0*100)/100));
  else if(q==='r'){let r=Math.round(Math.atan2(p.x-c[0],c[1]-p.y)*180/Math.PI);const n=Math.round(r/45)*45;L.r=Math.abs(r-n)<4?n:r;if(L.r===-180)L.r=180;L.u='libre'}
  else{const x=Math.round(p.x+drag.ox);L.x=Math.abs(x-MED)<6?MED:Math.max(0,Math.min(VW,x));L.y=Math.max(0,Math.min(GEOM.h,Math.round(p.y+drag.oy)));L.u='libre'}
  const el=$(`[data-layer="${L.id}"]`);if(el)el.setAttribute('transform',`translate(${L.x} ${L.y}) rotate(${L.r||0}) scale(${L.s})`);drawSel()});
const soltar=()=>{const m=drag&&drag.mov;drag=null;if(m){push();render();renderInsp()}};lienzo.addEventListener('pointerup',soltar);lienzo.addEventListener('pointercancel',soltar);
/* Soltar archivos: sobre la prenda quedan puestos donde cayeron; en cualquier otro lado van a la biblioteca. */
const conArchivos=e=>e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
addEventListener('dragover',e=>{if(conArchivos(e)){e.preventDefault();document.body.classList.add('soltando')}});addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('soltando')});
addEventListener('drop',async e=>{if(!conArchivos(e))return;e.preventDefault();document.body.classList.remove('soltando');const fs=[...e.dataTransfer.files],svg=$('#canvas>svg'),p=svg&&lienzo.contains(e.target)?punto(e,svg.getScreenCTM().inverse()):null;
  if(fs.length===1&&/\.(json|zip)$/i.test(fs[0].name)){try{await abrirArchivo(fs[0])}catch(_){toast('Ese archivo no es un proyecto ni un pack de este estudio')}return}
  const a=await subir(fs);TAB='graficos';if(p&&a.length===1){const B=p.x>GEOM.rx+GEOM.w/2;ponerImagen(a[0].id,{u:'libre',side:B?'B':'F',x:Math.round(p.x-(B?GEOM.oxb:0)),y:Math.round(p.y)})}else renderInsp()});
document.addEventListener('keydown',e=>{const libre=!/input|textarea|select/i.test(document.activeElement.tagName)&&!$('#hoja').open,k=e.key;
  if((e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(k)&&libre){e.preventDefault();e.shiftKey||k.toLowerCase()==='y'?redo():undo()}
  else if(!libre||!capa(SEL))return;
  else if(k==='Delete'||k==='Backspace'){e.preventDefault();ST.layers=ST.layers.filter(l=>l.id!==SEL);SEL=null;cambio()}
  else if(k==='Escape'){SEL=null;renderInsp();drawSel()}
  else if(k.startsWith('Arrow')&&capa(SEL).type!=='tile'){e.preventDefault();const L=capa(SEL),n=e.shiftKey?10:1;L.x+=k==='ArrowRight'?n:k==='ArrowLeft'?-n:0;L.y+=k==='ArrowDown'?n:k==='ArrowUp'?-n:0;L.u='libre';render();pushSoon()}});
