---
'@transcend-io/airgap.js-types': minor
---

Add the `BannerContext` and `BannerContextOverridesDropped` codecs so consent clients and the record of consent write path share one banner context shape, and accept `metadata.tcmp.bannerContext` on consent details. Add `StoredBannerContext` for reading stored records of consent, where `overrides` may be the dropped marker.
