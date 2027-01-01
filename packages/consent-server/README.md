# `@transcend-io/consent-server`

Parse the Transcend Consent Management (`tcm`) cookie on your backend and gate server-side marketing events.

## Install

```bash
pnpm add @transcend-io/consent-server
```

## Usage

```ts
import { parseConsentCookie, isConsented } from '@transcend-io/consent-server';

const consent = parseConsentCookie(req.headers.cookie);
const ok = isConsented(consent, ['Advertising'], {
  defaults: { Advertising: false },
});
```

Missing, unparseable, or unconfirmed cookies fail closed: `isConsented` returns the `defaults` you pass in. A purpose set to `Auto` in the cookie also resolves from `defaults`. The defaults are yours to set per regime. This package does not know your regime policy.

## Expiry and decisions

Pass `maxAgeMs` to treat a cookie whose `timestamp` is older than that as unconfirmed. A missing or unparseable timestamp also counts as expired when `maxAgeMs` is set.

```ts
const ok = isConsented(consent, ['Advertising'], {
  defaults: { Advertising: false },
  maxAgeMs: 1000 * 60 * 60 * 24 * 180,
  onDecision: ({ purpose, consented, reason }) => {
    // Log locally. Reasons: purpose-allowed, purpose-denied,
    // default-allowed, default-denied,
    // expired-default-allowed, expired-default-denied.
  },
});
```

`onDecision` fires once per purpose checked. It makes no network calls. Nothing in this package reports usage to Transcend.

## Limits

- Only calls you wrap with `isConsented` are gated. There is no server-side equivalent of the browser unknown request policy (URP). Unwrapped calls go through.
- For anonymous users, read the cookie from each request. It arrives already resolved by airgap.js in the browser. Do not build your own consent store. For identified users, query the Preference Store, which does resolution.

## Docs

See [Block Server-Side Marketing Events](https://docs.transcend.io/docs/articles/consent-management/server-side-consent-enforcement).
