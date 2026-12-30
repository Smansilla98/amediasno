"""Genera los modelos 3D de prendas de La Chilinga con simulación de tela.

    blender -b --python scripts/la-chilinga/prendas.py -- <prenda> <carpeta-salida>

Cada prenda sale de un molde plano (frente y espalda, en cm) que se cose y se deja
caer sobre un maniquí; después el maniquí se quita. El UV de la tela ES el molde:
la mitad izquierda de la textura es el frente y la derecha la espalda, así que lo
que se pinta en centímetros en `lib/la-chilinga/pintar.ts` queda a escala real.
Escribe <prenda>.glb y <prenda>.json (medidas del molde).
"""
import bpy, bmesh, hashlib, json, math, random, sys
import numpy as np
from mathutils import Vector, geometry, kdtree
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index('--') + 1:]
NAME, OUT = ARGS[0], ARGS[1]
FAST = '--rapido' in ARGS
CM = 0.01
random.seed(7)

# ---------- moldes (cm; x a la derecha de quien mira, y hacia arriba desde el ruedo) ----------
def quad(a, b, k, n=10):
    return [((1-t)**2*a[0]+2*(1-t)*t*k[0]+t*t*b[0], (1-t)**2*a[1]+2*(1-t)*t*k[1]+t*t*b[1]) for t in [i/n for i in range(n+1)]]

# `brazo`: hombro, codo y muñeca al coser. `baja`: grados que descienden los brazos ya vestidos.
# `sube`: cm que el puño elástico queda por encima del largo de la manga; lo que sobra se abullona.
LARGA = dict(brazo=((16.6, 60.4), (43, 41.6), (63, 24.8)), radios=(5.6, 4.4, 2.5), baja=34, sube=5.5)
CORTA = dict(brazo=((17, 60.6), (30, 52.4), (42, 42)), radios=(5.6, 4.8, 4), baja=22)

def superior(cuello, escote_f, escote_b, hombro, sup, puno_e, puno_i, inf, axila, lado, ruedo, **o):
    w, top = cuello
    d = dict(
        cuello_f=[(w*t, escote_f+(top-escote_f)*t**2) for t in [i/8 for i in range(9)]],
        cuello_b=[(w*t, escote_b+(top-escote_b)*t**2) for t in [i/8 for i in range(9)]],
        arriba=[(w, top), hombro, *sup, puno_e], puno=[puno_e, puno_i],
        abajo=[puno_i, *inf, axila, *lado, (ruedo, 0)], ruedo=[(ruedo, 0), (0, 0)])
    return dict(tipo='superior', **{**d, **o})

def inferior(cintura, alto, lado, bota_e, bota_i, interno, tiro, **o):
    return dict(tipo='inferior', cuello_f=[(0, alto), (cintura, alto)], cuello_b=[(0, alto), (cintura, alto)],
                arriba=[(cintura, alto), *lado, bota_e], puno=[bota_e, bota_i], abajo=[bota_i, *interno, tiro], **o)

BUZO = dict(cuello=(9.6, 73.2), hombro=(25.6, 69.4), sup=[(48.4, 47.4)], puno_e=(66.4, 28.4), puno_i=(59.6, 20.2),
            inf=[(37.8, 34.8)], axila=(27.8, 45), lado=[(27.6, 28)], ruedo=27.5, elastico=dict(puno=(7, .8), ruedo=(6.5, .88)), **LARGA)
PRENDAS = {
    # Talle M de la tabla de A Medias No: 52 de ancho por 72 de largo.
    'camiseta': superior((9.4, 72), 63.6, 70.2, (26, 68.4), [], (43.5, 53), (35.2, 43), [], (26, 49.8), [(25.9, 30)], 26.6, banda=2.1, **CORTA),
    'musculosa': superior((8.8, 72.4), 58.5, 67.5, (14, 70.6), [], (14, 70.6), (25.6, 46), [], (25.6, 46), [(25.8, 28)], 26.8,
                          sisa=quad((14, 70.6), (25.6, 46), (12.4, 49), 14), banda=1.5),
    # Croptop, talle M: 48 de ancho y 42 del escote al ruedo. `sube_ruedo`: a qué altura del cuerpo queda el ruedo.
    'top': superior((8.6, 58.2), 42, 52.6, (14, 56.4), [], (14, 56.4), (24, 31.6), [], (24, 31.6), [(24.2, 16)], 25,
                    sisa=quad((14, 56.4), (24, 31.6), (12.4, 34.6), 14), banda=1.5, sube_ruedo=14.2),
    'buzo': superior(escote_f=65.6, escote_b=71.6, banda=2.6, **BUZO),
    'hoodie': superior(escote_f=65, escote_b=71.6, capucha=True, canguro=True, cordon='cuello', **BUZO),
    'campera': superior(escote_f=67.2, escote_b=71.8, cuello_alto=6, cierre=True, bolsillos=True, **BUZO),
    # Campera, talle M: 63 de ancho, 73 de largo y 58 de manga.
    'impermeable': superior(escote_f=67.6, escote_b=72, cuello_alto=8, tapeta=True, bolsillos=True, **{**BUZO,
        'hombro': (26.4, 69.8), 'sup': [(50, 48.6)], 'puno_e': (68, 29), 'puno_i': (60, 19.4), 'inf': [(38.6, 32.6)], 'axila': (31.5, 42.6), 'lado': [(31.5, 28)], 'ruedo': 31.7,
        'elastico': dict(puno=(3, .78), ruedo=(0, 1))}),
    'short': inferior(20.5, 50, [(23.6, 38), (26, 20)], (27.4, 1.6), (2.6, 0), [], (0, 18), elastico=dict(cintura=(4, .87)), cordon='cintura', pierna=(11, -6), radio_p=(7.4, 5)),
    'pantalon': inferior(20.5, 104, [(23.6, 90), (22.6, 60)], (19.4, 1), (5, 0), [(3.2, 50)], (0, 73), elastico=dict(cintura=(4, .87), puno=(6, .8)), cordon='cintura', bolsillos=True, pierna=(12, 4), radio_p=(8, 3.2), sube=6),
    'recto': inferior(20.5, 104, [(23.8, 90), (24, 60)], (23.4, .8), (4, 0), [(3, 50)], (0, 73), elastico=dict(cintura=(4, .87)), cordon='cintura', bolsillos=True, pierna=(13, 4), radio_p=(8, 5.4)),
}
P = PRENDAS[NAME]
MUNECA_Y = -4  # el antebrazo cae un poco hacia adelante
PASO = 1.5 if FAST else .8

# ---------- geometría plana ----------
def remuestrear(pts, paso, n=None):
    L = [0]
    for a, b in zip(pts, pts[1:]): L.append(L[-1]+math.dist(a, b))
    n = n or max(1, round(L[-1]/paso))
    out, k = [], 0
    for i in range(n+1):
        d = L[-1]*i/n
        while k < len(L)-2 and L[k+1] < d: k += 1
        t = (d-L[k])/((L[k+1]-L[k]) or 1)
        out.append((pts[k][0]+(pts[k+1][0]-pts[k][0])*t, pts[k][1]+(pts[k+1][1]-pts[k][1])*t))
    return out

NC = max(8, round(12/PASO))  # puntos de medio cuello por cara
def medio_contorno(cara):
    """Lista de (punto, etiqueta de borde que ARRANCA en el punto)."""
    segs = [('cuello', remuestrear(P['cuello_'+cara], PASO, NC)), ('costura', remuestrear(P['arriba'], PASO)),
            ('puno', remuestrear(P.get('sisa') or P['puno'], PASO)), ('costura', remuestrear(P['abajo'], PASO))]
    if P['tipo'] == 'superior': segs.append(('ruedo', remuestrear(P['ruedo'], PASO)))
    out = []
    for et, pts in segs: out += [(q, et) for q in pts[:-1]]
    return out, segs[-1][1][-1]

def panel(cara):
    medio, fin = medio_contorno(cara)
    der = [q for q, _ in medio]+[fin]
    et = [e for _, e in medio]
    pts = der+[(-x, y) for x, y in reversed(der[1:-1])]
    ets = et+list(reversed(et))
    return pts, ets

def dentro(poly, x, y):
    c, j = False, len(poly)-1
    for i in range(len(poly)):
        a, b = poly[i], poly[j]
        if (a[1] > y) != (b[1] > y) and x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]: c = not c
        j = i
    return c

def seg_d(a, b, x, y):
    dx, dy = b[0]-a[0], b[1]-a[1]; l = dx*dx+dy*dy
    t = max(0, min(1, ((x-a[0])*dx+(y-a[1])*dy)/l)) if l else 0
    return math.hypot(x-a[0]-t*dx, y-a[1]-t*dy)

def triangular(contorno):
    xs, ys = [p[0] for p in contorno], [p[1] for p in contorno]
    n = len(contorno); segs = [(contorno[i], contorno[(i+1) % n]) for i in range(n)]
    pts = [Vector(p) for p in contorno]
    y, fila = min(ys), 0
    while y < max(ys):
        x = min(xs)+(fila % 2)*PASO/2
        while x < max(xs):
            q = (x+random.uniform(-.14, .14)*PASO, y+random.uniform(-.14, .14)*PASO)
            if dentro(contorno, *q) and min(seg_d(a, b, *q) for a, b in segs) > PASO*.55: pts.append(Vector(q))
            x += PASO
        y += PASO*.866; fila += 1
    v, _, f, *_ = geometry.delaunay_2d_cdt(pts, [(i, (i+1) % n) for i in range(n)], [], 1, 1e-5)
    assert len(v) == len(pts), 'el triangulado cambió los vértices'
    return [tuple(p) for p in v], [t for t in f if dentro(contorno, *[sum(v[i][k] for i in t)/3 for k in (0, 1)])]

# ---------- maniquí ----------
def malla(nombre, verts, faces):
    me = bpy.data.meshes.new(nombre); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(ob); return ob

def tubo(anillos, n=28):
    """Anillos (centro, radio_x, radio_y, eje) → tubo cerrado."""
    vs, fs = [], []
    for c, rx, ry, eje in anillos:
        eje = Vector(eje).normalized(); lat = Vector((0, 1, 0)).cross(eje).normalized() if abs(eje.y) < .9 else Vector((1, 0, 0))
        fr = eje.cross(lat).normalized()
        for i in range(n):
            a = 2*math.pi*i/n; vs.append(Vector(c)+lat*math.cos(a)*rx+fr*math.sin(a)*ry)
    for k in range(len(anillos)-1):
        for i in range(n): fs.append((k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i))
    fs += [tuple(range(n))[::-1], tuple((len(anillos)-1)*n+i for i in range(n))]
    return [v*CM for v in vs], fs

def bola(c, r): 
    return tubo([((c[0], c[1], c[2]+r*math.sin(a)), r*math.cos(a), r*math.cos(a), (0, 0, 1)) for a in [math.radians(d) for d in range(-85, 86, 17)]])

def cuerpo():
    """Maniquí en piezas: el torso (o las piernas) y los brazos, que después bajan girando en el hombro."""
    piezas, Z = [[]], (0, 0, 1)
    if P['tipo'] == 'superior':
        torso = [(-14, 17.5, 11.5, 0), (4, 18, 12, 0), (16, 16.8, 11, -.3), (28, 15.8, 10.4, -.4), (40, 17, 11.8, -.6), (50, 17.8, 12.2, -.4), (57, 17, 11, .6), (62.5, 14.4, 9, 1.4), (67, 9.4, 7.2, 1.6)]
        if 'elastico' not in P:  # Sin elástico abajo, la tela cae derecha: el maniquí la llena y no se amontona adelante.
            torso = [(z, a+2.2*max(0, min(1, (48-z)/14)), b+2.2*max(0, min(1, (48-z)/14)), y) for z, a, b, y in torso]
        # Con capucha, cuello y cabeza son un solo volumen ancho: la capucha cae amplia, no como un tubo.
        torso += [(72, 8.2, 7.4, .8), (80, 9, 9.2, 0), (88, 10.4, 11, 0), (96, 10.2, 11, .4), (102, 7.6, 8.4, .6), (105.5, 2.4, 2.8, .6)] if P.get('capucha') else [(72, 6.2, 6.2, .8), (79, 5.8, 6, -.4)]
        torso = [(z-P.get('sube_ruedo', 0), a, b, y) for z, a, b, y in torso]
        piezas[0].append(tubo([((0, y, z), a, b, Z) for z, a, b, y in torso]))
        (h, c, m), r = P.get('brazo', (0, 0, 0)), P.get('radios')
        for s in (1, -1) if r else ():
            pts = [Vector((q[0]*s, (.8, 1.2, MUNECA_Y)[i], q[1])) for i, q in enumerate((h, c, m))]
            pts.append(pts[2]+(pts[2]-pts[1]).normalized()*12)
            rr = [*r, r[2]*.92]
            piezas.append([tubo([(p, rr[i], rr[i], (pts[min(i+1, 3)]-pts[max(i-1, 0)])) for i, p in enumerate(pts)])]+[bola(p, rr[i]) for i, p in enumerate(pts[:3])])
    else:
        top = P['cuello_f'][0][1]; tiro = P['abajo'][-1][1]
        cad = [(top+8, 12.6, 8, 0), (top, 13, 8.4, 0), (top-9, 15.4, 9, .4), (tiro+17, 16.6, 9.2, .8), (tiro+11, 16, 8.4, .6), (tiro+8, 14, 6.5, .4)]
        piezas[0].append(tubo([((0, y, z), a, b, Z) for z, a, b, y in cad][::-1]))
        px, pz = P['pierna']; r0, r1 = P['radio_p']
        for s in (1, -1):
            a, b = Vector((9.2*s, .4, tiro+13)), Vector((px*s, 0, pz-10))
            piezas[0].append(tubo([(a.lerp(b, t), r0+(r1-r0)*t, r0+(r1-r0)*t, b-a) for t in [i/6 for i in range(7)]])); piezas[0].append(bola(a, r0))
    return [colisionador(i, partes) for i, partes in enumerate(piezas)]

def parejo(dato):
    """Animación a velocidad constante: los puños tienen que acompañar al brazo cuadro por cuadro."""
    for f in dato.animation_data.action.fcurves:
        for k in f.keyframe_points: k.interpolation = 'LINEAR'

def fijar(ob, pines, cuadros):
    """Vértices que no se simulan: `pines` da, para cada uno, dónde está en cada cuadro de `cuadros`."""
    if not pines: return
    pin = ob.vertex_groups.new(name='fijos'); pin.add(list(pines), 1, 'REPLACE'); claves = []
    for n, f in enumerate(cuadros):
        ob.shape_key_add(name=f'fijos{n}', from_mix=False); k = ob.data.shape_keys.key_blocks[f'fijos{n}']; claves.append(k)
        for i, cos in pines.items(): k.data[i].co = cos[n]
    for n, k in enumerate(claves):
        for f, v in ((1 if n == 0 else cuadros[n-1], 0), (cuadros[n], 1), *(((cuadros[n+1], 0),) if n+1 < len(cuadros) else ())): k.value = v; k.keyframe_insert('value', frame=f)
    parejo(ob.data.shape_keys)

def colisionador(i, partes):
    vs, fs = [], []
    for v, f in partes:
        k = len(vs); vs += v; fs += [tuple(j+k for j in q) for q in f]
    eje = Vector(((1 if i == 1 else -1)*P['brazo'][0][0], 0, P['brazo'][0][1]))*CM if i else Vector()
    ob = malla(f'maniqui{i}', [Vector(v)-eje for v in vs], fs); ob.location = eje
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .009
    s = ob.modifiers.new('s', 'SMOOTH'); s.iterations = 14; s.factor = .5
    for mod in ('r', 's'): bpy.ops.object.modifier_apply(modifier=mod)
    # Arranca aplastado dentro del molde y toma volumen durante la simulación.
    ob.shape_key_add(name='base'); k = ob.shape_key_add(name='plano')
    for v, d in zip(ob.data.vertices, k.data):
        cabeza = max(0, min(1, (v.co.z-.76)/.04)) if P.get('capucha') and not i else 0
        d.co = (v.co.x*(1-.9*cabeza), v.co.y*(.1+.9*cabeza), v.co.z)
    k.value = 1; k.keyframe_insert('value', frame=1); k.value = 0; k.keyframe_insert('value', frame=30)
    if i:
        ob.rotation_euler.y = 0; ob.keyframe_insert('rotation_euler', frame=34)
        ob.rotation_euler.y = math.radians(P['baja'])*(1 if i == 1 else -1); ob.keyframe_insert('rotation_euler', frame=74); parejo(ob)
    ob.modifiers.new('c', 'COLLISION'); c = ob.collision
    c.thickness_outer = .004; c.thickness_inner = .02; c.cloth_friction = 6; c.damping = .6
    return ob

# ---------- tela ----------
def smooth01(t): t = max(0, min(1, t)); return t*t*(3-2*t)

def armar():
    vs, rest, faces, uvs, coser, aros = [], [], [], [], [], {}
    lados = {}
    for cara, s in (('f', -1), ('b', 1)):
        cont, ets = panel(cara); v, f = triangular(cont); base = len(vs); n = len(cont)
        cerr = [(cont[i], cont[(i+1) % n]) for i in range(n) if ets[i] == 'costura']
        for x, y in v:
            d = min(seg_d(a, b, x, y) for a, b in cerr)
            h = .15+2.6*math.sqrt(min(1, d/3.2))
            vs.append((x*CM, s*h*CM, y*CM)); rest.append((x*CM, s*.05*CM, y*CM)); uvs.append((x, y, cara))
        faces += [tuple(base+i for i in (t if s < 0 else t[::-1])) for t in f]
        lados[cara] = (base, n, ets)
    bf, n, ets = lados['f']; bb = lados['b'][0]
    en_costura = {i for i in range(n) if ets[i] == 'costura' or ets[i-1] == 'costura'}
    coser = [(bf+i, bb+i) for i in sorted(en_costura)]
    # Cuello en orden: frente izq→der, espalda der→izq
    medio = [i % n for i in range(-NC, NC+1)]
    aros['cuello'] = [bf+i for i in medio]+[bb+i for i in reversed(medio[1:-1])]
    if P.get('capucha'):
        cuello_z = 73
        # molde lateral de la capucha en (y, z): cara adelante, nuca atrás
        largo = 2*NC
        borde = remuestrear([(-8.5, cuello_z-7), (-4.5, cuello_z-1.5), (2, cuello_z), (7, cuello_z)], 1, largo)
        curva = remuestrear([(7, cuello_z), (12.5, cuello_z+6), (15.5, cuello_z+15), (14, cuello_z+25), (8, cuello_z+32), (-1, cuello_z+35.5), (-11.5, cuello_z+34.5)], PASO)
        cara_ = remuestrear([(-11.5, cuello_z+34.5), (-12.4, cuello_z+18), (-11.5, cuello_z+4), (-8.5, cuello_z-7)], PASO)
        cont = borde[:-1]+curva[:-1]+cara_[:-1]
        v, f = triangular(cont); bases = {}; v_cap = v
        for s in (1, -1):
            base = bases[s] = len(vs)
            for y, z in v:
                d = min(seg_d(a, b, y, z) for a, b in zip(curva, curva[1:]))
                vs.append((s*(.15+2.4*math.sqrt(min(1, d/3)))*CM, y*CM, z*CM)); rest.append((s*.05*CM, y*CM, z*CM)); uvs.append((y, z, 'cap'))
            faces += [tuple(base+i for i in (t if s > 0 else t[::-1])) for t in f]
            fr = [bf+(i % n) for i in (range(0, NC+1) if s > 0 else range(0, -NC-1, -1))]
            bk = [bb+(i % n) for i in (range(NC-1, -1, -1) if s > 0 else range(-NC+1, 1))]
            coser += list(zip(fr+bk, [base+i for i in range(largo+1)]))
        i0, i1 = largo, largo+len(curva)-1
        coser += [(bases[1]+i, bases[-1]+i) for i in range(i0, i1+1)]
        aros['cara'] = [bases[1]+(i % len(cont)) for i in range(i1, len(cont)+1)]+[bases[-1]+(i % len(cont)) for i in range(len(cont), i1, -1)][1:]
    me = bpy.data.meshes.new('tela'); me.from_pydata(vs, coser, faces); me.update()
    ob = bpy.data.objects.new('tela', me); bpy.context.collection.objects.link(ob)
    ob.shape_key_add(name='inicio'); k = ob.shape_key_add(name='molde')
    for d, r in zip(k.data, rest): d.co = r
    # Elásticos: el molde se encoge en puños, ruedo o cintura y la tela queda abullonada.
    g = ob.vertex_groups.new(name='elastico'); el = P.get('elastico', {})
    mx = 1-min([v[1] for k, v in el.items() if k == 'ruedo'] or [1])
    if mx > 0:
        for i, (x, y, c) in enumerate(uvs):
            if c == 'cap': continue
            w = 0
            if 'ruedo' in el and y < el['ruedo'][0] and abs(x) < P['ruedo'][0][0]+.6: w = max(w, 1-el['ruedo'][1])
            if w: g.add([i], w/mx, 'REPLACE')
    CUADROS = [30, 34, 44, 54, 64, 74]; pines = {}
    quieto = lambda co: [Vector(co)*CM]*len(CUADROS)
    if 'cintura' in el:  # La pretina va fija sobre un óvalo del largo del elástico; el resto cuelga de ella.
        (alto, k), (w, top) = el['cintura'], P['cuello_f'][-1]
        a = 4*w*k/(2*math.pi)*1.18; b = a*.68
        for i, (x, y, c) in enumerate(uvs):
            if y < top-alto: continue
            ancho = w+(top-y)*.26; t = math.pi/2*(1-max(-1, min(1, x/ancho))); s = -1 if c == 'f' else 1
            frunce = 1+(.013*math.sin(23*t+s)+.008*math.sin(37*t))*min(1, (top-y)/2+.25)+(top-y)*.01+.06*max(0, (top-y-alto+1.6)/1.6)**2
            pines[i] = quieto((a*frunce*math.cos(t), s*b*frunce*math.sin(t), y))
    if 'puno' in el and 'sube' in P:  # Los puños agarran la muñeca (o el tobillo) más arriba que el largo de la tela.
        pe, pi = Vector(P['puno'][0]), Vector(P['puno'][1]); largo = (pi-pe).length; ej = (pi-pe)/largo; ad = Vector((-ej.y, ej.x)); alto, k = el['puno']
        if ad.y < 0: ad = -ad
        medio = (pe+pi)/2; arriba = P['tipo'] == 'superior'; rr = largo*k/math.pi
        eje = (Vector(P['brazo'][2])-Vector(P['brazo'][1])).normalized()*-1 if arriba else Vector((0, 1))
        piv = Vector(P['brazo'][0]) if arriba else Vector((0, 0)); lat = Vector((-eje.y, eje.x))
        if lat.dot(pi-pe) < 0: lat = -lat
        for i, (x, y, c) in enumerate(uvs):
            if c == 'cap': continue
            q = Vector((abs(x), y))-pe; d = q.dot(ad); u = q.dot(ej)/largo
            if not (-1 < d < alto and -.35 < u < 1.35): continue
            m = 1 if x > 0 else -1; s = -1 if c == 'f' else 1; t = math.pi*max(0, min(1, u)); r = rr*(1+.02*math.sin(9*t+s))+.1*d
            cen = medio+eje*(P['sube']+d); y0 = (MUNECA_Y if arriba else 0)+s*r*math.sin(t); pl = cen-lat*(r*math.cos(t)); cos = []
            for f in CUADROS:
                g = math.radians(P['baja'])*max(0, (f-34)/40) if arriba else 0; v = pl-piv
                cos.append(Vector((m*(piv.x+v.x*math.cos(g)+v.y*math.sin(g)), y0, piv.y-v.x*math.sin(g)+v.y*math.cos(g)))*CM)
            pines[i] = cos
    if P.get('sisa'):  # Los breteles se prenden en los hombros: son angostos y se deslizan.
        for i in {j for par in coser for j in par}:
            x, y, _ = uvs[i]
            if y > P['arriba'][1][1]-.1: pines[i] = quieto((x*.98, 1.5, y-3.6-(abs(x)-8.8)*.42))
    if P.get('capucha'):  # La capucha cuelga de la costura de la coronilla: si no, resbala por la nuca.
        for i in [bases[s]+i for s in bases for i in range(i0, i1+1) if v_cap[i][1] > cuello_z+32]:
            pines[i] = [ob.data.vertices[i].co-Vector((0, 0, 2.4*CM))]*len(CUADROS)
    fijar(ob, pines, CUADROS)
    return ob, uvs, coser, aros, mx

def simular(ob, mx, frames):
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    m = ob.modifiers.new('tela', 'CLOTH'); s = m.settings; c = m.collision_settings
    grueso = NAME in ('buzo', 'hoodie', 'campera', 'impermeable', 'pantalon', 'recto')
    s.quality = 7; s.mass = .32 if grueso else .2; s.air_damping = 1.2
    s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 6
    s.bending_stiffness = {'impermeable': .5, 'campera': .4, 'hoodie': .55, 'buzo': .5, 'pantalon': .4, 'recto': .4, 'short': .5, 'musculosa': .3}.get(NAME, .3)
    s.tension_damping = s.compression_damping = s.shear_damping = 6; s.bending_damping = .8
    s.use_sewing_springs = True; s.sewing_force_max = 0
    s.rest_shape_key = ob.data.shape_keys.key_blocks['molde']
    if mx > 0: s.vertex_group_shrink = 'elastico'; s.shrink_min = 0; s.shrink_max = mx
    if 'fijos' in ob.vertex_groups: s.vertex_group_mass = 'fijos'
    if NAME == 'impermeable': s.use_pressure = True; s.uniform_pressure_force = .35
    c.collision_quality = 3; c.distance_min = .004; c.use_self_collision = not FAST; c.self_distance_min = .003; c.self_friction = 3
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames+1): sc.frame_set(f)
    return [v.co.copy() for v in ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices]

# ---------- terminaciones ----------
CAJA = {}
def uv_molde(x, y, cara):
    if cara == 'cap': return ((x+14)/32, (y-64)/46)
    w, h = CAJA['x1']-CAJA['x0'], CAJA['y1']-CAJA['y0']
    u = (x-CAJA['x0'])/w/2 if cara == 'f' else .5+(CAJA['x1']-x)/w/2
    return (u, (y-CAJA['y0'])/h)

def con_uv(ob, uv):
    lay = ob.data.uv_layers.new(name='UVMap')
    for l in ob.data.loops: lay.data[l.index].uv = uv(l.index, l.vertex_index)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def suavizar_aro(pts, n):
    for _ in range(n): pts = [(pts[i-1]+pts[i]*2+pts[(i+1) % len(pts)])/4 for i in range(len(pts))]
    return pts

def tira(nombre, base, direccion, alto, grosor, filas=6, normal=None, cerrada=True, onda=0):
    """Banda con espesor que nace en un aro de la tela y crece según `direccion`."""
    n = len(base); perfil = []
    for i in range(filas+1): t = i/filas; perfil.append((t, grosor/2*(1-.6*abs(2*t-1)**8)))
    perfil = perfil+[(t, -g) for t, g in reversed(perfil)]
    vs, fs, uv = [], [], []
    L = [0]
    for i in range(n): L.append(L[-1]+(base[(i+1) % n]-base[i]).length)
    cols = n+1 if cerrada else n
    for i in range(cols):
        k = i % n; d = direccion[k]; nn = normal[k]
        for t, g in perfil:
            cur = d*alto*t+nn*(g+onda*math.sin(t*math.pi)*alto)
            vs.append(base[k]+cur); uv.append((L[i]/CM/4, t))
    m = len(perfil)
    for i in range(cols-1):
        for j in range(m): fs.append((i*m+j, (i+1)*m+j, (i+1)*m+(j+1) % m, i*m+(j+1) % m))
    ob = malla(nombre, vs, fs); con_uv(ob, lambda li, vi: uv[vi])
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free(); return ob

def cordon(nombre, pts, r=.0024, n=8):
    vs, fs = [], []
    for i, p in enumerate(pts):
        t = (pts[min(i+1, len(pts)-1)]-pts[max(i-1, 0)]).normalized(); a = t.orthogonal().normalized(); b = t.cross(a)
        rr = r*(1.5 if i >= len(pts)-4 else 1)
        vs += [p+a*math.cos(2*math.pi*k/n)*rr+b*math.sin(2*math.pi*k/n)*rr for k in range(n)]
    for i in range(len(pts)-1):
        fs += [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for k in range(n)]
    fs += [tuple(range(n))[::-1], tuple((len(pts)-1)*n+k for k in range(n))]
    return con_uv(malla(nombre, vs, fs), lambda li, vi: (vi % n/n, vi//n/4))

def buscador(ob):
    """(x, y) del molde, en cm → punto y normal de la tela ya simulada, en el frente."""
    me = ob.data; uv = me.uv_layers.active.data; w, h = CAJA['x1']-CAJA['x0'], CAJA['y1']-CAJA['y0']; vs, fs, tri = [], [], []
    me.calc_loop_triangles()
    for t in me.loop_triangles:
        q = [uv[l].uv for l in t.loops]
        if t.material_index != 0 or sum(p.x for p in q)/3 > .5: continue
        fs.append((len(vs), len(vs)+1, len(vs)+2)); vs += [(p.x*2*w+CAJA['x0'], p.y*h+CAJA['y0'], 0) for p in q]; tri.append(tuple(t.vertices))
    arbol = BVHTree.FromPolygons(vs, fs)
    def en(x, y):
        q, _, i, _ = arbol.find_nearest((x, y, 0)); a, b, c = (Vector(vs[k]) for k in fs[i]); vv = [me.vertices[k] for k in tri[i]]
        A = (b-a).cross(c-a).z or 1e-9; u = (b-q).cross(c-q).z/A; v = (c-q).cross(a-q).z/A; t = 1-u-v
        return vv[0].co*u+vv[1].co*v+vv[2].co*t, (vv[0].normal*u+vv[1].normal*v+vv[2].normal*t).normalized()
    return en

def parche(nombre, en, zona, alto, grosor, paso=.9):
    """Pieza aplicada (bolsillo, tapeta, cinta del cierre): `zona` del molde copiada sobre la tela, con espesor y bordes rectos."""
    global PASO
    antes, PASO = PASO, paso; cont = []
    for a, b in zip(zona, zona[1:]+zona[:1]): cont += remuestrear([a, b], paso)[:-1]
    v, f = triangular(cont); PASO = antes
    pn = [en(*q) for q in v]; co = [p for p, _ in pn]; no = [n for _, n in pn]
    vec = {}
    for t in f:
        for i in range(3): vec.setdefault(t[i], set()).update((t[(i+1) % 3], t[(i+2) % 3]))
    for _ in range(4): no = [(no[i]+sum((no[j] for j in vec[i]), Vector())).normalized() for i in range(len(v))]
    # Endereza los bordes de la pieza entre esquina y esquina.
    esq = {min(range(len(cont)), key=lambda i: math.dist(cont[i], z)) for z in zona}; n = len(cont)
    for _ in range(12): co[:n] = [co[i] if i in esq else (co[i-1]+co[i]*2+co[(i+1) % n])/4 for i in range(n)]
    # El borde queda apoyado en la tela; el centro, apenas levantado.
    ob = malla(nombre, [c+n*alto for c, n in zip(co, no)], [t if no[t[0]].dot((co[t[1]]-co[t[0]]).cross(co[t[2]]-co[t[0]])) > 0 else t[::-1] for t in f])
    con_uv(ob, lambda li, vi: uv_molde(*v[vi], 'f'))
    s = ob.modifiers.new('s', 'SOLIDIFY'); s.thickness = grosor; s.offset = -1; aplicar(ob); return ob

def planchar(co, uvs, caras, coser, veces):
    """Saca el ruido de la simulación sin mover la estampa ni encoger ruedos: cada punto va al ajuste
    lineal de sus vecinos según el molde (Taubin: ida y vuelta, para no aplastar los pliegues)."""
    vec = [{i} for i in range(len(co))]
    for f in caras:
        for i in f: vec[i].update(f)
    a, b, w = [], [], []
    for i, js in enumerate(vec):
        js = sorted(js); M = np.array([(1, uvs[j][0]-uvs[i][0], uvs[j][1]-uvs[i][1]) for j in js])
        a += [i]*len(js); b += js; w += list(np.linalg.pinv(M)[0])
    a, b, w = np.array(a), np.array(b), np.array(w)[:, None]
    x = np.array([tuple(c) for c in co]); padre = grupos_de(coser, len(co)); cuenta = np.bincount(padre, minlength=len(co))[:, None]
    def unir(x):
        z = np.zeros_like(x); np.add.at(z, padre, x); return (z/np.maximum(cuenta, 1))[padre]
    for k in range(veces*2):
        x = unir(x); z = np.zeros_like(x); np.add.at(z, a, x[b]*w); x = x+(z-x)*(.6 if k % 2 == 0 else -.5)
    return [Vector(c) for c in unir(x)]

def enderezar_costuras(co, uvs, coser):
    """El hilo tira parejo: saca los frunces de un punto a lo largo de cada costura."""
    corrida, todas = [], []
    for a, b in coser:
        if corrida and (a, b) != (corrida[-1][0]+1, corrida[-1][1]+1): todas.append(corrida); corrida = []
        corrida.append((a, b))
    for c in [*todas, corrida]:
        x = [(co[a]+co[b])/2 for a, b in c]
        for _ in range(40): x = [x[0]]+[(x[i-1]+x[i]*2+x[i+1])/4 for i in range(1, len(x)-1)]+[x[-1]] if len(x) > 2 else x
        for (a, b), q in zip(c, x): co[a] = q; co[b] = q.copy()
    return co

def grupos_de(coser, n):
    padre = list(range(n))
    def raiz(i):
        while padre[i] != i: i = padre[i]
        return i
    for a, b in coser: padre[raiz(b)] = raiz(a)
    return np.array([raiz(i) for i in range(n)])

def alisar(ob, veces):
    """Redondea las facetas moviendo cada punto solo según su normal; el borde acompaña a sus vecinos."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for _ in range(veces):
        bm.normal_update(); mov = {}
        for v in bm.verts:
            if not v.is_boundary and v.link_edges: mov[v] = v.normal*((sum((e.other_vert(v).co for e in v.link_edges), Vector())/len(v.link_edges)-v.co).dot(v.normal)*.5)
        for v in bm.verts:
            if v.is_boundary:
                d = [mov[o] for o in (e.other_vert(v) for e in v.link_edges) if not o.is_boundary]
                if d: mov[v] = sum(d, Vector())/len(d)
        for v, d in mov.items(): v.co += d
    bm.to_mesh(ob.data); bm.free()

def alisar_bordes(ob, veces):
    """Empareja ruedos, puños y cuello a lo largo del borde (el triangulado los deja dentados)."""
    bm = bmesh.new(); bm.from_mesh(ob.data); borde = {v: [e.other_vert(v) for e in v.link_edges if e.is_boundary] for v in bm.verts if v.is_boundary}
    for _ in range(veces):
        for k in (.5, -.52):  # ida y vuelta: empareja sin achicar el puño
            nuevo = {v: v.co+((n[0].co+n[1].co)*.5-v.co)*k for v, n in borde.items() if len(n) == 2}
            for v, c in nuevo.items(): v.co = c
    bm.to_mesh(ob.data); bm.free()

def soltar_punos(ob, uvs, nuevo):
    """Donde el puño agarra la tela a veces queda un pellizco: lo disuelve sólo en esa franja, sin tocar el resto de la manga."""
    el = P.get('elastico', {})
    if 'puno' not in el or 'sube' not in P: return
    pe, pi = Vector(P['puno'][0]), Vector(P['puno'][1]); ej = (pi-pe).normalized(); ad = Vector((-ej.y, ej.x)); alto = el['puno'][0]
    if ad.y < 0: ad = -ad
    peso = {}
    for i, (x, y, c) in enumerate(uvs):
        q = Vector((abs(x), y))-pe; d = q.dot(ad); u = q.dot(ej)/(pi-pe).length
        if c != 'cap' and alto-.8 < d < alto+4.5 and -.5 < u < 1.5: peso[nuevo[i]] = .55*min(1, (d-alto+.8)/1.2, (alto+4.5-d)/2)
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    for _ in range(10):
        mov = {i: bm.verts[i].co.lerp(sum((e.other_vert(bm.verts[i]).co for e in bm.verts[i].link_edges), Vector())/len(bm.verts[i].link_edges), k) for i, k in peso.items() if bm.verts[i].link_edges}
        for i, c in mov.items(): bm.verts[i].co = c
    bm.to_mesh(ob.data); bm.free()

def aplicar(ob):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def construir():
    man = cuerpo(); ob, uvs, coser, aros, mx = armar()
    print('verts', len(uvs), flush=True)
    co = simular(ob, mx, 105 if FAST else 135)
    # Une las costuras: cada grupo de vértices cosidos queda en su punto medio.
    co = planchar(co, uvs, [tuple(p.vertices) for p in ob.data.polygons], coser, 3 if FAST else 5)
    co = enderezar_costuras(co, uvs, coser)
    co = planchar(co, uvs, [tuple(p.vertices) for p in ob.data.polygons], coser, 1 if FAST else 3)
    grupos = {}
    for i, g in enumerate(grupos_de(coser, len(co))): grupos.setdefault(int(g), []).append(i)
    nuevo, vs = {}, []
    for g in grupos.values():
        for i in g: nuevo[i] = len(vs)
        vs.append(sum((co[i] for i in g), Vector())/len(g))
    xs = [u[0] for u in uvs if u[2] != 'cap']; ys = [u[1] for u in uvs if u[2] != 'cap']
    CAJA.update(x0=min(xs)-1, x1=max(xs)+1, y0=min(ys)-1, y1=max(ys)+1)
    faces = [tuple(p.vertices) for p in ob.data.polygons]
    ok = [f for f in faces if len({nuevo[i] for i in f}) == 3]
    tela = malla('cuerpo', vs, [tuple(nuevo[i] for i in f) for f in ok])
    orig = [i for f in ok for i in f]
    for n in ('cuerpo', 'capucha'): tela.data.materials.append(bpy.data.materials.new(n))
    for p, f in zip(tela.data.polygons, ok): p.material_index = 1 if uvs[f[0]][2] == 'cap' else 0
    con_uv(tela, lambda li, vi: uv_molde(*uvs[orig[li]]))
    aros = {k: [nuevo[i] for i in v] for k, v in aros.items()}
    [bpy.data.objects.remove(m) for m in man]; bpy.data.objects.remove(ob)
    soltar_punos(tela, uvs, nuevo)
    alisar(tela, 1)
    alisar_bordes(tela, 6)
    aro_co = {k: [tela.data.vertices[i].co.copy() for i in v] for k, v in aros.items()}
    # Dirección en la que la tela "sigue" más allá del borde
    vecinos = {}
    for e in tela.data.edges:
        a, b = e.vertices; vecinos.setdefault(a, []).append(b); vecinos.setdefault(b, []).append(a)
    if FAST:  # la malla final ya es fina: subdividirla solo haría pesado el .glb
        m = tela.modifiers.new('sub', 'SUBSURF'); m.levels = 1; m.subdivision_type = 'SIMPLE'; m.uv_smooth = 'NONE'; aplicar(tela)
    alisar(tela, 3 if FAST else 2)
    for p in tela.data.polygons: p.use_smooth = True
    piezas = [tela]
    cuello = aro_co['cuello']; cen = sum(cuello, Vector())/len(cuello)
    def aro_dir(pts, mezcla):
        ds, ns = [], []
        for i, p in enumerate(pts):
            h = Vector((cen.x-p.x, cen.y-p.y, 0)).normalized(); d = (Vector((0, 0, 1))*mezcla[1]+h*mezcla[0]).normalized()
            t = (pts[(i+1) % len(pts)]-pts[i-1]).normalized(); d = (d-t*d.dot(t)).normalized(); n = t.cross(d).normalized()
            ds.append(d); ns.append(n if n.dot(h) < 0 else -n)
        return suavizar_aro(ds, 6), suavizar_aro(ns, 6)
    if P.get('banda'):
        base = suavizar_aro(cuello, 3); d, n = aro_dir(base, (.75, .66))
        base = [p-dd*.012+nn*.0016 for p, dd, nn in zip(base, d, n)]
        piezas.append(tira('cuello', base, d, P['banda']*CM+.012, .0024 if NAME in ('camiseta', 'musculosa', 'top') else .0034, filas=10, normal=n, onda=.03))
    if P.get('cuello_alto'):
        base = suavizar_aro(cuello, 3); d, n = aro_dir(base, (.2, 1))
        base = [p-dd*.01+nn*.003 for p, dd, nn in zip(base, d, n)]
        piezas.append(tira('cuello', base, d, P['cuello_alto']*CM, .006, filas=12, normal=n, onda=.05))
    en = buscador(tela)
    def sobre(x, y, sep=.004): p, n = en(x, y); return p+n*sep
    if P.get('canguro'):
        zona = [(-16.5, 7.6), (16.5, 7.6), (16.5, 15.5), (11.4, 27), (-11.4, 27), (-16.5, 15.5)]
        piezas.append(parche('bolsillo', en, zona, .004, .003))
    if P.get('tapeta'): piezas.append(parche('tapeta', en, [(-3.2, .2), (3.2, .2), (3.2, 67.7), (-3.2, 67.7)], .0045, .004))
    if P.get('cierre'):
        piezas.append(parche('cinta', en, [(-1.2, .1), (1.2, .1), (1.2, 67.1), (-1.2, 67.1)], .0012, .001, .6))
        pts = [q for q in (sobre(0, y*.5, .0022) for y in range(1, 135)) if q is not None]
        d0 = Vector((0, .06, 1)).normalized(); fr = pts[-1]
        pts += [fr+Vector((0, -.0045, 0))*min(1, i/3)+d0*(.004*i) for i in range(1, 15)]
        for _ in range(4): pts = [pts[0]]+[(pts[i-1]+pts[i]*2+pts[i+1])/4 for i in range(1, len(pts)-1)]+[pts[-1]]
        vs, fs = [], []
        for i in range(len(pts)-1):  # dientes
            L = (pts[i+1]-pts[i]).length; k = max(1, round(L/.0022))
            for j in range(k):
                p = pts[i].lerp(pts[i+1], j/k); s = 1 if (i+j) % 2 else -1; b = len(vs)
                for z in (-.0008, .0008):
                    for x, y in ((-.0034, 0), (.0012, 0), (.0012, -.0016), (-.0034, -.0016)): vs.append(p+Vector((x*s, y, z)))
                fs += [tuple(b+q for q in f) for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0))]
        o = con_uv(malla('cierre', vs, fs), lambda li, vi: (.5, .5)); [setattr(p, 'use_smooth', False) for p in o.data.polygons]; piezas.append(o)
        q = pts[-3]; tr = tubo([((0, 0, 0), .5, .2, (0, 0, 1)), ((0, 0, -2.6), .42, .16, (0, 0, 1)), ((0, 0, -3), .3, .12, (0, 0, 1))], 12)
        piezas.append(con_uv(malla('tirador', [v+q+Vector((0, -.004, .004)) for v in tr[0]], tr[1]), lambda li, vi: (.5, .5)))
    if P.get('cordon'):
        y0, x0, largo = (P['cuello_f'][0][1]-1.5, 2.2, 22) if P['cordon'] == 'cuello' else (P['cuello_f'][0][1]-2, 1.6, 15)
        for s in (1, -1):
            pts = []
            for i in range(60):
                y = y0-largo*i/59*(1 if s > 0 else .93); q = sobre(s*(x0+.5*math.sin(i*.09)*(i/59)+.2*i/59), y, .0035)
                if q is not None: pts.append(q)
            for _ in range(6): pts = [pts[0]]+[(pts[i-1]+pts[i]*2+pts[i+1])/4 for i in range(1, len(pts)-1)]+[pts[-1]]
            piezas.append(cordon(f'cordon{"_d" if s > 0 else "_i"}', pts))
    # Espesor de la tela: el dobladillo se ve en puños, ruedo y capucha.
    m = tela.modifiers.new('s', 'SOLIDIFY'); m.thickness = .0016 if NAME in ('camiseta', 'musculosa', 'top', 'short') else .003; m.offset = -1; m.use_rim = True; m.material_offset = 0
    tela.data.materials.append(bpy.data.materials.new('interior')); m.material_offset = 2; m.material_offset_rim = 0
    caras = len(tela.data.polygons); aplicar(tela)
    # El canto del dobladillo es un filo: si comparte normales con la tela, parece un borde inflado.
    canto = {e for p in tela.data.polygons if p.index >= 2*caras for e in p.edge_keys}
    for e in tela.data.edges: e.use_edge_sharp = e.key in canto
    return piezas

def oclusion(piezas):
    """Oclusión ambiental por vértice con Cycles: hunde axilas, pliegues e interior del cuello."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24 if FAST else 96
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = .25
    sc.render.bake.target = 'VERTEX_COLORS'
    for o in piezas:
        if not o.data.materials: o.data.materials.append(bpy.data.materials.new(o.name))
        for mt in o.data.materials: mt.use_nodes = True
        a = o.data.color_attributes.new('ao', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color = a
    for o in piezas:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

bpy.ops.wm.read_factory_settings(use_empty=True)
piezas = construir(); oclusion(piezas)
bpy.ops.object.select_all(action='DESELECT')
for o in piezas: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{NAME}.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                          export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_draco_mesh_compression_enable=True,
                          export_draco_mesh_compression_level=7, export_draco_position_quantization=14, export_draco_normal_quantization=10, export_draco_texcoord_quantization=13)
json.dump({**CAJA, 'version': hashlib.md5(open(f'{OUT}/{NAME}.glb', 'rb').read()).hexdigest()[:8], 'piezas': [o.name for o in piezas], 'molde': {k: P[k] for k in ('tipo', 'cuello_f', 'cuello_b', 'arriba', 'puno', 'abajo', 'sisa', 'elastico') if k in P}}, open(f'{OUT}/{NAME}.json', 'w'))
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{NAME}.blend')
print('LISTO', NAME, sum(len(o.data.vertices) for o in piezas), flush=True)
