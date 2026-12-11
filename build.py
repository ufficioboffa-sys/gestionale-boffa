#!/usr/bin/env python3
"""Boffa Gestionale · prepara i file da pubblicare (da lanciare dopo ogni modifica, prima del commit).

- ordini/app.js e magazzino/app.js  -> versioni compresse .min.js
- css (font + Staffing + accesso + Magazzino) -> un solo css/gestionale.min.css, uguale per tutte le pagine
- ogni riferimento interno riceve ?v=<impronta>: il telefono tiene i file in memoria e li riscarica
  solo quando cambiano davvero (vedi sw.js).
Serve esbuild:  npx esbuild  (lo scarica npm da solo la prima volta).
"""
import hashlib, pathlib, re, subprocess

R = pathlib.Path(__file__).resolve().parent

def esbuild(args, stdin=None):
    return subprocess.run(['npx', '--yes', 'esbuild@0.24.0', *args], cwd=R, input=stdin, capture_output=True, text=True, check=True).stdout

def h(path):
    return hashlib.sha256((R / path.lstrip('/')).read_bytes()).hexdigest()[:10]

def versiona(files, refs):
    """Scrive ?v=impronta accanto a ogni riferimento a `refs` dentro `files`."""
    for f in files:
        p = R / f
        s = p.read_text()
        for ref in refs:
            s = re.sub(re.escape(ref) + r'(\?v=[0-9a-f]+)?(?=[\'"])', ref + '?v=' + h(ref), s)
        p.write_text(s)

# 1 · css unico
css = ''.join((R / f).read_text() + '\n' for f in ['css/fonts.css', 'ordini/app.css', 'accesso.css', 'magazzino/mz.css'])
(R / 'css/gestionale.min.css').write_text(esbuild(['--loader=css', '--minify'], css))

# 2 · moduli condivisi, dal basso verso l'alto (ogni file prende l'impronta di quelli che usa)
versiona(['accesso.js'], ['/vendor/supabase.js', '/config.js'])
versiona(['avvio.js', 'area.js', 'magazzino/app.js'], ['/accesso.js'])
versiona(['magazzino/app.js'], ['/vendor/qrcode.js'])

# 3 · versioni compresse
esbuild(['ordini/app.js', '--minify', '--target=es2018', '--outfile=ordini/app.min.js'])
esbuild(['magazzino/app.js', '--minify', '--format=esm', '--target=es2020', '--outfile=magazzino/app.min.js'])
versiona(['avvio.js', 'area.js', 'struttura.js'], ['/ordini/app.min.js'])
versiona(['magazzino/app.js'], ['/ordini/app.min.js'])
esbuild(['magazzino/app.js', '--minify', '--format=esm', '--target=es2020', '--outfile=magazzino/app.min.js'])
versiona(['avvio.js'], ['/magazzino/app.min.js'])

# 4 · pagine
pagine = ['index.html', 'magazzino/index.html', 's.html', 'area/index.html']
versiona(pagine, ['/css/gestionale.min.css', '/avvio.js', '/area.js', '/struttura.js', '/magazzino/app.min.js', '/ordini/app.min.js',
                  '/accesso.js', '/config.js', '/vendor/supabase.js', '/nav-vivo.js'])
for f in ['ordini/app.min.js', 'magazzino/app.min.js', 'css/gestionale.min.css', 'vendor/supabase.js']:
    print(f'{f:28} {(R / f).stat().st_size:>8,} byte')
