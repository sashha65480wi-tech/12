"""Генератор билетов в планетарий на библиотеке Pillow.

Создаёт изображение электронного билета с названием сеанса, датой, временем,
номером зала, рядом, местом, ценой и уникальным кодом проверки.
"""

from __future__ import annotations

import argparse
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

TICKET_WIDTH = 600
TICKET_HEIGHT = 350

# Цветовые темы оформления билета.
COLOR_THEMES = {
    "night": {
        "top": "#0b0e27",
        "bottom": "#1a1f4d",
        "text": "#ffffff",
        "accent": "#ffd700",
        "code_fill": "#e0e0e0",
    },
    "aurora": {
        "top": "#0d1b2a",
        "bottom": "#1b263b",
        "text": "#e0f7fa",
        "accent": "#00ffcc",
        "code_fill": "#b2dfdb",
    },
    "galaxy": {
        "top": "#1a0a2e",
        "bottom": "#3a1c71",
        "text": "#f3e5f5",
        "accent": "#ff00ff",
        "code_fill": "#e1bee7",
    },
}


def draw_starry_background(draw: ImageDraw.ImageDraw, theme: dict) -> None:
    """Рисует градиентное ночное небо со случайными звёздами."""
    for y in range(TICKET_HEIGHT):
        ratio = y / TICKET_HEIGHT
        r = int(int(theme["top"][1:3], 16) * (1 - ratio) + int(theme["bottom"][1:3], 16) * ratio)
        g = int(int(theme["top"][3:5], 16) * (1 - ratio) + int(theme["bottom"][3:5], 16) * ratio)
        b = int(int(theme["top"][5:7], 16) * (1 - ratio) + int(theme["bottom"][5:7], 16) * ratio)
        draw.line([(0, y), (TICKET_WIDTH, y)], fill=(r, g, b))

    random.seed(42)
    for _ in range(120):
        x = random.randint(0, TICKET_WIDTH - 1)
        y = random.randint(0, TICKET_HEIGHT - 1)
        brightness = random.randint(180, 255)
        draw.point((x, y), fill=(brightness, brightness, brightness))


def draw_planet(draw: ImageDraw.ImageDraw, theme: dict) -> None:
    """Рисует стилизованную планету в правом верхнем углу билета."""
    cx, cy, r = 500, 80, 45
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=theme["accent"])
    draw.ellipse((cx - r + 8, cy - r + 8, cx + r - 8, cy + r - 8), fill=theme["top"])
    for _ in range(15):
        px = random.randint(cx - r, cx + r)
        py = random.randint(cy - r, cy + r)
        draw.point((px, py), fill=theme["text"])


def draw_text_block(draw: ImageDraw.ImageDraw, fonts: dict, data: dict, theme: dict) -> None:
    """Наносит основную информацию о сеансе на билет."""
    y = 40
    draw.text((40, y), data["session"], font=fonts["title"], fill=theme["accent"])
    y += 55

    info_lines = [
        f"Дата:    {data['date']}",
        f"Время:   {data['time']}",
        f"Зал:     {data['hall']}",
        f"Ряд:     {data['row']}   Место:   {data['seat']}",
        f"Цена:    {data['price']} руб.",
    ]
    for line in info_lines:
        draw.text((40, y), line, font=fonts["body"], fill=theme["text"])
        y += 34


def draw_ticket_code(draw: ImageDraw.ImageDraw, fonts: dict, code: str, theme: dict) -> None:
    """Рисует уникальный код проверки билета (псевдо-QR)."""
    code_x, qr_x, by, cell = 400, 500, 220, 16
    draw.text((code_x, by - 28), "КОД ПРОВЕРКИ:", font=fonts["small"], fill=theme["accent"])

    random.seed(sum(ord(c) for c in code))
    for i, ch in enumerate(code[:12]):
        row = i // 4
        col = i % 4
        if ord(ch) % 2 == 0:
            x0 = qr_x + col * cell
            y0 = by + row * cell
            draw.rectangle((x0, y0, x0 + cell - 4, y0 + cell - 4), fill=theme["code_fill"])

    draw.text((code_x, by + 4 * cell + 8), code, font=fonts["mono"], fill=theme["text"])


def load_fonts() -> dict:
    """Загружает шрифты для оформления билета."""
    font_dir = Path(__file__).parent / "assets"
    font_path = font_dir / "DejaVuSans.ttf"
    if not font_path.exists():
        font_path = Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
    if not font_path.exists():
        font_path = Path("C:/Windows/Fonts/arial.ttf")

    return {
        "title": ImageFont.truetype(str(font_path), 32),
        "body": ImageFont.truetype(str(font_path), 22),
        "small": ImageFont.truetype(str(font_path), 16),
        "mono": ImageFont.truetype(str(font_path), 18),
    }


def generate_ticket(
    output_path: str | Path,
    session: str,
    date: str,
    time: str,
    hall: int | str,
    row: int | str,
    seat: int | str,
    price: int | str,
    color_theme: str = "night",
) -> Path:
    """Генерирует электронный билет в планетарий и сохраняет его в PNG."""
    output_path = Path(output_path)
    theme = COLOR_THEMES.get(color_theme, COLOR_THEMES["night"])
    fonts = load_fonts()

    ticket = Image.new("RGB", (TICKET_WIDTH, TICKET_HEIGHT), theme["top"])
    draw = ImageDraw.Draw(ticket)

    draw_starry_background(draw, theme)
    draw_planet(draw, theme)

    data = {
        "session": session,
        "date": date,
        "time": time,
        "hall": hall,
        "row": row,
        "seat": seat,
        "price": price,
    }
    draw_text_block(draw, fonts, data, theme)

    code = f"PLT-{random.randint(1000, 9999)}-{random.randint(100, 999)}"
    draw_ticket_code(draw, fonts, code, theme)

    # Рамка билета.
    draw.rectangle((0, 0, TICKET_WIDTH - 1, TICKET_HEIGHT - 1), outline=theme["accent"], width=4)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    ticket.save(output_path, quality=95)
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Генератор электронных билетов в планетарий.")
    parser.add_argument("--session", required=True, help="Название сеанса")
    parser.add_argument("--date", required=True, help="Дата сеанса (дд.мм.гггг)")
    parser.add_argument("--time", required=True, help="Время сеанса (чч:мм)")
    parser.add_argument("--hall", required=True, help="Номер зала")
    parser.add_argument("--row", required=True, help="Ряд")
    parser.add_argument("--seat", required=True, help="Место")
    parser.add_argument("--price", required=True, type=int, help="Цена билета в рублях")
    parser.add_argument("-o", "--output", default="output/ticket.png", help="Куда сохранить билет")
    parser.add_argument(
        "--color-theme",
        default="night",
        choices=list(COLOR_THEMES.keys()),
        help="Тема оформления билета",
    )
    args = parser.parse_args()

    result = generate_ticket(
        args.output,
        session=args.session,
        date=args.date,
        time=args.time,
        hall=args.hall,
        row=args.row,
        seat=args.seat,
        price=args.price,
        color_theme=args.color_theme,
    )
    print(f"Билет сохранён: {result.resolve()}")


if __name__ == "__main__":
    main()
