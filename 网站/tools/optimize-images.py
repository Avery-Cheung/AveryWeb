"""Generate web-sized derivatives; keep original project artwork untouched."""
from pathlib import Path
from PIL import Image, ImageOps
import json

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'optimized'
OUT.mkdir(parents=True, exist_ok=True)
manifest = {}

def convert(source, widths, quality=85):
    with Image.open(source) as raw:
        original = ImageOps.exif_transpose(raw).convert('RGBA' if 'A' in raw.getbands() else 'RGB')
        variants = []
        for width in sorted({min(w, original.width) for w in widths}):
            height = round(original.height * width / original.width)
            output = OUT / f'{source.stem}-{width}.webp'
            original.resize((width, height), Image.Resampling.LANCZOS).save(output, 'WEBP', quality=quality, method=6)
            variants.append({'url': output.relative_to(ROOT).as_posix(), 'width': width, 'height': height, 'bytes': output.stat().st_size})
        return {'original': source.relative_to(ROOT).as_posix(), 'originalBytes': source.stat().st_size,
                'width': original.width, 'height': original.height, 'variants': variants,
                'srcset': ', '.join(f"{v['url']} {v['width']}w" for v in variants)}

for source in sorted((ROOT / 'assets' / 'projects').glob('*')):
    if source.suffix.lower() in {'.png', '.jpg', '.jpeg', '.webp'}:
        manifest[source.stem] = convert(source, [480, 960, 1440])
manifest['wallpaper'] = convert(ROOT / 'assets/aero/eco-wallpaper.png', [960, 1920], 88)
(OUT / 'images.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', 'utf-8')
(ROOT / 'assets/optimized-images.js').write_text('window.AVERY_IMAGES = ' + json.dumps(manifest, ensure_ascii=False) + ';\n', 'utf-8')
print(json.dumps({name: {'original': data['originalBytes'], 'largestWebP': data['variants'][-1]['bytes']} for name, data in manifest.items()}, indent=2))
