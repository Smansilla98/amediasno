/* ===== Telas: trama, brillo, opacidad y arrugas de cada material. Todo procedural, sin imágenes. =====
   n: nombre · g: gramaje · t: [trama, lado en px, fuerza] · sh: brillo 0–1 · op: opacidad del tejido
   wr: arrugas del paño {f: frecuencia x y, o: octavas, s: altura, a: intensidad, tipo, brillo: reflejo en los quiebres}
   pl: pliegues de confección {w: ancho, o: intensidad, b: desenfoque} · doble: pespunte doble · en: física para el prompt */
const MATS={
 jersey:{n:'Algodón jersey',g:'180–240 g/m²',t:['punto',14,.34],sh:0,op:1,wr:{f:'.013 .0055',o:2,s:9,a:.42},pl:{w:1,o:1,b:3.2},en:'combed cotton jersey, 180–240 gsm: soft matte surface, very fine knit micro-texture, rounded natural drape folds'},
 fleece:{n:'Frisa pesada',g:'280–350 g/m²',t:['frisa',90,.3],sh:0,op:1,wr:{f:'.009 .005',o:1,s:11,a:.4},pl:{w:1.6,o:.8,b:5},en:'heavyweight brushed cotton fleece, 280–350 gsm: dense matte surface, structured body with volume, few but thick rounded folds'},
 linen:{n:'Lino natural',g:'160–200 g/m²',t:['lino',110,.75],sh:0,op:.96,wr:{f:'.016 .02',o:3,s:3.2,a:.62},pl:{w:.7,o:1.3,b:1.6},en:'natural linen: visible irregular slub weave with crossed threads, dry breathable matte look, pronounced soft geometric creases'},
 twill:{n:'Grafa / gabardina',g:'260–320 g/m²',t:['sarga',16,.6],sh:0,op:1,wr:{f:'.008 .009',o:2,s:7,a:.42},pl:{w:1.3,o:1,b:2.4},doble:1,en:'heavy grafa work twill, 260–320 gsm: marked diagonal twill lines, very matte, stiff body holding its shape, visible reinforced double topstitching'},
 lycra:{n:'Lycra deportiva',g:'200–250 g/m²',t:['fino',6,.16],sh:.55,op:1,wr:{f:'.003 .009',o:1,s:9,a:.3,brillo:.35},pl:{w:1.2,o:.35,b:6},en:'technical stretch lycra/elastane: smooth surface with a light satin sheen on curves, close elastic fit, gentle tension lines instead of heavy wrinkles'},
 nylon:{n:'Impermeable ripstop',g:'70–120 g/m²',t:['ripstop',22,.5],sh:.5,op:1,wr:{f:'.011 .015',o:3,s:5.5,a:.75,brillo:1.1},pl:{w:.6,o:1.2,b:1.3},en:'water-repellent microfibre polyester ripstop: subtle square ripstop grid, crisp sharp folds with defined specular highlights along the creases (technical fabric sheen, not plastic)'},
 leather:{n:'Cuero / ecocuero',g:'0,9–1,2 mm',t:['cuero',90,.55],sh:.42,op:1,wr:{f:'.012 .017',o:2,s:7,a:.6,brillo:.8},pl:{w:1.8,o:1.5,b:3},en:'pebbled leather: controlled highlights along edges, deep shadows, thick rigid folds'},
 denim:{n:'Denim / jean',g:'380–450 g/m²',t:['jean',30,.8],sh:0,op:1,wr:{f:'.01 .012',o:2,s:8,a:.5},pl:{w:1.2,o:1.1,b:2.2},doble:1,gasta:1,sug:[['#2F4A73','Azul'],['#26262A','Negro'],['#E4DAC3','Crudo']],en:'rigid diagonal-twill denim: visible indigo-and-white weave, subtle fading along seams and joints, contrast-ready double topstitching'},
 pique:{n:'Piqué',g:'200–230 g/m²',t:['pique',12,.6],sh:0,op:1,wr:{f:'.011 .006',o:1,s:8,a:.36},pl:{w:1.1,o:.9,b:3},en:'cotton piqué: honeycomb micro-relief knit, matte, medium body with soft folds'},
 polar:{n:'Polar / corderito',g:'250–320 g/m²',t:['polar',110,.85],sh:0,op:1,wr:{f:'.006 .006',o:1,s:11,a:.3},pl:{w:2,o:.7,b:6},en:'sherpa / polar fleece: fuzzy deep-pile matte texture that fully absorbs light, soft bulky volume, no sharp creases'},
 poplin:{n:'Popelín',g:'110–130 g/m²',t:['tafetan',8,.3],sh:.05,op:.98,wr:{f:'.012 .014',o:3,s:7,a:.5},pl:{w:.8,o:1.1,b:2},en:'crisp cotton poplin: smooth fine plain weave, light body, clean soft creases'},
 poly:{n:'Poliéster deportivo',g:'140–160 g/m²',t:['malla',10,.3],sh:.2,op:1,wr:{f:'.012 .006',o:2,s:8,a:.42,brillo:.2},pl:{w:1,o:.9,b:3},en:'sports polyester interlock: fine micro-mesh, low sheen, fluid light folds'},
 mesh:{n:'Malla / mesh',g:'120–140 g/m²',t:['agujero',12,.9],sh:.1,op:.9,wr:{f:'.012 .006',o:2,s:7,a:.36},pl:{w:1,o:.8,b:3},en:'open athletic mesh: visible perforations, light and breathable, slightly see-through'},
 french:{n:'Rústico',g:'240–280 g/m²',t:['punto',18,.4],sh:0,op:1,wr:{f:'.01 .006',o:2,s:9,a:.4},pl:{w:1.3,o:.9,b:4},en:'french terry: dry matte knit face, medium weight, relaxed rounded folds'},
 rib:{n:'Morley',g:'220–260 g/m²',t:['rib',12,.7],sh:0,op:1,wr:{f:'.004 .008',o:1,s:11,a:.35},pl:{w:1,o:.6,b:4},en:'rib knit: vertical ribs, elastic body-hugging drape'},
 knit:{n:'Tejido de punto',g:'400 g/m²',t:['trenza',18,.9],sh:0,op:1,wr:{f:'.004 .006',o:1,s:18,a:.4},pl:{w:1.8,o:.8,b:5},en:'chunky wool-blend knit: visible stitches, soft bulky folds'},
 satin:{n:'Satén',g:'100–120 g/m²',t:['fino',5,.1],sh:.8,op:1,wr:{f:'.012 .004',o:1,s:16,a:.75,brillo:1},pl:{w:.9,o:1,b:4},en:'satin: fluid drape, smooth liquid highlights along the folds'},
 wool:{n:'Paño',g:'400–500 g/m²',t:['frisa',70,.55],sh:0,op:1,wr:{f:'.004 .005',o:1,s:16,a:.35},pl:{w:1.8,o:.8,b:5},en:'wool melton: dense felted matte surface, structured tailored drape'},
 canvas:{n:'Lona',g:'350–450 g/m²',t:['lona',12,.7],sh:0,op:1,wr:{f:'.005 .006',o:2,s:12,a:.4},pl:{w:1.5,o:.9,b:2.5},doble:1,en:'heavy cotton canvas: visible plain weave, matte, stiff'}};
const MAT10=['jersey','fleece','linen','twill','lycra','nylon','leather','denim','pique','polar'];

/* Altura del tejido en una baldosa que repite sin costura. Devuelve h(x,y) con x,y en píxeles de una baldosa de n×n. */
const TRAMAS=(()=>{
  const T=Math.PI*2;let sem=7;const az=()=>(sem=sem*16807%2147483647)/2147483647;
  const lista=n=>Array.from({length:n},az),mod=(a,n)=>((a%n)+n)%n;
  const ruido=(n,c)=>{const g=lista(c*c);return(x,y)=>{const u=x/n*c,v=y/n*c,i=Math.floor(u),j=Math.floor(v),s=t=>t*t*(3-2*t),a=s(u-i),b=s(v-j),G=(p,q)=>g[mod(q,c)*c+mod(p,c)];return(G(i,j)*(1-a)+G(i+1,j)*a)*(1-b)+(G(i,j+1)*(1-a)+G(i+1,j+1)*a)*b}};
  const pozos=(n,cols,fil,r,al=1)=>(x,y)=>{let m=0;const dx=n/cols,dy=n/fil;for(let j=-1;j<=fil;j++)for(let i=-1;i<=cols;i++){const cx=(i+(mod(j,2)?.5:0)+.25)*dx,cy=(j+.5)*dy,d=Math.hypot((x-cx)/dx,(y-cy)/dy);m=Math.max(m,Math.max(0,1-d/r))}return-m*al};
  const tejido=(n,h,irr)=>{const a=lista(h),b=lista(h);return(x,y)=>{const p=n/h,i=Math.floor(x/p),j=Math.floor(y/p),u=x/p-i-.5,v=y/p-j-.5,arriba=(i+j)%2;const g=arriba?a[mod(i,h)]:b[mod(j,h)];return(arriba?1-4*u*u:1-4*v*v)*(1-irr+irr*g*1.8)*(arriba?1:.8)}};
  return{
    punto:n=>(x,y)=>Math.pow(Math.abs(Math.sin(T*x/n*1.5)),.6)+.5*Math.sin(T*3*y/n+2.6*Math.abs(Math.sin(T*1.5*x/n))),
    frisa:n=>{const a=ruido(n,48),b=ruido(n,20);return(x,y)=>a(x,y)*.9+b(x,y)*.7},
    lino:n=>{const t=tejido(n,40,.75),fil=lista(40),col=lista(40);return(x,y)=>t(x,y)+(fil[Math.floor(y/n*40)%40]>.86?.7:0)*Math.pow(Math.abs(Math.sin(T*x/n+fil[Math.floor(y/n*40)%40]*40)),2)+(col[Math.floor(x/n*40)%40]>.9?.6:0)},
    sarga:n=>(x,y)=>Math.pow(.5+.5*Math.sin(T*(3*x+3*y)/n),1.4)*1.5+.25*Math.sin(T*(6*x-6*y)/n),
    jean:n=>{const r=ruido(n,24);return(x,y)=>Math.pow(.5+.5*Math.sin(T*(6*x+6*y)/n),1.2)*1.3+(r(x,y)>.62?.9:0)},
    fino:n=>(x,y)=>Math.sin(T*2*x/n)*.4,
    ripstop:n=>(x,y)=>.25*(Math.sin(T*8*x/n)+Math.sin(T*8*y/n))+(x<n*.09||y<n*.09?1.1:0),
    cuero:n=>{const c=9,p=[];for(let j=0;j<c;j++)for(let i=0;i<c;i++)p.push([(i+.15+.7*az())*n/c,(j+.15+.7*az())*n/c]);return(x,y)=>{let a=1e9,b=1e9;for(const q of p){let dx=Math.abs(x-q[0]),dy=Math.abs(y-q[1]);dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);const d=Math.hypot(dx,dy);if(d<a){b=a;a=d}else if(d<b)b=d}return Math.min(1,(b-a)/(n/c*.45))*1.6}},
    pique:n=>pozos(n,2,2,.62,1.5),
    polar:n=>{const a=ruido(n,14),b=ruido(n,30),c=ruido(n,60);return(x,y)=>Math.abs(a(x,y)-.5)*3.2+Math.abs(b(x,y)-.5)*2.2+c(x,y)*.9},
    tafetan:n=>tejido(n,4,.1),malla:n=>pozos(n,3,3,.5,.8),agujero:n=>pozos(n,2,2,.5,2.4),
    rib:n=>(x,y)=>Math.pow(Math.abs(Math.sin(T*x/n)),.7)*1.8,
    trenza:n=>(x,y)=>Math.pow(Math.abs(Math.sin(T*x/n)),.7)*1.4+.8*Math.sin(T*2*y/n+3*Math.abs(Math.sin(T*x/n))),
    lona:n=>tejido(n,6,.2)}})();
const TELA={};
/* Baldosa RGBA: negro donde la hebra hunde, blanco donde asoma. Sirve igual sobre telas claras y oscuras. */
function baldosa(mat){if(TELA[mat])return TELA[mat];const[nm,lado,f]=MATS[mat].t,n=nm==='frisa'||nm==='polar'||nm==='lino'||nm==='cuero'?256:64,h=TRAMAS[nm](n),H=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)H[y*n+x]=h(x,y);
  const c=document.createElement('canvas');c.width=c.height=n;const k=c.getContext('2d'),im=k.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const g=(H[y*n+x]-H[((y+1)%n)*n+(x+1)%n])*(n===64?2.4:1.6),alt=(H[y*n+x]-.6)*.25,v=Math.max(-1,Math.min(1,-(g)*.9+alt)),i=(y*n+x)*4,w=v>0;im.data[i]=im.data[i+1]=im.data[i+2]=w?255:0;im.data[i+3]=Math.abs(v)*255*f*(w?.55:.8)}
  k.putImageData(im,0,0);return TELA[mat]={src:c.toDataURL('image/png'),lado}}
/* Fondo CSS para mostrar la tela en un botón. */
const muestra=(mat,col)=>{const b=baldosa(mat);return`background:url(${b.src}) 0 0/${b.lado}px ${b.lado}px,${col}`};
/* Definiciones SVG del material activo: tejido, arrugas y brillo. */
function defsTela(mat,st){const m=MATS[mat],b=baldosa(mat),w=m.wr,br=(st.bri??1),luz=.819;
  const g=(k,c)=>`0 0 0 0 ${c}  0 0 0 0 ${c}  0 0 0 0 ${c}  ${k} 0 0 0 ${-k*luz}`;
  let d=`<pattern id="tex" patternUnits="userSpaceOnUse" width="${b.lado}" height="${b.lado}"><image href="${b.src}" width="${b.lado}" height="${b.lado}" preserveAspectRatio="none"/></pattern>`;
  d+=`<filter id="arruga" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="${w.tipo||'fractalNoise'}" baseFrequency="${w.f}" numOctaves="${w.o}" seed="11" result="n"/><feGaussianBlur in="n" stdDeviation="${w.o>2?1:2.2}" result="s"/><feDiffuseLighting in="s" surfaceScale="${w.s}" diffuseConstant="1" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="55"/></feDiffuseLighting><feColorMatrix in="l" values="${g(-2.3,0)}" result="o"/><feColorMatrix in="l" values="${g(2.2,1)}" result="c"/>${w.brillo?`<feSpecularLighting in="s" surfaceScale="${w.s*1.3}" specularConstant="${(.55*w.brillo*br).toFixed(2)}" specularExponent="26" lighting-color="#fff" result="e"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting><feColorMatrix in="e" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.5 -.3" result="f"/>`:''}<feMerge><feMergeNode in="o"/><feMergeNode in="c"/>${w.brillo?'<feMergeNode in="f"/>':''}</feMerge></filter>`;
  return d+`<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${m.pl.b}"/></filter>`}
