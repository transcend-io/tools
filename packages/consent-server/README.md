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

Missing, unparseable, or unconfirmed cookies fail closed: `isConsented` returns the `defaults` you pass in.

## Docs

See [Block Server-Side Marketing Events](https://docs.transcend.io/docs/articles/consent-management/server-side-consent-enforcement).
