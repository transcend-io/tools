"""Decode raw, URL-encoded, or Base64-encoded consent cookie values."""

from __future__ import annotations

import base64
from urllib.parse import unquote


def decode_consent_cookie(consent_cookie: str) -> str:
    """Decode a consent cookie value using airgap.js first-character heuristics."""
    if not consent_cookie:
        return ""
    try:
        if consent_cookie[0] == "{":
            return consent_cookie
        if consent_cookie[0] == "%":
            return unquote(consent_cookie)
        return base64.b64decode(consent_cookie).decode("utf-8")
    except Exception:
        return ""
