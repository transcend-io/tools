import type {
  ConsentDecisionCallback,
  TrackingConsent,
  TrackingConsentDetails,
} from '@transcend-io/consent-server';

import {
  buildSegmentConsentContext,
  type PurposeCategoryMapping,
} from './mapPurposesToCategories.js';

type AirgapLike = {
  getConsent: () => TrackingConsentDetails;
  addEventListener: (type: 'consent-change' | 'consent-resolution', listener: () => void) => void;
  ready?: (callback: (airgap: AirgapLike) => void) => void;
};

type AnalyticsLike = {
  ready: (callback: () => void) => void;
  track: (...args: unknown[]) => unknown;
  page: (...args: unknown[]) => unknown;
  identify: (...args: unknown[]) => unknown;
  addSourceMiddleware?: (
    middleware: (params: {
      payload: { obj: { context?: Record<string, unknown> } };
      next: (payload: unknown) => void;
    }) => void,
  ) => void;
};

export type WithTranscendConsentOptions = {
  airgap?: AirgapLike;
  mapping?: PurposeCategoryMapping;
  /**
   * Purpose defaults for `Auto`, missing, unconfirmed, or expired consent.
   * When omitted, those cases resolve to false.
   */
  defaults?: TrackingConsent;
  /**
   * Maximum cookie age in milliseconds. Older, missing, or unparseable
   * timestamps count as unconfirmed.
   */
  maxAgeMs?: number;
  /**
   * Called once per emitted category per stamped event. Use it for local
   * logging and metrics.
   */
  onDecision?: ConsentDecisionCallback;
  /**
   * When true (default), wait for consent-resolution before calling analytics.ready callbacks that load destinations.
   */
  waitForConsent?: boolean;
};

const getGlobalAirgap = (): AirgapLike | undefined => {
  const candidate = (globalThis as { airgap?: AirgapLike }).airgap;
  return candidate && typeof candidate.getConsent === 'function' ? candidate : undefined;
};

/**
 * Attach Transcend consent to Segment analytics.js calls.
 * Stamps `context.consent` via source middleware when available, otherwise wraps track/page/identify.
 */
export const withTranscendConsent = (
  analytics: AnalyticsLike,
  options: WithTranscendConsentOptions = {},
): AnalyticsLike => {
  const waitForConsent = options.waitForConsent ?? true;
  const contextOptions = {
    mapping: options.mapping,
    defaults: options.defaults,
    maxAgeMs: options.maxAgeMs,
    onDecision: options.onDecision,
  };

  const resolveAirgap = (): AirgapLike | undefined => options.airgap ?? getGlobalAirgap();

  const stamp = (args: unknown[]): unknown[] => {
    const airgap = resolveAirgap();
    const consent = airgap?.getConsent();
    const context = buildSegmentConsentContext(consent, contextOptions);
    const stamped = { context };

    if (args.length === 0) {
      return [stamped];
    }

    const last = args[args.length - 1];
    if (typeof last === 'function') {
      return [...args.slice(0, -1), stamped, last];
    }

    // Only merge into an existing options object (has context/integrations/timestamp).
    // Plain property/trait objects stay as their own argument.
    if (
      typeof last === 'object' &&
      last !== null &&
      !Array.isArray(last) &&
      ('context' in last || 'integrations' in last || 'timestamp' in last)
    ) {
      const optionsObject = last as { context?: Record<string, unknown> };
      return [
        ...args.slice(0, -1),
        {
          ...optionsObject,
          context: {
            ...optionsObject.context,
            ...context,
          },
        },
      ];
    }

    return [...args, stamped];
  };

  if (typeof analytics.addSourceMiddleware === 'function') {
    analytics.addSourceMiddleware(({ payload, next }) => {
      const airgap = resolveAirgap();
      const consent = airgap?.getConsent();
      const context = buildSegmentConsentContext(consent, contextOptions);
      payload.obj.context = {
        ...payload.obj.context,
        ...context,
      };
      next(payload);
    });
  } else {
    const originalTrack = analytics.track.bind(analytics);
    const originalPage = analytics.page.bind(analytics);
    const originalIdentify = analytics.identify.bind(analytics);
    analytics.track = (...args: unknown[]) => originalTrack(...stamp(args));
    analytics.page = (...args: unknown[]) => originalPage(...stamp(args));
    analytics.identify = (...args: unknown[]) => originalIdentify(...stamp(args));
  }

  if (waitForConsent) {
    const airgap = resolveAirgap();
    if (airgap) {
      const originalReady = analytics.ready.bind(analytics);
      let resolved = airgap.getConsent().confirmed === true;
      const pending: Array<() => void> = [];
      airgap.addEventListener('consent-resolution', () => {
        resolved = true;
        while (pending.length > 0) {
          pending.shift()?.();
        }
      });
      airgap.addEventListener('consent-change', () => {
        resolved = true;
        while (pending.length > 0) {
          pending.shift()?.();
        }
      });
      analytics.ready = (callback: () => void) => {
        originalReady(() => {
          if (resolved) {
            callback();
            return;
          }
          pending.push(callback);
        });
      };
    }
  }

  return analytics;
};

export { buildSegmentConsentContext } from './mapPurposesToCategories.js';
export type {
  BuildSegmentConsentContextOptions,
  PurposeCategoryMapping,
  SegmentConsentContext,
} from './mapPurposesToCategories.js';
