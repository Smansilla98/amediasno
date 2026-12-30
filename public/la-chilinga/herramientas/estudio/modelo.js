/* ===== Del dibujo al 3D: arma lo que necesita la página para mostrar y publicar la variante actual ===== */

/* Molde cosido que corresponde a este corte, o nada si el corte no tiene uno: ahí el volumen sale de la silueta. */
function moldeDe(){const it=ITEMS[ST.item],p=curP(),pk=p.pockets||[],es=(v,...l)=>l.includes(v);
  const FIJAS=['cuello','capucha','puños','ruedo','cintura','tapeta','cinta'];
  if(zonas().some(z=>FIJAS.includes(z)&&zone(z).pat)||visibles().some(l=>FIJAS.includes(l.zona)))return'';
  if(it.g==='top'){if(p.quilt||p.tape||p.sash||p.vent||p.yoke||p.racer||p.flare>10||es(p.sstyle,'puff','raglan')||!es(p.len,'regular','hip','crop'))return'';
    const liso=!p.hood&&!pk.length&&p.front==='none',red=es(p.neck,'crew','round');
    if(p.len==='crop')return p.sleeve==='none'&&p.strap!=='thin'&&liso&&es(p.neck,'crew','round','v','scoop')?'top':'';
    if(p.sleeve==='none')return p.strap!=='thin'&&liso&&es(p.neck,'crew','round','v','scoop')&&es(p.hem,'straight','raw')?'musculosa':'';
    if(p.sleeve==='short')return liso&&red&&es(p.hem,'straight','raw')&&es(p.cuff,'plain','raw')?'camiseta':'';
    if(p.sleeve!=='long')return'';
    if(p.cuff==='rib'&&p.hem==='rib'){if(liso&&red)return'buzo';if(p.cap==='classic'&&p.front==='none'&&pk.join()==='kangaroo')return'hoodie';if(!p.hood&&es(p.neck,'funnel','mock')&&p.front==='zip'&&es(pk.join(),'','welt'))return'campera'}
    return!p.hood&&es(p.neck,'funnel','mock')&&es(p.front,'zip','hidden')&&p.cuff==='elastic'&&es(p.hem,'straight','elastic')&&es(pk.join(),'','welt')?'impermeable':''}
  if(it.g==='bottom'){if(!es(p.waist,'elastic','drawcord')||es(p.fit,'legging','wide')||p.crease||p.knee||p.fly||pk.some(k=>k!=='slant'))return'';
    if(es(p.len,'short','bermuda'))return p.cuff==='plain'?'short':'';if(es(p.len,'full','ankle'))return es(p.cuff,'rib','elastic')?'pantalon':es(p.cuff,'plain','zip')?'recto':''}
  return''}

const abrirSVG=(x,y,w,h,px,c)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${px}" height="${Math.round(px*h/w)}"><style>${tipografias()}</style><defs>${defsSVG(1)}</defs>${c}</svg>`;
async function aLienzo(s){const im=await cargar('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s));if(im.decode)await im.decode().catch(()=>{});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);return c}
const vacio=c=>{const m=document.createElement('canvas');m.width=m.height=96;const x=m.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,96,96);return!x.getImageData(0,0,96,96).data.some((v,i)=>i%4===3&&v)};
const bytes=async c=>new Uint8Array(await(await aBlob(c,'image/webp',.9)).arrayBuffer());

/* Sólo lo impreso de un panel, sin recortar por la silueta: el recorte lo hace el molde del 3D. */
function impresoSVG(side,panel){const g=GEOM,H=g.h,full=`x="${-SOB}" width="${VW+2*SOB}" height="${H}"`,pinta=z=>ST.zones[z]&&ST.zones[z].pat?`<rect ${full} fill="url(#pt-${zkey(z)})"/>`:'',ls=visibles().filter(L=>(L.type==='tile'?L.side==='A'||L.side===side:L.side===side)&&(!L.zona||L.zona===panel||panel==='cuerpo'&&L.zona!=='mangas'));
  let s=ls.some(L=>L.bl!=='normal')?`<rect ${full} fill="${zone(panel).c}"/>`:'';s+=pinta(panel);
  if(panel==='cuerpo')for(const q of g[side].parts.filter(q=>q.z==='franja'))s+=`<g transform="translate(${OXG} 0)"><path d="${q.d}" fill="${zone('franja').c}"/>${zone('franja').pat?`<path d="${q.d}" fill="url(#pt-${zkey('franja')})"/>`:''}</g>`;
  for(const L of ls){const otra=L.zona&&L.zona!==panel,m=`mk-${L.id}`;if(otra)s+=`<mask id="${m}" maskUnits="userSpaceOnUse" x="${-SOB}" y="0" width="${VW+2*SOB}" height="${H}"><g transform="translate(${OXG} 0)">${g[side].parts.filter(q=>q.z===L.zona).map(q=>`<path d="${q.d}" fill="#fff"/>`).join('')}</g></mask>`;
    s+=`<g${otra?` mask="url(#${m})"`:''} style="${L.bl!=='normal'?`mix-blend-mode:${L.bl};`:''}opacity:${L.op??1}">${L.type==='tile'?tramaSVG(L,side,H,1):layerSVG(L,1)}</g>`}
  return s}

const PARTE3D={cuerpo:'cuerpo',mangas:'mangas',cuello:'cuello',puños:'ribete',ruedo:'ribete',capucha:'capucha',bolsillo:'bolsillo',cierre:'cierre',cordón:'cordon',cintura:'cuello'};
const GRUPO3D={tops:'Camisetas',outer:'Camperas',knit:'Buzos',bottoms:'Shorts y pantalones'},FINO={scarf:.2,apron:.14,tote:.45,gloves:.5,cap:1.5,bucket:1.6,beanie:1.35,duffel:1.4,backpack:1.2};

/* Todo en centímetros: x desde el eje, y desde el hombro (o la cintura) hacia abajo. */
async function armar3D(){const it=ITEMS[ST.item],img={},cm=v=>Math.round(v*100)/100,st=ST,bl=BL;
  const pedidos=[],r=con(st,bl,()=>{const g=GEOM,e=g.ppc,base=g.ny||g.Y0||0,pl=(x,y,w,a)=>({x:cm((x-MED)/e),y:cm((y-base)/e),w:cm(w/e),h:cm(a/e)}),zs=zonas(),main=g.F.parts.find(q=>q.main),color=zone(main?main.z:zs[0]).c;
    const x0=g.rx-10,w=VW-2*x0,y0=g.y0,a=g.h-y0;for(const[s,n]of[['F','frente'],['B','espalda']])pedidos.push(['dib-'+n,abrirSVG(x0,y0,w,a,1400,viewSVG(s,0,{vista:'foto',suelto:1,liso:1,ex:1}))]);
    const o={tipo:it.n,grupo:GRUPO3D[it.cat]||(it.g==='bottom'?'Shorts y pantalones':it.g==='top'?'Camisetas':'Más prendas'),tela:MATS[ST.mat].n+', '+MATS[ST.mat].g,tecnica:[...new Set(visibles().map(L=>(TECNICAS.find(t=>t[0]===L.tec)||[])[1]).filter(Boolean))].join(' y ')||'Sin estampa',material:{id:ST.mat,textura:ST.tex,brillo:ST.bri,arrugas:ST.arr},tabla:{camisetas:'camiseta',camperas:'campera',croptop:'top',numerico:'numerico'}[ST.tab]||'',color,
      dibujo:{...pl(x0,y0,w,a),abre:(g.abre||[]).map(b=>b.map(([x,y])=>[cm(x/e),cm((y-base)/e)])),grosor:FINO[ST.p.type]||1,brillo:Math.min(1,MATS[ST.mat].sh*ST.bri),interior:interiorColor(g.F),liso:true},molde:null};
    const m=moldeDe();if(m){const top=it.g==='top',col={};for(const z of zs)if(PARTE3D[z]&&!col[PARTE3D[z]])col[PARTE3D[z]]=zone(z).c;if(col.bolsillo===col.cuerpo)delete col.bolsillo;
      const W=(top?Math.max(g.W,g.hx):g.Ox)+34,y=base-24,al=(top?g.H:g.hy)-y+30;for(const[s,n]of[['F','frente'],['B','espalda']])pedidos.push(['est-cuerpo-'+n,abrirSVG(MED-W,y,2*W,al,1500,impresoSVG(s,'cuerpo'))]);
      const M={prenda:m,colores:col,ancho:cm((top?g.W:g.Ox)/e),largo:cm(((top?g.H:g.hy)-base)/e),cuerpo:pl(MED-W,y,2*W,al)};
      if(g.manga&&zs.includes('mangas')){const ex=g.manga.eje,X=ex[1][0]+g.manga.cw+20;for(const[s,n]of[['F','frente'],['B','espalda']])pedidos.push(['est-mangas-'+n,abrirSVG(MED-X,y,2*X,al,1800,impresoSVG(s,'mangas'))]);M.mangas={...pl(MED-X,y,2*X,al),eje:ex.map(([x,y])=>[cm(x/e),cm((y-base)/e)])}}
      o.molde=M}
    return o});
  for(const[n,s]of pedidos){const c=await aLienzo(s);if(n.startsWith('est-')&&vacio(c))continue;img[n]=await bytes(c)}
  const b={...clone(BL),av:0,va:[clone(BL.va[BL.av])]},doc={v:2,n:b.va[0].n,ab:0,bl:[b]};
  return{nombre:b.va[0].n==='Base'?it.n:b.va[0].n,...r,imagenes:img,proyecto:JSON.stringify({app:'chilinga-estudio',v:2,doc,archivos:archivosDe([b]).map(({id,n,data})=>({id,n,data}))})}}

async function ver3D(btn,publicar){if(window.parent===window)return toast('El 3D se abre desde la página del estudio');btn.disabled=true;toast('Armando el 3D…');try{const d=await armar3D();parent.postMessage({t:'estudio:3d',publicar,...d},'*')}catch(e){console.error(e);toast('No se pudo armar el 3D. Probá de nuevo')}finally{btn.disabled=false}}
ACC.ver3d=b=>ver3D(b,false);ACC.publicar=b=>ver3D(b,true);
addEventListener('message',async e=>{if(e.source!==parent||!e.data)return;if(e.data.t==='estudio:rol'){ADMIN=!!e.data.admin;ponerRol()}
  if(e.data.t==='estudio:cargar'&&typeof e.data.proyecto==='string')try{while(!listo)await new Promise(r=>setTimeout(r,50));await abrirArchivo(new File([e.data.proyecto],'prenda.json'))}catch(x){console.error(x);toast('No se pudo abrir el diseño de esa prenda')}});

/* ---------- Quien visita: sin descargas, con lo que arma guardado junto a sus datos y la pantalla tapada al capturar ---------- */
function ponerRol(){$$('[data-a="publicar"],[data-tab="exportar"],#hojaBajar').forEach(b=>b.hidden=!ADMIN);document.documentElement.classList.toggle('admin',ADMIN);if(!ADMIN&&TAB==='exportar'){TAB='prenda';renderInsp()}renderCat()}
ponerRol();
let iT=0;
function avisarInteres(){if(ADMIN||!DENTRO)return;clearTimeout(iT);iT=setTimeout(async()=>{try{const b=await aBlob(await lienzoDe(ST,BL,{vista:'foto',bg:'studio',w:1000}),'image/jpeg',.82);parent.postMessage({t:'estudio:interes',nombre:ITEMS[ST.item].n,foto:await b.arrayBuffer()},'*')}catch(e){console.error(e)}},3000)}
const eligiendo=()=>/^(color|file|select-one)$/.test(document.activeElement?.type||'');
const avisarFoco=()=>{if(!ADMIN&&DENTRO)parent.postMessage({t:'estudio:foco',eligiendo:eligiendo()},'*')};
addEventListener('blur',avisarFoco);addEventListener('focus',avisarFoco);
const alCapturar=e=>{if(ADMIN||!DENTRO)return;const o=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),g=o&&(k==='p'||k==='s');if(e.type==='keyup'&&k!=='printscreen')return;if(g)e.preventDefault();if(g||k==='printscreen'||(e.metaKey&&e.shiftKey))parent.postMessage({t:'estudio:captura'},'*')};
addEventListener('keydown',alCapturar,true);addEventListener('keyup',alCapturar,true);
addEventListener('contextmenu',e=>{if(!ADMIN&&e.target.closest('svg,img,canvas,#canvas'))e.preventDefault()});
