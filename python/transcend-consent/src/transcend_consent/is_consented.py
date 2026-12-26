"""Fail-closed purpose checks for server-side gating."""

from __future__ import annotations

import time
from collections.abc import Callable, Mapping
from datetime import datetime
from typing import Any


def _is_expired(
    consent: Mapping[str, Any],
    max_age_ms: float | None,
    now_ms: float,
) -> bool:
    if max_age_ms is None:
        return False
    timestamp = consent.get("timestamp")
    if not isinstance(timestamp, str):
        return True
    try:
        parsed = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
    except ValueError:
        return True
    return now_ms - parsed.timestamp() * 1000 > max_age_ms


def _from_defaults(
    purpose: str,
    defaults: Mapping[str, Any] | None,
    expired: bool,
) -> tuple[bool, str]:
    consented = defaults is not None and defaults.get(purpose) is True
    if expired:
        return consented, (
            "expired-default-allowed" if consented else "expired-default-denied"
        )
    return consented, "default-allowed" if consented else "default-denied"


def _resolve_purpose(
    consent: Mapping[str, Any] | None,
    purpose: str,
    defaults: Mapping[str, Any] | None,
    max_age_ms: float | None,
    now_ms: float,
) -> tuple[bool, str]:
    if consent is None:
        return _from_defaults(purpose, defaults, expired=False)

    if _is_expired(consent, max_age_ms, now_ms):
        return _from_defaults(purpose, defaults, expired=True)

    if consent.get("confirmed") is not True:
        return _from_defaults(purpose, defaults, expired=False)

    purpose_map = consent.get("purposes") or {}
    if not isinstance(purpose_map, Mapping):
        return _from_defaults(purpose, defaults, expired=False)

    value = purpose_map.get(purpose)
    if value is True:
        return True, "purpose-allowed"
    if value is False:
        return False, "purpose-denied"
    # 'Auto' and missing purposes fall back to caller defaults
    return _from_defaults(purpose, defaults, expired=False)


def is_consented(
    consent: Mapping[str, Any] | None,
    purposes: list[str],
    *,
    defaults: Mapping[str, Any],
    max_age_ms: float | None = None,
    now_ms: float | None = None,
    on_decision: Callable[[dict[str, Any]], None] | None = None,
) -> bool:
    """
    Return True when every listed purpose is allowed.

    Missing, unparseable, or unconfirmed consent fails closed to ``defaults``.
    An expired cookie (older than ``max_age_ms``) counts as unconfirmed.
    ``on_decision`` is called once per purpose with a ``purpose``,
    ``consented``, and ``reason`` dict.
    """
    if not purposes:
        return True

    now = time.time() * 1000 if now_ms is None else now_ms
    all_consented = True
    for purpose in purposes:
        consented, reason = _resolve_purpose(
            consent, purpose, defaults, max_age_ms, now
        )
        if on_decision is not None:
            on_decision(
                {"purpose": purpose, "consented": consented, "reason": reason}
            )
        all_consented = all_consented and consented
    return all_consented
