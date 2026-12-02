#!/usr/bin/env python3
"""Slice reusable UI pieces out of the concept mockups.

The mockups are full screens with baked-in text, so they can't be used as whole
textures. We crop the parts that carry no dynamic state:

  hero_metro.jpg      home illustration (metro station)
  prop_*.png          bottom action buttons (labels match the game actions)

Run:
    python3 scripts/slice-ui.py
Output:
    apps/minigame-car/assets/resources/ui/
"""
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
METRO = os.path.join(ROOT, "apps/web/src/assets/images/title_metro_station_pixel_1796042506333.jpg")
GAME = os.path.join(ROOT, "apps/web/public/assets/aistudio/20430b7bf5a65d88fb5d127c9d0c55b7_0c1bd783.jpg")
GAME_MOCK = os.path.join(ROOT, "apps/web/public/assets/design/mockup_game.webp")
OUT = os.path.join(ROOT, "apps/minigame-car/assets/resources/ui")

# Bottom bar crops are relative to (0, 2200) of the game mockup.
BAR_Y = 2200
PROP_BOXES = {
    "prop_mute": (30, 15, 215, 205),
    "prop_swap": (268, 15, 455, 205),
    "prop_remove": (500, 15, 690, 205),
    "prop_shout": (722, 15, 910, 205),
    "prop_hint": (950, 15, 1140, 205),
}


def main() -> None:
    os.makedirs(OUT, exist_ok=True)

    # Home hero: the pixel-art metro station illustration.
    metro = Image.open(METRO).convert("RGB")
    hero = metro.resize((900, 672), Image.LANCZOS)
    hero.save(os.path.join(OUT, "hero_metro.jpg"), quality=86)
    print(f"hero_metro     {hero.size[0]}x{hero.size[1]}")

    # Empty carriage (header text is covered by our own plate at runtime).
    mock = Image.open(GAME_MOCK).convert("RGB")
    carriage = mock.crop((25, 385, 1135, 615)).resize((750, 155), Image.LANCZOS)
    carriage.save(os.path.join(OUT, "carriage_bg.png"))
    print(f"carriage_bg     {carriage.size[0]}x{carriage.size[1]}")

    game = Image.open(GAME)
    for name, (x0, y0, x1, y1) in PROP_BOXES.items():
        crop = game.crop((x0, BAR_Y + y0, x1, BAR_Y + y1)).convert("RGBA")
        mask = Image.new("L", crop.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, crop.width - 1, crop.height - 1], radius=26, fill=255
        )
        crop.putalpha(mask)
        crop.save(os.path.join(OUT, f"{name}.png"))
        print(f"{name:15s} {crop.size[0]}x{crop.size[1]}")


if __name__ == "__main__":
    main()
