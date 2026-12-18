# transcend-consent

Parse the Transcend Consent Management (`tcm`) cookie on your Python backend and gate server-side marketing events.

## Install

```bash
pip install transcend-consent
```

## Usage

```python
from transcend_consent import parse_consent_cookie, is_consented

consent = parse_consent_cookie(request.headers.get("Cookie"))
ok = is_consented(
    consent,
    ["Advertising"],
    defaults={"Advertising": False},
)
```

Missing, unparseable, or unconfirmed cookies fail closed.
