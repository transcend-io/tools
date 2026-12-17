---
'@transcend-io/sdk': minor
---

Pull `type` on messages so `transcend.yml` rows self-describe (for example `DATA_COLLECTION_TITLE` rows). Add the opt-in `dataCollectionTagsMatchMessages` check: when a `messages` section is present, every datapoint `data-collection-tag` must exactly match a message `defaultMessage`, and two messages may not differ only by case.
