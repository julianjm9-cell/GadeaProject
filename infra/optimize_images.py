"""Crea las versiones ligeras (-optimized.webp) que el backend entrega a los navegadores.

El original PNG no se toca: `raster_response` lo sigue sirviendo a quien no acepta WebP.
Uso: python infra/optimize_images.py          crea las que falten o hayan quedado antiguas
     python infra/optimize_images.py --todas  las rehace todas
     python infra/optimize_images.py --check  falla si falta alguna o ya no se parece al original
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[1]
FOLDERS = (
    "backend/app/static/assets/brand", "marketing/app_landings_demo/assets/landing", "apps/e25/assets/desk",
    "apps/profesor/assets/games", "apps/cambridge/assets/games",
)
FILES = ("apps/profesor/assets/profesor-study-room.png", "marketing/app_landings_demo/assets/brand/hazlotu-logo.png")
MINIMUM = 100 * 1024
MAX_DIFFERENCE = 1.5  # diferencia media de brillo, de 0 a 255; a ese nivel no se distinguen a la vista


def sources():
    files = [path for folder in FOLDERS for path in sorted((ROOT / folder).glob("*.png"))] + [ROOT / name for name in FILES]
    return [path for path in files if path.stat().st_size >= MINIMUM]


def variant(path):
    return path.with_name(path.stem + "-optimized.webp")


def over_white(image):
    image = image.convert("RGBA")
    return Image.alpha_composite(Image.new("RGBA", image.size, "white"), image).convert("L")


def difference(path):
    """Diferencia media entre original y versión ligera, o None si no sirven para lo mismo."""
    with Image.open(path) as original, Image.open(variant(path)) as light:
        if original.size != light.size:
            return None
        return ImageStat.Stat(ImageChops.difference(over_white(original), over_white(light))).mean[0]


def problem(path):
    if not variant(path).exists():
        return "falta"
    if variant(path).stat().st_size >= path.stat().st_size:
        return "pesa más que el original"
    value = difference(path)
    return "medidas distintas" if value is None else "no se parece al original" if value > MAX_DIFFERENCE else ""


def main(arguments):
    failures = [(path, reason) for path in sources() if (reason := "se rehace" if "--todas" in arguments else problem(path))]
    if "--check" in arguments:
        for path, reason in failures:
            print(f"{path.relative_to(ROOT).as_posix()}: {reason}")
        return 1 if failures else 0
    for path, _ in failures:
        for quality in (88, 93, 96):  # las ilustraciones con mucho detalle necesitan más
            with Image.open(path) as image:
                image.save(variant(path), "WEBP", quality=quality, alpha_quality=95, method=6)
            if not problem(path):
                break
        print(f"{path.stat().st_size // 1024:>5} KB -> {variant(path).stat().st_size // 1024:>4} KB  "
              f"dif {difference(path):.2f}  {path.relative_to(ROOT).as_posix()}")
        if reason := problem(path):
            print(f"      revisar: {reason}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
