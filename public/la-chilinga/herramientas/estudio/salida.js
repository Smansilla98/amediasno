/* ===== Prompt, fichas, exportación, hoja de contacto, abrir y guardar ===== */

/* ---------- Descripción en inglés ---------- */
const TELA_EN={jersey:'cotton jersey',fleece:'heavy fleece',linen:'linen',twill:'grafa twill',lycra:'lycra',nylon:'ripstop nylon',leather:'pebbled leather',denim:'denim',pique:'cotton piqué',polar:'sherpa fleece',poplin:'poplin',poly:'sports polyester',mesh:'athletic mesh',french:'french terry',rib:'rib-knit',knit:'chunky knit',satin:'satin',wool:'wool',canvas:'canvas'};
const opEN=(o,v)=>(o.o.find(x=>x[0]===v)||[])[2]||'',limpiar=s=>s.replace(/\s+/g,' ').trim(),lista=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
function describirTop(p,nom){const f=k=>TOPO.find(o=>o.k===k),en=(k,v=p[k])=>v===undefined?'':opEN(f(k),v),cap=CONCAP.has(p.cap),man=p.sleeve!=='none',con=[];
  if(!cap&&/hood/i.test(nom))nom=nom.replace(/hooded\s*/i,'').replace(/hoodie/i,'sweatshirt');
  con.push(cap?en('cap'):en('neck'));if(p.cap==='hidden')con.push(en('cap'));
  con.push(man?limpiar(`${p.sstyle&&p.sstyle!=='set'?en('sstyle')+' ':''}${en('sleeve')} sleeves with ${en('cuff')||'stitched hems'}`):`no sleeves${p.strap?' ('+en('strap')+')':''}`);
  for(const k of p.pockets||[])con.push(opEN(f('pockets'),k));if(!(p.pockets||[]).length)con.push('no pockets');
  if(p.front&&p.front!=='none')con.push(en('front')+(p.nbtn&&['buttons','snap','double'].includes(p.front)?` with exactly ${p.nbtn} ${p.front==='snap'?'snaps':'buttons'}`:''));
  if(p.hem&&p.hem!=='none')con.push(en('hem'));for(const[k,,e]of f('x').o)if(p[k])con.push(e);if(p.flare>20)con.push('flared hem');
  return limpiar(`${en('fit')} ${en('len')} ${nom} with ${lista(con.filter(Boolean))}`)}
function describirBajo(p,nom){const f=k=>BOTO.find(o=>o.k===k),en=k=>p[k]===undefined?'':opEN(f(k),p[k]),con=[en('waist'),en('cuff'),...(p.pockets||[]).map(k=>opEN(f('pockets'),k)),...f('x').o.filter(x=>p[x[0]]).map(x=>x[2])].filter(Boolean);
  return limpiar(`${en('fit')} ${en('rise')} ${en('len')} ${nom}${con.length?' with '+lista(con):''}`)}
/* Si se cambió la tela, el nombre de la prenda no puede seguir diciendo la anterior. */
function nombreEN(){const it=ITEMS[ST.item],re=/\b(heavy grafa twill|linen|denim|leather|fleece|cotton|nylon|knit(ted)?|satin|wool|canvas|jersey|mesh|lycra|jean|piqué|pique)\b\s*/gi;let n=it.en;if(ST.mat!==it.mat||/grafa|linen|leather/i.test(n)){const m=n.replace(re,'').trim();n=m||'garment'}const t=TELA_EN[ST.mat];return n.toLowerCase().includes(t.split(' ').pop())?n:`${t} ${n}`}
function descripcion(){const it=ITEMS[ST.item],p=ST.p,n=nombreEN();if(it.g==='top')return describirTop(p,n);if(it.g==='bottom'||it.g==='overall')return describirBajo(p,n);if(it.g==='set')return`${n}, made of a ${describirTop({sstyle:'set',...p.top},'top')} and a matching ${p.bottomGen==='skirt'?'skirt':describirBajo(p.bottom,'bottom')}`;
  if(it.g==='jump'||it.g==='dress')return describirTop({...p,len:'regular'},n)+', '+OPTDEF[it.g].filter(o=>o.gr==='Piernas'||o.gr==='Falda').flatMap(o=>o.t==='flags'?o.o.filter(x=>p[x[0]]).map(x=>x[2]):[opEN(o,p[o.k])+(o.k==='slen'?' skirt length':o.k==='shape'?' skirt':'')]).filter(Boolean).join(', ');
  const c=optsDe().flatMap(o=>o.t==='flags'?o.o.filter(x=>p[x[0]]).map(x=>x[2]):[opEN(o,p[o.k])]).filter(Boolean);return n+(c.length?', '+c.join(', '):'')}
const COLOR_EN={Celeste:'sky blue',Naranja:'orange',Verde:'green',Hueso:'bone white','Negro mate':'matte black','Verde botella':'bottle green',Borravino:'burgundy',Rojo:'red','Azul marino':'navy blue',Azul:'royal blue',Violeta:'purple','Marrón':'brown',Blanco:'white',Arena:'sand',Gris:'grey',Grafito:'graphite grey',Amarillo:'yellow'};
const hexN=h=>{const n=COLOR_EN[colorN(h)];return h.toUpperCase()+(n?` (${n})`:'')};
const visibles=()=>ST.layers.filter(l=>!l.hide&&(l.aid===undefined||activo(l.aid)));
/* Medidas respecto del eje y del borde superior de la prenda. */
function posicion(L){const e=ppcDe(L),cx=(L.x-MED)/e,y0=GEOM.abajo&&L.y>GEOM.abajo.y-20?GEOM.abajo.y:GEOM.ny||GEOM.Y0||GEOM[L.side==='A'?'F':L.side].top||0;return{x:Math.round(cx*10)/10,y:Math.round((L.y-y0)/e*10)/10}}
function dondeEN(L){if(L.type==='tile')return{A:'all over front and back',F:'all over the front',B:'all over the back'}[L.side];if(L.u!=='libre')return LUGARES[L.u][1];const p=posicion(L),q=Math.abs(p.x)<1.5?'centered':`${Math.abs(p.x).toFixed(0)} cm toward the wearer's ${(p.x>0)===(L.side==='F')?'left':'right'}`;return`${L.side==='F'?'front':'back'}, ${q}, ${p.y.toFixed(0)} cm below the top edge`}
function prompt(){const it=ITEMS[ST.item],lat=!!GEOM.side,acc=it.g==='acc',V=lat?['OUTER SIDE','INNER SIDE']:['FRONT','BACK'],m=MATS[ST.mat],ar=nombresArchivo(),arr=ST.arr<.5?', freshly pressed with minimal creasing':ST.arr>1.4?', with pronounced natural creasing':'',bri=ST.bri<.5?', sheen reduced to fully matte':ST.bri>1.4&&m.sh?', slightly stronger sheen':'';
  const desc=L=>{const[w,h]=medida(L),t=(TECNICAS.find(x=>x[0]===L.tec)||TECNICAS[0])[2],rot=L.r&&L.u==='libre'&&L.type!=='tile'?`, rotated ${L.r}°`:'',op=L.op<.97?`, ${Math.round(L.op*100)}% opacity`:'',f=(L.zona&&ZL[L.zona]?`, only visible on the ${ZL[L.zona][1]}: it runs off the panel and is cut at the seams`:'')+(L.bl==='normal'?'':`, ${L.bl} blend with the fabric`),ti=L.tint?`, printed in a single flat ink ${hexN(tinta(L.tint))}`:'';
    if(L.type==='tile')return`Attach ${ar[L.aid]} -> repeated pattern ${dondeEN(L)}: each motif about ${L.tam} cm wide, ${L.sep} cm apart, ${L.alt?'staggered rows':'straight grid'}${L.r?`, grid rotated ${L.r}°`:''}${ti}; ${t}${op}${f}`;
    const tam=`about ${w.toFixed(1)} × ${h.toFixed(1)} cm`;
    if(L.type==='image')return`Attach ${ar[L.aid]} -> ${dondeEN(L)}: ${tam}${rot}${ti}; ${t}${op}${f}`;
    if(L.type==='band')return`${L.n} ${L.dir==='h'?'horizontal':'vertical'} color bands on the ${dondeEN(L)}: each ${(L.bw*L.s/ppcDe(L)).toFixed(1)} cm wide, colors in order ${L.cols.slice(0,L.n).map(c=>hexN(tinta(c))).join(', ')}${rot}${op}`;
    return`${L.type==='number'?'Number':'Text'} "${L.txt}" -> ${dondeEN(L)}: ${tam}, lettering style "${L.font}" exactly as drawn in the attached mockup, color ${hexN(tinta(L.c))}${L.sw?`, outline ${hexN(tinta(L.sc))}`:''}${L.curve?', set on a curve':''}${rot}; ${t}${op}${f}`};
  const ls=visibles(),color=zonas().map(z=>{const o=zone(z),p=o.pat;return`${ZL[z][1]} ${hexN(o.c)}${p?p.type==='tile'?` with ${ar[p.aid]} repeated over it`:` with ${(PATS.find(x=>x[0]===p.type)||[])[2]} in ${hexN(p.c2||shade(o.c,lum(o.c)>.5?-.25:.3))}`:''}`}).join('; ');
  const adj=[`${slug(DOC.n)}-foto.png (reference mockup)`,`${slug(DOC.n)}-plano.png (technical drawing with measurements)`,...new Set(ls.filter(l=>l.aid).map(l=>ar[l.aid]).concat(zonas().map(z=>zone(z).pat).filter(p=>p&&p.type==='tile').map(p=>ar[p.aid])).filter(Boolean))];
  return`Real commercial catalog photograph of a physical garment, not a 3D render, illustration or flat drawing.

BRAND CONTEXT: made by A Medias No (the base brand) for La Chilinga, a drum school in Argentina. This is context only: show a brand name or logo only where an attached artwork or a listed text places it.

GARMENT: ${descripcion()}. Block: "${BL.n}", variant "${BL.va[BL.av].n}".

COMPOSITION: one single image with the SAME product shown twice, side by side at the same scale and height: ${V[0]} view on the left, ${V[1]} view on the right, both complete and upright${acc||lat?'':', each on an invisible ghost mannequin with natural body volume and visible inner neck or waistband depth'}. Seamless background from #FFFFFF to #F7F7F7, soft diffuse studio light, soft floating shadow on the floor under each item. No people, hangers, props or overlaid text.

FABRIC PHYSICS: ${m.en}${bri}${arr}. Real stitched seams${m.doble?' with double topstitching':''}${ST.stitch?`, topstitch thread ${hexN(ST.stitch)}`:''}. No plastic, waxy or over-smoothed surfaces.

COLORS BY AREA (exact hex): ${color}. Hardware is matte, never shiny metal.

GRAPHICS AND PLACEMENT (left/right are the wearer's):
${ls.length?ls.map(l=>'- '+desc(l)).join('\n'):'- None: plain garment, no logos, text or prints.'}

MEASUREMENTS: ${GEOM.cot.length?GEOM.cot.map(c=>`${({Pecho:'chest',Largo:'length',Ruedo:'hem',Hombros:'shoulders',Cuello:'neck',Manga:'sleeve',Cintura:'waist',Tiro:'rise',Entrepierna:'inseam',Botamanga:'leg opening'})[c.l]||c.l} ${c.cm} cm`).join(', '):'follow the proportions of the technical drawing'} (garment laid flat${ST.tab&&TABLAS[ST.tab].cm?', size '+ST.ta:''}).

ATTACHED FILES: ${adj.join('; ')}.

STRICT RULES: place every attached artwork exactly as supplied. Do not redraw, deform, stretch, recolor beyond the ink stated, translate, complete or reinterpret any logo or lettering. Do not add, remove, move or resize elements. No third-party logos or brand marks, and no stripes other than the ones listed above. The print follows the folds of the fabric naturally.`}

/* ---------- Ficha técnica ---------- */
const opES=(o,v)=>(o.o.find(x=>x[0]===v)||[])[1]||null;
function componentes(){const it=ITEMS[ST.item],p=ST.p;const top=(q)=>{const f=k=>TOPO.find(o=>o.k===k),n=k=>q[k]===undefined?null:opES(f(k),q[k]),cap=CONCAP.has(q.cap),man=q.sleeve!=='none';
    return{fit:n('fit'),largo:n('len'),cuello:cap?'Con capucha':n('neck'),mangas:man?{largo:n('sleeve'),construccion:n('sstyle')||'Montada',puno:n('cuff')}:{largo:'Sin mangas',breteles:n('strap')},cierre:{tipo:n('front')||'Cerrado',botones:['buttons','snap','double'].includes(q.front)?q.nbtn||'Automático':null},capucha:n('cap')||'Sin capucha',bolsillos:(q.pockets||[]).map(k=>opES(f('pockets'),k)).filter(Boolean),ruedo:n('hem'),detalles:f('x').o.filter(x=>q[x[0]]).map(x=>x[1])}};
  const baj=q=>{const f=k=>BOTO.find(o=>o.k===k),n=k=>q[k]===undefined?null:opES(f(k),q[k]);return{fit:n('fit'),tiro:n('rise'),largo:n('len'),botamanga:n('cuff'),cintura:n('waist'),bolsillos:(q.pockets||[]).map(k=>opES(f('pockets'),k)).filter(Boolean),detalles:BOTO.find(o=>o.t==='flags').o.filter(x=>q[x[0]]).map(x=>x[1])}};
  if(it.g==='top')return top(p);if(it.g==='bottom'||it.g==='overall')return baj(p);if(it.g==='set')return{arriba:top(p.top),abajo:p.bottomGen==='skirt'?{tipo:'Falda'}:baj(p.bottom)};
  const o=['jump','dress'].includes(it.g)?top(p):{};delete o[it.g==='jump'||it.g==='dress'?'largo':''];for(const x of optsDe())if(!TOPO.includes(x))o[sinTilde(x.l).replace(/ /g,'_')]=x.t==='flags'?x.o.filter(y=>p[y[0]]).map(y=>y[1]):opES(x,p[x.k]);return o}
const tallesDe=()=>{const t=TABLAS[ST.tab];return t?{tabla:t.n,talle_dibujado:ST.ta,nota:t.nota||null,filas:t.t.map(k=>({talle:k,...(t.cm?Object.fromEntries(Object.entries(t.cm).map(([c,v])=>[c==='Pecho'?'ancho':c.toLowerCase(),v[k]])):{equivale_a:t.ref[k]})}))}:null};
function ficha(){const it=ITEMS[ST.item],m=MATS[ST.mat],ar=nombresArchivo();return{app:'chilinga-estudio',tipo:'ficha',v:2,marca:'A Medias No',cliente:'La Chilinga',proyecto:DOC.n,bloque:{id:BL.id,nombre:BL.n,color:BL.c.toUpperCase(),numero:BL.num,escudo:ar[BL.esc]||null},variante:{id:BL.va[BL.av].id,nombre:BL.va[BL.av].n},prenda:{id:it.id,nombre:it.n,rubro:it.catL,...componentes()},
  material:{id:ST.mat,nombre:m.n,gramaje:m.g,textura:ST.tex,brillo:ST.bri,arrugas:ST.arr,pespunte:ST.showStitch?(ST.stitch?ST.stitch.toUpperCase():'Al tono'):'Oculto',pespunte_doble:!!m.doble},
  colores:zonas().map(z=>{const o=zone(z),p=o.pat;return{zona:ZL[z][0],hex:o.c.toUpperCase(),nombre:colorN(o.c)||null,trama:p?{tipo:(PATS.find(x=>x[0]===p.type)||[])[1],color:p.type==='tile'?null:(p.c2||shade(o.c,lum(o.c)>.5?-.25:.3)).toUpperCase(),archivo:p.type==='tile'?ar[p.aid]||null:null,tamano:p.size,angulo:p.angle}:null}}),
  talles:tallesDe(),
  medidas_cm:Object.fromEntries(GEOM.cot.map(c=>[c.l.toLowerCase(),c.cm])),
  graficos:visibles().map(L=>{const[w,h]=medida(L);return{tipo:{text:'texto',number:'número',image:'imagen',band:'franjas',tile:'trama'}[L.type],contenido:L.txt??null,archivo:L.aid?ar[L.aid]:null,tipografia:L.font||null,lado:{F:'Frente',B:'Espalda',A:'Frente y espalda'}[L.side],ubicacion:donde(L),posicion_cm:L.type==='tile'?null:posicion(L),ancho_cm:Math.round(w*10)/10,alto_cm:Math.round(h*10)/10,escala:L.s,rotacion:L.r,opacidad:L.op,separacion_cm:L.type==='tile'?L.sep:null,tecnica:(TECNICAS.find(x=>x[0]===L.tec)||[])[1],fusion:(FUSION.find(x=>x[0]===L.bl)||[])[1],tinta:L.type==='band'?L.cols.slice(0,L.n).map(c=>tinta(c).toUpperCase()):(tinta(L.c||L.tint)||'').toUpperCase()||'Original',resolucion_dpi:L.aid?dpi(L):null}})}}
const plano=(o,pre='')=>Object.entries(o).flatMap(([k,v])=>{if(v===null||v===undefined||Array.isArray(v)&&!v.length)return[];const n={fit:'Calce',puno:'Puño',construccion:'Construcción'}[k]||(k[0].toUpperCase()+k.slice(1)).replace(/_/g,' ');return Array.isArray(v)?[`${pre}${n}: ${v.join(', ')}`]:typeof v==='object'?plano(v,`${pre}${n}, `):[`${pre}${n}: ${v}`]});
function fichaTexto(f=ficha()){const{id,nombre,rubro,...comp}=f.prenda;return[`# ${f.proyecto}`,`Marca: ${f.marca}. Para: ${f.cliente}`,`Bloque: ${f.bloque.nombre}. Variante: ${f.variante.nombre}`,'','## Prenda',`${nombre} (${rubro})`,...plano(comp),'','## Tela',`${f.material.nombre}, ${f.material.gramaje}`,`Pespunte: ${f.material.pespunte}${f.material.pespunte_doble?', doble':''}`,'',`## Medidas en cm, prenda apoyada${f.talles&&f.talles.filas[0].ancho?', talle '+f.talles.talle_dibujado:' (calculadas)'}`,...(f.medidas_cm&&Object.keys(f.medidas_cm).length?Object.entries(f.medidas_cm).map(([k,v])=>`${k[0].toUpperCase()+k.slice(1)}: ${coma(v)}`):['Sin medidas para esta prenda']),...(f.talles?['',`## Tabla de talles: ${f.talles.tabla}`,...f.talles.filas.map(({talle,...m})=>`${talle}: ${Object.entries(m).map(([k,v])=>`${k.replace(/_/g,' ')} ${v}`).join(', ')}`),...(f.talles.nota?[f.talles.nota]:[])]:[]),'','## Colores',...f.colores.map(c=>`${c.zona}: ${c.hex}${c.nombre?' '+c.nombre:''}${c.trama?`, ${c.trama.tipo.toLowerCase()} ${c.trama.color||c.trama.archivo||''}`:''}`),'','## Gráficos',...(f.graficos.length?f.graficos.map(g=>`${g.archivo||g.contenido||g.tipo}: ${g.ubicacion}, ${coma(g.ancho_cm)} × ${coma(g.alto_cm)} cm, ${g.tecnica}, tinta ${Array.isArray(g.tinta)?g.tinta.join(' '):g.tinta}${g.posicion_cm?` (x ${coma(g.posicion_cm.x)}, y ${coma(g.posicion_cm.y)} cm)`:''}`):['Sin gráficos'])].join('\n')}

/* ---------- Imágenes ---------- */
/* Rasteriza el estado indicado sin tocar lo que hay en pantalla. */
async function lienzoDe(st,bl,o){const h=con(st,bl,()=>GEOM.h);if(o.vista==='foto')await arrugas(st.mat,h,st.bri).lista.catch(()=>{});
  const s=con(st,bl,()=>svgString({...o,ex:1})),im=await cargar('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s));if(im.decode)await im.decode().catch(()=>{});
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);return c}
const aBlob=(c,t='image/png',q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('lienzo')),t,q));
const ANCHO=2760;
const FOTO={vista:'foto',bg:'studio',w:ANCHO},PLANO={vista:'plano',bg:'#fff',rotulos:1,cotas:1,guias:1,margen:0,w:ANCHO};
function bajar(n,b){const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
async function exportar(k,b){const n=slug([DOC.n,BL.n,BL.va[BL.av].n].join(' ')),extra=$('#conGuias')?.checked?{cotas:1,guias:1,rotulos:1}:{};b.disabled=true;toast('Preparando la descarga…');
  try{if(k==='png'||k==='pngT')bajar(`${n}-foto${k==='png'?'':'-sin-fondo'}.png`,await aBlob(await lienzoDe(ST,BL,{...FOTO,...extra,bg:k==='png'?'studio':null})));
    else if(k==='plano')bajar(`${n}-plano.png`,await aBlob(await lienzoDe(ST,BL,{...PLANO,margen:UI.margen})));
    else if(k==='svg'){await arrugas(ST.mat,GEOM.h,ST.bri).lista;bajar(`${n}.svg`,new Blob([svgString({vista:'foto',ex:1,...extra})],{type:'image/svg+xml'}))}
    else if(k==='pdf')bajar(`${n}-ficha.pdf`,await pdf(ST,BL));
    else if(k==='fjson')bajar(`${n}-ficha.json`,new Blob([JSON.stringify(ficha(),null,2)],{type:'application/json'}));
    else if(k==='json')bajar(`${slug(DOC.n)}.json`,new Blob([JSON.stringify({app:'chilinga-estudio',v:2,doc:DOC,archivos:archivosDe(DOC.bl).map(({id,n,data})=>({id,n,data}))})],{type:'application/json'}));
    else if(k==='adj'){const ar=nombresArchivo(),l=[...ST.layers.map(x=>x.aid),...zonas().map(z=>zone(z).pat?.aid)].filter(Boolean),p=slug(DOC.n);bajar(`${n}-adjuntos.zip`,await zip([[`${p}-foto.png`,await aBlob(await lienzoDe(ST,BL,FOTO))],[`${p}-plano.png`,await aBlob(await lienzoDe(ST,BL,PLANO))],['prompt.txt',prompt()],...[...new Set(l)].filter(activo).map(i=>[ar[i],deData(activo(i).data)])]))}
    else if(k==='pack')bajar(`pack-${slug(BL.n)}.zip`,await pack());
  }catch(e){console.error(e);toast('No se pudo generar el archivo. Probá de nuevo')}finally{b.disabled=false}}
const archivosDe=bls=>[...idsUsados(bls)].filter(i=>!i.startsWith('lib:')).map(activo).filter(Boolean);
async function pack(){const f=[],ar=nombresArchivo(),usados={};for(let i=0;i<BL.va.length;i++){const v=BL.va[i],av=BL.av;let d=slug(v.n,'variante');if(usados[d])d+='-'+(i+1);usados[d]=1;const foto=await lienzoDe(v.st,BL,FOTO),pl=await lienzoDe(v.st,BL,PLANO);let fj,pr;try{BL.av=i;[fj,pr]=con(v.st,BL,()=>[ficha(),prompt()])}finally{BL.av=av}
    f.push([`${d}/foto.png`,await aBlob(foto)],[`${d}/plano.png`,await aBlob(pl)],[`${d}/ficha.json`,JSON.stringify(fj,null,2)],[`${d}/ficha.pdf`,await pdf(v.st,BL,fj,foto,pl)],[`${d}/prompt.txt`,pr])}
  for(const[id,n]of Object.entries(ar))f.push([`archivos/${n}`,deData(activo(id).data)]);
  f.unshift(['pack.json',JSON.stringify({app:'chilinga-estudio',tipo:'pack',v:2,proyecto:DOC.n,bloque:BL,archivos:archivosDe([BL]).map(a=>({id:a.id,n:a.n,archivo:`archivos/${ar[a.id]}`,mime:a.mime}))},null,1)]);return zip(f)}

/* ---------- PDF: dos dibujos y la ficha en texto ---------- */
async function pdf(st,bl,f,foto,pl){f=f||con(st,bl,()=>ficha());foto=foto||await lienzoDe(st,bl,FOTO);pl=pl||await lienzoDe(st,bl,PLANO);
  const jpg=async c=>{const d=document.createElement('canvas'),k=Math.min(1,1800/c.width);d.width=Math.round(c.width*k);d.height=Math.round(c.height*k);const x=d.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,d.width,d.height);x.drawImage(c,0,0,d.width,d.height);return{w:d.width,h:d.height,b:new Uint8Array(await(await aBlob(d,'image/jpeg',.88)).arrayBuffer())}};
  const A=await jpg(foto),B=await jpg(pl),med=document.createElement('canvas').getContext('2d'),W=595,H=842,M=42;
  const tx=(x,y,s,t,neg)=>{const WIN={'–':150,'—':151,'‘':145,'’':146,'“':147,'”':148,'•':149,'…':133,'€':128},l=[...t].map(c=>{const n=c.charCodeAt(0);return WIN[c]||(n<256?n:63)});return`BT /F${neg?2:1} ${s} Tf ${x} ${y.toFixed(1)} Td <${l.map(n=>n.toString(16).padStart(2,'0')).join('')}> Tj ET\n`};
  const partir=(t,s,w)=>{med.font=`${s}px Helvetica,Arial,sans-serif`;const o=[];let l='';for(const p of t.split(' ')){const q=l?l+' '+p:p;if(med.measureText(q).width>w&&l){o.push(l);l=p}else l=q}o.push(l);return o};
  const im=(n,i,y,alto)=>{const k=Math.min((W-2*M)/i.w,alto/i.h),w=i.w*k,h=i.h*k;return[`q ${w.toFixed(1)} 0 0 ${h.toFixed(1)} ${((W-w)/2).toFixed(1)} ${(y-h).toFixed(1)} cm /${n} Do Q\n`,y-h]};
  const pags=[];let[ia,y]=im('I1',A,H-92,350);const[ib]=im('I2',B,y-14,360);pags.push(tx(M,H-54,18,partir(f.proyecto,18,W-2*M)[0],1)+tx(M,H-72,11,partir(`${f.marca} para ${f.cliente}. ${f.prenda.nombre}. ${f.bloque.nombre}, ${f.variante.nombre}`,11,W-2*M)[0])+ia+ib);
  let c='',yy=H-54;for(const l of fichaTexto(f).split('\n').slice(4)){const t=l.startsWith('## ');if(!l){yy-=8;continue}for(const q of partir(t?l.slice(3):l,t?13:10,W-2*M)){if(yy<56){pags.push(c);c='';yy=H-54}c+=tx(M,yy,t?13:10,q,t);yy-=t?19:14.5}}pags.push(c);
  const enc=new TextEncoder(),out=[],off=[];let n=0;const pon=x=>{const u=typeof x==='string'?enc.encode(x):x;out.push(u);n+=u.length},obj=(i,d,b)=>{off[i]=n;pon(`${i} 0 obj\n${d}\n`);if(b){pon('stream\n');pon(b);pon('\nendstream\n')}pon('endobj\n')};pon('%PDF-1.4\n');
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${pags.length}/Kids[${pags.map((_,i)=>`${7+i*2} 0 R`).join(' ')}]>>`);
  for(const[i,q]of[[3,''],[4,'-Bold']])obj(i,`<</Type/Font/Subtype/Type1/BaseFont/Helvetica${q}/Encoding/WinAnsiEncoding>>`);
  for(const[i,g]of[[5,A],[6,B]])obj(i,`<</Type/XObject/Subtype/Image/Width ${g.w}/Height ${g.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${g.b.length}>>`,g.b);
  pags.forEach((p,i)=>{obj(7+i*2,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents ${8+i*2} 0 R/Resources<</Font<</F1 3 0 R/F2 4 0 R>>/XObject<</I1 5 0 R/I2 6 0 R>>>>>>`);const b=enc.encode(p);obj(8+i*2,`<</Length ${b.length}>>`,b)});
  const x=n,N=off.length;pon(`xref\n0 ${N}\n0000000000 65535 f \n${off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(out,{type:'application/pdf'})}

/* ---------- ZIP sin compresión (las imágenes ya vienen comprimidas) ---------- */
const CRC=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0});
const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return~c>>>0};
class Zip{constructor(){this.p=[];this.c=[];this.n=0;this.k=0}
  sumar(nm,u){const N=new TextEncoder().encode(nm),s=crc(u),h=(l,f)=>{const d=new DataView(new ArrayBuffer(l));f(d);return new Uint8Array(d.buffer)},F=new Date(),hr=F.getHours()<<11|F.getMinutes()<<5|F.getSeconds()>>1,fe=(F.getFullYear()-1980)<<9|(F.getMonth()+1)<<5|F.getDate(),com=(d,o)=>{d.setUint16(o,20,true);d.setUint16(o+2,0x800,true);d.setUint16(o+6,hr,true);d.setUint16(o+8,fe,true);d.setUint32(o+10,s,true);d.setUint32(o+14,u.length,true);d.setUint32(o+18,u.length,true);d.setUint16(o+22,N.length,true)};
    const a=h(30,d=>{d.setUint32(0,0x04034b50,true);com(d,4)}),b=h(46,d=>{d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);com(d,6);d.setUint32(42,this.n,true)});this.p.push(a,N,u);this.c.push(b,N);this.n+=30+N.length+u.length;this.k++}
  fin(){const t=this.c.reduce((a,b)=>a+b.length,0),d=new DataView(new ArrayBuffer(22));d.setUint32(0,0x06054b50,true);d.setUint16(8,this.k,true);d.setUint16(10,this.k,true);d.setUint32(12,t,true);d.setUint32(16,this.n,true);return new Blob([...this.p,...this.c,new Uint8Array(d.buffer)],{type:'application/zip'})}}
async function zip(fs){const z=new Zip();for(const[n,x]of fs)z.sumar(n,typeof x==='string'?new TextEncoder().encode(x):new Uint8Array(await x.arrayBuffer()));return z.fin()}
async function unzip(buf){const d=new DataView(buf),u=new Uint8Array(buf),o={};let e=buf.byteLength-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('zip');let n=d.getUint16(e+10,true),p=d.getUint32(e+16,true);if(n>2000)throw new Error('zip');
  while(n--){if(d.getUint32(p,true)!==0x02014b50)throw new Error('zip');const m=d.getUint16(p+10,true),t=d.getUint32(p+20,true),l=d.getUint16(p+28,true),x=d.getUint16(p+30,true),k=d.getUint16(p+32,true),q=d.getUint32(p+42,true),nm=new TextDecoder().decode(u.subarray(p+46,p+46+l)),i=q+30+d.getUint16(q+26,true)+d.getUint16(q+28,true),b=u.slice(i,i+t);
    if(m===0)o[nm]=b;else if(m===8)o[nm]=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());p+=46+l+x+k}return o}

/* ---------- Abrir: nada de un archivo ajeno entra sin pasar por acá ---------- */
const HEX=/^#[0-9a-f]{6}$/i,ID=/^[\w-]{1,48}$/;
const nu=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d,tx=(v,n,d='')=>typeof v==='string'?v.slice(0,n):typeof v==='number'?String(v).slice(0,n):d,co=(v,d)=>typeof v==='string'&&HEX.test(v)?v.toLowerCase():v==='bloque'?v:d,un=(v,l,d)=>l.includes(v)?v:d,claves=l=>l.map(x=>x[0]);
function limpiarEstado(s,mapa,viejo){s=s&&typeof s==='object'?s:{};const it=Object.hasOwn(ITEMS,s.item)?s.item:'remera',o=estadoDe(it),src=s.p&&typeof s.p==='object'?s.p:{},ref=id=>{if(typeof id!=='string')return'';if(id.startsWith('lib:'))return activo(id)?id:'';return mapa[id]||(Object.hasOwn(ASSETS,id)?id:'')};
  for(const q of optsDe(ITEMS[it])){if(q.t==='flags'){for(const[k]of q.o)if(typeof src[k]==='boolean')o.p[k]=src[k];continue}const v=q.k.split('.').reduce((a,k)=>a&&typeof a==='object'&&Object.hasOwn(a,k)?a[k]:undefined,src);if(q.t==='range'){if(Number.isFinite(v))setP(q.k,nu(v,q.o[0],q.o[1]),o.p)}else if(q.t==='multi'){if(Array.isArray(v))setP(q.k,claves(q.o).filter(k=>v.includes(k)),o.p)}else if(claves(q.o).includes(v))setP(q.k,v,o.p)}
  if(viejo)for(const[a,b]of[[src,o.p],[src.top||{},o.p.top||{}]])if(a.neck==='hood'){b.cap='classic';b.neck='crew'}
  o.mat=Object.hasOwn(MATS,s.mat)?s.mat:o.mat;for(const k of['tex','bri','arr'])o[k]=nu(s[k],0,2,1);o.stitch=HEX.test(s.stitch||'')?s.stitch.toLowerCase():'';o.showStitch=s.showStitch!==false;o.tab=typeof s.tab==='string'&&Object.hasOwn(TABLAS,s.tab)&&TABLAS[s.tab].g===ITEMS[it].g?s.tab:'';o.ta=o.tab?un(s.ta,TABLAS[o.tab].t,'M'):'M';
  for(const[z,v]of Object.entries(s.zones&&typeof s.zones==='object'?s.zones:{})){if(!Object.hasOwn(ZL,z)||!v)continue;const p=v.pat;const c=co(v.c,NEUTRAL);o.zones[z]={c:c==='bloque'?NEUTRAL:c,pat:p&&typeof p==='object'&&p.type!=='none'&&claves(PATS).includes(p.type)?{type:p.type,size:nu(p.size,4,120,24),angle:nu(p.angle,-90,90,0),op:nu(p.op,.05,1,1),...(HEX.test(p.c2||'')?{c2:p.c2.toLowerCase()}:{}),...(p.type==='tile'?{aid:ref(p.aid)}:{})}:null}}
  for(const l of(Array.isArray(s.layers)?s.layers:[]).slice(0,200)){if(!l||!['text','number','image','band','tile'].includes(l.type))continue;const t=l.type,L={id:nid('L'),type:t,side:un(l.side,t==='tile'?['F','B','A']:['F','B'],'F'),x:nu(l.x,-400,1100,MED),y:nu(l.y,-400,1900,300),s:nu(l.s,.05,8,1),r:nu(l.r,-180,180,0),op:nu(l.op,.05,1,1),clip:l.clip!==false,hide:l.hide===true,bl:un(l.bl,claves(FUSION),'normal'),tec:un(l.tec,claves(TECNICAS),'dtf'),u:Object.hasOwn(LUGARES,l.u)?l.u:'libre',zona:Object.hasOwn(ZL,l.zona)?l.zona:'',rol:un(l.rol,['escudo','numero'],'')};
    if(t==='text'||t==='number')Object.assign(L,{txt:tx(l.txt,120),font:un(l.font,claves(FONTS),'Anton'),fs:nu(l.fs,6,600,60),c:co(l.c,'#15110e'),sc:co(l.sc,'#15110e'),sw:nu(l.sw,0,20,0),ls:nu(l.ls,-10,60,0),curve:nu(l.curve,-100,100,0)});
    else if(t==='band'){const cs=(Array.isArray(l.cols)?l.cols:[]).slice(0,8).map(c=>co(c,'#15110e'));Object.assign(L,{n:Math.round(nu(l.n,1,8,3)),bw:nu(l.bw,1,300,24),gap:nu(l.gap,0,200,0),len:nu(l.len,10,2000,600),cols:cs.length?cs:['#2ba8e0','#f26a1b','#3dae49'],dir:un(l.dir,['v','h'],'v')});while(L.cols.length<L.n)L.cols.push(L.cols[L.cols.length%cs.length||0])}
    else{const aid=ref(l.aid);if(!aid)continue;Object.assign(L,{aid,iw:nu(l.iw,1,40000,300),ih:nu(l.ih,1,40000,300),tint:co(l.tint,null)});if(t==='image')L.w=nu(l.w,4,2000,180);else Object.assign(L,{tam:nu(l.tam,.5,60,5),sep:nu(l.sep,0,40,2),alt:l.alt!==false})}
    o.layers.push(L)}
  return o}
function limpiarBloque(b,mapa){b=b&&typeof b==='object'?b:{};const c=co(b.c,'#145236'),va=(Array.isArray(b.va)?b.va:[]).slice(0,200).map((v,i)=>({id:nid('v'),n:tx(v&&v.n,60,'Variante '+(i+1)),st:limpiarEstado(v&&v.st,mapa)}));const e=typeof b.esc==='string'?b.esc.startsWith('lib:')?activo(b.esc)?b.esc:'':mapa[b.esc]||(Object.hasOwn(ASSETS,b.esc)?b.esc:''):'';
  return{id:nid('b'),n:tx(b.n,60,'Bloque'),c:c==='bloque'?'#145236':c,esc:e,num:tx(b.num,4,'10'),av:Math.round(nu(b.av,0,Math.max(0,va.length-1),0)),va:va.length?va:[{id:nid('v'),n:'Base',st:estadoDe('remera')}]}}
function limpiarDoc(d,mapa){const bl=(Array.isArray(d&&d.bl)?d.bl:[]).slice(0,200).map(b=>limpiarBloque(b,mapa));if(!bl.length)throw new Error('sin bloques');return{v:2,n:tx(d.n,80,'Proyecto sin título'),ab:Math.round(nu(d.ab,0,bl.length-1,0)),bl}}
async function sumarArchivos(l,conservar){const mapa={};for(const a of(Array.isArray(l)?l:[]).slice(0,2000)){if(!a||typeof a.data!=='string'||typeof a.id!=='string')continue;try{const n=await crearActivo(tx(a.n,80,'imagen'),a.data,conservar&&ID.test(a.id)?a.id:undefined);mapa[a.id]=n.id}catch(e){}}return mapa}
async function abrirV1(s){const datos=[],de=d=>{if(typeof d!=='string'||!DATAIMG.test(d))return'';const k=LIBK.find(k=>LIB[k].src===d);if(k)return'lib:'+k;const id='v1-'+datos.length;datos.push({id,n:'imagen',data:d});return id};s=clone(s);for(const l of s.layers||[])if(l&&l.type==='image'){const id=l.aid=de(l.src),a=datos.find(x=>x.id===id);if(a)a.n=tx(l.nm,80,'imagen')}for(const z of Object.values(s.zones||{}))if(z&&z.pat&&z.pat.img)z.pat.aid=de(z.pat.img);
  const mapa=await sumarArchivos(datos),st=limpiarEstado(s,mapa,true),b=bloqueNuevo('Bloque 1','#145236');b.va[0].st=st;return{v:2,n:tx(s.name,80,'Proyecto sin título'),ab:0,bl:[b]}}
async function abrirArchivo(f){if(f.size>400e6)throw new Error('grande');const buf=await f.arrayBuffer(),zipi=new DataView(buf).getUint32(0,true)===0x04034b50;let o,arch=[];
  if(zipi){const z=await unzip(buf);if(!z['pack.json'])throw new Error('pack');o=JSON.parse(new TextDecoder().decode(z['pack.json']));for(const a of Array.isArray(o.archivos)?o.archivos:[]){const u=a&&z[a.archivo];if(!u)continue;const mime=un(a.mime,['image/png','image/jpeg','image/webp','image/gif','image/svg+xml'],'');if(mime)arch.push({id:a.id,n:a.n,data:await leer(new Blob([u],{type:mime}),'readAsDataURL')})}}
  else{o=JSON.parse(new TextDecoder().decode(buf));arch=o.archivos}
  if(o.app!=='chilinga-estudio')throw new Error('app');if(pend)push();
  if(o.tipo==='pack'){if(!o.bloque||!Array.isArray(o.bloque.va))throw new Error('pack');const b=limpiarBloque(o.bloque,await sumarArchivos(arch));DOC.bl.push(b);DOC.ab=DOC.bl.length-1;activar();cambio();return toast(`Se sumó el bloque «${b.n}»`)}
  if(o.v===1&&o.state)DOC=await abrirV1(o.state);else if(o.doc)DOC=limpiarDoc(o.doc,await sumarArchivos(arch));else throw new Error('proyecto');activar();cambio();toast('Proyecto abierto. Ctrl+Z vuelve al anterior')}

/* ---------- Hoja de contacto ---------- */
const HOJA={colores:['#145236','#F26A1B','#2BA8E0','#15110E','#F5ECDD','#6B1A2B'],telas:null,legible:true,turno:0,celdas:[],urls:[]};
function abrirHoja(){HOJA.telas=[ST.mat];pintarHoja();$('#hoja').showModal();generarHoja()}
function pintarHoja(){$('#hojaOps').innerHTML=`<h4>Colores base</h4><div class="pills">${PALETTE.map(([c,n])=>`<button data-hc="${c}" aria-pressed="${HOJA.colores.includes(c)}"><i style="background:${c}"></i>${n}</button>`).join('')}</div><h4>Telas</h4><div class="pills">${[...new Set([ST.mat,...MAT10])].map(k=>`<button data-ht="${k}" aria-pressed="${HOJA.telas.includes(k)}">${MATS[k].n}</button>`).join('')}</div><label class="chkl"><input type="checkbox" id="hleg" ${HOJA.legible?'checked':''}> Aclarar u oscurecer textos y tintas para que se lean</label>`}
/* Cambia el color base (todas las zonas que hoy lo comparten) y cuida el contraste de lo impreso. */
function conBase(st,c,mat){const s=clone(st),de=(s.zones.cuerpo||s.zones[zonas()[0]]||{c:NEUTRAL}).c.toLowerCase();for(const z of zonas()){const o=s.zones[z]||(s.zones[z]={c:HW.has(z)?HWC:NEUTRAL,pat:null});if(!HW.has(z)&&o.c.toLowerCase()===de){o.c=c.toLowerCase();if(o.pat)delete o.pat.c2}}s.mat=mat;
  if(HOJA.legible)for(const l of s.layers)for(const k of['c','tint'])if(l[k]&&Math.abs(lum(tinta(l[k]))-lum(c))<.28)l[k]=lum(c)>.5?'#15110e':'#f0e8d8';return s}
async function generarHoja(){const yo=++HOJA.turno;HOJA.urls.splice(0).forEach(URL.revokeObjectURL,URL);const op=PALETTE.filter(p=>HOJA.colores.includes(p[0])),cs=HOJA.telas.flatMap(t=>op.map(([c,n])=>({c,n:n+(HOJA.telas.length>1?', '+MATS[t].n:''),st:conBase(ST,c,t)}))).slice(0,40);HOJA.celdas=cs;
  $('#hojaGrid').innerHTML=cs.map((x,i)=>`<button data-hx="${i}" aria-label="Cargar ${esc(x.n)}"><span class="mar" style="aspect-ratio:${GEOM.w}/${GEOM.h-GEOM.y0}"></span><b>${esc(x.n)}</b></button>`).join('')||'<p class="hint">Elegí al menos un color y una tela.</p>';
  for(let i=0;i<cs.length;i++){let u;try{const cv=await lienzoDe(cs[i].st,BL,{vista:'foto',bg:'studio',w:760});if(yo!==HOJA.turno)return;cs[i].cv=cv;u=URL.createObjectURL(await aBlob(cv,'image/webp',.9))}catch(e){console.error(e);continue}if(yo!==HOJA.turno){URL.revokeObjectURL(u);return}HOJA.urls.push(u);const m=$(`[data-hx="${i}"] .mar`);if(m)m.innerHTML=`<img src="${u}" alt="">`}}
async function bajarHoja(){const cs=HOJA.celdas;if(!cs.length||cs.some(c=>!c.cv))return toast('Esperá a que terminen de dibujarse');const n=Math.min(3,cs.length),w=760,h=cs[0].cv.height,f=Math.ceil(cs.length/n),c=document.createElement('canvas');c.width=n*w+(n+1)*20;c.height=70+f*(h+54);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#15110E';x.font='700 30px Inter,system-ui,sans-serif';x.fillText(`${DOC.n}: ${BL.n}`,20,46);x.font='600 22px Inter,system-ui,sans-serif';cs.forEach((q,i)=>{const X=20+i%n*(w+20),Y=70+Math.floor(i/n)*(h+54);x.drawImage(q.cv,X,Y);x.fillText(q.n,X+8,Y+h+28)});bajar(`${slug(BL.n)}-hoja-de-contacto.png`,await aBlob(c))}
$('#hoja').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,alt=(l,v)=>l.includes(v)?l.filter(x=>x!==v):[...l,v];
  if(d.hc){HOJA.colores=alt(HOJA.colores,d.hc);b.setAttribute('aria-pressed',HOJA.colores.includes(d.hc));generarHoja()}else if(d.ht){HOJA.telas=alt(HOJA.telas,d.ht);b.setAttribute('aria-pressed',HOJA.telas.includes(d.ht));generarHoja()}
  else if(d.hx){const q=HOJA.celdas[d.hx];BL.va.push({id:nid('v'),n:q.n.slice(0,60),st:clone(q.st)});BL.av=BL.va.length-1;activar();$('#hoja').close();cambio();toast(`«${q.n}» es ahora una variante de ${BL.n}`)}
  else if(b.id==='hojaBajar')bajarHoja();else if(b.id==='hojaCerrar')$('#hoja').close()});
$('#hoja').addEventListener('change',e=>{if(e.target.id==='hleg'){HOJA.legible=e.target.checked;generarHoja()}});$('#hoja').addEventListener('close',()=>{HOJA.turno++});

/* ---------- Guardado: la página que contiene al estudio lo escribe en el navegador ---------- */
const DENTRO=parent!==window;let gT=0,listo=false;
function guardar(){if(!DENTRO||!listo)return;clearTimeout(gT);gT=setTimeout(()=>{const vivos=Object.values(ASSETS).filter(a=>!a.sac),nuevos=vivos.filter(a=>!a.env).map(a=>{a.env=1;return{id:a.id,n:a.n,data:a.data}});parent.postMessage({t:'estudio:guardar',doc:DOC,vivos:vivos.map(a=>a.id),nuevos},'*')},700)}
function arrancar(){listo=true;HIST=[JSON.stringify(DOC)];renderAll()}
addEventListener('message',async e=>{if(!DENTRO||e.source!==parent||!e.data)return;const d=e.data;if(d.t==='estudio:error'){for(const a of Object.values(ASSETS))a.env=0;$('#aviso').hidden=false;return}if(d.t!=='estudio:abrir'||listo)return;try{if(d.doc){const m=await sumarArchivos(d.archivos,true);for(const i of Object.values(m))ASSETS[i].env=1;DOC=limpiarDoc(d.doc,m)}}catch(x){console.error(x);DOC=docNuevo()}activar();arrancar()});
(async()=>{const st=document.createElement('style');st.textContent=FONTCSS;document.head.appendChild(st);activar();
  await Promise.race([Promise.all(FONTS.map(([f])=>document.fonts.load(`20px '${f}'`))).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
  if(DENTRO){parent.postMessage({t:'estudio:listo'},'*');setTimeout(()=>{if(!listo)arrancar()},6000)}else{$('#aviso').hidden=false;arrancar()}})();
