/* ---------- Catálogo (11 rubros) ---------- */
const T=(o)=>({fit:'regular',len:'regular',sleeve:'short',sstyle:'set',neck:'crew',hem:'straight',cuff:'plain',front:'none',cap:'none',nbtn:0,pockets:[],flare:0,...o});
const Bt=(o)=>({fit:'regular',rise:'mid',len:'full',waist:'elastic',cuff:'plain',pockets:[],stripe:false,sw:22,...o});
const CAT=[
 ['tops','Camisetas y tops',[
  ['remera','Remera clásica','classic crew-neck t-shirt','top',T({}),'jersey'],
  ['boxy','Remera boxy / oversized','boxy oversized t-shirt','top',T({fit:'boxy',sstyle:'drop'}),'jersey'],
  ['mlarga','Remera manga larga','long-sleeve t-shirt','top',T({sleeve:'long',cuff:'rib'}),'jersey'],
  ['raglan','Remera raglán retro','retro raglan t-shirt','top',T({sstyle:'raglan',sleeve:'3q'}),'jersey'],
  ['polo','Polo deportiva','sport polo shirt','top',T({neck:'polo',cuff:'rib'}),'pique'],
  ['tank','Musculosa / tank','tank top','top',T({sleeve:'none',neck:'scoop'}),'jersey'],
  ['crop','Crop top','crop top','top',T({len:'crop',fit:'boxy',sstyle:'drop'}),'jersey'],
  ['camisa','Camisa','button-up shirt','top',T({neck:'shirt',front:'buttons',sleeve:'long',cuff:'button',hem:'curved',pockets:['chest'],yoke:true}),'poplin'],
  ['lino','Camisa de lino','linen shirt','top',T({neck:'mandarin',front:'buttons',nbtn:6,fit:'boxy',sleeve:'long',cuff:'rolled',hem:'curved'}),'linen']]],
 ['outer','Abrigo y outerwear',[
  ['pista','Campera de pista','track jacket','top',T({neck:'funnel',front:'zip',sleeve:'long',cuff:'rib',hem:'rib',pockets:['welt']}),'poly'],
  ['rompe','Rompevientos','windbreaker anorak','top',T({cap:'classic',front:'halfzip',sleeve:'long',cuff:'elastic',hem:'drawcord',fit:'boxy',pockets:['kangaroo']}),'nylon'],
  ['bomber','Bomber','bomber jacket','top',T({neck:'mock',front:'zip',sleeve:'long',cuff:'rib',hem:'rib',pockets:['welt']}),'nylon'],
  ['puffer','Puffer / inflable','puffer jacket','top',T({neck:'funnel',front:'zip',sleeve:'long',cuff:'elastic',hem:'band',fit:'boxy',quilt:true,pockets:['welt']}),'nylon'],
  ['parka','Parka','parka','top',T({cap:'classic',front:'zip',sleeve:'long',cuff:'elastic',hem:'drawcord',len:'parka',pockets:['cargo']}),'twill'],
  ['tapado','Tapado / coat','overcoat','top',T({neck:'lapel',sleeve:'long',len:'coat',flare:20,pockets:['welt'],vent:true}),'wool'],
  ['blazer','Blazer','blazer','top',T({neck:'lapel',sleeve:'long',len:'hip',pockets:['welt','chest'],vent:true}),'twill'],
  ['chaleco','Chaleco','vest','top',T({sleeve:'none',neck:'funnel',front:'zip',hem:'band',quilt:true,pockets:['welt']}),'nylon'],
  ['modular','Campera modular','modular jacket','top',T({neck:'funnel',cap:'detach',front:'zip',sleeve:'long',cuff:'elastic',hem:'drawcord',pockets:['sealzip']}),'nylon']]],
 ['knit','Buzos y knitwear',[
  ['canguro','Canguro / hoodie','pullover hoodie','top',T({cap:'classic',sleeve:'long',cuff:'rib',hem:'rib',pockets:['kangaroo']}),'fleece'],
  ['crew','Buzo cuello redondo','crewneck sweatshirt','top',T({sleeve:'long',cuff:'rib',hem:'rib'}),'fleece'],
  ['ziphood','Zip hoodie','zip-up hoodie','top',T({cap:'classic',front:'zip',sleeve:'long',cuff:'rib',hem:'rib',pockets:['welt']}),'fleece'],
  ['sweater','Sweater de punto','knit sweater','top',T({sleeve:'long',cuff:'rib',hem:'rib',fit:'boxy',sstyle:'drop'}),'knit'],
  ['cardigan','Cárdigan','cardigan','top',T({neck:'v',front:'buttons',sleeve:'long',cuff:'rib',hem:'rib',pockets:['patchlow']}),'knit']]],
 ['bottoms','Pantalones y bottoms',[
  ['jogger','Jogger','jogger pants','bottom',Bt({fit:'slim',waist:'drawcord',cuff:'rib',pockets:['slant']}),'fleece'],
  ['track','Pantalón de pista','track pants','bottom',Bt({waist:'elastic',cuff:'zip',stripe:true,pockets:['slant']}),'poly'],
  ['cargo','Cargo','cargo pants','bottom',Bt({waist:'belt',pockets:['slant','cargo','back']}),'twill'],
  ['jean','Recto / jeans','straight jeans','bottom',Bt({fit:'straight',waist:'belt',pockets:['jean','back']}),'denim'],
  ['sastrero','Sastrero','tailored trousers','bottom',Bt({fit:'straight',waist:'belt',pockets:['slant','welt'],crease:true}),'wool'],
  ['bermuda','Bermuda','bermuda shorts','bottom',Bt({len:'bermuda',waist:'belt',pockets:['slant','back']}),'twill'],
  ['shortdep','Short deportivo','athletic shorts','bottom',Bt({len:'short',waist:'drawcord'}),'poly'],
  ['skort','Falda / skort','skirt / skort','skirt',{shape:'aline',len:'mini',skort:true},'poly']]],
 ['active','Activewear y training',[
  ['calza','Calza / legging','leggings','bottom',Bt({fit:'legging',waist:'wide',rise:'high'}),'lycra'],
  ['topdep','Top deportivo','sports bra top','top',T({sleeve:'none',len:'bra',neck:'scoop',fit:'slim',racer:true,hem:'band'}),'lycra'],
  ['topcrop','Top deportivo con tirantes','strappy sports crop top','top',T({sleeve:'none',len:'crop',neck:'square',fit:'slim',strap:'thin',hem:'elastic'}),'lycra'],
  ['termico','Buzo térmico / compression','compression base layer','top',T({fit:'slim',sleeve:'long',neck:'mock',len:'long'}),'lycra'],
  ['training','Conjunto training','training tracksuit set','set',{top:T({neck:'funnel',front:'zip',sleeve:'long',cuff:'rib',hem:'rib',pockets:['welt']}),bottom:Bt({cuff:'rib',waist:'drawcord',pockets:['slant']})},'poly']]],
 ['onepiece','Enterizos y vestidos',[
  ['jumpsuit','Buzo enterizo / jumpsuit','jumpsuit','jump',T({sleeve:'short',neck:'v',front:'none',belt:true,blen:'full',bfit:'regular'}),'twill'],
  ['vcasual','Vestido casual','casual t-shirt dress','top',T({len:'dress',flare:40}),'jersey'],
  ['vdep','Vestido deportivo','athletic dress','dress',T({sleeve:'none',neck:'crew',racer:true,shape:'pleated',slen:'mini'}),'poly'],
  ['jardinero','Jardinero / overol','dungarees','overall',Bt({waist:'none',pockets:['slant','back']}),'denim']]],
 ['lounge','Loungewear y sleepwear',[
  ['pijama','Pijama set','pajama set','set',{top:T({neck:'v',front:'buttons',sleeve:'long',pockets:['chest']}),bottom:Bt({waist:'elastic'})},'satin'],
  ['bata','Bata / robe','robe','top',T({neck:'shawl',len:'coat',sash:true,sleeve:'long',fit:'boxy',pockets:['patchlow']}),'fleece'],
  ['descanso','Remera y short de descanso','lounge tee and shorts set','set',{top:T({fit:'boxy',sstyle:'drop'}),bottom:Bt({len:'short',waist:'drawcord'})},'jersey']]],
 ['intimates','Ropa interior e íntimos',[
  ['boxer','Bóxer','boxer briefs','bottom',Bt({len:'boxer',fit:'legging',waist:'wide',fly:true}),'jersey'],
  ['slip','Slip','briefs','brief',{cut:'normal',waist:'elastic'},'jersey'],
  ['bralette','Corpiño / bralette','bralette','bra',{},'lycra'],
  ['mdep','Media deportiva','athletic crew socks','sock',{len:'crew'},'knit'],
  ['mcana','Media caña alta','knee-high socks','sock',{len:'knee'},'knit']]],
 ['swim','Trajes de baño',[
  ['malla','Malla entera','one-piece swimsuit','swim',{cut:'normal'},'lycra'],
  ['bikini','Bikini','bikini','bikini',{cut:'normal'},'lycra'],
  ['shortbano','Short de baño','swim trunks','bottom',Bt({len:'short',waist:'drawcord',pockets:['back']}),'nylon']]],
 ['work','Workwear y uniformes',[
  ['chomba','Chomba de trabajo','work polo shirt','top',T({neck:'polo',cuff:'rib',pockets:['chest']}),'pique'],
  ['mameluco','Mameluco / coverall','coverall','jump',T({sleeve:'long',neck:'shirt',front:'zip',cuff:'elastic',pockets:['flap2'],tape:true,blen:'full',bfit:'regular'}),'twill'],
  ['delantal','Delantal / apron','apron','acc',{type:'apron'},'canvas'],
  ['grafa','Camisa de grafa','heavy grafa twill work shirt','top',T({neck:'shirt',front:'buttons',nbtn:7,fit:'boxy',sleeve:'long',cuff:'button',pockets:['flap2'],yoke:true}),'twill'],
  ['oficio','Camisa de oficio','work shirt','top',T({neck:'shirt',front:'buttons',sleeve:'long',cuff:'button',pockets:['flap2'],tape:true,yoke:true}),'twill']]],
 ['footacc','Calzado y accesorios',[
  ['zapa','Zapatilla urbana','lifestyle sneaker','shoe',{type:'sneaker'},'leather'],
  ['borcego','Borcego / bota','lace-up boot','shoe',{type:'boot'},'leather'],
  ['slide','Ojota / slide','slide sandal','shoe',{type:'slide'},'leather'],
  ['trucker','Gorra trucker','trucker cap','acc',{type:'cap'},'twill'],
  ['piluso','Piluso / bucket','bucket hat','acc',{type:'bucket'},'twill'],
  ['beanie','Beanie','beanie','acc',{type:'beanie',pom:false},'knit'],
  ['duffel','Bolso / duffel','duffel bag','acc',{type:'duffel'},'canvas'],
  ['mochila','Mochila','backpack','acc',{type:'backpack'},'nylon'],
  ['tote','Tote bag','tote bag','acc',{type:'tote'},'canvas'],
  ['rinonera','Riñonera','belt bag','acc',{type:'fanny'},'nylon'],
  ['bufanda','Bufanda / cuello','scarf','acc',{type:'scarf'},'knit'],
  ['guantes','Guantes','gloves','acc',{type:'gloves'},'knit']]]];
const ITEMS={};CAT.forEach(([c,cl,list])=>list.forEach(([id,n,en,g,p,mat])=>ITEMS[id]={id,cat:c,catL:cl,n,en,g,p,mat}));

/* ---------- Partes de cada prenda: [clave, español, inglés]. `gr` es la pestaña donde se elige. ---------- */
const O=(gr,k,l,o,t='sel')=>({gr,k,l,o,t});
const CUELLOS=[['crew','Redondo','ribbed crew neck'],['round','Redondo limpio','clean round neckline'],['v','En V','V-neck'],['polo','Polo','polo collar'],['shirt','Camisero','pointed shirt collar'],['mandarin','Mao','mao collar'],['mock','Medio alto','mock neck'],['turtle','Polera','folded turtleneck'],['funnel','Alto con cierre','stand-up funnel collar'],['boat','Bote','boat neck'],['square','Cuadrado','square neckline'],['scoop','Escote amplio','scoop neckline'],['henley','Henley','henley neckline'],['camp','Solapa corta (reversible)','convertible camp collar'],['lapel','Solapa de blazer','notched lapel collar'],['shawl','Solapa chal','shawl collar']];
const CIERRES=[['none','Cerrado','no front opening'],['zip','Cierre completo','full-length matte front zipper'],['halfzip','Medio cierre','matte half-zip'],['buttons','Botones','full matte button placket'],['snap','Broches a presión','matte snap-button placket'],['hidden','Cartera oculta','concealed (fly-front) placket with no visible buttons'],['asym','Asimétrico','asymmetric off-centre zipper'],['double','Cruzado','double-breasted crossover front']];
const MANGAS=[['none','Sin mangas','sleeveless'],['cap','Casquito','cap'],['short','Corta','short'],['elbow','Al codo','elbow-length'],['3q','3/4','three-quarter'],['long','Larga','long']];
const TOPO=[
 O('Calce','fit','Calce',[['slim','Slim','slim-fit'],['regular','Regular','regular-fit'],['boxy','Boxy','boxy'],['oversize','Oversized','oversized']]),
 O('Calce','len','Largo',[['bra','Corpiño','bra-length'],['crop','Cropped','cropped'],['regular','Regular',''],['hip','A la cadera','hip-length'],['long','Longline','longline'],['tunic','Túnica','tunic-length'],['parka','Tres cuartos','thigh-length'],['dress','Vestido','dress-length'],['coat','Tapado','knee-length']]),
 O('Calce','flare','Vuelo del ruedo',[0,90,5],'range'),
 O('Cuello','neck','Cuello',CUELLOS),
 O('Mangas','sleeve','Largo de manga',MANGAS),
 O('Mangas','sstyle','Construcción',[['set','Montada','set-in'],['raglan','Raglán','raglan'],['drop','Hombro caído','drop-shoulder'],['puff','Abullonada','puffed balloon']]),
 O('Mangas','cuff','Puño',[['plain','Dobladillo','stitched hems'],['rib','Acanalado','ribbed cuffs'],['elastic','Elástico','plain elastic cuffs'],['button','Camisero con botón','buttoned shirt cuffs'],['rolled','Arremangado','rolled-up hems'],['raw','Al corte','raw-cut edges']]),
 O('Mangas','strap','Breteles (sin mangas)',[['thin','Finos','thin straps'],['mid','Medios','medium straps'],['wide','Anchos','wide straps']]),
 O('Cierre','front','Abertura frontal',CIERRES),
 O('Cierre','nbtn','Cantidad de botones o broches (0 = automática)',[0,12,1],'range'),
 O('Capucha','cap','Capucha',[['none','Sin capucha','no hood'],['classic','Clásica con cordón','classic drawcord hood'],['detach','Desmontable','snap-off detachable hood'],['hidden','Oculta en el cuello','hood packed away inside the zipped stand-up collar'],['cross','Cruzada','crossover-neck hood'],['over','Oversize','oversized deep hood']]),
 O('Bolsillos','pockets','Bolsillos',[['welt','Ojal laterales','side welt pockets'],['kangaroo','Canguro','kangaroo pocket'],['bellows','Cargo con fuelle y tapa','two bellows cargo pockets with flaps'],['chest','Parche en el pecho','one chest patch pocket'],['chest2','Dos parches en el pecho','two chest patch pockets'],['flap2','Dos con tapa en el pecho','two chest flap pockets'],['patchlow','Parche bajos','two lower patch pockets'],['cargo','Tapa bajos','two large lower flap pockets'],['sealzip','Con cierre termosellado','heat-sealed zippered side pockets']],'multi'),
 O('Ruedo','hem','Ruedo',[['straight','Recto','straight hem'],['curved','Curvo','curved shirt-tail hem'],['slits','Con tajos laterales','straight hem with side slits'],['elastic','Elástico','elasticated gathered hem'],['rib','Acanalado','ribbed hem'],['band','Banda','banded hem'],['drawcord','Con cordón','drawcord-adjustable hem'],['raw','Al corte','raw-cut hem']]),
 O('Ruedo','x','Detalles',[['yoke','Canesú en la espalda','back yoke'],['vent','Abertura trasera','back vent'],['racer','Espalda nadadora','racerback'],['quilt','Acolchado','horizontal quilting'],['tape','Cintas reflectivas','reflective tape'],['sash','Cinturón de lazo','tie belt']],'flags')];
const LARGOS=[['boxer','Bóxer','boxer-length'],['short','Short','short'],['bermuda','Bermuda','bermuda-length'],['capri','Capri','capri-length'],['ankle','Tobillero','ankle-length'],['full','Largo','full-length']];
const BOTO=[
 O('Calce','fit','Calce',[['legging','Calza','skin-tight'],['slim','Chupín','slim tapered'],['regular','Regular','regular-fit'],['straight','Recto','straight-leg'],['wide','Wide leg','wide-leg']]),
 O('Tiro y largo','rise','Tiro',[['low','Bajo','low-rise'],['mid','Medio','mid-rise'],['high','Alto','high-rise']]),
 O('Tiro y largo','len','Largo',LARGOS),
 O('Botamanga','cuff','Botamanga',[['plain','Dobladillo','stitched hems'],['rib','Puño jogger','ribbed jogger cuffs'],['elastic','Elástico simple','plain elastic hems'],['adjust','Cargo con ajuste','adjustable tab hems'],['zip','Cierre al tobillo','ankle zippers'],['rolled','Vuelta','turned-up cuffs']]),
 O('Cintura','waist','Cintura',[['elastic','Elástico','elastic waistband'],['drawcord','Elástico con cordón','elastic drawcord waistband'],['belt','Con presillas','waistband with belt loops'],['wide','Ancha','wide flat waistband'],['none','Sin pretina','clean waist']]),
 O('Bolsillos','pockets','Bolsillos',[['slant','Sesgados','slant side pockets'],['jean','Tipo jean','five-pocket jean styling'],['cargo','Cargo con fuelle','bellows cargo pockets with flaps'],['back','Parche traseros','back patch pockets'],['welt','Ribete traseros','back welt pockets']],'multi'),
 O('Detalles','x','Detalles',[['stripe','Franja lateral','side stripe panel'],['crease','Raya planchada','pressed front crease'],['knee','Refuerzo de rodilla','reinforced knees'],['fly','Bragueta','fly front']],'flags'),
 O('Detalles','sw','Ancho de la franja lateral',[8,60,1],'range')];
const FALDA=[['pencil','Tubo','pencil'],['straight','Recta','straight'],['aline','Evasé','A-line'],['pleated','Tableada','pleated'],['flared','Plato','flared']],LFALDA=[['mini','Mini','mini'],['knee','Rodilla','knee-length'],['midi','Midi','midi'],['maxi','Maxi','maxi']];
const CORTE=[['normal','Clásico','classic leg cut'],['high','Alto','high leg cut']];
const solo=(l,ks)=>l.filter(o=>ks.includes(o.k)),pre=(o,p,l)=>({...o,k:p+'.'+o.k,l,gr:p==='top'?'Arriba':'Abajo'}),opt=k=>TOPO.find(o=>o.k===k),bopt=k=>BOTO.find(o=>o.k===k);
const OPTDEF={top:TOPO,bottom:BOTO,
 skirt:[O('Forma','shape','Forma',FALDA),O('Forma','len','Largo',LFALDA),O('Forma','x','Detalles',[['skort','Con short interno (skort)','built-in shorts (skort)']],'flags')],
 jump:[...solo(TOPO,['fit','neck','sleeve','sstyle','cuff','front','nbtn','cap','pockets']),O('Piernas','blen','Largo de pierna',LARGOS.filter(x=>x[0]!=='boxer')),O('Piernas','bfit','Calce de pierna',[['slim','Chupín','slim legs'],['regular','Regular','regular legs'],['wide','Ancho','wide legs']]),O('Piernas','x','Detalles',[['belt','Cinturón','waist belt'],['tape','Cintas reflectivas','reflective tape']],'flags')],
 dress:[...solo(TOPO,['fit','neck','sleeve','sstyle','cuff','front','nbtn']),O('Falda','shape','Falda',FALDA),O('Falda','slen','Largo de falda',LFALDA),O('Falda','x','Detalles',[['belt','Cinturón','waist belt'],['racer','Espalda nadadora','racerback']],'flags')],
 overall:solo(BOTO,['fit','len','cuff','pockets']),
 brief:[O('Corte','cut','Corte',CORTE),O('Corte','waist','Cintura',[['elastic','Elástico','elastic waistband'],['none','Sin elástico','clean waist']]),O('Corte','x','Detalles',[['fly','Bragueta','fly front']],'flags')],
 bra:[],swim:[O('Corte','cut','Corte de pierna',CORTE),O('Corte','x','Detalles',[['lowback','Espalda baja','low open back']],'flags')],bikini:[O('Corte','cut','Corte',CORTE)],
 sock:[O('Largo','len','Largo',[['noshow','Invisible','no-show'],['ankle','Tobillera','ankle'],['crew','Media caña','crew'],['knee','Tres cuartos','knee-high']])],
 shoe:[O('Modelo','type','Modelo',[['sneaker','Zapatilla','sneaker'],['boot','Borcego','lace-up boot'],['slide','Ojota / slide','slide']])],
 acc:[],
 set:[pre(opt('fit'),'top','Calce'),pre(opt('neck'),'top','Cuello'),pre(opt('sleeve'),'top','Manga'),pre(opt('cuff'),'top','Puño'),pre(opt('front'),'top','Cierre'),pre(opt('cap'),'top','Capucha'),pre(bopt('fit'),'bottom','Calce'),pre(bopt('rise'),'bottom','Tiro'),pre(bopt('len'),'bottom','Largo'),pre(bopt('cuff'),'bottom','Botamanga')]};
/* Transformaciones de un toque: tocan calce, largo y hombro juntos. */
const FITS=[['Slim',{fit:'slim',len:'regular'}],['Regular',{fit:'regular',len:'regular'}],['Oversized',{fit:'oversize',len:'regular',sstyle:'drop'}],['Boxy',{fit:'boxy',len:'regular',sstyle:'drop'}],['Cropped',{len:'crop'}],['Longline',{len:'long'}]];
const ZL={cuerpo:['Cuerpo','body'],mangas:['Mangas','sleeves'],cuello:['Cuello','collar'],puños:['Puños','cuffs'],ruedo:['Ruedo','hem'],capucha:['Capucha','hood'],bolsillo:['Bolsillos','pockets'],tapeta:['Tapeta','placket'],cierre:['Cierre','zipper'],botones:['Botones y avíos','buttons and trims'],cordón:['Cordones','drawcords'],cinta:['Cinta reflectiva','reflective tape'],cinturón:['Cinturón','belt'],cintura:['Pretina','waistband'],franja:['Franja lateral','side stripe'],refuerzo:['Refuerzos','reinforcements'],falda:['Falda','skirt'],copas:['Copas','cups'],banda:['Banda','band'],breteles:['Breteles','straps'],ribete:['Ribete','binding'],pie:['Pie','foot'],puño:['Puño','cuff'],talón:['Talón','heel'],puntera:['Puntera','toe'],suela:['Suela','outsole'],entresuela:['Entresuela','midsole'],capellada:['Capellada','upper'],lengüeta:['Lengüeta','tongue'],panel:['Panel lateral','side panel'],ojalillos:['Ojalillos','eyestay'],cordones:['Cordones','laces'],plantilla:['Plantilla','footbed'],tira:['Tira','strap'],frente:['Frente','front panel'],malla:['Malla','mesh'],visera:['Visera','visor'],botón:['Botón','top button'],copa:['Copa','crown'],ala:['Ala','brim'],pompón:['Pompón','pom-pom'],base:['Base','base'],manijas:['Manijas','handles'],espaldar:['Espaldar','back panel'],tiras:['Tiras','straps'],asas:['Asas','handles'],correa:['Correa','strap'],hebilla:['Hebilla','buckle'],tiradores:['Tiradores','braces']};
const HW=new Set(['cierre','botones','hebilla','botón']),NEUTRAL='#F3F3F1',HWC='#8E8E8E';
/* Paleta del brief de identidad v3, más neutros de trabajo. */
const PALETTE=[['#2BA8E0','Celeste'],['#F26A1B','Naranja'],['#3DAE49','Verde'],['#F5ECDD','Hueso'],['#15110E','Negro mate'],['#145236','Verde botella'],['#6B1A2B','Borravino'],['#C8202B','Rojo'],['#12285C','Azul marino'],['#1D3E8A','Azul'],['#5B2A86','Violeta'],['#8A5A2B','Marrón'],['#FFFFFF','Blanco'],['#D9D6CF','Arena'],['#8E8E8E','Gris'],['#4A4A4A','Grafito'],['#F2C14E','Amarillo']];
const colorN=h=>(PALETTE.find(p=>p[0].toLowerCase()===String(h).toLowerCase())||[])[1];
const PATS=[['none','Liso','solid'],['stripeH','Rayas horizontales','horizontal stripes'],['stripeV','Rayas verticales','vertical stripes'],['diag','Rayas diagonales','diagonal stripes'],['gingham','Cuadros','gingham check'],['dots','Lunares','polka dots'],['chevron','Zigzag','chevron'],['tile','Imagen en mosaico','repeated artwork']];
