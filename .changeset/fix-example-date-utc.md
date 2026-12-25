---
'@transcend-io/cli': patch
---

Example command dates from `getExampleDate` now parse `MM/DD/YYYY` inputs as UTC calendar dates. Ranges such as January 1 to March 1 stay in order on machines east of UTC instead of shifting a day earlier in UTC.
