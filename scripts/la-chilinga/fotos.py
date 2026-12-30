"""Saca las fotos del catálogo: pinta cada producto con el mismo código del estudio y lo fotografía en Blender.

    python scripts/la-chilinga/fotos.py [http://localhost:3000] [slug ...]

Necesita la app corriendo, Bun (`npx bun@1`), Blender (en el PATH, o BLENDER=/ruta) y `pip install playwright pillow`
(con `playwright install chromium`, o CHROMIUM=/ruta/al/navegador).
Escribe public/la-chilinga/fotos/<slug>-{tres,frente,espalda}.webp y molde.webp (o en SALIDA=/carpeta, para probar).
"""
import base64, concurrent.futures, io, json, os, pathlib, subprocess, sys, tempfile
from PIL import Image
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SALIDA = pathlib.Path(os.environ.get('SALIDA') or RAIZ/'public/la-chilinga/fotos')
BASE = next((a for a in sys.argv[1:] if a.startswith('http')), 'http://localhost:3000')
SLUGS = [a for a in sys.argv[1:] if not a.startswith('http')]
FONDO, A_LA_VEZ = (247, 247, 247), 2
HILOS = max(1, (os.cpu_count() or 4)//A_LA_VEZ-1)

def pintar(carpeta):
    global SLUGS
    subprocess.run(['npx', '-y', 'bun@1', 'build', str(RAIZ/'scripts/la-chilinga/pintar-fotos.ts'), '--outfile', f'{carpeta}/pintar.js', '--target', 'browser', '--format', 'iife'], check=True, stdout=subprocess.DEVNULL)
    with sync_playwright() as p:
        nav = p.chromium.launch(executable_path=os.environ.get('CHROMIUM')); pagina = nav.new_page()
        pagina.goto(f'{BASE}/la-chilinga'); pagina.evaluate(pathlib.Path(f'{carpeta}/pintar.js').read_text())
        SLUGS = SLUGS or pagina.evaluate('slugs()')
        for slug in SLUGS:
            d = pagina.evaluate('s => pintarProducto(s)', slug)
            for que in ('color', 'relieve'): pathlib.Path(f'{carpeta}/{slug}-{que}.png').write_bytes(base64.b64decode(d.pop(que).split(',')[1]))
            for que, m in d.pop('mapas').items():
                r, g, b, a = Image.frombytes('RGBA', (m['lado'],)*2, base64.b64decode(m['datos'])).split()
                if que != 'orm': g = g.point(lambda v: 255-v)  # en Blender la V del molde va para arriba
                Image.merge('RGB', (r, g, b)).save(f'{carpeta}/{slug}-{que}.png')
                if que == 'pano': a.save(f'{carpeta}/{slug}-hondo.png')
            pathlib.Path(f'{carpeta}/{slug}.json').write_text(json.dumps(d))
        if 'camiseta-31' in SLUGS:  # el molde pintado, igual al que se descarga del estudio
            im = Image.open(io.BytesIO(base64.b64decode(pagina.evaluate("moldePintado('camiseta-31')")))).convert('RGB'); im.thumbnail((1400, 760), Image.LANCZOS)
            hoja = Image.new('RGB', (1400, 760), (255, 255, 255)); hoja.paste(im, ((1400-im.width)//2, (760-im.height)//2)); hoja.save(SALIDA/'molde.webp', quality=86, method=6)
        nav.close()

def fotografiar(carpeta, slugs):
    if not slugs: return
    r = subprocess.run([os.environ.get('BLENDER', 'blender'), '-b', '-t', str(HILOS), '--python-exit-code', '3', '--python', str(RAIZ/'scripts/la-chilinga/foto.py'), '--', carpeta, *slugs], capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stdout[-2000:]+r.stderr[-2000:])
    for slug in slugs:
        for vista in ('tres', 'frente', 'espalda'):
            im = Image.open(f'{carpeta}/{slug}-{vista}.png').convert('RGBA'); hoja = Image.new('RGBA', im.size, (*FONDO, 255)); hoja.alpha_composite(im)
            hoja.convert('RGB').save(SALIDA/f'{slug}-{vista}.webp', quality=88, method=6)
        print('✓', slug, flush=True)

SALIDA.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as carpeta:
    pintar(carpeta)
    with concurrent.futures.ThreadPoolExecutor(A_LA_VEZ) as tanda: list(tanda.map(lambda i: fotografiar(carpeta, SLUGS[i::A_LA_VEZ]), range(A_LA_VEZ)))
