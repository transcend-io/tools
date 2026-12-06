---
'@transcend-io/airgap.js-types': patch
---

`BannerContext` now accepts the `{ dropped: true, bytes }` overrides marker that Consent UI v2 sends when overrides exceed 2 KB, so those records of consent are no longer rejected. Add the `BannerContextClientOverrides` codec.
