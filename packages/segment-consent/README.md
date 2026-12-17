# `@transcend-io/segment-consent`

Map Transcend Consent Management purposes into Segment's consent object for browser and server analytics.

## Install

```bash
pnpm add @transcend-io/segment-consent
```

## Browser

```ts
import { AnalyticsBrowser } from '@segment/analytics-next';
import { withTranscendConsent } from '@transcend-io/segment-consent/browser';

const analytics = AnalyticsBrowser.load({ writeKey: 'YOUR_WRITE_KEY' });
withTranscendConsent(analytics);
```

## Server

```ts
import { buildSegmentConsentContext } from '@transcend-io/segment-consent/server';
import { parseConsentCookie } from '@transcend-io/consent-server';

const consent = parseConsentCookie(req.headers.cookie);
const context = buildSegmentConsentContext(consent);
```

## Docs

See [Segment and Transcend Consent](https://docs.transcend.io/docs/articles/consent-management/configuration/consent-integrations/segment).
