import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock
from PIL import Image
from main import generate_ticket, COLOR_THEMES, draw_ticket_code


class PlanetariumTicketTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.output = Path(self.temp.name) / "ticket.png"

    def tearDown(self):
        self.temp.cleanup()

    def test_ticket_is_created_and_has_correct_size(self):
        generate_ticket(
            self.output,
            session="Тестовый сеанс",
            date="01.01.2027",
            time="12:00",
            hall=1,
            row=1,
            seat=1,
            price=100,
        )
        self.assertTrue(self.output.exists())
        with Image.open(self.output) as ticket:
            self.assertEqual(ticket.size, (600, 350))

    def test_different_sessions_produce_different_tickets(self):
        ticket1 = Path(self.temp.name) / "t1.png"
        ticket2 = Path(self.temp.name) / "t2.png"
        generate_ticket(ticket1, session="Сеанс А", date="01.01.2027", time="12:00", hall=1, row=1, seat=1, price=100)
        generate_ticket(ticket2, session="Сеанс Б", date="01.01.2027", time="12:00", hall=1, row=1, seat=1, price=100)
        with Image.open(ticket1) as im1, Image.open(ticket2) as im2:
            self.assertNotEqual(im1.tobytes(), im2.tobytes())

    def test_color_themes_are_available(self):
        self.assertIn("night", COLOR_THEMES)
        self.assertIn("aurora", COLOR_THEMES)
        self.assertIn("galaxy", COLOR_THEMES)

    def test_ticket_has_dark_background(self):
        generate_ticket(
            self.output,
            session="Сеанс",
            date="01.01.2027",
            time="12:00",
            hall=1,
            row=1,
            seat=1,
            price=100,
        )
        with Image.open(self.output) as ticket:
            pixel = ticket.getpixel((10, 10))
            self.assertLess(sum(pixel) / 3, 100)

    def test_output_directory_is_created(self):
        nested = Path(self.temp.name) / "subdir" / "ticket.png"
        generate_ticket(
            nested,
            session="Сеанс",
            date="01.01.2027",
            time="12:00",
            hall=1,
            row=1,
            seat=1,
            price=100,
        )
        self.assertTrue(nested.exists())

    def test_ticket_code_is_separated_from_details(self):
        draw = Mock()
        draw_ticket_code(
            draw,
            fonts={"small": object(), "mono": object()},
            code="PLT-1234-567",
            theme=COLOR_THEMES["night"],
        )

        text_positions = [call.args[0] for call in draw.text.call_args_list]
        qr_positions = [call.args[0] for call in draw.rectangle.call_args_list]
        self.assertTrue(all(x >= 400 for x, _ in text_positions))
        self.assertTrue(all(x >= 500 for x, _, _, _ in qr_positions))


if __name__ == "__main__":
    unittest.main()
