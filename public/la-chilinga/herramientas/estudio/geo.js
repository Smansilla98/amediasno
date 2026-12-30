/* ===== Motor de siluetas: cada generador devuelve frente (F) y espalda (B) con zonas ===== */
const CX=300;
const r1=v=>Math.round(v*10)/10;
const S=(x,y)=>[x,y,1];
function closed(pts){const n=pts.length;if(n<2)return'';const T=i=>{const p=pts[(i+n)%n];if(p[2])return[0,0];const a=pts[(i-1+n)%n],b=pts[(i+1)%n];return[(b[0]-a[0])/6,(b[1]-a[1])/6]};
  let d=`M${r1(pts[0][0])} ${r1(pts[0][1])}`;for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];if(p[2]&&q[2]){d+=`L${r1(q[0])} ${r1(q[1])}`;continue}const t1=T(i),t2=T(i+1);d+=`C${r1(p[0]+t1[0])} ${r1(p[1]+t1[1])} ${r1(q[0]-t2[0])} ${r1(q[1]-t2[1])} ${r1(q[0])} ${r1(q[1])}`}return d+'Z'}
function open(pts){const n=pts.length;const T=i=>{if(i<=0||i>=n-1||pts[i][2])return[0,0];const a=pts[i-1],b=pts[i+1];return[(b[0]-a[0])/6,(b[1]-a[1])/6]};
  let d=`M${r1(pts[0][0])} ${r1(pts[0][1])}`;for(let i=0;i<n-1;i++){const p=pts[i],q=pts[i+1];if(p[2]&&q[2]){d+=`L${r1(q[0])} ${r1(q[1])}`;continue}const t1=T(i),t2=T(i+1);d+=`C${r1(p[0]+t1[0])} ${r1(p[1]+t1[1])} ${r1(q[0]-t2[0])} ${r1(q[1]-t2[1])} ${r1(q[0])} ${r1(q[1])}`}return d}
const ab=pts=>pts.map(p=>[CX+p[0],p[1],p[2]]);           // relativo -> absoluto
const mi=pts=>pts.map(p=>[-p[0],p[1],p[2]]);             // espejo (relativo)
function sym(R){const a=ab(R),m=R.slice(1,-1).reverse().map(p=>[CX-p[0],p[1],p[2]]);return closed([...a,...m])}
const rect=(x0,y0,x1,y1)=>closed(ab([S(x0,y0),S(x1,y0),S(x1,y1),S(x0,y1)]));
const rr=(x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);const k=.45*r;return `M${x+r} ${y}H${x+w-r}C${x+w-r+k*1.2} ${y} ${x+w} ${y+r-k*1.2} ${x+w} ${y+r}V${y+h-r}C${x+w} ${y+h-r+k*1.2} ${x+w-r+k*1.2} ${y+h} ${x+w-r} ${y+h}H${x+r}C${x+r-k*1.2} ${y+h} ${x} ${y+h-r+k*1.2} ${x} ${y+h-r}V${y+r}C${x} ${y+r-k*1.2} ${x+r-k*1.2} ${y} ${x+r} ${y}Z`};
const circ=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k];
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function view(){return{parts:[],det:[],folds:[],under:[]}}
// parte: {z, d, base?}  det: {k:'seam'|'stitch'|'line'|'hw'|'rim'|'cord'|'quilt', d, z?, w?}
function P(v,z,d,o={}){v.parts.push({z,d,...o})}
function D(v,k,d,o={}){v.det.push({k,d,...o})}
function F(v,d,w=7){v.folds.push({d,w})}
function both(v,z,Rrel,fn=closed,o={}){P(v,z,fn(ab(Rrel)),o);P(v,z,fn(ab(mi(Rrel))),o)}
function bothD(v,k,Rrel,o={},fn=open){D(v,k,fn(ab(Rrel)),o);D(v,k,fn(ab(mi(Rrel))),o)}
function bothF(v,Rrel,w=7){F(v,open(ab(Rrel)),w);F(v,open(ab(mi(Rrel))),w)}
function buttons(v,x,y0,y1,n,r=6){for(let i=0;i<n;i++){const y=n>1?y0+(y1-y0)*i/(n-1):y0;P(v,'botones',circ(CX+x,y,r),{hw:1});D(v,'line',`M${CX+x-2} ${y-1.5}h4M${CX+x-2} ${y+1.5}h4`)}}
function zipper(v,y0,y1,x=0){P(v,'cierre',rect(x-4,y0,x+4,y1),{hw:1});D(v,'zip',`M${CX+x} ${y0+4}V${y1-2}`);P(v,'cierre',rr(CX+x-6,y0+6,12,26,4),{hw:1})}

const PPC_ARRIBA=156/27,PPC_ABAJO=152/20;
/* Bocas de la prenda (cuello, ruedo, puños, cintura): por ahí la tela no se cierra al armar el volumen en 3D. */
const boca=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],bocas=(l,...m)=>m.flatMap(q=>[q,q.map(([x,y])=>[-x,y])]).concat(l);
/* Cota del plano técnico: de `a` a `b` (relativos al eje), ya medida en cm. */
const cota=(side,a,b,l,ppc)=>({side,a:[CX+a[0],a[1]],b:[CX+b[0],b[1]],l,cm:Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/ppc*2)/2});
function broches(v,x,y0,y1,n){for(let i=0;i<n;i++){const y=y0+(y1-y0)*i/Math.max(1,n-1);P(v,'botones',circ(CX+x,y,7),{hw:1});D(v,'line',circ(CX+x,y,3.4),{o:.45})}}

/* ---------- TOPS (remeras, buzos, camperas, camisas, abrigos) ---------- */
function genTop(p,oy=0){
  const ny=170+oy,W={slim:140,regular:156,boxy:180,oversize:194}[p.fit]||156;
  const nk=p.neck;const nw=(nk==='scoop'||nk==='square')?76:nk==='boat'?96:(p.fit==='boxy'||p.fit==='oversize')?62:56;
  const fd={crew:30,scoop:72,v:112,square:68,mock:20,funnel:14,polo:24,shirt:20,henley:30,hood:30,lapel:236,shawl:250,camp:120,mandarin:18,turtle:14,boat:16,round:30}[nk]??30,bd=nk==='lapel'||nk==='shawl'||nk==='camp'?8:p.sleeve==='none'&&p.strap==='thin'&&!p.racer?Math.max(13,Math.min(84,fd*.9)):13;
  const H=ny+({bra:175,crop:250,waist:300,regular:400,hip:430,long:455,tunic:520,parka:580,dress:640,coat:690}[p.len]||400);
  const sl=p.sleeve&&p.sleeve!=='none',drop=sl&&p.sstyle==='drop',rag=sl&&p.sstyle==='raglan';
  const Sp=!sl?[nw+(p.racer?24:p.strap==='thin'?12:p.strap==='wide'?46:38),ny+4]:drop?[W+26,ny+46]:[W-8,ny+30];
  const A=!sl?[W-4,ny+(p.len==='bra'?150:172)]:drop?[W+22,ny+190]:[W,ny+150];
  const hx=A[0]+(p.flare||0),rib=['rib','band','elastic'].includes(p.hem),rh={rib:38,band:26,elastic:30}[p.hem]||0;
  const neckF=nk==='v'||nk==='lapel'||nk==='shawl'||nk==='camp'?[S(0,ny+fd)]:nk==='square'?[S(0,ny+fd),S(nw-2,ny+fd)]:[[0,ny+fd],[nw*.66,ny+fd*.82]];
  const neckB=[[0,ny+bd],[nw*.66,ny+bd*.82]];
  const body=(neck,back)=>{const R=[...neck,S(nw,ny)];
    if(!sl&&back&&p.racer){R.push(S(nw+16,ny));R.push([nw+28,ny+110]);R.push(S(A[0],A[1]))}
    else if(rag){R.push(S(A[0],A[1]))}else{R.push(S(Sp[0],Sp[1]));if(!sl)R.push([Sp[0]+8+(A[0]-Sp[0])*.22,Sp[1]+(A[1]-Sp[1])*.62]);R.push(S(A[0],A[1]))}
    if(p.fit==='slim'&&H-A[1]>200)R.push([A[0]-8,A[1]+(H-A[1])*.45]);else if(H-A[1]>420)R.push([A[0]+(hx-A[0])*.4,A[1]+(H-A[1])*.42]);
    R.push(S(hx,H));if(p.hem==='curved'){R.push([hx*.55,H+12]);R.push([0,H+16])}else R.push(S(0,H));return R};
  const out={F:view(),B:view(),h:H+70,ppc:PPC_ARRIBA};
  let manga=null;
  for(const side of['F','B']){const v=out[side],back=side==='B';
    // Cierre frontal: con cuello camisero, polo, mao o solapa corta se dibuja antes que las puntas del cuello.
    const frente=()=>{if(back||p.front==='none')return;
      const y0={funnel:ny-44,mock:ny-30,turtle:ny-58}[nk]??ny+fd,yf=H-1,n=p.nbtn||Math.max(4,Math.round((H-ny)/74)),fin=H-rh-(rh?12:44);
      if(p.front==='zip')zipper(v,y0,yf);
      else if(p.front==='halfzip')zipper(v,y0,Math.min(H-40,ny+190));
      else if(p.front==='asym'){const x=Math.min(W*.46,70);P(v,'tapeta',closed(ab([S(6,y0),S(x+16,y0+70),S(x+16,yf),S(x-14,yf),S(x-14,y0+84),S(-10,y0+4)])));D(v,'zip',open(ab([S(4,y0+4),S(x+1,y0+76),S(x+1,yf-2)])),{z:'cierre',w:6});P(v,'cierre',rr(CX+x-5,y0+88,12,24,4),{hw:1})}
      else if(p.front==='double'){const x=Math.min(W*.4,58);D(v,'line',`M${CX+x+18} ${ny+fd-(nk==='lapel'||nk==='shawl'?0:-8)}V${H}`,{o:.4});const a=ny+fd+(nk==='lapel'||nk==='shawl'?22:46),m=Math.max(2,Math.min(5,Math.round((p.nbtn||6)/2)));buttons(v,x,a,Math.min(fin,a+m*62),m,7);buttons(v,-x,a,Math.min(fin,a+m*62),m,7)}
      else if(nk==='lapel'||nk==='shawl'){if(p.front==='snap')broches(v,-10,ny+fd+26,ny+fd+100,2);return}
      else{P(v,'tapeta',rect(-14,y0-4,14,H));
        if(p.front==='hidden')D(v,'stitch',`M${CX+10} ${y0+2}V${H-4}M${CX-10} ${y0+2}V${H-4}`);
        else if(p.front==='snap')broches(v,0,y0+20,fin,n);else buttons(v,0,y0+20,fin,n,5.8)}};
    // capucha (detrás del cuerpo en el frente)
    const hk=p.cap==='over'?1.2:1;
    if(p.hood&&!back){P(v,'capucha',sym([[0,ny-128*hk],[W*.55*hk,ny-118*hk],[W*.66*hk,ny-40],[W*.6*hk,ny+12],S(nw+16,ny+16),S(0,ny+40)]))}
    // mangas
    if(sl){const L={cap:46,short:150,elbow:240,'3q':320,long:415}[p.sleeve],ang=({cap:62,short:55,elbow:40,'3q':30,long:19}[p.sleeve]+(drop?4:0))*Math.PI/180,dir=[Math.sin(ang),Math.cos(ang)],pp=[-Math.cos(ang),Math.sin(ang)];
      const cw=({cap:116,short:112,elbow:94,'3q':82,long:72}[p.sleeve])*((p.fit==='boxy'||p.fit==='oversize')?1.12:1)*(p.cuff==='rib'?.86:1)*(p.sstyle==='puff'?.86:1);
      const sp=rag?[W-22,ny+24]:Sp,E1=add(sp,dir,L),E2=add(E1,pp,cw);
      const R=rag?[S(nw,ny),[nw+(W-nw)*.5,ny+9],sp,S(...add(sp,dir,34)),S(...E1),S(...E2),S(...A)]:[S(...Sp),S(...E1),S(...E2),S(...A),[Sp[0]-12,(Sp[1]+A[1])/2+6]];
      if(p.sstyle==='puff'){const q=(t,k)=>add(add(Sp,dir,L*t),pp,k),i2=(t,k)=>add(add(E2,dir,-L*t),pp,k);both(v,'mangas',[S(...Sp),q(.12,-26),q(.5,-34),q(.86,-22),S(...E1),S(...E2),i2(.12,22),i2(.4,18),S(...A),[Sp[0]-12,(Sp[1]+A[1])/2+6]]);for(const t of[.3,.5,.7])bothF(v,[q(.05,10+t*40),q(.2,10+t*46)],4)}
      else both(v,'mangas',R);
      if(!back){const c=add(add(sp,dir,Math.min(L*.5,120)),pp,cw*.62);manga={x:c[0],y:c[1],ang:ang*180/Math.PI,L,cw,eje:[sp.slice(0,2),lerp(E1,E2,.5)],boca:[add(E1,dir,-2),add(E1,dir,14),add(E2,dir,14),add(E2,dir,-2)]}}
      const ch=p.cuff==='rib'?30:p.cuff==='elastic'?20:p.cuff==='button'?34:p.cuff==='rolled'?28:0;
      if(ch)both(v,'puños',[S(...add(E1,dir,-ch)),S(...E1),S(...E2),S(...add(E2,dir,-ch))]);else if(p.cuff!=='raw')bothD(v,'stitch',[S(...add(E1,dir,-12)),S(...add(E2,dir,-12))]);
      if(p.cuff==='rolled')bothD(v,'line',[S(...add(E1,dir,-15)),S(...add(E2,dir,-13))],{o:.35});
      if(p.cuff==='elastic')for(const t of[.2,.4,.6,.8])bothD(v,'line',[S(...lerp(add(E1,dir,-ch+3),add(E2,dir,-ch+3),t)),S(...lerp(add(E1,dir,-3),add(E2,dir,-3),t))],{o:.3});
      if(p.cuff==='button'){const m=lerp(add(E1,dir,-17),add(E2,dir,-17),.7);P(v,'botones',circ(CX+m[0],m[1],5),{hw:1});P(v,'botones',circ(CX-m[0],m[1],5),{hw:1})}
      if(p.tape){const a=add(E1,dir,-(ch+46)),b=add(E2,dir,-(ch+46));both(v,'cinta',[S(...a),S(...b),S(...add(b,dir,-22)),S(...add(a,dir,-22))])}
      if(p.quilt)for(let t=70;t<L-20;t+=62){const a=add(sp,dir,t),b=add(a,pp,cw+(L-t)*.08);bothD(v,'quilt',[S(...a),S(...b)])}
      if(p.sleeve==='long'||p.sleeve==='3q'){const t=L*.56,a=add(sp,dir,t),b=add(add(A,dir,t*.82),pp,0);bothF(v,[a,lerp(a,b,.5).map((q,i)=>q+(i?10:0)),b],6)}
      bothF(v,[add(A,[-4,8]),[A[0]+dir[0]*40-14,A[1]+dir[1]*40+18],add(A,dir,90)],5);
    }
    P(v,'cuerpo',sym(body(back?neckB:neckF,back)),{main:1});
    if(rib)P(v,'ruedo',sym([S(0,H-rh),S(hx+.5,H-rh),S(hx,H),S(0,H)]));
    else if(p.hem==='drawcord'){D(v,'stitch',`M${CX-hx+4} ${H-22}H${CX+hx-4}`);if(!back){P(v,'cordón',circ(CX+hx-30,H-8,6),{hw:1});P(v,'cordón',circ(CX-hx+30,H-8,6),{hw:1})}}
    else if(p.hem!=='raw')D(v,'stitch',p.hem==='curved'?open(ab([S(-hx+3,H-11),[0,H+4],S(hx-3,H-11)])):`M${CX-hx+3} ${H-12}H${CX+hx-3}`);
    if(p.hem==='elastic')for(let x=-hx+12;x<hx-6;x+=13)D(v,'line',`M${CX+x} ${H-rh+4}v${rh-8}`,{o:.28});
    if(p.hem==='slits')for(const m of[1,-1]){P(v,'interior',closed(ab([S(m*(hx+1),H+1),S(m*(hx-9),H+1),S(m*(hx-1.5),H-62)])),{derived:1});D(v,'stitch',`M${CX+m*(hx-16)} ${H-2}L${CX+m*(hx-9)} ${H-68}`)}
    // cuello
    const fn=back?neckB:neckF;const neckLine=(dy)=>[S(-nw,ny),...mi(fn).reverse().filter(q=>q[0]!==0).map(q=>[q[0],q[1]+dy,q[2]]),[0,(back?ny+bd:ny+fd)+dy,nk==='v'&&!back?1:0],...fn.filter(q=>q[0]!==0).map(q=>[q[0],q[1]+dy,q[2]]),S(nw,ny)];
    const ribNeck=['crew','scoop','v','square','henley','boat','round'].includes(nk)||(back&&['hood'].includes(nk));
    if(!back&&!['mock','funnel','turtle','lapel','shawl','camp'].includes(nk)){ // interior visible de la espalda
      const backC=[S(-nw,ny),[-nw*.6,ny+bd*.9],[0,ny+bd],[nw*.6,ny+bd*.9],S(nw,ny)];P(v,'interior',closed(ab([...backC,...neckLine(0).slice(1,-1).reverse()])),{derived:1});
      if(ribNeck||nk==='hood')P(v,'cuello',closed(ab([...backC,S(nw-5,ny+9),[nw*.6,ny+bd*.9+9],[0,ny+bd+9],[-nw*.6,ny+bd*.9+9],S(-nw+5,ny+9)])))}
    if(ribNeck){const t=nk==='v'?12:13,o=neckLine(0),i2=neckLine(t).map((q,j,arr)=>j===0?S(-nw-t*.8,ny+t*.3):j===arr.length-1?S(nw+t*.8,ny+t*.3):q);P(v,'cuello',closed(ab([...o,...i2.reverse()])))}
    if(['mock','funnel','turtle'].includes(nk)){const h={mock:30,funnel:44,turtle:58}[nk],yb=back?ny+bd:ny+fd;P(v,'cuello',sym([[0,ny-h-4],S(nw-2,ny-h),S(nw+2,ny+2),[nw*.66,ny+(yb-ny)*.82],[0,yb]]));if(!back)P(v,'interior',closed(ab([S(-nw+2,ny-h),[0,ny-h-5],S(nw-2,ny-h),[0,ny-h+9]])),{derived:1});D(v,'stitch',open(ab([S(-nw+1,ny-h+7),[0,ny-h+3],S(nw-1,ny-h+7)])));if(nk==='turtle')D(v,'seam',open(ab([S(-nw-1,ny-20),[0,ny-14],S(nw+1,ny-20)])))}
    if(nk==='mandarin'){if(back)P(v,'cuello',sym([[0,ny-24],S(nw,ny-19),S(nw+4,ny+4),[nw*.6,ny+bd*.9],[0,ny+bd]]));
      else{P(v,'cuello',sym([[0,ny-14],S(nw-2,ny-19),S(nw+3,ny+4),[nw*.6,ny+bd*.9],[0,ny+bd]]));frente();both(v,'cuello',[S(nw-3,ny-19),S(nw+3,ny+4),[nw*.62,ny+fd*.95],S(3,ny+fd+3),S(5,ny+fd-19),[nw*.55,ny+fd*.4-10]])}}
    if((nk==='polo'||nk==='shirt')){const sh=nk==='shirt';
      if(back)P(v,'cuello',sym([[0,ny-26],S(nw+2,ny-20),S(nw+8,ny+4),[nw*.6,ny+bd*.9],[0,ny+bd]]));
      else{P(v,'cuello',sym([[0,ny-16],S(nw,ny-10),S(nw+4,ny+4),[nw*.6,ny+bd*.9],[0,ny+bd]]));
        if(!sh&&p.front==='none'){P(v,'tapeta',rect(-14,ny+fd-6,14,ny+fd+140));buttons(v,0,ny+fd+18,ny+fd+112,3,5.5)}else frente();
        both(v,'cuello',[S(nw-2,ny-10),S(nw+(sh?30:24),ny+(sh?62:48)),S(sh?12:16,ny+fd+(sh?30:22)),S(2,ny+fd-2),[nw*.5,ny+6]])}}
    if(nk==='henley'&&!back&&p.front==='none'){P(v,'tapeta',rect(-13,ny+fd-4,13,ny+fd+120));buttons(v,0,ny+fd+18,ny+fd+100,3,5)}
    if(nk==='lapel'||nk==='shawl'||nk==='camp'){if(back)P(v,'cuello',sym([[0,ny-26],S(nw,ny-18),S(nw+6,ny+4),[nw*.6,ny+bd*.9],[0,ny+bd]]));
      else{P(v,'interior',closed(ab([S(-nw,ny),S(nw,ny),S(0,ny+fd)])),{derived:1});P(v,'cuello',sym([[0,ny-22],S(nw-4,ny-14),S(nw+2,ny+2),[0,ny+8]]));
        if(nk==='camp')frente();
        both(v,'cuello',nk==='camp'?[S(nw-4,ny-12),S(nw+30,ny+36),S(nw+14,ny+50),S(nw+36,ny+78),S(4,ny+fd+4)]:nk==='lapel'?[S(nw-4,ny-12),S(nw+34,ny+40),S(nw+18,ny+54),S(nw+52,ny+84),S(6,ny+fd)]:[S(nw-4,ny-12),[nw+40,ny+60],[nw+30,ny+150],S(4,ny+fd)]);
        if(!p.sash&&nk!=='camp'&&['none','buttons'].includes(p.front))buttons(v,-10,ny+fd+26,ny+fd+(p.len==='coat'?190:90),p.len==='coat'?3:2,7);D(v,'line',`M${CX} ${ny+fd}V${H}`)}}
    if(nk==='hood'&&!back){P(v,'interior',sym([[0,ny-100],[nw+16,ny-90],[nw+26,ny-28],[nw+14,ny+10],S(0,ny+fd+2)]),{derived:1});
      D(v,'rim',open(ab([S(-1,ny+fd+2),[-nw-14,ny+10],[-nw-26,ny-28],[-nw-16,ny-90],[0,ny-100],[nw+16,ny-90],[nw+26,ny-28],[nw+14,ny+10],S(1,ny+fd+2)])),{z:'capucha',w:16});
      if(p.cap==='cross'){P(v,'capucha',closed(ab([S(-nw-22,ny-20),[-nw+2,ny+4],[-6,ny+fd-4],S(34,ny+fd+34),S(14,ny+fd+46),[-30,ny+fd+16],S(-nw-20,ny+16)])));P(v,'capucha',closed(ab([S(nw+22,ny-20),[nw-2,ny+4],[6,ny+fd-4],S(-34,ny+fd+34),S(-14,ny+fd+46),[30,ny+fd+16],S(nw+20,ny+16)])))}
      if(p.cap==='detach')for(const m of[1,-1])P(v,'botones',circ(CX+m*(nw+12),ny+18,5),{hw:1});
      if(p.cords!==false&&p.cap!=='cross'){for(const m of[1,-1]){D(v,'cord',`M${CX+m*16} ${ny+fd-6}C${CX+m*18} ${ny+fd+40} ${CX+m*12} ${ny+fd+90} ${CX+m*16} ${ny+fd+130}`,{z:'cordón',w:6});P(v,'cordón',rr(CX+m*16-4,ny+fd+124,8,22,3),{hw:1})}}}
    if(p.hood&&back){P(v,'capucha',sym([[0,ny-128*hk],[W*.55*hk,ny-118*hk],[W*.66*hk,ny-40],[W*.62*hk,ny+40],[nw+34,ny+88],[0,ny+102]]));D(v,'seam',`M${CX} ${ny-126*hk}V${ny+100}`)
      if(p.cap==='detach'){D(v,'seam',open(ab([S(-nw-20,ny+22),[0,ny+40],S(nw+20,ny+22)])));for(const x of[-54,-27,0,27,54])P(v,'botones',circ(CX+x,ny+36-Math.abs(x)*.16,5),{hw:1})}}
    if(p.cap==='hidden'){D(v,'zip',open(ab([S(-nw+2,ny-8),[0,ny+(back?2:4)],S(nw-2,ny-8)])),{z:'cierre',w:4})}
    if(!['shirt','polo','mandarin','camp'].includes(nk))frente();
    if(back&&p.yoke){D(v,'seam',open(ab([S(-(A[0]-6),ny+66),[0,ny+72],S(A[0]-6,ny+66)])));D(v,'stitch',`M${CX-14} ${ny+72}v26M${CX+14} ${ny+72}v26`)}
    if(back&&p.vent)D(v,'seam',`M${CX} ${H-150}V${H}`);
    // bolsillos
    const pk=back?[]:(p.pockets||[]),yb=H-rh;
    if(pk.includes('kangaroo')){const pT=yb-170,pB=yb-4;P(v,'bolsillo',sym([[0,pT],S(92,pT),S(126,pT+64),S(130,pB),S(0,pB)]));bothD(v,'stitch',[S(98,pT+6),S(121,pT+60)])}
    if(pk.includes('chest'))P(v,'bolsillo',rr(CX+W*.26,ny+112,62,72,4));
    if(pk.includes('chest2')){for(const m of[1,-1])P(v,'bolsillo',rr(CX+m*(W*.26+31)-31,ny+112,62,72,4))}
    if(pk.includes('flap2')){for(const m of[1,-1]){const x=CX+m*(W*.28+34)-34;P(v,'bolsillo',rr(x,ny+120,68,80,5));P(v,'bolsillo',rr(x-2,ny+112,72,26,4));P(v,'botones',circ(x+34,ny+130,5),{hw:1})}}
    if(pk.includes('welt'))both(v,'bolsillo',[S(hx-62,H-160-rh),S(hx-50,H-164-rh),S(hx-24,H-88-rh),S(hx-36,H-84-rh)]);
    if(pk.includes('cargo')){for(const m of[1,-1]){const x=m>0?CX+30:CX-hx+20;P(v,'bolsillo',rr(x,H-200-rh,hx-50,150,6));P(v,'bolsillo',rr(x-2,H-206-rh,hx-46,36,5))}}
    if(pk.includes('patchlow')){for(const m of[1,-1]){const x=m>0?CX+28:CX-hx+38;P(v,'bolsillo',rr(x,H-190-rh,hx-66,120,8))}}
    if(pk.includes('bellows')){for(const m of[1,-1]){const w=Math.min(96,hx-44),x=CX+m*(hx-18-w/2)-w/2,y=H-rh-176;P(v,'bolsillo',rr(x-7,y+16,w+14,132,7));P(v,'bolsillo',rr(x,y+10,w,132,6));D(v,'seam',`M${x+w/2} ${y+44}v96`);P(v,'bolsillo',closed([S(x-4,y),S(x+w+4,y),S(x+w+4,y+30),S(x+w/2,y+42),S(x-4,y+30)]));P(v,'botones',circ(x+w/2,y+29,5),{hw:1})}}
    if(pk.includes('sealzip')){for(const m of[1,-1]){const a=[m*(hx-54),H-168-rh],b=[m*(hx-28),H-70-rh];P(v,'bolsillo',closed(ab([S(a[0]-7*m,a[1]-4),S(a[0]+7*m,a[1]-8),S(b[0]+7*m,b[1]),S(b[0]-7*m,b[1]+4)])));D(v,'zip',open(ab([S(...a),S(...b)])),{z:'cierre',w:5})}}
    // cinta reflectiva, acolchado, cinturón
    if(p.tape)for(const y of[ny+190,H-rh-70])P(v,'cinta',rect(-A[0]-3,y,A[0]+3,y+24),{clipBody:1});
    if(p.quilt){for(let y=ny+70;y<H-rh-10;y+=58)D(v,'quilt',`M${CX-hx} ${y}H${CX+hx}`);v.quiltY=[ny+70,58]}
    if(p.sash){const wy=ny+300;P(v,'cinturón',sym([[0,wy-15],S(A[0]+6,wy-15),S(A[0]+6,wy+15),[0,wy+15]]));if(!back){P(v,'cinturón',closed(ab([S(-30,wy),S(-14,wy),S(-26,wy+150),S(-44,wy+146)])));P(v,'cinturón',closed(ab([S(-8,wy),S(8,wy),S(18,wy+130),S(0,wy+134)])))}}
    if(p.racer&&back){/* espalda nadadora: ya en silueta */}
    // pliegues
    bothF(v,[[A[0]-6,A[1]+14],[A[0]-40,A[1]+48],[A[0]-70,A[1]+70]],7);bothF(v,[[hx-8,H-110],[hx-40,H-80],[hx-74,H-66]],6);
    if(!back)bothF(v,[[nw+10,ny+24],[nw+30,ny+60],[nw+38,ny+96]],4);
    out[side].bodyW=hx;out[side].top=p.hood?ny-130:ny-48;
  }
  out.W=W;out.H=H;out.ny=ny;out.hx=hx;out.rh=rh;out.manga=manga;out.abre=[boca(-hx,H-2,hx,H+14)];if(!p.hood)out.abre.push([[-nw,ny-14],[nw,ny-14],[nw,ny],[0,ny+fd],[-nw,ny]]);if(manga)out.abre=bocas(out.abre,manga.boca);
  const e=PPC_ARRIBA;out.cot=[cota('F',[-A[0],A[1]+26],[A[0],A[1]+26],'Pecho',e),cota('F',[hx+34,ny],[hx+34,H],'Largo',e),cota('F',[-hx,H+30],[hx,H+30],'Ruedo',e),cota('B',[-Sp[0],Sp[1]-34],[Sp[0],Sp[1]-34],'Hombros',e),cota('B',[-nw,ny-(p.hood?150:62)],[nw,ny-(p.hood?150:62)],'Cuello',e)];
  if(manga){const d=[Math.sin(manga.ang*Math.PI/180),Math.cos(manga.ang*Math.PI/180)],a=[Sp[0]+16*d[1],Sp[1]-16*d[0]];out.cot.push(cota('B',a,add(a,d,manga.L),'Manga',e))}
  return out}

/* ---------- BOTTOMS (pantalones, shorts, calzas, ropa interior) ---------- */
function genBottom(p,Y0=130,opt={}){
  if(p.len==='brief')return genBrief(p,Y0,opt);
  const Ww=opt.Ww||{slim:140,regular:152,wide:168,legging:128,straight:150}[p.fit]||152,Hw=Ww+(p.fit==='legging'?14:20);
  const Yc=Y0+({low:220,mid:250,high:290}[p.rise]||250),LL={boxer:80,short:150,bermuda:270,capri:400,ankle:500,full:560}[p.len]||560,hy=Yc+LL;
  let O,Ix,Ox;if(LL<=270){O={boxer:Hw*.66,short:Hw*.8,bermuda:Hw*.74}[p.len]*(p.fit==='legging'?.86:1);Ox=Hw+(p.fit==='legging'?-2:8);Ix=Ox-O}
  else{O={legging:56,slim:74,regular:92,wide:124,straight:96}[p.fit]||92;Ix={legging:18,slim:26,regular:30,wide:22,straight:28}[p.fit]||30;Ox=Ix+O;if(p.cuff==='rib')O*=.95}
  const wb=opt.noWaist?0:{elastic:40,drawcord:40,belt:32,wide:66,none:0}[p.waist]??40;
  const outer=[S(Ww,Y0),[Hw+1,Y0+70],[(Hw+Ox)/2+(LL>300?6:2),(Y0+110+hy)/2],S(Ox,hy)];
  const R=[S(0,Y0),...outer,S(Ix,hy),[Ix+(LL>300?-2:3),(Yc+hy)/2],S(0,Yc)];
  const out={F:view(),B:view(),h:hy+70,ppc:PPC_ABAJO,Ww,Yc,hy,Y0};
  for(const side of['F','B']){const v=out[side],back=side==='B',z=opt.zone||'cuerpo';
    P(v,z,sym(R),{main:1});
    if(wb)P(v,'cintura',sym([S(0,Y0),S(Ww,Y0),S(Ww+3,Y0+wb),S(0,Y0+wb)]));
    if(p.waist==='elastic'||p.waist==='drawcord'){for(let x=-Ww+16;x<Ww-10;x+=16)D(v,'line',`M${CX+x} ${Y0+6}v${wb-12}`,{o:.25})}
    if(p.waist==='drawcord'&&!back){for(const m of[1,-1]){P(v,'cordón',circ(CX+m*12,Y0+wb*.55,4),{hw:1});D(v,'cord',`M${CX+m*12} ${Y0+wb*.55}C${CX+m*16} ${Y0+wb+30} ${CX+m*8} ${Y0+wb+70} ${CX+m*14} ${Y0+wb+96}`,{z:'cordón',w:6});P(v,'cordón',rr(CX+m*14-4,Y0+wb+92,8,20,3),{hw:1})}}
    if(p.waist==='belt'){for(const x of[Ww*.45,Ww-14])for(const m of[1,-1])P(v,'cintura',rect(m*x-5,Y0-3,m*x+5,Y0+wb+6))
      if(!back&&p.fly!==false){D(v,'stitch',open(ab([S(-34,Y0+wb),S(-34,Yc-62),[-24,Yc-34],S(0,Yc-26)])));D(v,'line',`M${CX} ${Y0+wb}V${Yc-26}`);P(v,'botones',circ(CX,Y0+wb/2,6),{hw:1})}}
    const pk=p.pockets||[];
    if(!back){if(pk.includes('slant'))bothD(v,'seam',[S(Ww-58,Y0+wb),S(Hw-1,Y0+104)]);
      if(pk.includes('jean')){bothD(v,'seam',[S(Ww-74,Y0+wb),[Ww-60,Y0+wb+52],S(Hw,Y0+92)]);D(v,'stitch',rr(CX+Ww-92,Y0+wb+6,34,34,3))}
      if(pk.includes('cargo')&&LL>140){const y=Yc+(LL>300?40:10),h=Math.min(140,LL-40);for(const m of[1,-1]){const x=m>0?CX+Ox-(LL>300?96:Ox*.62):CX-Ox+(LL>300?10:Ox*.1);P(v,'bolsillo',rr(x-5,y+6,96,h,7));P(v,'bolsillo',rr(x,y,86,h,6));D(v,'seam',`M${x+43} ${y+30}v${h-34}`);P(v,'bolsillo',rr(x-2,y-6,90,34,5));P(v,'botones',circ(x+43,y+14,4.5),{hw:1})}}}
    else{if(pk.includes('back')){for(const m of[1,-1]){const x=m>0?CX+30:CX-Ww+20;P(v,'bolsillo',closed([S(x,Y0+wb+34),S(x+Ww-50,Y0+wb+34),S(x+Ww-52,Y0+wb+130),S(x+(Ww-50)/2,Y0+wb+150),S(x+2,Y0+wb+130)]))}}
      if(pk.includes('welt')){for(const m of[1,-1])P(v,'bolsillo',rect(m>0?34:-Ww+34,Y0+wb+50,m>0?Ww-34:-34,Y0+wb+58))}
      if(pk.includes('jean'))D(v,'seam',open(ab([S(-Ww-2,Y0+wb+56),[0,Y0+wb+90],S(Ww+2,Y0+wb+56)])));
      D(v,'seam',`M${CX} ${Y0+wb}V${Yc}`)}
    const ch=p.cuff==='rib'?34:p.cuff==='elastic'?18:p.cuff==='rolled'?40:p.cuff==='adjust'?26:0;
    if(ch)both(v,'puños',[S(Ox-(Ox-((Hw+Ox)/2))*.06,hy-ch),S(Ix+.5,hy-ch),S(Ix,hy),S(Ox,hy)]);else bothD(v,'stitch',[S(Ox-1,hy-13),S(Ix+1,hy-13)]);
    if(p.cuff==='adjust')for(const m of[1,-1]){const x=(Ix+Ox)/2;P(v,'puños',rr(CX+m*x-20,hy-22,40,16,4));P(v,'botones',circ(CX+m*x+m*12,hy-14,4),{hw:1})}
    if(p.cuff==='zip')bothD(v,'zip',[S(Ox-3,hy-2),S(Ox-6,hy-90)],{z:'cierre',w:5});
    if(p.stripe){const sw=p.sw||22,inn=outer.map((q,j)=>j===0?S(q[0]-sw,Y0+wb):[q[0]-sw,q[1],q[2]]);inn[inn.length-1]=S(Ox-sw,hy-(ch?ch:0));const o2=outer.map(q=>q);o2[0]=S(Ww+1.5,Y0+wb);o2[o2.length-1]=S(Ox,hy-(ch?ch:0));both(v,'franja',[...o2,...inn.reverse()])}
    if(p.crease)bothD(v,'line',[S((Ox+Ix)/2+3,Y0+wb+60),S((Ox+Ix)/2,hy-2)],{o:.35});
    if(p.knee)for(const m of[1,-1])P(v,'refuerzo',rr(CX+(m>0?Ix+6:-Ox+6),Yc+LL*.34,O-12,96,14));
    // pliegues
    bothF(v,[[Ix+18,Yc+24],[Ix+34,Yc+60],[Ix+40,Yc+96]],6);
    if(LL>300){const ky=Yc+LL*.5;bothF(v,[[Ix+10,ky],[(Ix+Ox)/2,ky+14],[Ox-10,ky-4]],5);bothF(v,[[Ix+8,hy-60],[(Ix+Ox)/2,hy-44],[Ox-6,hy-62]],5)}
    v.bodyW=Ox;v.top=Y0-20}
  out.Ox=Ox;out.Ix=Ix;out.abre=bocas([boca(-Ww,Y0-14,Ww,Y0+2)],boca(Ix,hy-2,Ox,hy+14));const e=PPC_ABAJO;out.cot=[cota('F',[-Ww,Y0-22],[Ww,Y0-22],'Cintura',e),cota('F',[Ox+34,Y0],[Ox+34,hy],'Largo',e),cota('B',[0,Y0],[0,Yc],'Tiro',e),cota('B',[8,Yc],[8,hy],'Entrepierna',e),cota('F',[Ix,hy+26],[Ox,hy+26],'Botamanga',e)];return out}
function genBrief(p,Y0=150,opt={}){const Ww=opt.Ww||150,out={F:view(),B:view(),h:Y0+330,ppc:Ww/20,Ww,Y0};
  for(const side of['F','B']){const v=out[side],back=side==='B',cut=p.cut==='high'?40:0;
    const R=back?[S(0,Y0),S(Ww,Y0),S(Ww+4,Y0+50-cut*.5),[Ww-14,Y0+170-cut],[64,Y0+228],S(38,Y0+244),S(0,Y0+244)]:[S(0,Y0),S(Ww,Y0),S(Ww+4,Y0+48-cut*.5),[Ww-40,Y0+126-cut],[76,Y0+178],S(36,Y0+214),S(0,Y0+214)];
    P(v,opt.zone||'cuerpo',sym(R),{main:1});const wb=opt.noWaist?0:(p.waist==='none'?0:28);if(wb)P(v,'cintura',sym([S(0,Y0),S(Ww,Y0),S(Ww+2,Y0+wb),S(0,Y0+wb)]));
    const leg=R.slice(2);D(v,'rim',open(ab(leg.map(q=>[q[0],q[1],q[2]]))),{z:opt.noWaist?(opt.zone||'cuerpo'):'cintura',w:7});D(v,'rim',open(ab(mi(leg))),{z:opt.noWaist?(opt.zone||'cuerpo'):'cintura',w:7});
    if(!back&&p.fly)D(v,'stitch',open(ab([S(-30,Y0+wb),[-34,Y0+100],S(0,Y0+150)])));
    v.bodyW=Ww;v.top=Y0-20}
  return out}
function genSkirt(p,Y0=130,opt={}){const Ww=opt.Ww||140,fl={pencil:6,straight:20,aline:70,pleated:96,flared:130}[p.shape]||70,hem=Y0+({mini:270,knee:430,midi:560,maxi:700}[p.len]||430),wb=opt.noWaist?0:34;
  const out={F:view(),B:view(),h:hem+70,ppc:Ww/20,Y0};
  for(const side of['F','B']){const v=out[side];P(v,opt.zone||'falda',sym([S(0,Y0),S(Ww,Y0),[Ww+8+fl*.12,Y0+90],S(Ww+fl,hem),[(Ww+fl)*.55,hem+8],[0,hem+10]]),{main:1});
    if(wb)P(v,'cintura',sym([S(0,Y0),S(Ww,Y0),S(Ww+2,Y0+wb),S(0,Y0+wb)]));
    if(p.shape==='pleated'){for(let i=-4;i<=4;i++){if(!i)continue;const t=i/5;D(v,'seam',`M${CX+t*Ww} ${Y0+wb+30}L${CX+t*(Ww+fl)} ${hem+6}`)}}
    if(p.skort&&side==='F')D(v,'seam',open(ab([S(-Ww+10,Y0+wb),[-10,Y0+200],S(Ww*.6+fl*.6,hem+4)])));
    if(side==='B')D(v,'seam',`M${CX} ${Y0+wb}V${hem+10}`);
    bothF(v,[[Ww*.3,Y0+140],[Ww*.36+fl*.3,hem-80],[Ww*.4+fl*.4,hem]],6);v.bodyW=Ww+fl;v.top=Y0-20}
  out.abre=[boca(-Ww,Y0-14,Ww,Y0+2),boca(-Ww-fl,hem-2,Ww+fl,hem+22)];return out}

/* ---------- Íntimos y baño ---------- */
function genBra(p,Yb=330){const Wb=136,out={F:view(),B:view(),h:Yb+90,ppc:Wb/17};
  for(const side of['F','B']){const v=out[side],back=side==='B';
    if(!back){both(v,'copas',[S(6,Yb-4),[22,Yb-64],S(70,Yb-128),[112,Yb-84],S(Wb,Yb-40),S(Wb,Yb+2)]);
      bothD(v,'stitch',[S(70,Yb-120),[56,Yb-60],S(40,Yb)])}
    else P(v,'cuerpo',sym([S(0,Yb-30),S(Wb,Yb-40),S(Wb,Yb),S(0,Yb)]),{main:1});
    P(v,'banda',sym([S(0,Yb),S(Wb,Yb+1),S(Wb-4,Yb+40),S(0,Yb+40)]),{main:!back?1:0});
    both(v,'breteles',back?[S(54,Yb-34),S(66,Yb-36),S(88,Yb-226),S(76,Yb-226)]:[S(66,Yb-126),S(78,Yb-128),S(90,Yb-226),S(78,Yb-226)]);
    if(back)P(v,'cierre',rr(CX-18,Yb+6,36,26,4),{hw:1});
    v.bodyW=Wb;v.top=Yb-240}return out}
function genSwim(p){const ny=170,W=134,nw=70,fd=70,out={F:view(),B:view(),h:ny+620,ppc:W/17};
  for(const side of['F','B']){const v=out[side],back=side==='B',d=back?(p.lowback?220:40):fd;
    const R=[[0,ny+d],[nw*.7,ny+d*.84],S(nw,ny),S(nw+26,ny),[nw+34,ny+96],S(W-6,ny+168),[W-14,ny+300],S(W+4,ny+404),[W-44,ny+478],[70,ny+526],S(34,ny+548),S(0,ny+548)];
    if(p.cut==='high'){R[7]=S(W+2,ny+360);R[8]=[W-60,ny+460]}
    P(v,'cuerpo',sym(R),{main:1});const leg=R.slice(7);D(v,'rim',open(ab(leg)),{z:'ribete',w:7});D(v,'rim',open(ab(mi(leg))),{z:'ribete',w:7});
    D(v,'rim',open(ab([S(-nw,ny),...mi(R.slice(0,2)).reverse().slice(0,1),[0,ny+d],[nw*.7,ny+d*.84],S(nw,ny)])),{z:'ribete',w:7});
    bothD(v,'rim',[S(nw+26,ny),[nw+34,ny+96],S(W-6,ny+168)],{z:'ribete',w:7});
    if(!back)bothF(v,[[W-20,ny+220],[W-50,ny+280],[W-60,ny+330]],6);
    v.bodyW=W+4;v.top=ny-30}return out}

/* ---------- Medias y calzado (vista lateral) ---------- */
function genSock(p){const top={noshow:500,ankle:430,crew:250,knee:80}[p.len]||250,out={F:view(),B:view(),h:770,ppc:6,side:1};
  const v=out.F;P(v,'pie',closed([S(232,top),S(332,top),[334,(top+520)/2],[338,522],[384,574],[470,600],[528,622],[548,660],[522,690],[400,694],[270,692],[214,660],[220,590],[230,520]]),{main:1});
  P(v,'puño',closed([S(232,top),S(332,top),S(333,top+46),S(231,top+46)]));for(let x=240;x<330;x+=10)D(v,'line',`M${x} ${top+4}v38`,{o:.25});
  P(v,'talón',closed([S(222,600),[260,616],[284,660],S(280,693),[240,690],[214,660]]));P(v,'puntera',closed([S(474,602),[528,622],[548,660],[522,690],S(474,694),[490,650]]));
  F(v,open([[300,560],[330,580],[360,590]]),6);out.B=JSON.parse(JSON.stringify(v));out.B.flip=1;v.bodyW=150;v.top=top-20;out.B.top=top-20;out.B.bodyW=150;return out}
function genShoe(p){const out={F:view(),B:view(),h:720,ppc:5.2,side:1},v=out.F,t=p.type||'sneaker';
  if(t==='slide'){P(v,'suela',closed([S(80,610),S(560,606),[582,622],S(562,640),S(92,644),[70,628]]));P(v,'plantilla',closed([S(80,580),[300,572],S(560,566),[580,588],S(560,608),S(88,612),[70,596]]),{main:1});
    P(v,'tira',closed([S(250,574),[262,470],[360,440],[460,470],S(502,568),S(462,568),[432,502],[360,484],[292,502],S(286,574)]));D(v,'stitch',open([[264,566],[276,484],[360,456],[446,484],[480,566]]));}
  else{const boot=t==='boot',top=boot?230:376;
    P(v,'suela',closed([S(92,612),S(548,612),[562,624],S(546,boot?648:636),S(100,boot?648:636),[84,626]]));
    if(boot)for(let x=110;x<540;x+=26)D(v,'line',`M${x} 636v12`,{o:.5});
    P(v,'entresuela',closed([S(94,560),[300,566],S(540,560),[568,574],[566,600],S(548,612),S(92,612),[82,590]]));
    const up=boot?[S(108,560),[102,420],[110,300],S(122,top),S(252,top),[258,330],[300,430],[400,478],[500,506],[548,536],S(552,560)]:[S(100,560),[95,480],[112,410],S(142,376),[188,394],S(236,396),[300,420],[380,456],[460,486],[528,516],[556,546],S(552,560)];
    P(v,'capellada',closed(up),{main:1});
    P(v,'lengüeta',closed(boot?[S(252,top),S(262,top-18),S(296,top-8),S(300,430)]:[S(232,398),S(250,330),[270,322],S(292,334),S(300,420)]));
    P(v,'panel',closed(boot?[S(176,560),[260,520],[360,500],S(452,520),S(452,560)]:[S(170,560),[250,520],[350,500],S(452,522),S(452,560)]));
    P(v,'puntera',closed([S(452,560),[456,520],[492,500],[532,514],[556,546],S(552,560)]));
    P(v,'talón',closed(boot?[S(108,560),[102,440],[112,360],S(150,370),[176,470],S(182,560)]:[S(100,560),[95,480],[110,420],S(150,430),[170,500],S(176,560)]));
    const e0=boot?[252,top]:[236,396],e1=[430,492];P(v,'ojalillos',closed([S(...e0),S(e1[0],e1[1]-8),S(e1[0]-14,e1[1]+12),S(e0[0]-12,e0[1]+22)]));
    const n=boot?8:5;for(let i=0;i<n;i++){const a=lerp(e0,e1,(i+.6)/(n+.4));P(v,'cordones',rr(a[0]-14,a[1]-3,28,6,3),{hw:1})}
    P(v,'interior',closed(boot?[S(122,top),[190,top-6],S(252,top),[190,top+8]]:[S(142,376),[188,386],S(236,396),[190,404]]),{derived:1});
    D(v,'stitch',open([[458,556],[462,524],[494,506],[530,518]]));D(v,'stitch',open([[106,556],[102,480],[114,428],[150,436]]));
    F(v,open([[300,440],[330,470],[360,480]]),5)}
  out.B=JSON.parse(JSON.stringify(v));out.B.flip=1;v.bodyW=out.B.bodyW=240;v.top=out.B.top=(t==='boot'?190:300);return out}

/* ---------- Accesorios ---------- */
function genAcc(p){const t=p.type,out={F:view(),B:view(),h:720,ppc:5};const F_=out.F,B_=out.B;
  const same=fn=>{fn(F_,false);fn(B_,true)};
  if(t==='cap'){same((v,back)=>{if(!back){P(v,'malla',sym([[0,196],[140,206],[196,290],S(204,372),S(0,372)]));P(v,'frente',sym([[0,190],[118,198],[174,282],S(184,366),S(0,366)]),{main:1});
      P(v,'visera',sym([[0,352],S(192,350),[204,372],[150,412],[0,426]]));for(const k of[0,1,2])D(v,'stitch',open(ab([S(-180+k*6,366+k*8),[0,404+k*8],S(180-k*6,366+k*8)])))}
    else{P(v,'malla',sym([[0,190],[140,204],[196,290],S(204,372),S(0,372)]),{main:1});D(v,'seam',`M${CX} 192V372`);P(v,'interior',sym([[0,300],S(70,330),S(70,372),S(0,372)]),{derived:1});P(v,'cierre',rect(-92,340,92,358),{hw:1})}
    P(v,'botón',circ(CX,188,10),{hw:1});for(let x=-170;x<=170;x+=30)if(Math.abs(x)>120||back)D(v,'line',`M${CX+x} 300v4`,{o:.2});v.bodyW=210;v.top=150})}
  else if(t==='bucket'){same((v)=>{P(v,'ala',sym([[0,318],S(150,322),[200,380],S(222,414),[0,434]]));P(v,'copa',sym([[0,196],[112,204],[148,270],S(152,332),S(0,332)]),{main:1});
      for(const k of[0,1,2,3])D(v,'stitch',open(ab([S(-212+k*14,402-k*6),[0,424-k*6],S(212-k*14,402-k*6)])));v.bodyW=224;v.top=170})}
  else if(t==='beanie'){same((v)=>{P(v,'cuerpo',sym([[0,176],[132,206],[170,300],S(172,420),S(0,420)]),{main:1});P(v,'puño',sym([[0,400],S(178,396),S(180,500),[0,506]]));
      for(let x=-170;x<=170;x+=12)D(v,'line',`M${CX+x} ${404}v${96}`,{o:.18});for(let x=-150;x<=150;x+=12)D(v,'line',`M${CX+x} ${230+Math.abs(x)*.3}v${150}`,{o:.12});
      if(p.pom)P(v,'pompón',circ(CX,150,50),{hw:1});v.bodyW=180;v.top=p.pom?90:150})}
  else if(t==='duffel'){same((v)=>{P(v,'cuerpo',rr(100,300,400,230,80),{main:1});P(v,'base',closed([S(140,500),S(460,500),[490,512],S(470,530),S(130,530),[110,512]]));
      D(v,'rim',`M220 304C230 220 370 220 380 304`,{z:'manijas',w:16});D(v,'zip',`M150 304H450`,{z:'cierre',w:6});P(v,'cierre',rr(430,296,14,30,4),{hw:1});P(v,'panel',rr(110,340,70,150,30));P(v,'panel',rr(420,340,70,150,30));v.bodyW=200;v.top=200})}
  else if(t==='backpack'){same((v,back)=>{P(v,'cuerpo',rr(170,140,260,480,80),{main:1});D(v,'rim',`M270 144C272 100 328 100 330 144`,{z:'manijas',w:12});
      if(!back){P(v,'bolsillo',rr(198,380,204,200,50));D(v,'zip',`M206 420C240 380 360 380 394 420`,{z:'cierre',w:5});D(v,'zip',`M180 300C200 160 400 160 420 300`,{z:'cierre',w:5})}
      else{P(v,'espaldar',rr(206,190,188,330,40));for(const m of[1,-1])D(v,'rim',open(ab([S(m*58,160),[m*70,300],[m*64,460],S(m*52,600)])),{z:'tiras',w:30})}
      P(v,'base',rr(176,560,248,60,28));v.bodyW=130;v.top=90})}
  else if(t==='tote'){same((v)=>{for(const m of[1,-1])D(v,'rim',open(ab([S(m*70,262),[m*68,140],[m*40,110],[0,104],[-m*0,104]])).replace(/$/,''),{z:'asas',w:20});
      D(v,'rim',open(ab([S(-70,262),[-66,140],[0,104],[66,140],S(70,262)])),{z:'asas',w:20});P(v,'cuerpo',rr(150,256,300,390,6),{main:1});D(v,'stitch',`M156 274H444`);v.bodyW=150;v.top=90})}
  else if(t==='fanny'){same((v,back)=>{P(v,'correa',rect(-300,380,300,410));P(v,'cuerpo',closed([[150,346],[300,326],[450,346],[476,410],[440,466],[300,478],[160,466],[124,410]]),{main:1});
      if(!back){D(v,'zip',open([[160,372],[300,354],[440,372]]),{z:'cierre',w:5});P(v,'cierre',rr(420,364,12,26,4),{hw:1})}P(v,'hebilla',rr(40,374,40,42,6),{hw:1});v.bodyW=300;v.top=300})}
  else if(t==='scarf'){same((v)=>{P(v,'cuerpo',rect(-90,80,90,680),{main:1});for(let x=-86;x<=86;x+=8){D(v,'line',`M${CX+x} 680v34`,{z:'cuerpo',w:3,solid:1});D(v,'line',`M${CX+x} 80v-34`,{z:'cuerpo',w:3,solid:1})}v.bodyW=90;v.top=30})}
  else if(t==='gloves'){same((v,back)=>{const e=back?-1:1,X=(x,w)=>CX+(back?-x-w:x),f=[[-96,190,44,190],[-46,160,46,220],[4,170,46,210],[54,200,42,180]];for(const q of f)P(v,'cuerpo',rr(X(q[0],q[2]),q[1],q[2],q[3]+60,22),{main:1});
      P(v,'cuerpo',rr(X(-100,196),330,196,220,46),{main:1});P(v,'cuerpo',closed([S(CX+e*90,420),[CX+e*150,380],[CX+e*176,330],[CX+e*196,350],[CX+e*170,430],S(CX+e*96,500)]));
      P(v,'puño',rr(X(-96,188),520,188,110,20));for(let x=-86;x<=84;x+=10)D(v,'line',`M${CX+e*x} 530v94`,{o:.2});v.bodyW=200;v.top=140})}
  else if(t==='apron'){same((v,back)=>{P(v,'cuerpo',sym([S(0,150),S(95,150),[108,262],S(165,330),S(170,700),S(0,700)]),{main:1});D(v,'rim',`M210 152C220 40 380 40 390 152`,{z:'tiras',w:16});
      for(const m of[1,-1])D(v,'rim',open(ab([S(m*165,338),[m*220,360],S(m*250,450)])),{z:'tiras',w:14});if(!back){P(v,'bolsillo',rr(190,440,220,120,6));D(v,'stitch','M300 444V556')}v.bodyW=170;v.top=40})}
  return out}

/* ---------- Combinados ---------- */
function translateD(d,dy){ // desplaza un path absoluto en Y
  return d.replace(/([MLC])([^MLCZHVa]+)/g,(m,c,args)=>{const n=args.trim().split(/[ ,]+/).map(Number);for(let i=1;i<n.length;i+=2)n[i]=r1(n[i]+dy);return c+n.join(' ')}).replace(/V(-?[\d.]+)/g,(m,y)=>'V'+r1(+y+dy))}
function shiftView(v,dy){const f=x=>({...x,d:translateD(x.d,dy)});return{...v,parts:v.parts.map(f),det:v.det.map(f),folds:v.folds.map(f),top:(v.top||0)+dy}}
function merge(a,b){for(const s of['F','B']){a[s].parts.push(...b[s].parts);a[s].det.push(...b[s].det);a[s].folds.push(...b[s].folds);a[s].bodyW=Math.max(a[s].bodyW||0,b[s].bodyW||0)}a.h=Math.max(a.h,b.h);a.cot=[...(a.cot||[]),...(b.cot||[])];a.abre=[...(a.abre||[]),...(b.abre||[])];return a}

function generate(g,p){
  switch(g){
    case'top':return genTop(p);
    case'bottom':return genBottom(p);
    case'brief':return genBrief(p);
    case'skirt':return genSkirt(p);
    case'bra':return genBra(p);
    case'swim':return genSwim(p);
    case'sock':return genSock(p);
    case'shoe':return genShoe(p);
    case'acc':return genAcc(p);
    case'jump':{const t=genTop({...p,len:'waist',hem:'none'});const b=genBottom({...p,len:p.blen||'full',waist:'none',fit:p.bfit||'regular'},t.H,{Ww:t.hx-2,noWaist:1,zone:'cuerpo'});
      const o=merge(t,b);if(p.belt)for(const s of['F','B'])P(o[s],'cinturón',sym([[0,t.H-14],S(t.hx+2,t.H-14),S(t.hx+2,t.H+18),[0,t.H+18]]));
      if(p.front==='zip')zipper(o.F,t.ny+(p.neck==='funnel'?-44:30),b.Yc-30);o.ppc=t.ppc;return o}
    case'dress':{const t=genTop({...p,len:'waist',hem:'none'});const k=genSkirt({shape:p.shape||'aline',len:p.slen||'knee'},t.H,{Ww:t.hx-2,noWaist:1,zone:'cuerpo'});const o=merge(t,k);if(p.belt)for(const s of['F','B'])P(o[s],'cinturón',sym([[0,t.H-12],S(t.hx+2,t.H-12),S(t.hx+2,t.H+14),[0,t.H+14]]));o.ppc=t.ppc;return o}
    case'overall':{const Y0=430;const b=genBottom({...p,waist:'none'},Y0,{noWaist:1});
      for(const s of['F','B']){const v=b[s],back=s==='B';P(v,'cuerpo',sym([S(0,Y0-(back?120:180)),S(104,Y0-(back?120:180)),S(112,Y0+4),S(0,Y0+4)]));
        if(!back){P(v,'bolsillo',rr(CX-56,Y0-140,112,90,6));for(const m of[1,-1]){P(v,'tiradores',closed(ab([S(m*80,Y0-180),S(m*104,Y0-180),S(m*124,Y0-300),S(m*100,Y0-300)].map(q=>q))));P(v,'botones',circ(CX+m*92,Y0-168,7),{hw:1})}}
        else{for(const m of[1,-1])P(v,'tiradores',closed(ab([S(m*20,Y0-120),S(m*44,Y0-120),S(-m*104,Y0-300),S(-m*124,Y0-300)])))}
        P(v,'cintura',sym([S(0,Y0),S(b.Ww+2,Y0),S(b.Ww+3,Y0+26),S(0,Y0+26)]));v.top=Y0-320}
      return b}
    case'set':{const t=genTop(p.top);const b=p.bottomGen==='skirt'?genSkirt(p.bottom,t.H+70):genBottom(p.bottom,t.H+70);const o=merge(t,b);o.abajo={y:t.H+70,ppc:b.ppc,Ox:b.Ox,Ix:b.Ix,Yc:b.Yc,hy:b.hy};return o}
    case'bikini':{const t=genBra(p,300);const b=genBrief({...p,waist:'none'},360);return merge(t,b)}
  }}
