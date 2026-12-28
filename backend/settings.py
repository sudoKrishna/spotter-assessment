import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DIST = BASE_DIR / "dist"
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY") or secrets.token_hex()
ROOT_URLCONF = "backend.urls"
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "*").split(",")
