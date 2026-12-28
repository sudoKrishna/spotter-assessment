import time
from unittest import TestCase
from unittest.mock import patch

from django.test import Client

from backend.wsgi import application


class PlannerApiTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.trip = dict(origin="Chicago", destination="Detroit", start=time.time()+3600,
                         step=25, load=32000, demo="true")

    def test_demo(self):
        response = self.client.get("/api", self.trip)
        self.assertEqual(response.status_code, 200)
        routes = response.json()["routes"]
        self.assertEqual(len(routes), 3)
        self.assertEqual(len(routes[0]["points"][0]["hours"]), 49)

    def test_invalid_spacing(self):
        self.trip["step"] = 13
        self.assertEqual(self.client.get("/api", self.trip).status_code, 400)

    @patch("backend.services.routing.fetch", return_value={"features": []})
    def test_unknown_location(self, fetch):
        self.trip.update(demo="false", origin="Unknown location")
        response = self.client.get("/api", self.trip)
        self.assertEqual(response.status_code, 400)
        self.assertIn("Location not found", response.json()["error"])
