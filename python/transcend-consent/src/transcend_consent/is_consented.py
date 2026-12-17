"""Fail-closed purpose checks for server-side gating."""

from __future__ import annotations

from typing import Any, Mapping


def _purpose_allowed(
    purposes: Mapping[str, Any],
    purpose: str,
    defaults: Mapping[str, Any],
) -> bool:
    value = purposes.get(purpose)
    if value is True:
        return True
    if value is False:
        return False
    return defaults.get(purpose) is True


def is_consented(
    consent: Mapping[str, Any] | None,
    purposes: list[str],
    *,
    defaults: Mapping[str, Any],
) -> bool:
    """
    Return True when every listed purpose is allowed.

    Missing, unparseable, or unconfirmed consent fails closed to ``defaults``.
    """
    if not purposes:
        return True

    if consent is None or consent.get("confirmed") is not True:
        return all(defaults.get(purpose) is True for purpose in purposes)

    purpose_map = consent.get("purposes") or {}
    if not isinstance(purpose_map, Mapping):
        return all(defaults.get(purpose) is True for purpose in purposes)

    return all(
        _purpose_allowed(purpose_map, purpose, defaults) for purpose in purposes
    )
