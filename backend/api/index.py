"""Serverless FastAPI entrypoint for optional Vercel deployment."""
from __future__ import annotations

import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
ROOT_DIR = BACKEND_DIR.parent
for path_entry in (str(BACKEND_DIR), str(ROOT_DIR)):
    if path_entry not in sys.path:
        sys.path.insert(0, path_entry)

os.environ.setdefault("AEGIS_INFERENCE_MODE", "portable_json")

from app.main import app  # noqa: E402, F401
