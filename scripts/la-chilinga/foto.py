"""Foto de estudio de una prenda, con trazado de rayos. La llama `fotos.py`, no hace falta correrla a mano.

    blender -b --python scripts/la-chilinga/foto.py -- <carpeta> <slug> [slug ...]

En la carpeta espera <slug>.json y <slug>-{color,relieve,normal,orm,pano,hondo}.png; deja <slug>-{tres,frente,espalda}.png con fondo transparente.
"""
import bpy, json, math, pathlib, sys
from mathutils import Vector

RAIZ = pathlib.Path(__file__).resolve().parents[2]
CARPETA, *SLUGS = sys.argv[sys.argv.index('--')+1:]
VISTAS = {'tres': (-34, 6), 'frente': (0, 3), 'espalda': (180, 3)}  # giro y altura de la cámara, en grados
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
    te = d['tela']; capa = te.get('capa') or (0, 0)
    bs.inputs['Roughness'].default_value = .5 if duro else te['rugosidad']
    bs.inputs['Specular IOR Level'].default_value = .3 if duro else te['reflejo']*.5
    if not duro:
        bs.inputs['Sheen Weight'].default_value = min(.1, te['pelusa'][0]*.3); bs.inputs['Sheen Roughness'].default_value = te['pelusa'][1]
        bs.inputs['Coat Weight'].default_value, bs.inputs['Coat Roughness'].default_value = capa
    cuerpo = lineal(partes['cuerpo'])
    if con_mapa:
        t = N('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{CARPETA}/{slug}-color.png'); t.interpolation = 'Cubic'; L(t.outputs[0], bs.inputs['Base Color'])
    else:
        clave = 'cordon' if nombre.startswith('cordon') else 'cierre' if nombre in ('cinta', 'cierre', 'tirador') else nombre
        bs.inputs['Base Color'].default_value = mezcla(cuerpo, lineal('#d9d6d0'), .12 if prenda in ('buzo', 'hoodie') else .4) if nombre == 'interior' else lineal(partes.get(clave) or partes['cuerpo'])
    if duro: return
    if nombre == 'cinta' or nombre.startswith('cordon'): return
    # La misma tela que el visor: los mapas y los números salen de lib/la-chilinga/telas.ts.
    uv = N('ShaderNodeUVMap'); rib = nombre == 'cuello' and prenda != 'impermeable'
    def mapa(que, cm):
        x, y = d['ancho']/cm, d['alto']/cm; mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (x, y, 1); mp.inputs['Location'].default_value = (0, 1-y, 0); L(uv.outputs[0], mp.inputs[0])
        t = N('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{CARPETA}/{slug}-{que}.png', check_existing=True); t.image.colorspace_settings.name = 'Non-Color'; L(mp.outputs[0], t.inputs[0]); return t.outputs[0]
    def cuenta(op, a, *resto):  # opera sobre un número o un vector, según lo que entre
        n = N('ShaderNodeVectorMath' if op in ('MULTIPLY_ADD', 'ADD') else 'ShaderNodeMath'); n.operation = op; L(a, n.inputs[0])
        for i, v in enumerate(resto, 1):
            if hasattr(v, 'is_linked'): L(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    def recta(a, por, mas): n = N('ShaderNodeMath'); n.operation = 'MULTIPLY_ADD'; L(a, n.inputs[0]); n.inputs[1].default_value, n.inputs[2].default_value = por, mas; return n.outputs[0]
    normal = None
    if not rib:
        k, w = te['relieve'], te['arrugas']
        hebra = cuenta('MULTIPLY_ADD', mapa('normal', te['cm']), (2*k, 2*k, 2), (-k, -k, -1)); pano = cuenta('MULTIPLY_ADD', mapa('pano', 60), (2*w, 2*w, 0), (-w, -w, 0))
        nm = N('ShaderNodeNormalMap'); L(cuenta('MULTIPLY_ADD', cuenta('ADD', hebra, pano), (.5,)*3, (.5,)*3), nm.inputs['Color']); normal = nm.outputs[0]
        orm = N('ShaderNodeSeparateColor'); L(mapa('orm', te['cm']), orm.inputs[0])
        r = cuenta('MULTIPLY', orm.outputs[1], te['rugosidad']*1.12); r.node.use_clamp = True; L(r, bs.inputs['Roughness'])
        # Tono de la hebra, y menos luz en el fondo de cada arruga.
        tono = recta(orm.outputs[2], te['grano'], 1-.55*te['grano']); h = .22*min(1, w*te['sombra']); tono = cuenta('MULTIPLY', tono, recta(mapa('hondo', 60), h, 1-h))
        col = bs.inputs['Base Color']; base = col.links[0].from_socket if col.is_linked else None
        mz = N('ShaderNodeMix'); mz.data_type = 'RGBA'; mz.blend_type = 'MULTIPLY'; mz.inputs[0].default_value = 1
        if base: L(base, mz.inputs[6])
        else: mz.inputs[6].default_value = col.default_value
        gris = N('ShaderNodeCombineColor'); [L(tono, i) for i in gris.inputs]; L(gris.outputs[0], mz.inputs[7]); L(mz.outputs[2], col)
    else:
        w = N('ShaderNodeTexWave'); w.bands_direction = 'X'; w.inputs['Scale'].default_value = 3.6; L(uv.outputs[0], w.inputs['Vector'])
        b2 = N('ShaderNodeBump'); b2.inputs['Strength'].default_value = .5; b2.inputs['Distance'].default_value = .0007; L(w.outputs[0], b2.inputs['Height']); normal = b2.outputs[0]
    if nombre == 'cuerpo':
        r = N('ShaderNodeTexImage'); r.image = bpy.data.images.load(f'{CARPETA}/{slug}-relieve.png'); r.image.colorspace_settings.name = 'Non-Color'; r.interpolation = 'Cubic'
        b2 = N('ShaderNodeBump'); b2.inputs['Distance'].default_value = ALTO_RELIEVE*te['costura']; L(r.outputs[0], b2.inputs['Height']); L(normal, b2.inputs['Normal']); normal = b2.outputs[0]
    L(normal, bs.inputs['Normal']); L(normal, bs.inputs['Coat Normal'])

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
