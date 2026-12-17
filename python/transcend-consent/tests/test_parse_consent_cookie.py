from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from transcend_consent import is_consented, parse_consent_cookie

FIXTURES = Path(__file__).resolve().parents[3] / "fixtures" / "consent-cookies"
MANIFEST = json.loads((FIXTURES / "manifest.json").read_text())


def test_golden_fixtures() -> None:
    for fixture in MANIFEST["fixtures"]:
        value = (FIXTURES / fixture["file"]).read_text()
        parsed = parse_consent_cookie(value)
        if fixture["expected"] is None:
            assert parsed is None
        else:
            assert parsed is not None
            assert parsed["confirmed"] == fixture["expected"]["confirmed"]
            assert parsed["purposes"] == fixture["expected"]["purposes"]


def test_cookie_header() -> None:
    raw = (FIXTURES / "confirmed-raw.value.txt").read_text()
    parsed = parse_consent_cookie(f"session=abc; tcm={raw}; other=1")
    assert parsed is not None
    assert parsed["confirmed"] is True


def test_is_consented_fail_closed() -> None:
    defaults = {"Advertising": False, "Analytics": False}
    assert is_consented(None, ["Advertising"], defaults=defaults) is False

    unconfirmed = parse_consent_cookie(
        (FIXTURES / "unconfirmed-raw.value.txt").read_text()
    )
    assert is_consented(unconfirmed, ["Advertising"], defaults=defaults) is False

    confirmed = parse_consent_cookie(
        (FIXTURES / "confirmed-raw.value.txt").read_text()
    )
    assert is_consented(confirmed, ["Analytics"], defaults=defaults) is True
    assert is_consented(confirmed, ["Advertising"], defaults=defaults) is False


def test_is_consented_max_age_and_decisions() -> None:
    consent = {
        "purposes": {"Analytics": True, "Advertising": "Auto"},
        "confirmed": True,
        "timestamp": "2026-12-17T11:00:00Z",
    }
    now_ms = datetime(2026, 12, 17, 12, tzinfo=timezone.utc).timestamp() * 1000

    # Expired: falls back to defaults.
    assert (
        is_consented(
            consent,
            ["Analytics"],
            defaults={"Analytics": False},
            max_age_ms=60_000,
            now_ms=now_ms,
        )
        is False
    )
    # Fresh: cookie value honored. Auto resolves from defaults.
    decisions = []
    assert (
        is_consented(
            consent,
            ["Analytics", "Advertising"],
            defaults={"Analytics": False, "Advertising": True},
            max_age_ms=3_600_000,
            now_ms=now_ms,
            on_decision=decisions.append,
        )
        is True
    )
    assert decisions == [
        {"purpose": "Analytics", "consented": True, "reason": "purpose-allowed"},
        {"purpose": "Advertising", "consented": True, "reason": "default-allowed"},
    ]
