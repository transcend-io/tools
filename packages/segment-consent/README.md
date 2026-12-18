# `@transcend-io/segment-consent`

Map Transcend Consent Management purposes into Segment's consent object for browser and server analytics.

## Install

```bash
pnpm add @transcend-io/segment-consent
```

## Set Segment Category IDs first

In Segment Consent Management, create a category for each tracking type you want enforced. Set its Segment Category ID to the Transcend tracking type. The match is exact and case-sensitive. For example, use `Analytics` and `Advertising`. Use your custom purpose tracking types the same way.

If your Segment Category IDs differ, pass a `mapping` in code. The mapping renames cookie purposes to your Category IDs, or filters to a subset.

## Browser

```ts
import { AnalyticsBrowser } from '@segment/analytics-next';
import { withTranscendConsent } from '@transcend-io/segment-consent';

const analytics = AnalyticsBrowser.load({ writeKey: 'YOUR_WRITE_KEY' });
withTranscendConsent(analytics);
```

Pass `defaults` when a purpose is `Auto` in the cookie and you want regime defaults instead of false. Pass `maxAgeMs` to treat stale cookies as unconfirmed. Pass `onDecision` to log each gating decision locally.

## Server

```ts
import { buildSegmentConsentContext } from '@transcend-io/segment-consent';
import { parseConsentCookie } from '@transcend-io/consent-server';

const consent = parseConsentCookie(req.headers.cookie);
const context = buildSegmentConsentContext(consent, {
  defaults: { Analytics: true, Advertising: false },
});
```

With no `mapping`, every purpose in the cookie passes through unchanged. Segment then drops events for destinations whose categories the user did not consent to. Direct server-to-server calls that bypass Segment are not covered. Gate those in your own code with `isConsented` from `@transcend-io/consent-server`.

## Docs

See [Segment and Transcend Consent](https://docs.transcend.io/docs/articles/consent-management/configuration/consent-integrations/segment).
