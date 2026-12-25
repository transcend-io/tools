# @transcend-io/airgap.js-types

## 14.10.1

### Patch Changes

- 93bafd0: `BannerContext.property` now accepts `'react-native-ui'` in addition to `'web'` and `'mobile'`, so consent collected by the React Native UI validates instead of counting as invalid.

## 14.10.0

### Minor Changes

- 4ff2a8d: Add `ConsentCollectionInput` and an optional `collection` block on `ConsentPreferencesBody` for facts about how consent was collected. Banner context now goes in `collection.bannerContext` instead of `consent.metadata.tcmp.bannerContext`, so it is archived with the record of consent and never stored on the preference record.

  Migration:
  - Send banner context as `collection.bannerContext` on the sync body. `metadata.tcmp.bannerContext` is no longer part of the type.
  - `ConsentPreferencesBody` is now an intersection codec. Code that read `ConsentPreferencesBody.props` should use `ConsentPreferencesBody.types[0].props`.

## 14.9.0

### Minor Changes

- 5be3ffd: Add `airgap.getVisitorId()` to the `AirgapAPI` type. It returns the anonymous visitor ID, or `null` when the `auditConsent` load option is off.

## 14.8.1

### Patch Changes

- c1511e5: `BannerContext` now accepts the `{ dropped: true, bytes }` overrides marker that Consent UI v2 sends when overrides exceed 2 KB, so those records of consent are no longer rejected. Add the `BannerContextClientOverrides` codec.

## 14.8.0

### Minor Changes

- 2a3ffe2: Add the `BannerContext` and `BannerContextOverridesDropped` codecs so consent clients and the record of consent write path share one banner context shape, and accept `metadata.tcmp.bannerContext` on consent details. Add `StoredBannerContext` for reading stored records of consent, where `overrides` may be the dropped marker.

## 14.7.0

### Minor Changes

- 3307855: Replace the dedicated `consent-sync-error` event with a general `error` event. Listeners read `detail.type` from the new `AirgapError` enum (`AirgapError.Sync` for failed consent writes). Migrate with `airgap.addEventListener('error', ({ detail }) => { if (detail.type !== 'sync') return; ... })`.
- c9c3057: Move shared enums into privacy-types and airgap.js-types. The SDK no longer exports TemplateDeliveryType (now TemplateType), TemplateProduct, data-silo catalog statuses, or ConsentDeployModuleKey. Import those from @transcend-io/privacy-types or @transcend-io/airgap.js-types instead. Cookie triage now uses KnownDefaultPurpose from airgap.js-types.

## 14.6.0

### Minor Changes

- ebf33a8: Add types for the new `consent-sync-error` airgap.js event. airgap.js will fire it when it cannot save consent to your sync endpoint. `airgap.addEventListener('consent-sync-error', ...)` gives a typed `detail` with the failure reason, HTTP status, the consent that failed to save, the attempt number, and whether retries are exhausted.

## 14.5.0

### Minor Changes

- 6bd42eb: Add `AirgapModuleName` and related consent manager airgap bundle module enums. These mirror the GraphQL `RollbackAirgapBundleInput` module fields shared with transcend-io/main.

### Patch Changes

- Updated dependencies [6bd42eb]
  - @transcend-io/internationalization@4.3.0

## 14.4.0

### Minor Changes

- 08e77a6: Move the consent-manager transcend.yml codec into privacy-types; it imports view state, browser language, and consent expiry enums from airgap.js-types. Drop the runtime privacy-types dependency from airgap.js-types (Region.country is typed as string). SDK and airgap.js-types import paths are unchanged.

## 14.3.0

### Minor Changes

- 1f2072c: Align airgap.js-types with main ag-types for policy-update events and pending-event block() serialization. Add UserOrderField, AssessmentFormRawOrderField, and OPAExplainMode to privacy-types and consume them in admin and assessment MCP tools and policy CLI explain flags.

### Patch Changes

- Updated dependencies [1f2072c]
  - @transcend-io/privacy-types@7.3.0

## 14.2.51

### Patch Changes

- Updated dependencies [fb660b4]
- Updated dependencies [7f568ab]
  - @transcend-io/privacy-types@7.0.0

## 14.2.50

### Patch Changes

- 4d53209: Consent details can now include an optional `changes` log: when each purpose got its current value, and optionally what caused that change.

## 14.2.49

### Patch Changes

- e903006: TCF v3 vendor lists now accept an optional `standardTexts` field.

## 14.2.48

### Patch Changes

- 393020f: Ensure all prod dependencies use caret (^) SemVer ranges
- Updated dependencies [393020f]
  - @transcend-io/privacy-types@6.3.1

## 14.2.47

### Patch Changes

- Updated dependencies [f02f57e]
  - @transcend-io/privacy-types@6.3.0
  - @transcend-io/type-utils@3.2.0

## 14.2.46

### Patch Changes

- e819811: Replace internal makeEnum usage with const
- Updated dependencies [e819811]
- Updated dependencies [e819811]
  - @transcend-io/type-utils@3.1.0
  - @transcend-io/privacy-types@6.2.1

## 14.2.45

### Patch Changes

- Updated dependencies [3ae909e]
  - @transcend-io/privacy-types@6.2.0

## 14.2.44

### Patch Changes

- Updated dependencies [b86b173]
- Updated dependencies [20b054b]
  - @transcend-io/privacy-types@6.1.0

## 14.2.43

### Patch Changes

- Updated dependencies [8695da7]
- Updated dependencies [3bc8980]
  - @transcend-io/privacy-types@6.0.0

## 14.2.42

### Patch Changes

- Updated dependencies [76c05da]
  - @transcend-io/privacy-types@5.27.0

## 14.2.41

### Patch Changes

- Updated dependencies [a19b07e]
  - @transcend-io/privacy-types@5.26.0

## 14.2.40

### Patch Changes

- Updated dependencies [ff0204c]
  - @transcend-io/privacy-types@5.25.0

## 14.2.39

### Patch Changes

- Updated dependencies [7d1d57c]
  - @transcend-io/privacy-types@5.24.0

## 14.2.38

### Patch Changes

- Updated dependencies [ea1ab3c]
  - @transcend-io/privacy-types@5.23.0

## 14.2.37

### Patch Changes

- Updated dependencies [6c6ea93]
- Updated dependencies [1f72e6a]
- Updated dependencies [6a09b61]
  - @transcend-io/privacy-types@5.22.0

## 14.2.36

### Patch Changes

- Updated dependencies [9637490]
  - @transcend-io/privacy-types@5.20.0

## 14.2.35

### Patch Changes

- Updated dependencies [98eeb1d]
  - @transcend-io/privacy-types@5.19.0

## 14.2.34

### Patch Changes

- Updated dependencies [c198439]
- Updated dependencies [60f2200]
  - @transcend-io/privacy-types@5.18.0

## 14.2.33

### Patch Changes

- Updated dependencies [2bc0cb2]
  - @transcend-io/privacy-types@5.17.0

## 14.2.32

### Patch Changes

- Updated dependencies [3aab830]
  - @transcend-io/privacy-types@5.16.0

## 14.2.31

### Patch Changes

- Updated dependencies [2cc726f]
  - @transcend-io/privacy-types@5.15.0

## 14.2.30

### Patch Changes

- Updated dependencies [8deab38]
  - @transcend-io/privacy-types@5.14.0

## 14.2.29

### Patch Changes

- Updated dependencies [6bbe7d9]
  - @transcend-io/privacy-types@5.13.0

## 14.2.28

### Patch Changes

- Updated dependencies [188ba6f]
  - @transcend-io/privacy-types@5.12.0

## 14.2.27

### Patch Changes

- Updated dependencies [29e9d5f]
  - @transcend-io/privacy-types@5.11.0

## 14.2.26

### Patch Changes

- Updated dependencies [e68d245]
  - @transcend-io/privacy-types@5.10.2

## 14.2.25

### Patch Changes

- Updated dependencies [841f1a9]
  - @transcend-io/privacy-types@5.10.1

## 14.2.24

### Patch Changes

- Updated dependencies [da3e443]
  - @transcend-io/privacy-types@5.10.0

## 14.2.23

### Patch Changes

- Updated dependencies [8bfe3cc]
  - @transcend-io/privacy-types@5.9.1

## 14.2.22

### Patch Changes

- Updated dependencies [be15c28]
  - @transcend-io/privacy-types@5.9.0

## 14.2.21

### Patch Changes

- Updated dependencies [ac7537b]
  - @transcend-io/privacy-types@5.8.5

## 14.2.20

### Patch Changes

- Updated dependencies [54f4aff]
  - @transcend-io/privacy-types@5.8.4

## 14.2.19

### Patch Changes

- Updated dependencies [259151f]
  - @transcend-io/privacy-types@5.8.2

## 14.2.18

### Patch Changes

- Updated dependencies [ccb3c45]
  - @transcend-io/privacy-types@5.8.1

## 14.2.17

### Patch Changes

- Updated dependencies [b1750a6]
  - @transcend-io/privacy-types@5.8.0

## 14.2.16

### Patch Changes

- Updated dependencies [2355c9e]
  - @transcend-io/privacy-types@5.7.0

## 14.2.15

### Patch Changes

- Updated dependencies [89f4fe5]
  - @transcend-io/privacy-types@5.6.0

## 14.2.14

### Patch Changes

- Updated dependencies [b0c9656]
  - @transcend-io/privacy-types@5.5.0

## 14.2.13

### Patch Changes

- Updated dependencies [b12d8c6]
  - @transcend-io/privacy-types@5.4.0

## 14.2.12

### Patch Changes

- Updated dependencies [0da7015]
  - @transcend-io/privacy-types@5.3.2

## 14.2.11

### Patch Changes

- Updated dependencies [0ae4785]
  - @transcend-io/privacy-types@5.3.1

## 14.2.10

### Patch Changes

- Updated dependencies [6d56588]
  - @transcend-io/privacy-types@5.3.0

## 14.2.9

### Patch Changes

- Updated dependencies [4ba5bfb]
  - @transcend-io/privacy-types@5.2.5

## 14.2.8

### Patch Changes

- Updated dependencies [0e20155]
  - @transcend-io/privacy-types@5.2.4

## 14.2.7

### Patch Changes

- Updated dependencies [9b1c5f3]
  - @transcend-io/internationalization@4.1.1
  - @transcend-io/privacy-types@5.2.3

## 14.2.6

### Patch Changes

- Updated dependencies [c14ba60]
  - @transcend-io/privacy-types@5.2.2

## 14.2.5

### Patch Changes

- Updated dependencies [3741ca3]
  - @transcend-io/privacy-types@5.2.1

## 14.2.4

### Patch Changes

- Updated dependencies [bf944ab]
- Updated dependencies [5538d24]
  - @transcend-io/privacy-types@5.2.0

## 14.2.3

### Patch Changes

- Updated dependencies [b90b468]
  - @transcend-io/privacy-types@5.1.8

## 14.2.2

### Patch Changes

- Updated dependencies [b18f2e8]
  - @transcend-io/privacy-types@5.1.7

## 14.2.1

### Patch Changes

- c8e24e5: Update additionalConsentProviderId to be a string in NonTcfVendor

## 14.2.0

### Minor Changes

- 0252b43: Add `package.json` `exports` subpath pattern `"./*"` so consumers can import built modules by path (for example `@transcend-io/airgap.js-types/constants`, `@transcend-io/airgap.js-types/core`, `@transcend-io/airgap.js-types/ui`, `@transcend-io/airgap.js-types/enums/purpose`). Wildcard entries omit the `@transcend-io/source` condition because strict publint cannot validate glob source paths. Add a package-local `.attw.json` with `profile` `node16` so `check:exports` ignores TypeScript `moduleResolution` `node10`, which does not resolve `exports` subpaths.

## 14.1.2

### Patch Changes

- 093bbf7: - Enable tsdown `unbundle` mode so `dist/` is emitted as separate compiled files per source module instead of a single bundled artifact per entry. The package `exports` entry (`. → dist/index.mjs`) is unchanged; this mainly affects the on-disk layout under `dist/` for maintainability and clearer source-to-output mapping.
- 32a8bdb: Update TrackingConsentWithNulls type
- 841a442: Add additionalConsentProviderId to NonTcfVendor codec for Google's Additional Consent String

## 14.1.1

### Patch Changes

- Updated dependencies [bf7e43d]
  - @transcend-io/privacy-types@5.1.6

## 14.1.0

### Minor Changes

- a35dc8b: Narrow `TrackingConsent.purposes` value type from `boolean | string | undefined` to `DefaultConsentConfigValue | undefined`. This restores precise type-checking for purpose values while preserving the accepted runtime shapes of booleans plus the existing Auto markers and BooleanString literals.

## 14.0.1

### Patch Changes

- Updated dependencies [1fdd3b5]
- Updated dependencies [1fdd3b5]
- Updated dependencies [1ed0ef6]
  - @transcend-io/internationalization@4.1.0
  - @transcend-io/privacy-types@5.1.5

## 14.0.0

### Major Changes

- 270f4f2: While this is not intended as a functional change, we’ve migrated GitHub repositories and build tooling
- 270f4f2: While this is not intended as a functional change, we’ve migrated GitHub repositories and build tooling

## 13.0.1

### Patch Changes

- Migrate the package into the tools monorepo: same public API, builds with `tsdown` to `dist/` and follows shared workspace package conventions.
