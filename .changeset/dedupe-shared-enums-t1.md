---
"@transcend-io/sdk": major
"@transcend-io/privacy-types": minor
"@transcend-io/airgap.js-types": minor
---

Move shared enums into privacy-types and airgap.js-types. The SDK no longer exports TemplateDeliveryType (now TemplateType), TemplateProduct, data-silo catalog statuses, or ConsentDeployModuleKey. Import those from @transcend-io/privacy-types or @transcend-io/airgap.js-types instead.
