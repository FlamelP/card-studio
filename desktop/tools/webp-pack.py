# Riduce le immagini del pacchetto Studio: il contenuto diventa WebP, il nome resta .png (i percorsi sono anche
# costruiti nel codice). Cornici WebP qualità 92 (canale alfa senza perdita), maschere WebP senza perdita.
# Uso: python3 tools/webp-pack.py <cartella files del pacchetto>
import sys, os, io, glob
from PIL import Image
root = sys.argv[1]
before = after = 0
for p in glob.glob(os.path.join(root, 'img', '**', '*.png'), recursive=True):
    size = os.path.getsize(p)
    before += size
    im = Image.open(p)
    im = im.convert('RGBA') if im.mode in ('P', 'LA', 'L', 'RGBA', 'RGB') else im.convert('RGBA')
    b = io.BytesIO()
    if 'mask' in os.path.basename(p).lower():
        im.save(b, 'WEBP', lossless=True, method=6)
    else:
        im.save(b, 'WEBP', quality=92, method=6, alpha_quality=100)
    data = b.getvalue()
    if len(data) < size:
        open(p, 'wb').write(data)
        size = len(data)
    after += size
print(f'Immagini del pacchetto: {before/1048576:.1f} MB -> {after/1048576:.1f} MB')
