import { makeEnum, valuesOf } from '@transcend-io/type-utils';
import * as t from 'io-ts';

import { LocaleCodec } from './locale.js';

/** Actions for buttons in modals */
export const ModalButtonActions = {
  SaveAndClose: 'SaveAndClose',
  AcceptAllAndClose: 'AcceptAllAndClose',
  RejectAllAndClose: 'RejectAllAndClose',
} as const;

/** Type override */
export type ModalButtonActions = (typeof ModalButtonActions)[keyof typeof ModalButtonActions];

/** All action types for buttons */
export const ButtonAction = {
  ...ModalButtonActions,
  OpenModal: 'OpenModal',
} as const;

/** Type override */
export type ButtonAction = (typeof ButtonAction)[keyof typeof ButtonAction];

/** Button Type */
export const ButtonType = {
  Default: 'default',
  Link: 'link',
} as const;

/** Type override */
export type ButtonType = (typeof ButtonType)[keyof typeof ButtonType];

/** Absolute URL string */
export const AbsoluteUrlString = t.string;

/** Type override */
export type AbsoluteUrlString = t.TypeOf<typeof AbsoluteUrlString>;

/** URL host string */
export const URLHostString = t.string;

/** Type override */
export type URLHostString = t.TypeOf<typeof URLHostString>;

/** Top-level configuration shared between the UI layers */
export const SharedTopLevelConfig = t.type({
  /** Supported locales */
  locales: t.array(LocaleCodec),
  /** The transcend URL where the transcend logo links to */
  transcendUrl: AbsoluteUrlString,
  /** The default locale to use - must be one of the supported locales */
  defaultLocale: LocaleCodec,
});

/** Type override */
export type SharedTopLevelConfig = t.TypeOf<typeof SharedTopLevelConfig>;

/** Button configuration */
export const ButtonConfig = t.type({
  type: valuesOf(ButtonType),
  action: valuesOf(ButtonAction),
});

/** Type override */
export type ButtonConfig = t.TypeOf<typeof ButtonConfig>;

/** Configuration for buttons in modals */
export const ModalButtonConfig = t.type({
  type: valuesOf(ButtonType),
  action: valuesOf(ModalButtonActions),
});

/** Type override */
export type ModalButtonConfig = t.TypeOf<typeof ModalButtonConfig>;

/** Footer configuration */
export const FooterConfig = t.type({
  showTranscendBadge: t.boolean,
  showGpcDetected: t.boolean,
  showLocalePicker: t.boolean,
});

/** Type override */
export type FooterConfig = t.TypeOf<typeof FooterConfig>;

/** Common configuration for both first and second layers */
export const CommonLayerConfig = t.intersection([
  t.type({
    showCloseButton: t.boolean,
  }),
  t.partial({
    logoImageUrl: AbsoluteUrlString,
    alphaMask: t.boolean,
    footer: FooterConfig,
    links: t.array(AbsoluteUrlString),
  }),
]);

/** Type override */
export type CommonLayerConfig = t.TypeOf<typeof CommonLayerConfig>;

/** First layer configuration: Banner */
export const FirstLayerConfig = t.intersection([
  CommonLayerConfig,
  t.type({
    buttons: t.tuple([
      ButtonConfig,
      t.union([ButtonConfig, t.undefined]),
      t.union([ButtonConfig, t.undefined]),
    ]),
  }),
  t.partial({
    showHeader: t.boolean,
  }),
]);

/** Type override */
export type FirstLayerConfig = t.TypeOf<typeof FirstLayerConfig>;

/** Second layer configuration: Modal */
export const SecondLayerConfig = t.intersection([
  CommonLayerConfig,
  t.type({
    buttons: t.tuple([
      ModalButtonConfig,
      t.union([ModalButtonConfig, t.undefined]),
      t.union([ModalButtonConfig, t.undefined]),
    ]),
    showBulkActions: t.boolean,
    closeAfterBulkAction: t.boolean,
    showPurposeDescriptions: t.boolean,
    showCookiesLink: t.literal(false),
    showVendorsLink: t.literal(false),
    showToggleText: t.boolean,
    showToggleIcon: t.boolean,
  }),
]);

/** Type override */
export type SecondLayerConfig = t.TypeOf<typeof SecondLayerConfig>;

/** Placement for a progressive consent prompt */
export const ProgressiveConsentPlacement = {
  /** Mount into a host element on the page */
  Inline: 'INLINE',
  /** Corner card in the consent UI shadow root */
  Floating: 'FLOATING',
} as const;

/** Type override */
export type ProgressiveConsentPlacement =
  (typeof ProgressiveConsentPlacement)[keyof typeof ProgressiveConsentPlacement];

/** Declarative trigger for showing a progressive consent prompt */
export const ProgressiveConsentTriggerType = {
  /** Show when the page URL matches a pattern */
  UrlMatch: 'URL_MATCH',
  /** Show when an element matching a CSS selector is clicked */
  Click: 'CLICK',
} as const;

/** Type override */
export type ProgressiveConsentTriggerType =
  (typeof ProgressiveConsentTriggerType)[keyof typeof ProgressiveConsentTriggerType];

/** URL match trigger */
export const ProgressiveConsentUrlMatchTrigger = t.type({
  type: t.literal(ProgressiveConsentTriggerType.UrlMatch),
  /** Substring matched against location.href and pathname (not glob syntax) */
  pattern: t.string,
});

/** Type override */
export type ProgressiveConsentUrlMatchTrigger = t.TypeOf<typeof ProgressiveConsentUrlMatchTrigger>;

/** Click trigger */
export const ProgressiveConsentClickTrigger = t.type({
  type: t.literal(ProgressiveConsentTriggerType.Click),
  /** CSS selector for the clickable element */
  selector: t.string,
});

/** Type override */
export type ProgressiveConsentClickTrigger = t.TypeOf<typeof ProgressiveConsentClickTrigger>;

/** Any progressive consent trigger */
export const ProgressiveConsentTrigger = t.union([
  ProgressiveConsentUrlMatchTrigger,
  ProgressiveConsentClickTrigger,
]);

/** Type override */
export type ProgressiveConsentTrigger = t.TypeOf<typeof ProgressiveConsentTrigger>;

/** Configuration for an in-context progressive consent prompt */
export const ProgressiveConfig = t.intersection([
  t.type({
    /** Tracking purpose names this prompt asks about (e.g. Advertising) */
    purposes: t.array(t.string),
    /** Where the prompt mounts */
    placement: valuesOf(ProgressiveConsentPlacement),
    /** Days to hide the prompt after the user chooses Not now */
    snoozeDays: t.number,
  }),
  t.partial({
    /** Optional no-code triggers that open this prompt */
    triggers: t.array(ProgressiveConsentTrigger),
  }),
]);

/** Type override */
export type ProgressiveConfig = t.TypeOf<typeof ProgressiveConfig>;

/** --- Top-level UI Configuration --- */
/** Banner only configuration */
export const UIConfigurationBannerOnly = t.intersection([
  SharedTopLevelConfig,
  t.type({
    firstLayerConfig: FirstLayerConfig,
  }),
]);

/** Type override */
export type UIConfigurationBannerOnly = t.TypeOf<typeof UIConfigurationBannerOnly>;

/** Modal only configuration */
export const UIConfigurationModalOnly = t.intersection([
  SharedTopLevelConfig,
  t.type({
    secondLayerConfig: SecondLayerConfig,
  }),
]);

/** Type override */
export type UIConfigurationModalOnly = t.TypeOf<typeof UIConfigurationModalOnly>;

/** Banner into modal configuration */
export const UIConfigurationBannerIntoModal = t.intersection([
  SharedTopLevelConfig,
  t.type({
    firstLayerConfig: FirstLayerConfig,
    secondLayerConfig: SecondLayerConfig,
  }),
]);

/** Type override */
export type UIConfigurationBannerIntoModal = t.TypeOf<typeof UIConfigurationBannerIntoModal>;

/** Progressive consent prompt configuration */
export const UIConfigurationProgressive = t.intersection([
  SharedTopLevelConfig,
  t.type({
    progressiveConfig: ProgressiveConfig,
  }),
]);

/** Type override */
export type UIConfigurationProgressive = t.TypeOf<typeof UIConfigurationProgressive>;

/** Configuration of the entire consent UI */
export const UIConfiguration = t.union([
  UIConfigurationBannerOnly,
  UIConfigurationModalOnly,
  UIConfigurationBannerIntoModal,
  UIConfigurationProgressive,
]);

/** Type override */
export type UIConfiguration = t.TypeOf<typeof UIConfiguration>;
