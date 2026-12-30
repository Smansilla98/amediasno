"""Foto de estudio de una prenda, con trazado de rayos. La llama `fotos.py`, no hace falta correrla a mano.

    blender -b --python scripts/la-chilinga/foto.py -- <carpeta> <slug> [slug ...]

En la carpeta espera <slug>.json, <slug>-color.png y <slug>-relieve.png; deja <slug>-{tres,frente,espalda}.png con fondo transparente.
"""
import bpy, json, math, pathlib, sys
from mathutils import Vector

RAIZ = pathlib.Path(__file__).resolve().parents[2]
CARPETA, *SLUGS = sys.argv[sys.argv.index('--')+1:]
VISTAS = {'tres': (-34, 6), 'frente': (0, 3), 'espalda': (180, 3)}  # giro y altura de la cámara, en grados
FRISA, LISA = ('buzo', 'hoodie', 'pantalon', 'recto'), ('impermeable',)
ALTO_RELIEVE = .0045  # igual que en lib/la-chilinga/pintar.ts

def lineal(hexa):
    v = [int(hexa[i:i+2], 16)/255 for i in (1, 3, 5)]
    return (*[c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in v], 1)
def mezcla(a, b, t): return tuple(x+(y-x)*t for x, y in zip(a, b))

def material(m, nombre, d, prenda, slug):
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new
    sal, bs = N('ShaderNodeOutputMaterial'), N('ShaderNodeBsdfPrincipled'); L(bs.outputs[0], sal.inputs[0])
    duro = nombre in ('cierre', 'tirador'); partes = d['partes']
    con_mapa = nombre in ('cuerpo', 'tapeta') or nombre == 'bolsillo' and not partes['bolsillo']
    bs.inputs['Roughness'].default_value = .5 if duro else .52 if prenda in LISA else .68 if prenda == 'campera' else .92
    bs.inputs['Specular IOR Level'].default_value = .3 if duro else .32 if prenda in LISA else .18
    if not duro and prenda not in LISA: bs.inputs['Sheen Weight'].default_value = .12; bs.inputs['Sheen Roughness'].default_value = .5
    cuerpo = lineal(partes['cuerpo'])
    if con_mapa:
        t = N('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{CARPETA}/{slug}-color.png'); t.interpolation = 'Cubic'; L(t.outputs[0], bs.inputs['Base Color'])
    else:
        clave = 'cordon' if nombre.startswith('cordon') else 'cierre' if nombre in ('cinta', 'cierre', 'tirador') else nombre
        bs.inputs['Base Color'].default_value = mezcla(cuerpo, lineal('#d9d6d0'), .12 if prenda in ('buzo', 'hoodie') else .4) if nombre == 'interior' else lineal(partes.get(clave) or partes['cuerpo'])
    if duro: return
    # Grano de la tela: hebras horizontales en el punto, pelusa en la frisa, casi nada en el impermeable.
    uv = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); L(uv.outputs['Object'], mp.inputs[0])
    mp.inputs['Scale'].default_value = (900, 900, 900) if prenda in FRISA else (260, 260, 1500)
    ru = N('ShaderNodeTexNoise'); ru.inputs['Scale'].default_value = 1; ru.inputs['Detail'].default_value = 3; L(mp.outputs[0], ru.inputs['Vector'])
    bu = N('ShaderNodeBump'); bu.inputs['Strength'].default_value = .12 if prenda in LISA else .4; bu.inputs['Distance'].default_value = .0005; L(ru.outputs[0], bu.inputs['Height']); L(bu.outputs[0], bs.inputs['Normal'])
    if nombre == 'cuello' and prenda != 'impermeable':  # rib del cuello
        u = N('ShaderNodeUVMap'); w = N('ShaderNodeTexWave'); w.bands_direction = 'X'; w.inputs['Scale'].default_value = 3.6; L(u.outputs[0], w.inputs['Vector'])
        b2 = N('ShaderNodeBump'); b2.inputs['Strength'].default_value = .5; b2.inputs['Distance'].default_value = .0007; L(w.outputs[0], b2.inputs['Height']); L(b2.outputs[0], bu.inputs['Normal'])
    if nombre == 'cuerpo':
        r = N('ShaderNodeTexImage'); r.image = bpy.data.images.load(f'{CARPETA}/{slug}-relieve.png'); r.image.colorspace_settings.name = 'Non-Color'; r.interpolation = 'Cubic'
        b2 = N('ShaderNodeBump'); b2.inputs['Distance'].default_value = ALTO_RELIEVE; L(r.outputs[0], b2.inputs['Height']); L(b2.outputs[0], bu.inputs['Normal'])

def luz(nombre, lugar, tam, watts):
    l = bpy.data.lights.new(nombre, 'AREA'); l.size = tam; l.energy = watts; o = bpy.data.objects.new(nombre, l); bpy.context.collection.objects.link(o)
    o.location = lugar; o.rotation_euler = (-Vector(lugar)).to_track_quat('-Z', 'Y').to_euler(); return o

for slug in SLUGS:
    d = json.load(open(f'{CARPETA}/{slug}.json')); prenda = d['prenda']
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=str(RAIZ/f'public/la-chilinga/modelos/{prenda}.glb'))
    obs = [o for o in sc.objects if o.type == 'MESH']
    for m in {m for o in obs for m in o.data.materials}: material(m, m.name.split('.')[0], d, prenda, slug)
    bpy.context.view_layer.update(); cs = [o.matrix_world@Vector(c) for o in obs for c in o.bound_box]
    lo, hi = (Vector([f(c[i] for c in cs) for i in range(3)]) for f in (min, max)); cen, tam = (lo+hi)/2, hi-lo
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.adaptive_threshold = .04; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = 800, 920
    w = sc.world = bpy.data.worlds.new('estudio'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .52
    eje = bpy.data.objects.new('eje', None); sc.collection.objects.link(eje)
    # Softbox grande arriba a la izquierda, relleno a la derecha y una contra: las luces giran con la cámara.
    for o in (luz('principal', (-1.5, -1.5, 1.7), 1, 38), luz('relleno', (2, -1.2, .3), 1.6, 7), luz('contra', (.9, 1.6, 1.4), 1, 14)): o.parent = eje
    cam = bpy.data.cameras.new('c'); cam.lens = 100; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.parent = eje; eje.location = cen
    for vista, (giro, alza) in VISTAS.items():
        g, e = math.radians(giro), math.radians(alza)
        ancho = max(abs((c-cen).x*math.cos(g)+(c-cen).y*math.sin(g)) for c in cs)*2 if vista == 'tres' else tam.x
        R = max(tam.z*1.1/.36, ancho*1.08/(.36*800/920))+tam.y/2  # el lado largo del sensor (36 mm) con lente de 100 mm
        eje.rotation_euler = (0, 0, g); co.location = (0, -R*math.cos(e), R*math.sin(e)); co.rotation_euler = (-co.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{CARPETA}/{slug}-{vista}.png'; bpy.ops.render.render(write_still=True)
    print('LISTA', slug, flush=True)
