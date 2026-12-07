---
'@transcend-io/airgap.js-types': minor
---

Add `ConsentCollectionInput` and an optional `collection` block on `ConsentPreferencesBody` for facts about how consent was collected. Banner context now goes in `collection.bannerContext` instead of `consent.metadata.tcmp.bannerContext`, so it is archived with the record of consent and never stored on the preference record.

Migration:

- Send banner context as `collection.bannerContext` on the sync body. `metadata.tcmp.bannerContext` is no longer part of the type.
- `ConsentPreferencesBody` is now an intersection codec. Code that read `ConsentPreferencesBody.props` should use `ConsentPreferencesBody.types[0].props`.
