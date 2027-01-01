"""Parse Transcend consent cookies from raw values or Cookie headers."""

from __future__ import annotations

import json
import re
from typing import Any

from .decode_consent_cookie import decode_consent_cookie

DEFAULT_COOKIE_NAME = "tcm"


def consent_cookie_name(partition: str | None = None) -> str:
    """Return the cookie name for an optional storage partition."""
    if partition:
        return f"{DEFAULT_COOKIE_NAME}-{partition}"
    return DEFAULT_COOKIE_NAME


def get_cookie_value(cookie_header: str | None, name: str) -> str | None:
    """Extract a named cookie from a Cookie header."""
    if not cookie_header:
        return None
    for part in re.split(r";\s*", cookie_header):
        if "=" not in part:
            continue
        cookie_name, value = part.split("=", 1)
        if cookie_name == name:
            return value
    return None


def parse_consent_cookie(
    value_or_header: str | None,
    *,
    partition: str | None = None,
) -> dict[str, Any] | None:
    """
    Parse a Transcend consent cookie value or Cookie header.

    Returns None when the value is missing or cannot be decoded.
    """
    if not value_or_header:
        return None

    looks_like_header = ";" in value_or_header or value_or_header.startswith(
        f"{DEFAULT_COOKIE_NAME}="
    ) or (
        partition is not None
        and value_or_header.startswith(f"{DEFAULT_COOKIE_NAME}-")
    )

    raw_value = (
        get_cookie_value(value_or_header, consent_cookie_name(partition))
        if looks_like_header
        else value_or_header
    )
    if not raw_value:
        return None

    decoded = decode_consent_cookie(raw_value)
    if not decoded:
        return None

    try:
        parsed = json.loads(decoded)
    except json.JSONDecodeError:
        return None

    if not isinstance(parsed, dict) or not isinstance(parsed.get("purposes"), dict):
        return None
    return parsed
