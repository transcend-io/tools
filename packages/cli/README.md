# Transcend CLI

A command line interface that allows you to programatically interact with the Transcend.

<!-- START doctoc generated TOC please keep comment here to allow auto update -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->

## Table of Contents

- [Changelog](#changelog)
- [Installation](#installation)
- [transcend.yml](#transcendyml)
  - [Deletion dependencies](#deletion-dependencies)
- [Usage](#usage)
  - [`transcend request approve`](#transcend-request-approve)
  - [`transcend request upload`](#transcend-request-upload)
  - [`transcend request download-files`](#transcend-request-download-files)
  - [`transcend request cancel`](#transcend-request-cancel)
  - [`transcend request restart`](#transcend-request-restart)
  - [`transcend request notify-additional-time`](#transcend-request-notify-additional-time)
  - [`transcend request mark-silent`](#transcend-request-mark-silent)
  - [`transcend request enricher-restart`](#transcend-request-enricher-restart)
  - [`transcend request reject-unverified-identifiers`](#transcend-request-reject-unverified-identifiers)
  - [`transcend request export`](#transcend-request-export)
  - [`transcend request skip-preflight-jobs`](#transcend-request-skip-preflight-jobs)
  - [`transcend request system mark-request-data-silos-completed`](#transcend-request-system-mark-request-data-silos-completed)
  - [`transcend request system retry-request-data-silos`](#transcend-request-system-retry-request-data-silos)
  - [`transcend request system skip-request-data-silos`](#transcend-request-system-skip-request-data-silos)
  - [`transcend request preflight pull-identifiers`](#transcend-request-preflight-pull-identifiers)
  - [`transcend request preflight push-identifiers`](#transcend-request-preflight-push-identifiers)
  - [`transcend request cron pull-identifiers`](#transcend-request-cron-pull-identifiers)
  - [`transcend request cron mark-identifiers-completed`](#transcend-request-cron-mark-identifiers-completed)
  - [`transcend consent build-xdi-sync-endpoint`](#transcend-consent-build-xdi-sync-endpoint)
  - [`transcend consent configure-preference-upload`](#transcend-consent-configure-preference-upload)
  - [`transcend consent deploy`](#transcend-consent-deploy)
  - [`transcend consent init`](#transcend-consent-init)
  - [`transcend consent generate-access-tokens`](#transcend-consent-generate-access-tokens)
  - [`transcend consent import-preferences`](#transcend-consent-import-preferences)
  - [`transcend consent pull-consent-metrics`](#transcend-consent-pull-consent-metrics)
  - [`transcend consent pull-consent-preferences`](#transcend-consent-pull-consent-preferences)
  - [`transcend consent preview-deploy`](#transcend-consent-preview-deploy)
  - [`transcend consent rollback`](#transcend-consent-rollback)
  - [`transcend consent update-consent-manager`](#transcend-consent-update-consent-manager)
  - [`transcend consent upload-consent-preferences`](#transcend-consent-upload-consent-preferences)
  - [`transcend consent upload-cookies-from-csv`](#transcend-consent-upload-cookies-from-csv)
  - [`transcend consent upload-data-flows-from-csv`](#transcend-consent-upload-data-flows-from-csv)
  - [`transcend consent upload-preferences`](#transcend-consent-upload-preferences)
  - [`transcend consent delete-preference-records`](#transcend-consent-delete-preference-records)
  - [`transcend custom-functions init`](#transcend-custom-functions-init)
  - [`transcend custom-functions new`](#transcend-custom-functions-new)
  - [`transcend custom-functions check`](#transcend-custom-functions-check)
  - [`transcend custom-functions run`](#transcend-custom-functions-run)
  - [`transcend custom-functions push`](#transcend-custom-functions-push)
  - [`transcend custom-functions list`](#transcend-custom-functions-list)
  - [`transcend auditor test`](#transcend-auditor-test)
  - [`transcend inventory pull`](#transcend-inventory-pull)
  - [`transcend inventory push`](#transcend-inventory-push)
  - [`transcend inventory merge`](#transcend-inventory-merge)
  - [`transcend inventory check`](#transcend-inventory-check)
  - [`transcend inventory scan-packages`](#transcend-inventory-scan-packages)
  - [`transcend inventory discover-silos`](#transcend-inventory-discover-silos)
  - [`transcend inventory pull-datapoints`](#transcend-inventory-pull-datapoints)
  - [`transcend inventory pull-unstructured-discovery-files`](#transcend-inventory-pull-unstructured-discovery-files)
  - [`transcend inventory derive-data-silos-from-data-flows`](#transcend-inventory-derive-data-silos-from-data-flows)
  - [`transcend inventory derive-data-silos-from-data-flows-cross-instance`](#transcend-inventory-derive-data-silos-from-data-flows-cross-instance)
  - [`transcend inventory consent-manager-service-json-to-yml`](#transcend-inventory-consent-manager-service-json-to-yml)
  - [`transcend inventory consent-managers-to-business-entities`](#transcend-inventory-consent-managers-to-business-entities)
  - [`transcend admin generate-api-keys`](#transcend-admin-generate-api-keys)
  - [`transcend admin chunk-csv`](#transcend-admin-chunk-csv)
  - [`transcend admin find-text-in-folder`](#transcend-admin-find-text-in-folder)
  - [`transcend admin parquet-to-csv`](#transcend-admin-parquet-to-csv)
  - [`transcend migration sync-ot`](#transcend-migration-sync-ot)
  - [`transcend policy activate`](#transcend-policy-activate)
  - [`transcend policy check`](#transcend-policy-check)
  - [`transcend policy deactivate`](#transcend-policy-deactivate)
  - [`transcend policy download`](#transcend-policy-download)
  - [`transcend policy eval`](#transcend-policy-eval)
  - [`transcend policy init`](#transcend-policy-init)
  - [`transcend policy lint`](#transcend-policy-lint)
  - [`transcend policy new`](#transcend-policy-new)
  - [`transcend policy bundles`](#transcend-policy-bundles)
  - [`transcend policy publish`](#transcend-policy-publish)
  - [`transcend policy test`](#transcend-policy-test)
  - [`transcend policy versions`](#transcend-policy-versions)
- [Proxy usage](#proxy-usage)
- [Using non-primary Sombra](#using-non-primary-sombra)

<!-- END doctoc generated TOC please keep comment here to allow auto update -->

## Changelog

To stay up to date on breaking changes to the CLI between major version updates, please refer to [CHANGELOG.md](CHANGELOG.md).

## Installation

This package is distributed through npm, and assumes an installation of [npm and Node](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm).

```sh
npm install --global @transcend-io/cli
transcend --help
```

You can also run the CLI using npx:

```sh
npx -p @transcend-io/cli -- transcend --help
```

Note

_The CLI commands which interact with Transcend's API will default to using Transcend's EU backend. To use these commands with the US backend, you will need to add the flag --transcendUrl=https://api.us.transcend.io. You can also set the environment variable `TRANSCEND_API_URL=https://api.us.transcend.io`_

_Authentication: commands that require a Transcend API key accept it via the `--auth` flag. You can also export `TRANSCEND_API_KEY` once in your shell (e.g. `export TRANSCEND_API_KEY=...`) and omit `--auth` on every subsequent invocation — the CLI defaults `--auth` to that environment variable when it is set._

## transcend.yml

Within your git repositories, you can define a file `transcend.yml`. This file allows you define part of your Data Map in code. Using the CLI, you can sync that configuration back to the Transcend Admin Dashboard (https://app.transcend.io/infrastructure/integrations).

You can find various examples for your `transcend.yml` file in the [examples/](./examples/) folder. If you are looking for a starting point to copy and paste, [simple.yml](./examples/simple.yml) is a good place to start. This file is annotated with links and documentations that new members of your team can use if they come across the file.

To manage your consent manager, purposes, data flows, cookies, and consent sites as code, see [Consent as code](#consent-as-code) and [consent-as-code.yml](./examples/consent-as-code.yml).

The API for this YAML file can be found in [./src/codecs.ts](./src/codecs.ts) under the variable named "TranscendInput". The shape of the YAML file will be type-checked every time a command is run.

By default, your editor or IDE should recognize `transcend.yml` and validate it against our latest published [JSON schema](./schema/transcend-yml-schema-latest.json). This is dependent on whether your editor uses [yaml-language-server](https://github.com/redhat-developer/yaml-language-server), such as through the [VS Code YAML extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml).

Your editor will use the latest version's schema. To pin the `transcend.yml` schema to a previous major version, include this at the top of your file (and change `v4` to your target major version):

```yml
# yaml-language-server: $schema=https://raw.githubusercontent.com/transcend-io/tools/main/packages/cli/schema/transcend-yml-schema-v4.json
```

The structure of `transcend.yml` looks something like the following:

```yaml
# Manage at: https://app.transcend.io/infrastructure/api-keys
# See https://docs.transcend.io/docs/authentication
# Define API keys that may be shared across data silos
# in the data map. When creating new data silos through the YAML
# CLI, it is possible to specify which API key should be associated
# with the newly created data silo.
api-keys:
  - title: Webhook Key
  - title: Analytics Key

# Manage at: https://app.transcend.io/privacy-requests/identifiers
# See https://docs.transcend.io/docs/identity-enrichment
# Define preflight check webhooks that will be executed
# prior to privacy request workflows. Some examples may include:
#   - identity enrichment: look up additional identifiers for that user.
#                          i.e. map an email address to a user ID
#   - fraud check: auto-cancel requests if the user is flagged for fraudulent behavior
#   - customer check: auto-cancel request for some custom business criteria
preflights:
  - title: Basic Identity Enrichment
    description: Enrich an email address to the userId and phone number
    url: https://example.acme.com/transcend-enrichment-webhook
    input-identifier: email
    output-identifiers:
      - userId
      - phone
      - myUniqueIdentifier
  - title: Fraud Check
    description: Ensure the email address is not marked as fraudulent
    url: https://example.acme.com/transcend-fraud-check
    input-identifier: email
    output-identifiers:
      - email
    privacy-actions:
      - ERASURE

# Manage at: https://app.transcend.io/infrastructure/integrations
# See https://docs.transcend.io/docs/the-data-map#data-silos
# Define the data silos in your data map. A data silo can be a database,
# or a web service that may use a collection of different data stores under the hood.
data-silos:
  # Note: title is the only required top-level field for a data silo
  - title: Redshift Data Warehouse
    description: The mega-warehouse that contains a copy over all SQL backed databases
    integrationName: server
    url: https://example.acme.com/transcend-webhook
    api-key-title: Webhook Key
    data-subjects:
      - customer
      - employee
      - newsletter-subscriber
      - b2b-contact
    identity-keys:
      - email
      - userId
    deletion-dependencies:
      - titles:
          - Identity Service
      - workflow: GDPR Erasure
        titles:
          - Identity Service
          - CRM Warehouse
    owners:
      - alice@transcend.io
    datapoints:
      - title: Webhook Notification
        key: _global
        privacy-actions:
          - ACCESS
          - ERASURE
          - SALE_OPT_OUT
      - title: User Model
        description: The centralized user model user
        key: users
        privacy-actions:
          - ACCESS
        fields:
          - key: firstName
            title: First Name
            description: The first name of the user, inputted during onboarding
          - key: email
            title: Email
            description: The email address of the user
```

### Deletion dependencies

When an erasure request runs, `deletion-dependencies` holds off deleting from a data silo until the data silos it lists have finished deleting.

Use a list of objects: `{ titles }` for the global configuration, and `{ workflow, titles }` or `{ workflow, reset-to-global: true }` for each per-workflow override. Mixing titles and objects in the same list is not allowed:

```yaml
data-silos:
  - title: Salesforce
    integrationName: server
    deletion-dependencies:
      # Global configuration
      - titles:
          - Identity Service
      # Overrides the global configuration for the "GDPR Erasure" workflow only
      - workflow: GDPR Erasure
        titles:
          - Identity Service
          - CRM Warehouse
      # Runs with no dependencies at all in the "CCPA Delete" workflow
      - workflow: CCPA Delete
        titles: []
      # Removes a previously configured override so the workflow uses the global configuration again
      - workflow: Legacy Erasure
        reset-to-global: true
```

**Legacy:** a bare list of titles is still accepted for global-only configuration:

```yaml
data-silos:
  - title: Salesforce
    integrationName: server
    deletion-dependencies:
      - Identity Service
      - CRM Warehouse
```

`workflow` is the internal name of an erasure workflow, which you can find under [DSR Automation -> Workflows](https://app.transcend.io/privacy-requests/workflows). Overrides are only supported on erasure workflows, and the data silo and everything it depends on must already be part of that workflow.

A workflow that is not listed keeps whatever configuration it already has, so pushing a config that only lists global dependencies never removes existing overrides. Use `reset-to-global: true` to remove one.

Omitting `deletion-dependencies` entirely clears the global configuration, matching how the rest of `transcend.yml` treats omitted fields.

## Usage

<!-- COMMANDS_START -->

### `transcend request approve`

```txt
USAGE
  transcend request approve (--auth value) (--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD) [--origins PRIVACY_CENTER|ADMIN_DASHBOARD|API|SHOPIFY|DROP] [--silentModeBefore value] [--createdAtBefore value] [--createdAtAfter value] [--updatedAtBefore value] [--updatedAtAfter value] [--transcendUrl value] [--concurrency value]
  transcend request approve --help

Bulk approve a set of privacy requests from the DSR Automation -> Incoming Requests tab.

FLAGS
      --auth               The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Request Approval and Communication", "View Incoming Requests", "Manage Request Compilation"
      --actions            The request actions to approve                                                                                                                                                                                                                    [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--origins]           The request origins to approve                                                                                                                                                                                                                    [PRIVACY_CENTER|ADMIN_DASHBOARD|API|SHOPIFY|DROP, separator = ,]
     [--silentModeBefore]  Any requests made before this date should be marked as silent mode
     [--createdAtBefore]   Approve requests that were submitted before this time
     [--createdAtAfter]    Approve requests that were submitted after this time
     [--updatedAtBefore]   Approve requests that were last updated before this time
     [--updatedAtAfter]    Approve requests that were last updated after this time
     [--transcendUrl]      URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                [default = https://api.transcend.io]
     [--concurrency]       The concurrency to use when uploading requests in parallel                                                                                                                                                                                        [default = 50]
  -h  --help               Print help information and exit
```

#### Examples

**Bulk approve all SALE_OPT_OUT and ERASURE requests**

```sh
transcend request approve --auth="$TRANSCEND_API_KEY" --actions=SALE_OPT_OUT,ERASURE
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request approve --auth="$TRANSCEND_API_KEY" --actions=ERASURE --transcendUrl=https://api.us.transcend.io
```

**Approve all Erasure requests that came through the API**

```sh
transcend request approve --auth="$TRANSCEND_API_KEY" --actions=ERASURE --origins=API
```

**Approve all requests, but mark any request made before 05/03/2023 as silent mode to prevent emailing those requests**

```sh
transcend request approve \
  --auth="$TRANSCEND_API_KEY" \
  --actions=SALE_OPT_OUT \
  --silentModeBefore=2025-05-03T00:00:00.000Z
```

**Increase the concurrency (defaults to 50)**

```sh
transcend request approve --auth="$TRANSCEND_API_KEY" --actions=ERASURE --concurrency=100
```

**Approve ERASURE requests created within a specific time frame**

```sh
transcend request approve \
  --auth="$TRANSCEND_API_KEY" \
  --actions=SALE_OPT_OUT \
  --createdAtBefore=2025-05-03T00:00:00.000Z \
  --createdAtAfter=2025-04-03T00:00:00.000Z
```

### `transcend request upload`

```txt
USAGE
  transcend request upload (--auth value) [--file value] [--transcendUrl value] [--cacheFilepath value] [--requestReceiptFolder value] [--sombraAuth value] [--concurrency value] [--attributes value] [--isTest] [--isSilent] [--skipSendingReceipt] [--emailIsVerified] [--skipFilterStep] [--dryRun] [--debug] [--defaultPhoneCountryCode value]
  transcend request upload --help

Upload a set of requests from a CSV.

This command prompts you to map the shape of the CSV to the shape of the Transcend API. There is no requirement for the shape of the incoming CSV, as the script will handle the mapping process.

You can optionally map a `workflowConfigId` column (UUID of a published workflow config). When present on a row, that ID is sent to `POST /v1/data-subject-request` so the request targets that workflow explicitly on orgs with Workflows V2.

The script will also produce a JSON cache file that allows for the mappings to be preserved between runs.

FLAGS
      --auth                                  The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Submit New Data Subject Request", "View Identity Verification Settings", "View Global Attributes"
     [--file]                                 Path to the CSV file of requests to upload                                                                                                                                                                                                              [default = ./requests.csv]
     [--transcendUrl]                         URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                      [default = https://api.transcend.io]
     [--cacheFilepath]                        The path to the JSON file encoding the metadata used to map the CSV shape to Transcend API                                                                                                                                                              [default = ./transcend-privacy-requests-cache.json]
     [--requestReceiptFolder]                 The path to the folder where receipts of each upload are stored                                                                                                                                                                                         [default = ./privacy-request-upload-receipts]
     [--sombraAuth]                           The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--concurrency]                          The concurrency to use when uploading requests in parallel                                                                                                                                                                                              [default = 50]
     [--attributes]                           Tag all of the requests with the following attributes. Format: key1:value1;value2,key2:value3;value4                                                                                                                                                    [default = Tags:transcend-cli]
     [--isTest]                               Flag whether the requests being uploaded are test requests or regular requests                                                                                                                                                                          [default = false]
     [--isSilent/--noIsSilent]                Flag whether the requests being uploaded should be submitted in silent mode                                                                                                                                                                             [default = true]
     [--skipSendingReceipt]                   Flag whether to skip sending of the receipt email                                                                                                                                                                                                       [default = false]
     [--emailIsVerified/--noEmailIsVerified]  Indicate whether the email address being uploaded is pre-verified. Set to false to send a verification email                                                                                                                                            [default = true]
     [--skipFilterStep]                       When true, skip the interactive step to filter down the CSV                                                                                                                                                                                             [default = false]
     [--dryRun]                               When true, perform a dry run of the upload instead of calling the API to submit the requests                                                                                                                                                            [default = false]
     [--debug]                                Debug logging                                                                                                                                                                                                                                           [default = false]
     [--defaultPhoneCountryCode]              When uploading phone numbers, if the phone number is missing a country code, assume this country code                                                                                                                                                   [default = 1]
  -h  --help                                  Print help information and exit
```

See a demo of the interactive mapping processbelow (_note: the command is slightly different from the one shown in the video, but the arguments are the same._)

https://user-images.githubusercontent.com/10264973/205477183-d4762087-668c-43f1-a84c-0fce0ec3e132.mov

#### Examples

**Upload requests from a CSV file**

```sh
transcend request upload --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv
```

**For self-hosted sombras that use an internal key**

```sh
transcend request upload \
  --auth="$TRANSCEND_API_KEY" \
  --sombraAuth="$SOMBRA_INTERNAL_KEY" \
  --file=/Users/transcend/Desktop/test.csv
```

**Run without being prompted to filter requests**

```sh
transcend request upload --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv --skipFilterStep
```

**Perform a dry run to see what will be uploaded, without calling the Transcend API**

```sh
transcend request upload --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv --dryRun
```

**Mark the uploaded requests as test requests**

```sh
transcend request upload --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv --isTest
```

**Send email communications to the users throughout the request lifecycle**

```sh
transcend request upload --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv --isSilent=false
```

**Upload requests without sending initial email receipt, but still send later emails**

```sh
transcend request upload --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv --skipSendingReceipt
```

**Increase the concurrency (defaults to 50)**

```sh
transcend request upload --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv --concurrency=100
```

**Specify default country code for phone numbers**

```sh
transcend request upload \
  --auth="$TRANSCEND_API_KEY" \
  --file=/Users/transcend/Desktop/test.csv \
  --defaultPhoneCountryCode=44
```

**Include debug logs - warning, this logs out personal data**

```sh
transcend request upload --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv --debug
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request upload \
  --auth="$TRANSCEND_API_KEY" \
  --sombraAuth="$SOMBRA_INTERNAL_KEY" \
  --file=/Users/transcend/Desktop/test.csv \
  --transcendUrl=https://api.us.transcend.io
```

**Send email verification to user before request continues**

```sh
transcend request upload \
  --auth="$TRANSCEND_API_KEY" \
  --file=/Users/transcend/Desktop/test.csv \
  --isSilent=false \
  --emailIsVerified=false
```

**Tag all uploaded requests with custom fields (formerly known as "attributes")**

```sh
transcend request upload \
  --auth="$TRANSCEND_API_KEY" \
  --file=/Users/transcend/Desktop/test.csv \
  --attributes=Tags:transcend-cli;my-customer-tag,Customer:acme-corp
```

### `transcend request download-files`

```txt
USAGE
  transcend request download-files (--auth value) [--sombraAuth value] [--concurrency value] [--requestIds value]... [--statuses REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED] [--folderPath value] [--createdAtBefore value] [--createdAtAfter value] [--updatedAtBefore value] [--updatedAtAfter value] [--approveAfterDownload] [--transcendUrl value]
  transcend request download-files --help

Download the files associated with a Data Subject Access Request (DSAR) from DSR Automation -> Incoming Requests tab.

FLAGS
      --auth                   The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View the Request Compilation", "View Incoming Requests", "Request Approval and Communication"
     [--sombraAuth]            The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--concurrency]           The concurrency to use when downloading requests in parallel                                                                                                                                                                                        [default = 10]
     [--requestIds]...         Specify the specific request IDs to download                                                                                                                                                                                                        [separator = ,]
     [--statuses]              The request statuses to download. Comma-separated list. Defaults to APPROVING,DOWNLOADABLE.                                                                                                                                                         [REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED, separator = ,]
     [--folderPath]            The folder to download files to                                                                                                                                                                                                                     [default = ./dsr-files]
     [--createdAtBefore]       Download requests that were submitted before this time
     [--createdAtAfter]        Download requests that were submitted after this time
     [--updatedAtBefore]       Download requests that were last updated before this time
     [--updatedAtAfter]        Download requests that were last updated after this time
     [--approveAfterDownload]  If the request is in status=APPROVING, approve the request after its downloaded                                                                                                                                                                     [default = false]
     [--transcendUrl]          URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                  [default = https://api.transcend.io]
  -h  --help                   Print help information and exit
```

Download the files associated with a Data Subject Access Request (DSAR) from [DSR Automation -> Incoming Requests](https://app.transcend.io/privacy-requests/incoming-requests) tab.

<img width="213" alt="Screenshot 2025-06-03 at 3 32 00 PM" src="https://github.com/user-attachments/assets/9e5c3047-5092-454e-9d05-c68509ea3f77" />

#### Examples

**Download all requests in status=APPROVING or status=DOWNLOADABLE**

```sh
transcend request download-files --auth="$TRANSCEND_API_KEY"
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request download-files --auth="$TRANSCEND_API_KEY" --transcendUrl=https://api.us.transcend.io
```

**Write files to a specific folder on disk**

```sh
transcend request download-files --auth="$TRANSCEND_API_KEY" --folderPath=./my-folder
```

**Auto approve after download**

```sh
transcend request download-files --auth="$TRANSCEND_API_KEY" --approveAfterDownload
```

**Download requests in APPROVING state only**

```sh
transcend request download-files --auth="$TRANSCEND_API_KEY" --statuses=APPROVING
```

**Increase the concurrency (defaults to 10)**

```sh
transcend request download-files --auth="$TRANSCEND_API_KEY" --concurrency=100
```

**Download requests in a timeframe**

```sh
transcend request download-files \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-05-03T00:00:00.000Z \
  --createdAtAfter=2025-04-03T00:00:00.000Z
```

**Download specific requests**

```sh
transcend request download-files \
  --auth="$TRANSCEND_API_KEY" \
  --requestIds=b8c2ce13-9e40-4104-af79-23c68f2a87ba,d5eedc52-0f85-4034-bc01-14951acad5aa
```

### `transcend request cancel`

```txt
USAGE
  transcend request cancel (--auth value) (--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD) [--statuses REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED] [--requestIds value]... [--silentModeBefore value] [--createdAtBefore value] [--createdAtAfter value] [--updatedAtBefore value] [--updatedAtAfter value] [--cancellationTitle value] [--transcendUrl value] [--concurrency value]
  transcend request cancel --help

Bulk cancel a set of privacy requests from the DSR Automation -> Incoming Requests tab.

FLAGS
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Incoming Requests", "Request Approval and Communication"
      --actions             The request actions to cancel                                                                                                                                                                                       [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--statuses]           The request statuses to cancel. Comma-separated list.                                                                                                                                                               [REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED, separator = ,]
     [--requestIds]...      Specify the specific request IDs to cancel                                                                                                                                                                          [separator = ,]
     [--silentModeBefore]   Any requests made before this date should be marked as silent mode for canceling to skip email sending
     [--createdAtBefore]    Cancel requests that were submitted before this time
     [--createdAtAfter]     Cancel requests that were submitted after this time
     [--updatedAtBefore]    Cancel requests that were last updated before this time
     [--updatedAtAfter]     Cancel requests that were last updated after this time
     [--cancellationTitle]  The title of the email template that should be sent to the requests upon cancelation                                                                                                                                [default = Request Canceled]
     [--transcendUrl]       URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                  [default = https://api.transcend.io]
     [--concurrency]        The concurrency to use when uploading requests in parallel                                                                                                                                                          [default = 50]
  -h  --help                Print help information and exit
```

#### Examples

**Bulk cancel all open SALE_OPT_OUT and ERASURE requests**

```sh
transcend request cancel --auth="$TRANSCEND_API_KEY" --actions=SALE_OPT_OUT,ERASURE
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request cancel --auth="$TRANSCEND_API_KEY" --actions=ERASURE --transcendUrl=https://api.us.transcend.io
```

**Bulk cancel all Erasure (request.type=ERASURE) requests that are in an enriching state (request.status=ENRICHING)**

```sh
transcend request cancel --auth="$TRANSCEND_API_KEY" --actions=ERASURE --statuses=ENRICHING
```

**Send a specific email template to the request that are being canceled**

```sh
transcend request cancel --auth="$TRANSCEND_API_KEY" --actions=ERASURE --cancellationTitle="Custom Email Template"
```

**Cancel all open SALE_OPT_OUT, but mark any request made before 05/03/2023 as silent mode to prevent emailing those requests**

```sh
transcend request cancel \
  --auth="$TRANSCEND_API_KEY" \
  --actions=SALE_OPT_OUT \
  --silentModeBefore=2025-05-03T00:00:00.000Z
```

**Cancel all open SALE_OPT_OUT, within a specific time frame**

```sh
transcend request cancel \
  --auth="$TRANSCEND_API_KEY" \
  --actions=SALE_OPT_OUT \
  --createdAtBefore=2025-05-03T00:00:00.000Z \
  --createdAtAfter=2025-04-03T00:00:00.000Z
```

**Increase the concurrency (defaults to 50)**

```sh
transcend request cancel --auth="$TRANSCEND_API_KEY" --actions=ERASURE --concurrency=500
```

**Bulk cancel requests by ID**

```sh
transcend request cancel \
  --auth="$TRANSCEND_API_KEY" \
  --actions=ACCESS,ERASURE,SALE_OPT_OUT,CONTACT_OPT_OUT \
  --statuses=ENRICHING,COMPILING,APPROVING,WAITING,REQUEST_MADE,ON_HOLD,DELAYED,SECONDARY \
  --requestIds=c3ae78c9-2768-4666-991a-d2f729503337,342e4bd1-64ea-4af0-a4ad-704b5a07cfe4
```

### `transcend request restart`

```txt
USAGE
  transcend request restart (--auth value) (--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD) (--statuses REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED) [--transcendUrl value] [--requestReceiptFolder value] [--sombraAuth value] [--concurrency value] [--requestIds value]... [--emailIsVerified] [--createdAt value] [--silentModeBefore value] [--createdAtBefore value] [--createdAtAfter value] [--updatedAtBefore value] [--updatedAtAfter value] [--sendEmailReceipt] [--copyIdentifiers] [--restartIdentifierStrategy PRESERVE_INITIAL_VERIFICATIONS_ONLY|PRESERVE_ALL_VERIFICATIONS|REMOVE_ENRICHED_IDENTIFIERS] [--skipWaitingPeriod]
  transcend request restart --help

Bulk update a set of privacy requests based on a set of request filters.

FLAGS
      --auth                                  The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Submit New Data Subject Request", "View the Request Compilation"
      --actions                               The request actions to restart                                                                                                                                                                                         [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
      --statuses                              The request statuses to restart                                                                                                                                                                                        [REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED, separator = ,]
     [--transcendUrl]                         URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                     [default = https://api.transcend.io]
     [--requestReceiptFolder]                 The path to the folder where receipts of each upload are stored                                                                                                                                                        [default = ./privacy-request-upload-receipts]
     [--sombraAuth]                           The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--concurrency]                          The concurrency to use when uploading requests in parallel                                                                                                                                                             [default = 15]
     [--requestIds]...                        Specify the specific request IDs to restart                                                                                                                                                                            [separator = ,]
     [--emailIsVerified/--noEmailIsVerified]  Indicate whether the primary email address is verified. Set to false to send a verification email                                                                                                                      [default = true]
     [--createdAt]                            Restart requests that were submitted before a specific date
     [--silentModeBefore]                     Requests older than this date should be marked as silent mode
     [--createdAtBefore]                      Restart requests that were submitted before this time
     [--createdAtAfter]                       Restart requests that were submitted after this time
     [--updatedAtBefore]                      Restart requests that were last updated before this time
     [--updatedAtAfter]                       Restart requests that were last updated after this time
     [--sendEmailReceipt]                     Send email receipts to the restarted requests                                                                                                                                                                          [default = false]
     [--copyIdentifiers]                      Copy over all enriched identifiers from the initial request                                                                                                                                                            [default = false]
     [--restartIdentifierStrategy]            How request identifiers should be handled when restarting                                                                                                                                                              [PRESERVE_INITIAL_VERIFICATIONS_ONLY|PRESERVE_ALL_VERIFICATIONS|REMOVE_ENRICHED_IDENTIFIERS]
     [--skipWaitingPeriod]                    Skip queued state of request and go straight to compiling                                                                                                                                                              [default = false]
  -h  --help                                  Print help information and exit
```

#### Examples

**Restart requests with specific statuses and actions**

```sh
transcend request restart --auth="$TRANSCEND_API_KEY" --statuses=COMPILING,ENRICHING --actions=ACCESS,ERASURE
```

**For self-hosted sombras that use an internal key**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --sombraAuth="$SOMBRA_INTERNAL_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --sombraAuth="$SOMBRA_INTERNAL_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --transcendUrl=https://api.us.transcend.io
```

**Increase the concurrency (defaults to 15)**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --concurrency=100
```

**Re-verify emails**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --emailIsVerified=false
```

**Restart specific requests by ID**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --requestIds=c3ae78c9-2768-4666-991a-d2f729503337,342e4bd1-64ea-4af0-a4ad-704b5a07cfe4
```

**Restart requests that were submitted before a specific date**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --createdAt=2025-05-11T00:00:00.000Z
```

**Restart requests and place everything in silent mode submitted before a certain date**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --silentModeBefore=2025-12-05T00:00:00.000Z
```

**Restart requests within a specific timeframe**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --createdAtBefore=2025-04-05T00:00:00.000Z \
  --createdAtAfter=2025-02-21T00:00:00.000Z
```

**Send email receipts to the restarted requests**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --sendEmailReceipt
```

**Copy over all enriched identifiers from the initial request**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --copyIdentifiers
```

**Preserve all identifier verifications when restarting**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --restartIdentifierStrategy=PRESERVE_ALL_VERIFICATIONS
```

**Skip queued state of request and go straight to compiling**

```sh
transcend request restart \
  --auth="$TRANSCEND_API_KEY" \
  --statuses=COMPILING,ENRICHING \
  --actions=ACCESS,ERASURE \
  --skipWaitingPeriod
```

### `transcend request notify-additional-time`

```txt
USAGE
  transcend request notify-additional-time (--auth value) (--createdAtBefore value) [--createdAtAfter value] [--updatedAtBefore value] [--updatedAtAfter value] [--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD] [--daysLeft value] [--days value] [--requestIds value]... [--emailTemplate value] [--transcendUrl value] [--concurrency value]
  transcend request notify-additional-time --help

Bulk notify a set of privacy requests from the DSR Automation -> Incoming Requests tab that more time is needed to complete the request. Note any request in silent mode will not be emailed.

FLAGS
      --auth              The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Incoming Requests", "Request Approval and Communication"
      --createdAtBefore   Notify requests that are open but submitted before this time
     [--createdAtAfter]   Notify requests that are open but submitted after this time
     [--updatedAtBefore]  Notify requests that were last updated before this time
     [--updatedAtAfter]   Notify requests that were last updated after this time
     [--actions]          The request actions to notify                                                                                                                                                                                       [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--daysLeft]         Only notify requests that have less than this number of days until they are considered expired                                                                                                                      [default = 10]
     [--days]             The number of days to adjust the expiration of the request to                                                                                                                                                       [default = 45]
     [--requestIds]...    Specify the specific request IDs to notify                                                                                                                                                                          [separator = ,]
     [--emailTemplate]    The title of the email template that should be sent to the requests                                                                                                                                                 [default = Additional Time Needed]
     [--transcendUrl]     URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                  [default = https://api.transcend.io]
     [--concurrency]      The concurrency to use when uploading requests in parallel                                                                                                                                                          [default = 50]
  -h  --help              Print help information and exit
```

#### Examples

**Notify all request types that were made before 01/01/2024**

```sh
transcend request notify-additional-time --auth="$TRANSCEND_API_KEY" --createdAtBefore=2025-01-01T00:00:00.000Z
```

**Notify all request types that were made during a date range**

```sh
transcend request notify-additional-time \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --createdAtAfter=2025-12-15T00:00:00.000Z
```

**Notify certain request types**

```sh
transcend request notify-additional-time \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --actions=SALE_OPT_OUT,ERASURE
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request notify-additional-time \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --transcendUrl=https://api.us.transcend.io
```

**Bulk notify requests by ID**

```sh
transcend request notify-additional-time \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --requestIds=c3ae78c9-2768-4666-991a-d2f729503337,342e4bd1-64ea-4af0-a4ad-704b5a07cfe4
```

**Only notify requests that are expiring in the next 3 days or less**

```sh
transcend request notify-additional-time \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --daysLeft=3
```

**Change number of days to extend request by**

```sh
transcend request notify-additional-time \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --days=30
```

**Send a specific email template to the request that instead of the default**

```sh
transcend request notify-additional-time \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --emailTemplate="Custom Email Template"
```

**Increase the concurrency (defaults to 50)**

```sh
transcend request notify-additional-time \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --concurrency=500
```

### `transcend request mark-silent`

```txt
USAGE
  transcend request mark-silent (--auth value) (--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD) [--statuses REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED] [--requestIds value]... [--createdAtBefore value] [--createdAtAfter value] [--updatedAtBefore value] [--updatedAtAfter value] [--transcendUrl value] [--concurrency value]
  transcend request mark-silent --help

Bulk update a set of privacy requests from the DSR Automation -> Incoming Requests tab to be in silent mode.

FLAGS
      --auth              The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Request Compilation"
      --actions           The request actions to mark silent                                                                                                                                                                 [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--statuses]         The request statuses to mark silent. Comma-separated list. Defaults to REQUEST_MADE,WAITING,ENRICHING,COMPILING,DELAYED,APPROVING,SECONDARY,SECONDARY_APPROVING.                                   [REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED, separator = ,]
     [--requestIds]...    Specify the specific request IDs to mark silent                                                                                                                                                    [separator = ,]
     [--createdAtBefore]  Mark silent requests that were submitted before this time
     [--createdAtAfter]   Mark silent requests that were submitted after this time
     [--updatedAtBefore]  Mark silent requests that were last updated before this time
     [--updatedAtAfter]   Mark silent requests that were last updated after this time
     [--transcendUrl]     URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
     [--concurrency]      The concurrency to use when uploading requests in parallel                                                                                                                                         [default = 50]
  -h  --help              Print help information and exit
```

#### Examples

**Bulk mark silent all open SALE_OPT_OUT and ERASURE requests**

```sh
transcend request mark-silent --auth="$TRANSCEND_API_KEY" --actions=SALE_OPT_OUT,ERASURE
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request mark-silent \
  --auth="$TRANSCEND_API_KEY" \
  --actions=ERASURE \
  --transcendUrl=https://api.us.transcend.io
```

**Bulk mark as silent all Erasure (request.type=ERASURE) requests that are in an enriching state (request.status=ENRICHING)**

```sh
transcend request mark-silent --auth="$TRANSCEND_API_KEY" --actions=ERASURE --statuses=ENRICHING
```

**Bulk mark as silent requests by ID**

```sh
transcend request mark-silent \
  --auth="$TRANSCEND_API_KEY" \
  --actions=ACCESS,ERASURE,SALE_OPT_OUT,CONTACT_OPT_OUT \
  --statuses=ENRICHING,COMPILING,APPROVING,WAITING,REQUEST_MADE,ON_HOLD,DELAYED,SECONDARY \
  --requestIds=c3ae78c9-2768-4666-991a-d2f729503337,342e4bd1-64ea-4af0-a4ad-704b5a07cfe4
```

**Mark sale opt out requests as silent within a certain date range**

```sh
transcend request mark-silent \
  --auth="$TRANSCEND_API_KEY" \
  --actions=SALE_OPT_OUT \
  --createdAtBefore=2025-05-03T00:00:00.000Z \
  --createdAtAfter=2025-04-03T00:00:00.000Z
```

**Increase the concurrency (defaults to 50)**

```sh
transcend request mark-silent --auth="$TRANSCEND_API_KEY" --actions=ERASURE --concurrency=500
```

### `transcend request enricher-restart`

```txt
USAGE
  transcend request enricher-restart (--auth value) (--enricherId value) [--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD] [--requestEnricherStatuses QUEUED|WAITING|SKIPPED|ERROR|RESOLVED|ACTION_REQUIRED|REMOTE_PROCESSING|WAITING_ON_DEPENDENCIES|POLLING] [--transcendUrl value] [--concurrency value] [--requestIds value]... [--createdAtBefore value] [--createdAtAfter value] [--updatedAtBefore value] [--updatedAtAfter value]
  transcend request enricher-restart --help

Bulk restart a particular enricher across a series of DSRs.

The API key needs the following scopes:
- Manage Request Compilation

FLAGS
      --auth                      The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Request Compilation"
      --enricherId                The ID of the enricher to restart
     [--actions]                  The request action to restart                                                                                                                                                                      [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--requestEnricherStatuses]  The request enricher statuses to restart                                                                                                                                                           [QUEUED|WAITING|SKIPPED|ERROR|RESOLVED|ACTION_REQUIRED|REMOTE_PROCESSING|WAITING_ON_DEPENDENCIES|POLLING, separator = ,]
     [--transcendUrl]             URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
     [--concurrency]              The concurrency to use when uploading requests in parallel                                                                                                                                         [default = 15]
     [--requestIds]...            Specify the specific request IDs to restart                                                                                                                                                        [separator = ,]
     [--createdAtBefore]          Restart requests that were submitted before this time
     [--createdAtAfter]           Restart requests that were submitted after this time
     [--updatedAtBefore]          Restart requests that were last updated before this time
     [--updatedAtAfter]           Restart requests that were last updated after this time
  -h  --help                      Print help information and exit
```

#### Examples

**Restart a particular enricher across a series of DSRs**

```sh
transcend request enricher-restart --auth="$TRANSCEND_API_KEY" --enricherId=3be5e898-fea9-4614-84de-88cd5265c557
```

**Restart specific request types**

```sh
transcend request enricher-restart \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=3be5e898-fea9-4614-84de-88cd5265c557 \
  --actions=ACCESS,ERASURE
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request enricher-restart \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=3be5e898-fea9-4614-84de-88cd5265c557 \
  --transcendUrl=https://api.us.transcend.io
```

**Increase the concurrency (defaults to 15)**

```sh
transcend request enricher-restart \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=3be5e898-fea9-4614-84de-88cd5265c557 \
  --concurrency=100
```

**Restart requests within a specific timeframe**

```sh
transcend request enricher-restart \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=3be5e898-fea9-4614-84de-88cd5265c557 \
  --createdAtBefore=2025-04-05T00:00:00.000Z \
  --createdAtAfter=2025-02-21T00:00:00.000Z
```

**Restart requests that are in an error state**

```sh
transcend request enricher-restart \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=3be5e898-fea9-4614-84de-88cd5265c557 \
  --requestEnricherStatuses=ERROR
```

### `transcend request reject-unverified-identifiers`

```txt
USAGE
  transcend request reject-unverified-identifiers (--auth value) (--identifierNames value)... [--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD] [--transcendUrl value]
  transcend request reject-unverified-identifiers --help

Bulk clear out any request identifiers that are unverified.

FLAGS
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Request Compilation"
      --identifierNames...  The names of identifiers to clear out                                                                                                                                                              [separator = ,]
     [--actions]            The request action to restart                                                                                                                                                                      [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--transcendUrl]       URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help                Print help information and exit
```

#### Examples

**Bulk clear out any request identifiers that are unverified**

```sh
transcend request reject-unverified-identifiers --auth="$TRANSCEND_API_KEY" --identifierNames=phone
```

**Restart specific request types**

```sh
transcend request reject-unverified-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --identifierNames=phone \
  --actions=ACCESS,ERASURE
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request reject-unverified-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --identifierNames=phone \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend request export`

```txt
USAGE
  transcend request export (--auth value) [--sombraAuth value] [--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD] [--statuses REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED] [--transcendUrl value] [--file value] [--concurrency value] [--skipRequestIdentifiers] [--createdAtBefore value] [--createdAtAfter value] [--updatedAtBefore value] [--updatedAtAfter value] [--showTests] [--pageLimit value]
  transcend request export --help

Export privacy requests and request identifiers to a CSV file.

FLAGS
      --auth                                                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Incoming Requests", "View the Request Compilation"
     [--sombraAuth]                                         The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--actions]                                            The request actions to export                                                                                                                                                                                 [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--statuses]                                           The request statuses to export                                                                                                                                                                                [REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED, separator = ,]
     [--transcendUrl]                                       URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.            [default = https://api.transcend.io]
     [--file]                                               Path to the CSV file where identifiers will be written to                                                                                                                                                     [default = ./transcend-request-export.csv]
     [--concurrency]                                        Number of parallel date-range chunks to split the query into. Requires both --createdAtAfter and --createdAtBefore to be set.                                                                                 [default = 1]
     [--skipRequestIdentifiers/--noSkipRequestIdentifiers]  Skip exporting request identifiers
     [--createdAtBefore]                                    Pull requests that were submitted before this time
     [--createdAtAfter]                                     Pull requests that were submitted after this time
     [--updatedAtBefore]                                    Pull requests that were last updated before this time
     [--updatedAtAfter]                                     Pull requests that were last updated after this time
     [--showTests/--noShowTests]                            Filter for test requests or production requests - when not provided, pulls both
     [--pageLimit]                                          The page limit to use when pulling in pages of requests                                                                                                                                                       [default = 100]
  -h  --help                                                Print help information and exit
```

#### Examples

**Pull all requests**

```sh
transcend request export --auth="$TRANSCEND_API_KEY"
```

**Filter for specific actions and statuses**

```sh
transcend request export --auth="$TRANSCEND_API_KEY" --statuses=COMPILING,ENRICHING --actions=ACCESS,ERASURE
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request export --auth="$TRANSCEND_API_KEY" --transcendUrl=https://api.us.transcend.io
```

**With Sombra authentication**

```sh
transcend request export --auth="$TRANSCEND_API_KEY" --sombraAuth="$SOMBRA_INTERNAL_KEY"
```

**Speed up large exports with parallel date-range chunks (requires --createdAtAfter and --createdAtBefore)**

```sh
transcend request export \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtAfter=2025-01-01T00:00:00.000Z \
  --createdAtBefore=2025-01-01T00:00:00.000Z \
  --concurrency=10 \
  --file=./exports/requests.csv \
  --skipRequestIdentifiers
```

**Filter for production requests only**

```sh
transcend request export --auth="$TRANSCEND_API_KEY" --showTests=false
```

**Filter for requests within a date range**

```sh
transcend request export \
  --auth="$TRANSCEND_API_KEY" \
  --createdAtBefore=2025-04-05T00:00:00.000Z \
  --createdAtAfter=2025-02-21T00:00:00.000Z
```

**Write to a specific file location**

```sh
transcend request export --auth="$TRANSCEND_API_KEY" --file=./path/to/file.csv
```

**Skip fetching request identifiers**

```sh
transcend request export --auth="$TRANSCEND_API_KEY" --skipRequestIdentifiers
```

#### Parallel Date-Range Chunking

When exporting a large number of requests, you can use `--concurrency` to split the date range
into parallel chunks that are fetched simultaneously. This requires both `--createdAtAfter` and
`--createdAtBefore` to be set. Each chunk writes to its own numbered CSV file (e.g.
`export-0.csv`, `export-1.csv`, ...). If any chunk fails, the remaining chunks continue and the
CLI reports the exact date ranges that need to be retried.

When `--concurrency=1` (the default), the entire export is written to a single file.

### `transcend request skip-preflight-jobs`

```txt
USAGE
  transcend request skip-preflight-jobs (--auth value) (--enricherIds value)... [--transcendUrl value]
  transcend request skip-preflight-jobs --help

This command allows for bulk skipping preflight checks.

FLAGS
      --auth            The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Request Compilation"
      --enricherIds...  The ID of the enrichers to skip privacy request jobs for                                                                                                                                           [separator = ,]
     [--transcendUrl]   URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help            Print help information and exit
```

#### Examples

**Bulk skipping preflight checks**

```sh
transcend request skip-preflight-jobs --auth="$TRANSCEND_API_KEY" --enricherIds=70810f2e-cf90-43f6-9776-901a5950599f
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request skip-preflight-jobs \
  --auth="$TRANSCEND_API_KEY" \
  --enricherIds=70810f2e-cf90-43f6-9776-901a5950599f,db1e64ba-cea6-43ff-ad27-5dc8122e5224 \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend request system mark-request-data-silos-completed`

```txt
USAGE
  transcend request system mark-request-data-silos-completed (--auth value) (--dataSiloId value) [--file value] [--transcendUrl value]
  transcend request system mark-request-data-silos-completed --help

This command takes in a CSV of Request IDs as well as a Data Silo ID and marks all associated privacy request jobs as completed.
This command is useful with the "Bulk Response" UI. The CSV is expected to have 1 column named "Request Id".

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Request Compilation"
      --dataSiloId     The ID of the data silo to pull in
     [--file]          Path to the CSV file where identifiers will be written to. The CSV is expected to have 1 column named "Request Id".                                                                                [default = ./request-identifiers.csv]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help           Print help information and exit
```

#### Examples

**Mark all associated privacy request jobs as completed**

```sh
transcend request system mark-request-data-silos-completed \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f
```

**Pull to a specific file location**

```sh
transcend request system mark-request-data-silos-completed \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --file=/Users/transcend/Desktop/test.csv
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request system mark-request-data-silos-completed \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend request system retry-request-data-silos`

```txt
USAGE
  transcend request system retry-request-data-silos (--auth value) (--dataSiloId value) (--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD) [--transcendUrl value]
  transcend request system retry-request-data-silos --help

This command allows for bulk restarting a set of data silos jobs for open privacy requests. This is equivalent to clicking the "Wipe and Retry" button for a particular data silo across a set of privacy requests.

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Request Compilation"
      --dataSiloId     The ID of the data silo to pull in
      --actions        The request actions to restart                                                                                                                                                                     [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help           Print help information and exit
```

#### Examples

**Bulk restarting a set of data silos jobs for open privacy requests**

```sh
transcend request system retry-request-data-silos \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --actions=ACCESS
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request system retry-request-data-silos \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --actions=ACCESS \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend request system skip-request-data-silos`

```txt
USAGE
  transcend request system skip-request-data-silos (--auth value) (--dataSiloId value) [--transcendUrl value] (--statuses REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED) [--status SKIPPED|RESOLVED] [--actionTypes AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD]
  transcend request system skip-request-data-silos --help

This command allows for bulk skipping all open privacy request jobs for a particular data silo. This command is useful if you want to disable a data silo and then clear out any active privacy requests that are still queued up for that data silo. Use --actionTypes to target specific data actions (e.g. only ERASURE jobs).

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Request Compilation"
      --dataSiloId     The ID of the data silo to skip privacy request jobs for
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
      --statuses       The request statuses to skip                                                                                                                                                                       [REQUEST_MADE|FAILED_VERIFICATION|ENRICHING|ON_HOLD|WAITING|COMPILING|APPROVING|DELAYED|COMPLETED|DOWNLOADABLE|VIEW_CATEGORIES|CANCELED|SECONDARY|SECONDARY_COMPLETED|SECONDARY_APPROVING|REVOKED, separator = ,]
     [--status]        The status to set the request data silo job to                                                                                                                                                     [SKIPPED|RESOLVED, default = SKIPPED]
     [--actionTypes]   Filter by request action types (e.g. ACCESS,ERASURE). Only request data silo jobs for these action types will be skipped.                                                                          [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
  -h  --help           Print help information and exit
```

#### Examples

**Bulk skipping all open privacy request jobs for a particular data silo**

```sh
transcend request system skip-request-data-silos \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --statuses=COMPILING,SECONDARY
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request system skip-request-data-silos \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --transcendUrl=https://api.us.transcend.io \
  --statuses=COMPILING,SECONDARY
```

**Only mark as completed requests in "removing data" phase**

```sh
transcend request system skip-request-data-silos \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --statuses=SECONDARY
```

**Set to status "RESOLVED" instead of status "SKIPPED"**

```sh
transcend request system skip-request-data-silos \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --statuses=COMPILING,SECONDARY \
  --status=RESOLVED
```

**Skip only ERASURE jobs for a data silo**

```sh
transcend request system skip-request-data-silos \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --statuses=COMPILING,SECONDARY \
  --actionTypes=ERASURE
```

### `transcend request preflight pull-identifiers`

```txt
USAGE
  transcend request preflight pull-identifiers (--auth value) [--sombraAuth value] [--transcendUrl value] [--file value] [--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD] [--concurrency value]
  transcend request preflight pull-identifiers --help

This command pulls down the set of privacy requests that are currently pending manual enrichment.

This is useful for the following workflow:

1. Pull identifiers to CSV:

   transcend request preflight pull-identifiers --file=./enrichment-requests.csv

2. Fill out the CSV with additional identifiers

3. Push updated back to Transcend:

   transcend request preflight push-identifiers --file=./enrichment-requests.csv

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Incoming Requests", "View the Request Compilation"
     [--sombraAuth]    The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.            [default = https://api.transcend.io]
     [--file]          Path to the CSV file where requests will be written to                                                                                                                                                        [default = ./manual-enrichment-identifiers.csv]
     [--actions]       The request actions to pull for                                                                                                                                                                               [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--concurrency]   The concurrency to use when uploading requests in parallel                                                                                                                                                    [default = 100]
  -h  --help           Print help information and exit
```

#### Examples

**Pull down the set of privacy requests that are currently pending manual enrichment**

```sh
transcend request preflight pull-identifiers --auth="$TRANSCEND_API_KEY"
```

**Pull to a specific file location**

```sh
transcend request preflight pull-identifiers --auth="$TRANSCEND_API_KEY" --file=/Users/transcend/Desktop/test.csv
```

**For specific types of requests**

```sh
transcend request preflight pull-identifiers --auth="$TRANSCEND_API_KEY" --actions=ACCESS,ERASURE
```

**For US hosted infrastructure**

```sh
transcend request preflight pull-identifiers --auth="$TRANSCEND_API_KEY" --transcendUrl=https://api.us.transcend.io
```

**With Sombra authentication**

```sh
transcend request preflight pull-identifiers --auth="$TRANSCEND_API_KEY" --sombraAuth="$SOMBRA_INTERNAL_KEY"
```

**With specific concurrency**

```sh
transcend request preflight pull-identifiers --auth="$TRANSCEND_API_KEY" --concurrency=200
```

### `transcend request preflight push-identifiers`

```txt
USAGE
  transcend request preflight push-identifiers (--auth value) (--enricherId value) [--sombraAuth value] [--transcendUrl value] [--file value] [--markSilent] [--concurrency value]
  transcend request preflight push-identifiers --help

This command push up a set of identifiers for a set of requests pending manual enrichment.

This is useful for the following workflow:

1. Pull identifiers to CSV:

   transcend request preflight pull-identifiers --file=./enrichment-requests.csv

2. Fill out the CSV with additional identifiers

3. Push updated back to Transcend:

   transcend request preflight push-identifiers --file=./enrichment-requests.csv

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Request Identity Verification", "Manage Request Compilation"
      --enricherId     The ID of the Request Enricher to upload to
     [--sombraAuth]    The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                        [default = https://api.transcend.io]
     [--file]          Path to the CSV file where requests will be written to                                                                                                                                                                    [default = ./manual-enrichment-identifiers.csv]
     [--markSilent]    When true, set requests into silent mode before enriching                                                                                                                                                                 [default = false]
     [--concurrency]   The concurrency to use when uploading requests in parallel                                                                                                                                                                [default = 100]
  -h  --help           Print help information and exit
```

#### Examples

**Push up a set of identifiers for a set of requests pending manual enrichment**

```sh
transcend request preflight push-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=27d45a0d-7d03-47fa-9b30-6d697005cfcf
```

**Pull to a specific file location**

```sh
transcend request preflight push-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=27d45a0d-7d03-47fa-9b30-6d697005cfcf \
  --file=/Users/transcend/Desktop/test.csv
```

**For US hosted infrastructure**

```sh
transcend request preflight push-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=27d45a0d-7d03-47fa-9b30-6d697005cfcf \
  --transcendUrl=https://api.us.transcend.io
```

**With Sombra authentication**

```sh
transcend request preflight push-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=27d45a0d-7d03-47fa-9b30-6d697005cfcf \
  --sombraAuth="$SOMBRA_INTERNAL_KEY"
```

**With specific concurrency**

```sh
transcend request preflight push-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=27d45a0d-7d03-47fa-9b30-6d697005cfcf \
  --concurrency=200
```

**When enriching requests, mark all requests as silent mode before processing**

```sh
transcend request preflight push-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --enricherId=27d45a0d-7d03-47fa-9b30-6d697005cfcf \
  --markSilent
```

### `transcend request cron pull-identifiers`

```txt
USAGE
  transcend request cron pull-identifiers (--auth value) (--dataSiloId value) (--actions AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD) [--file value] [--transcendUrl value] [--sombraAuth value] [--pageLimit value] [--skipRequestCount] [--chunkSize value]
  transcend request cron pull-identifiers --help

If you are using the cron job integration, you can run this command to pull the outstanding identifiers for the data silo to a CSV.

For large datasets, the output will be automatically split into multiple CSV files to avoid file system size limits. Use the --chunkSize parameter to control the maximum number of rows per file.

Read more at https://docs.transcend.io/docs/integrations/cron-job-integration.

FLAGS
      --auth               The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. This key must be associated with the data silo(s) being operated on. No scopes are required for this command.
      --dataSiloId         The ID of the data silo to pull in
      --actions            The request actions to restart                                                                                                                                                                                                                                                                                          [AUTOMATED_DECISION_MAKING_OPT_OUT|USE_OF_SENSITIVE_INFORMATION_OPT_OUT|CONTACT_OPT_OUT|SALE_OPT_OUT|TRACKING_OPT_OUT|CUSTOM_OPT_OUT|AUTOMATED_DECISION_MAKING_OPT_IN|USE_OF_SENSITIVE_INFORMATION_OPT_IN|SALE_OPT_IN|TRACKING_OPT_IN|CONTACT_OPT_IN|CUSTOM_OPT_IN|ACCESS|ERASURE|RECTIFICATION|RESTRICTION|BUSINESS_PURPOSE|PLACE_ON_LEGAL_HOLD|REMOVE_FROM_LEGAL_HOLD, separator = ,]
     [--file]              Path to the CSV file where identifiers will be written to                                                                                                                                                                                                                                                               [default = ./cron-identifiers.csv]
     [--transcendUrl]      URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                                                                                      [default = https://api.transcend.io]
     [--sombraAuth]        The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--pageLimit]         The page limit to use when pulling in pages of identifiers                                                                                                                                                                                                                                                              [default = 100]
     [--skipRequestCount]  Whether to skip the count of all outstanding requests. This is required to render the progress bar, but can take a long time to run if you have a large number of outstanding requests to process. In that case, we recommend setting skipRequestCount=true so that you can still proceed with fetching the identifiers [default = false]
     [--chunkSize]         Maximum number of rows per CSV file. For large datasets, the output will be automatically split into multiple files to avoid file system size limits. Each file will contain at most this many rows                                                                                                                     [default = 10000]
  -h  --help               Print help information and exit
```

#### Examples

**Pull outstanding identifiers for a data silo**

```sh
transcend request cron pull-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --actions=ERASURE
```

**Pull to a specific file location**

```sh
transcend request cron pull-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --actions=ERASURE \
  --file=/Users/transcend/Desktop/test.csv
```

**For self-hosted sombras that use an internal key**

```sh
transcend request cron pull-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --actions=ERASURE \
  --sombraAuth="$SOMBRA_INTERNAL_KEY"
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request cron pull-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --actions=ERASURE \
  --transcendUrl=https://api.us.transcend.io
```

**Specifying the page limit, defaults to 100**

```sh
transcend request cron pull-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --actions=ERASURE \
  --pageLimit=300 \
  --chunkSize=6000
```

**Specifying the chunk size for large datasets to avoid file size limits (defaults to 100,000 rows per file)**

```sh
transcend request cron pull-identifiers \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --actions=ERASURE \
  --chunkSize=50000
```

### `transcend request cron mark-identifiers-completed`

```txt
USAGE
  transcend request cron mark-identifiers-completed (--auth value) (--dataSiloId value) [--file value] [--transcendUrl value] [--sombraAuth value]
  transcend request cron mark-identifiers-completed --help

This command takes the output of "transcend request cron pull-identifiers" and notifies Transcend that all of the requests in the CSV have been processed.
This is used in the workflow like:

1. Pull identifiers to CSV:

   transcend request cron pull-identifiers \
     --auth="$TRANSCEND_API_KEY" \
     --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
     --actions=ERASURE \
     --file=./outstanding-requests.csv

2. Run your process to operate on that CSV of requests.

3. Notify Transcend of completion

   transcend request cron mark-identifiers-completed \
     --auth="$TRANSCEND_API_KEY" \
     --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
     --file=./outstanding-requests.csv

Read more at https://docs.transcend.io/docs/integrations/cron-job-integration.

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. This key must be associated with the data silo(s) being operated on. No scopes are required for this command.
      --dataSiloId     The ID of the data silo to pull in
     [--file]          Path to the CSV file where identifiers will be written to                                                                                                                                                                                         [default = ./cron-identifiers.csv]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                [default = https://api.transcend.io]
     [--sombraAuth]    The Sombra internal key, use for additional authentication when self-hosting Sombra
  -h  --help           Print help information and exit
```

#### Examples

**Mark identifiers as completed**

```sh
transcend request cron mark-identifiers-completed \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f
```

**Pull to a specific file location**

```sh
transcend request cron mark-identifiers-completed \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --file=/Users/transcend/Desktop/test.csv
```

**For self-hosted sombras that use an internal key**

```sh
transcend request cron mark-identifiers-completed \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --sombraAuth="$SOMBRA_INTERNAL_KEY"
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend request cron mark-identifiers-completed \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=70810f2e-cf90-43f6-9776-901a5950599f \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend consent build-xdi-sync-endpoint`

```txt
USAGE
  transcend consent build-xdi-sync-endpoint (--auth value) (--xdiLocation value) [--file value] [--removeIpAddresses] [--domainBlockList value] [--xdiAllowedCommands value] [--transcendUrl value]
  transcend consent build-xdi-sync-endpoint --help

This command allows for building of the XDI Sync Endpoint across a set of Transcend accounts.

FLAGS
      --auth                                      The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Consent Manager"
      --xdiLocation                               The location of the XDI that will be loaded by the generated sync endpoint
     [--file]                                     The HTML file path where the sync endpoint should be written                                                                                                                                       [default = ./sync-endpoint.html]
     [--removeIpAddresses/--noRemoveIpAddresses]  When true, remove IP addresses from the domain list                                                                                                                                                [default = true]
     [--domainBlockList]                          The set of domains that should be excluded from the sync endpoint. Comma-separated list.                                                                                                           [default = localhost]
     [--xdiAllowedCommands]                       The allowed set of XDI commands                                                                                                                                                                    [default = ConsentManager:Sync]
     [--transcendUrl]                             URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help                                      Print help information and exit
```

#### Examples

**Build XDI sync endpoint**

```sh
transcend consent build-xdi-sync-endpoint --auth="$TRANSCEND_API_KEY" --xdiLocation=https://cdn.your-site.com/xdi.js
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent build-xdi-sync-endpoint \
  --auth="$TRANSCEND_API_KEY" \
  --xdiLocation=https://cdn.your-site.com/xdi.js \
  --transcendUrl=https://api.us.transcend.io
```

**Pull to specific file location**

```sh
transcend consent build-xdi-sync-endpoint \
  --auth="$TRANSCEND_API_KEY" \
  --xdiLocation=https://cdn.your-site.com/xdi.js \
  --file=./my-folder/sync-endpoint.html
```

**Don't filter out regular expressions**

```sh
transcend consent build-xdi-sync-endpoint \
  --auth="$TRANSCEND_API_KEY" \
  --xdiLocation=https://cdn.your-site.com/xdi.js \
  --removeIpAddresses=false
```

**Filter out certain domains that should not be included in the sync endpoint definition**

```sh
transcend consent build-xdi-sync-endpoint \
  --auth="$TRANSCEND_API_KEY" \
  --xdiLocation=https://cdn.your-site.com/xdi.js \
  --domainBlockList=ignored.com,localhost
```

**Override XDI allowed commands**

```sh
transcend consent build-xdi-sync-endpoint \
  --auth="$TRANSCEND_API_KEY" \
  --xdiLocation=https://cdn.your-site.com/xdi.js \
  --xdiAllowedCommands=ExtractIdentifiers:Simple
```

**Configuring across multiple Transcend Instances**

```sh
# Pull down API keys across all Transcend instances
transcend admin generate-api-keys \
  --email="$TRANSCEND_EMAIL" \
  --password="$TRANSCEND_PASSWORD" \
  --transcendUrl=https://api.us.transcend.io \
  --scopes="View Consent Manager" \
  --apiKeyTitle="[cli][$TRANSCEND_EMAIL] XDI Endpoint Construction" \
  --file=./api-keys.json \
  --parentOrganizationId=1821d872-6114-406e-90c3-73b4d5e246cf

# Path list of API keys as authentication
transcend consent build-xdi-sync-endpoint \
  --auth=./api-keys.json \
  --xdiLocation=https://cdn.your-site.com/xdi.js \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend consent configure-preference-upload`

```txt
USAGE
  transcend consent configure-preference-upload (--auth value) [--transcendUrl value] (--directory value) [--schemaFilePath value]
  transcend consent configure-preference-upload --help

Interactively configure the column mapping for preference CSV uploads.

Scans ALL CSV files in the given directory to discover every column header
and every unique value per column, then walks through an interactive editor
to build the full mapping config (identifiers, ignored columns, timestamp,
purposes/preferences and their value mappings).

The resulting config JSON is reused by 'upload-preferences' so subsequent
uploads run fully non-interactively.

FLAGS
      --auth             The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Preference Store Settings", "View Identity Verification Settings"
     [--transcendUrl]    URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                           [default = https://api.transcend.io]
      --directory        Path to the directory of CSV files to scan for column headers and unique values
     [--schemaFilePath]  Path to the config JSON file. Defaults to <directory>/../preference-upload-schema.json
  -h  --help             Print help information and exit
```

### `transcend consent deploy`

```txt
USAGE
  transcend consent deploy (--auth value) [--bundleTypes PRODUCTION|TEST] [--expectBundleId value] [--wait] [--waitTimeoutSeconds value] [--transcendUrl value]
  transcend consent deploy --help

Deploy the Consent Manager bundle without changing the airgap.js version. Use this when the airgap.js version is pinned. To update airgap.js to the latest version first, use `transcend consent update-consent-manager --deploy`. TEST is deployed before PRODUCTION, one at a time, and the command stops at the first failure.

FLAGS
      --auth                 The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Consent Manager Developer Settings"
     [--bundleTypes]         The bundle types to deploy. Defaults to TEST,PRODUCTION. TEST is always deployed before PRODUCTION.                                                                                                [PRODUCTION|TEST, separator = ,]
     [--expectBundleId]      Abort unless the Consent Manager ID of the organization matches this value. Protects against deploying with the wrong API key.
     [--wait]                Wait for each deploy to finish before continuing. Fails if the deploy ends in an error state.                                                                                                      [default = false]
     [--waitTimeoutSeconds]  Max seconds to wait for each deploy when --wait is set                                                                                                                                             [default = 600]
     [--transcendUrl]        URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help                 Print help information and exit
```

#### Examples

**Deploy the TEST and PRODUCTION bundles without changing the airgap.js version**

```sh
transcend consent deploy --auth="$TRANSCEND_API_KEY"
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent deploy --auth="$TRANSCEND_API_KEY" --transcendUrl=https://api.us.transcend.io
```

**Deploy just the TEST bundle**

```sh
transcend consent deploy --auth="$TRANSCEND_API_KEY" --bundleTypes=TEST
```

**Abort if the API key belongs to a different Consent Manager than expected**

```sh
transcend consent deploy --auth="$TRANSCEND_API_KEY" --expectBundleId="$EXPECTED_CONSENT_MANAGER_ID"
```

**Wait for each deploy to finish and fail if it ends in an error**

```sh
transcend consent deploy --auth="$TRANSCEND_API_KEY" --wait --waitTimeoutSeconds=300
```

**Deploy multiple organizations at once**

```sh
transcend admin generate-api-keys \
  --email=test@example.com \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="Manage Consent Manager" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./transcend-api-keys.json
transcend consent deploy --auth=./transcend-api-keys.json
```

### `transcend consent init`

```txt
USAGE
  transcend consent init (--auth value) [--file value] [--transcendUrl value] [--trackerStatuses LIVE|NEEDS_REVIEW] [--pageSize value] [--debug] [--force]
  transcend consent init --help

Pulls consent-manager, consent-sites, data-flows, cookies, and purposes from your Transcend organization and writes them to a transcend.yml file.

Use this to start managing Consent Manager configuration in git without hand-writing YAML sections.

The API key needs read scopes for each pulled resource (see the inventory pull documentation).

FLAGS
      --auth              The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. The scopes required will vary depending on the operation performed. If in doubt, the Full Admin scope will always work.
     [--file]             Path for the generated transcend.yml                                                                                                                                                                                                                        [default = ./transcend.yml]
     [--transcendUrl]     URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                          [default = https://api.transcend.io]
     [--trackerStatuses]  Cookie tracker statuses to include when pulling cookies. Defaults to all statuses.                                                                                                                                                                          [LIVE|NEEDS_REVIEW, separator = ,]
     [--pageSize]         Page size when paginating the Transcend API                                                                                                                                                                                                                 [default = 50]
     [--debug]            Include debug logs while pulling configuration                                                                                                                                                                                                              [default = false]
     [--force]            Overwrite an existing file at --file                                                                                                                                                                                                                        [default = false]
  -h  --help              Print help information and exit
```

#### Examples

**Scaffold ./transcend.yml for the organization tied to the API key**

```sh
transcend consent init --auth="$TRANSCEND_API_KEY"
```

**Write to a custom path**

```sh
transcend consent init --auth="$TRANSCEND_API_KEY" --file=./config/transcend.yml
```

**Replace an existing transcend.yml**

```sh
transcend consent init --auth="$TRANSCEND_API_KEY" --force
```

#### Scopes

| Resource         | Key in `transcend.yml` | Description                                                                            | Scopes                                               | Link                                                                                                                             |
| ---------------- | ---------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `dataFlows`      | `data-flows`           | Consent Manager Data Flow definitions.                                                 | View Data Flows                                      | [Consent Management -> Data Flows](https://app.transcend.io/consent-manager/data-flows/approved)                                 |
| `cookies`        | `cookies`              | Consent Manager Cookie definitions.                                                    | View Data Flows                                      | [Consent Management -> Cookies](https://app.transcend.io/consent-manager/cookies/approved)                                       |
| `consentSites`   | `consent-sites`        | Consent Manager Site definitions (hosts that Airgap discovers), with owners and teams. | View Consent Manager                                 | [Consent Management -> Domains](https://app.transcend.io/consent-manager/domains)                                                |
| `consentManager` | `consent-manager`      | Consent Manager general settings, including domain list.                               | View Consent Manager                                 | [Consent Management -> Developer Settings](https://app.transcend.io/consent-manager/developer-settings)                          |
| `purposes`       | `purposes`             | Consent purposes and related preference management topics.                             | View Consent Manager, View Preference Store Settings | [Consent Management -> Regional Experiences -> Purposes](https://app.transcend.io/consent-manager/regional-experiences/purposes) |

### `transcend consent generate-access-tokens`

```txt
USAGE
  transcend consent generate-access-tokens (--auth value) (--file value) (--subjectType value) [--emailColumnName value] [--coreIdentifierColumnName value] [--tokenFormat JWT|SHORT] [--duration value] [--transcendUrl value]
  transcend consent generate-access-tokens --help

This command allows for the generation of access tokens for users specified in a CSV file.

FLAGS
      --auth                       The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Generate Preference Access Tokens"
      --file                       Path to the CSV file containing user identifiers to generate access tokens for
      --subjectType                Slug for the data subject that the user will be logged in as on the Privacy Center. e.g. "customer" or "employee"
     [--emailColumnName]           Name of the column in the CSV that contains user email addresses                                                                                                                                                                           [default = email]
     [--coreIdentifierColumnName]  Name of the column in the CSV that contains user core identifiers
     [--tokenFormat]               Token written into the link. JWT is the signed token. SHORT is a 43-character token for email and SMS tools that limit URL length.                                                                                                         [JWT|SHORT, default = JWT]
     [--duration]                  How long the access tokens should be valid. Accepts human-friendly values like "2 days", "10h", "90 minutes". A bare number is interpreted as seconds (e.g., "300" = 5 minutes). Powered by the `ms` library: https://github.com/vercel/ms [default = 1y]
     [--transcendUrl]              URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                         [default = https://api.transcend.io]
  -h  --help                       Print help information and exit
```

Learn more about generating access tokens in the Transcend Docs:
https://docs.transcend.io/docs/articles/preference-management/access-links

#### Examples

**Generate access tokens for users as the "customer" subject type**

```sh
transcend consent generate-access-tokens --auth="$TRANSCEND_API_KEY" --file=./users.csv --subjectType=customer
```

**One month (parsed to milliseconds) — e.g. 30d**

```sh
transcend consent generate-access-tokens \
  --auth="$TRANSCEND_API_KEY" \
  --file=./users.csv \
  --subjectType=customer \
  --duration=30d
```

**CSV with custom column names for email/coreIdentifier + a 90-day duration**

```sh
transcend consent generate-access-tokens \
  --auth="$TRANSCEND_API_KEY" \
  --file=./my-users.csv \
  --subjectType=employee \
  --emailColumnName=user_email \
  --coreIdentifierColumnName=crm_id \
  --duration="90 days"
```

**Short tokens for email and SMS tools that limit URL length**

```sh
transcend consent generate-access-tokens \
  --auth="$TRANSCEND_API_KEY" \
  --file=./users.csv \
  --subjectType=customer \
  --tokenFormat=SHORT \
  --duration="1 year"
```

**Specifying the backend URL (US-hosted backend infrastructure)**

```sh
transcend consent generate-access-tokens \
  --auth="$TRANSCEND_API_KEY" \
  --file=./users.csv \
  --subjectType=customer \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend consent import-preferences`

```txt
USAGE
  transcend consent import-preferences (--auth value) [--sombraAuth value] [--transcendUrl value] (--file value) [--configFile value] [--configId value] [--dryRun] [--wait] [--pollIntervalSeconds value] [--timeoutMinutes value] [--reportFile value]
  transcend consent import-preferences --help

Import a preference CSV through the managed import flow.

The command profiles the first 1,000 rows, validates every row against the
import config, uploads parts of 5,000 rows to Sombra, and completes the
import. Every part carries the header row. Parts upload one at a time.

Pass exactly one of --configFile (a PreferenceImportConfig JSON file) or
--configId (a saved config on the server). With --configId the command
skips local validation and the server validates each part instead.

Use --dryRun to profile and validate only. No network calls are made.
Use --wait to poll until the import finishes.

FLAGS
      --auth                  The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Modify User Stored Preferences", "View Managed Consent Database Admin API", "View Preference Store Settings", "View Identity Verification Settings"
     [--sombraAuth]           The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--transcendUrl]         URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                                                                        [default = https://api.transcend.io]
      --file                  Path to a single preference CSV file to import (maximum 5 GiB)
     [--configFile]           Path to a preference import config JSON file. The config must set skipWorkflowTriggers explicitly. Mutually exclusive with --configId.
     [--configId]             ID of a saved import config on the server. Mutually exclusive with --configFile. Local validation is skipped without a config file.
     [--dryRun]               Profile and validate the file only. No network calls are made.                                                                                                                                                                                                                                            [default = false]
     [--wait]                 Poll the import status after completion until it reaches a terminal state.                                                                                                                                                                                                                                [default = false]
     [--pollIntervalSeconds]  Seconds between status polls when --wait is set                                                                                                                                                                                                                                                           [default = 10]
     [--timeoutMinutes]       Give up waiting after this many minutes. Only used with --wait.
     [--reportFile]           Write a JSON validation report to this path. Defaults to ./preference-import-report.json on dry runs and when the import needs input.
  -h  --help                  Print help information and exit
```

Pass exactly one of `--configFile` or `--configId`. The config must set `skipWorkflowTriggers` explicitly, either in the JSON file or in the saved config.

Files can be up to 5 GiB. The command streams the file, profiles the first 1,000 rows, validates every row locally when a config file is given, and uploads parts of 5,000 rows to Sombra one at a time. Each part carries the header row.

#### Examples

**Validate a file against a local config without any network calls**

```sh
transcend consent import-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --file=./preferences.csv \
  --configFile=./import-config.json \
  --dryRun
```

**Import a file with a local config**

```sh
transcend consent import-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --file=./preferences.csv \
  --configFile=./import-config.json
```

**Import a file with a saved config and wait for it to finish**

```sh
transcend consent import-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --file=./preferences.csv \
  --configId=config-123 \
  --wait
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent import-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --file=./preferences.csv \
  --configFile=./import-config.json \
  --transcendUrl=https://api.us.transcend.io
```

#### Exit codes

- `0`: Dry run valid, import ready, or waited import completed.
- `2`: Usage, config, validation, or upload error. The import needs input when it was created.
- `3`: Timed out waiting for the import to finish.
- `4`: Waited import ended in COMPLETED_WITH_ERRORS, FAILED, or CANCELLED.

### `transcend consent pull-consent-metrics`

```txt
USAGE
  transcend consent pull-consent-metrics (--auth value) (--start value) [--end value] [--folder value] [--bin value] [--transcendUrl value]
  transcend consent pull-consent-metrics --help

This command allows for pulling consent manager metrics for a Transcend account, or a set of Transcend accounts.

By default, the consent metrics will be written to a folder named `consent-metrics` within the directory where you run the command. You can override the location that these CSVs are written to using the flag `--folder=./my-folder/`. This folder will contain a set of CSV files:

- `CONSENT_CHANGES_TIMESERIES_optIn.csv` -> this is a feed containing the number of explicit opt in events that happen - these are calls to `airgap.setConsent(event, { SaleOfInfo: true });`
- `CONSENT_CHANGES_TIMESERIES_optOut.csv` -> this is a feed containing the number of explicit opt out events that happen - these are calls to `airgap.setConsent(event, { SaleOfInfo: false });`
- `CONSENT_SESSIONS_BY_REGIME_Default.csv` -> this contains the number of sessions detected for the bin period
- `PRIVACY_SIGNAL_TIMESERIES_DNT.csv` -> the number of DNT signals detected.
- `PRIVACY_SIGNAL_TIMESERIES_GPC.csv` -> the number of GPC signals detected.

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Consent Manager"
      --start          The start date to pull metrics from
     [--end]           The end date to pull metrics until
     [--folder]        The folder to save metrics to                                                                                                                                                                      [default = ./consent-metrics/]
     [--bin]           The bin metric when pulling data (1h or 1d)                                                                                                                                                        [default = 1d]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help           Print help information and exit
```

#### Examples

**Pull consent manager metrics for a Transcend account**

```sh
transcend consent pull-consent-metrics --auth="$TRANSCEND_API_KEY" --start=2025-01-01T00:00:00.000Z
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent pull-consent-metrics \
  --auth="$TRANSCEND_API_KEY" \
  --start=2025-01-01T00:00:00.000Z \
  --transcendUrl=https://api.us.transcend.io
```

**Pull start and end date explicitly**

```sh
transcend consent pull-consent-metrics \
  --auth="$TRANSCEND_API_KEY" \
  --start=2025-01-01T00:00:00.000Z \
  --end=2025-03-01T00:00:00.000Z
```

**Save to an explicit folder**

```sh
transcend consent pull-consent-metrics \
  --auth="$TRANSCEND_API_KEY" \
  --start=2025-01-01T00:00:00.000Z \
  --end=2025-03-01T00:00:00.000Z \
  --folder=./my-folder/
```

**Bin data hourly vs daily**

```sh
transcend consent pull-consent-metrics --auth="$TRANSCEND_API_KEY" --start=2025-01-01T00:00:00.000Z --bin=1h
```

### `transcend consent pull-consent-preferences`

```txt
USAGE
  transcend consent pull-consent-preferences (--auth value) (--partition value) [--sombraAuth value] [--file value] [--transcendUrl value] [--timestampBefore value] [--timestampAfter value] [--updatedBefore value] [--updatedAfter value] [--identifiers value]... [--concurrency value] [--shouldChunk] [--exportIdentifiersWithDelimiter value] [--windowConcurrency value] [--maxChunks value] [--maxLookbackDays value]
  transcend consent pull-consent-preferences --help

Uses POST /v1/preferences/{partition}/query with cursor-based pagination. Supports filtering by identifiers, collection timestamps, and system.updatedAt.

FLAGS
      --auth                             The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Managed Consent Database Admin API", "View Identity Verification Settings", "View Preference Store Settings"
      --partition                        Partition ID to query in the Preference Store
     [--sombraAuth]                      The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--file]                            Path to CSV output file                                                                                                                                                                                                                                                 [default = ./preferences.csv]
     [--transcendUrl]                    URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                                      [default = https://api.transcend.io]
     [--timestampBefore]                 Filter: preferences collected before this time (timestampBefore)
     [--timestampAfter]                  Filter: preferences collected after this time (timestampAfter)
     [--updatedBefore]                   Filter: preferences updated before this time (system.updatedAt)
     [--updatedAfter]                    Filter: preferences updated after this time (system.updatedAt)
     [--identifiers]...                  Filter specific users by identifier(s) as "name:value". If name is omitted, defaults to "email". Multiple values separated by commas.                                                                                                                                   [separator = ,]
     [--concurrency]                     Page size / concurrency used when downloading (1–50 per API). Higher = fewer pages.                                                                                                                                                                                     [default = 50]
     [--shouldChunk/--noShouldChunk]     Whether to download requests in timestamp window chunks.                                                                                                                                                                                                                [default = true]
     [--exportIdentifiersWithDelimiter]  Delimiter to use when combining multiple identifiers into a single column in the output CSV.                                                                                                                                                                            [default = ,]
     [--windowConcurrency]               When chunking, how many windows to download in parallel (higher = faster, but more load).                                                                                                                                                                               [default = 80]
     [--maxChunks]                       Maximum number of chunks to download (higher = more data, but more load).                                                                                                                                                                                               [default = 20000]
     [--maxLookbackDays]                 Maximum lookback period in days for fetching consent preferences.                                                                                                                                                                                                       [default = 3650]
  -h  --help                             Print help information and exit
```

#### Examples

**Fetch all consent preferences from a partition**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726
```

**Fetch all consent preferences and save to ./consent.csv**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./consent.csv
```

**Filter by consent collection time (timestampBefore)**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --timestampBefore=2025-04-03T00:00:00.000Z
```

**Filter by consent collection time (timestampAfter)**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --timestampAfter=2025-04-03T00:00:00.000Z
```

**Filter by last update time (system.updatedAt window)**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --updatedAfter=2025-08-26T00:00:00.000Z \
  --updatedBefore=2025-08-27T00:00:00.000Z
```

**Filter specific users by identifiers (name:value). Default name=email if omitted.**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --identifiers=email:no-track@example.com,phone:+11234567890,pls-no-track@example.com
```

**Self-hosted Sombra: include Sombra internal key header**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --sombraAuth="$SOMBRA_INTERNAL_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726
```

**Use a specific backend base URL (e.g., US-hosted)**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --transcendUrl=https://api.us.transcend.io
```

**Pull data in a single thread, instead of using the default which pulls data in parallel chunks with non-overlapping time windows (for large datasets)**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --shouldChunk=false
```

**Configure window concurrency for faster parallel downloads**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --windowConcurrency=200
```

**Limit maximum number of chunks to download**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --maxChunks=1000
```

**Set maximum lookback period to 30 days**

```sh
transcend consent pull-consent-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --maxLookbackDays=30
```

#### Large Exports

If you are exporting a large number of consent preferences (e.g. 100M+), this command will output a file that may be 50-100GB+ in size.
If you need to transfer this data, you may want to leverage the following command to break the single CSV into multiple:

```
transcend admin chunk-csv --directory=./working/files --outputDir=./working/chunks
```

### `transcend consent preview-deploy`

```txt
USAGE
  transcend consent preview-deploy (--auth value) [--bundleTypes PRODUCTION|TEST] [--json] [--transcendUrl value]
  transcend consent preview-deploy --help

Show what deploying the Consent Manager would change, by comparing the saved configuration with the deployed bundle. This command is read-only and exits with code 0 unless an error occurs.

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Consent Manager"
     [--bundleTypes]   The bundle types to preview. Defaults to TEST,PRODUCTION.                                                                                                                                          [PRODUCTION|TEST, separator = ,]
     [--json]          Print the result as JSON instead of a text summary                                                                                                                                                 [default = false]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help           Print help information and exit
```

#### Examples

**Preview the TEST and PRODUCTION deploys**

```sh
transcend consent preview-deploy --auth="$TRANSCEND_API_KEY"
```

**Preview only the PRODUCTION deploy**

```sh
transcend consent preview-deploy --auth="$TRANSCEND_API_KEY" --bundleTypes=PRODUCTION
```

**Print the result as JSON**

```sh
transcend consent preview-deploy --auth="$TRANSCEND_API_KEY" --json
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent preview-deploy --auth="$TRANSCEND_API_KEY" --transcendUrl=https://api.us.transcend.io
```

### `transcend consent rollback`

```txt
USAGE
  transcend consent rollback (--auth value) (--bundleTypes PRODUCTION|TEST) (--version value) [--dryRun] [--transcendUrl value]
  transcend consent rollback --help

Roll the Consent Manager bundle back to the module versions of an earlier deploy. You must pass the bundle types and the airgap.js version to roll back to. Every target is looked up before anything changes, so a missing version changes nothing.

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Consent Manager Developer Settings"
      --bundleTypes    The bundle types to roll back. Required, there is no default.                                                                                                                                      [PRODUCTION|TEST, separator = ,]
      --version        The airgap.js version to roll back to. It must be an earlier deploy of each bundle type.
     [--dryRun]        Look up the rollback targets and print them without rolling back                                                                                                                                   [default = false]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help           Print help information and exit
```

#### Examples

**Roll the TEST bundle back to an earlier airgap.js version**

```sh
transcend consent rollback --auth="$TRANSCEND_API_KEY" --bundleTypes=TEST --version=1.2.3
```

**Check what a PRODUCTION rollback would do without changing anything**

```sh
transcend consent rollback --auth="$TRANSCEND_API_KEY" --bundleTypes=PRODUCTION --version=1.2.3 --dryRun
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent rollback \
  --auth="$TRANSCEND_API_KEY" \
  --bundleTypes=TEST,PRODUCTION \
  --version=1.2.3 \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend consent update-consent-manager`

```txt
USAGE
  transcend consent update-consent-manager (--auth value) (--bundleTypes PRODUCTION|TEST) [--deploy] [--transcendUrl value]
  transcend consent update-consent-manager --help

This command allows for updating Consent Manager to latest version. The Consent Manager bundle can also be deployed using this command, but only after the version is updated. To deploy without changing the airgap.js version, use `transcend consent deploy`.

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Consent Manager Developer Settings"
      --bundleTypes    The bundle types to deploy. Defaults to PRODUCTION,TEST.                                                                                                                                           [PRODUCTION|TEST, separator = ,]
     [--deploy]        When true, deploy the Consent Manager after updating the version. This always updates airgap.js to the latest version first. To deploy without a version update, use `transcend consent deploy`.   [default = false]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help           Print help information and exit
```

#### Deploy after a consent as code push

Run this command after [`transcend inventory push`](#transcend-inventory-push) to publish your saved consent manager settings. A push alone does not publish them.

This command always updates airgap.js to the latest version for each bundle type, then deploys when you pass `--deploy`. It runs even if your `transcend.yml` sets a `version`. To deploy without changing the airgap.js version, use `transcend consent deploy`. Use `--bundleTypes=TEST` to check a new version before you touch `PRODUCTION`.

#### Examples

**Update Consent Manager to latest version**

```sh
transcend consent update-consent-manager --auth="$TRANSCEND_API_KEY"
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent update-consent-manager --auth="$TRANSCEND_API_KEY" --transcendUrl=https://api.us.transcend.io
```

**Update version and deploy bundles**

```sh
transcend consent update-consent-manager --auth="$TRANSCEND_API_KEY" --deploy
```

**Update just the TEST bundle**

```sh
transcend consent update-consent-manager --auth="$TRANSCEND_API_KEY" --bundleTypes=TEST
```

**Update just the PRODUCTION bundle**

```sh
transcend consent update-consent-manager --auth="$TRANSCEND_API_KEY" --bundleTypes=PRODUCTION
```

**Update multiple organizations at once**

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="Manage Consent Manager" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./transcend-api-keys.json
transcend consent update-consent-manager --auth=./transcend-api-keys.json --deploy
```

### `transcend consent upload-consent-preferences`

```txt
USAGE
  transcend consent upload-consent-preferences (--base64EncryptionKey value) (--base64SigningKey value) (--partition value) [--file value] [--consentUrl value] [--concurrency value]
  transcend consent upload-consent-preferences --help

This command allows for updating of consent preferences to the Managed Consent Database.

FLAGS
      --base64EncryptionKey  The encryption key used to encrypt the userId
      --base64SigningKey     The signing key used to prove authentication of consent request
      --partition            The partition key to download consent preferences to
     [--file]                The file to pull consent preferences from                                                                                                                                                                            [default = ./preferences.csv]
     [--consentUrl]          URL of the Transcend consent backend. Use https://consent.us.transcend.io for US hosting. Defaults to the TRANSCEND_CONSENT_API_URL environment variable when set, so --consentUrl may be omitted if it is exported. [default = https://consent.transcend.io]
     [--concurrency]         The concurrency to use when uploading requests in parallel                                                                                                                                                           [default = 100]
  -h  --help                 Print help information and exit
```

#### Examples

**Upload consent preferences to partition key**

```sh
transcend consent upload-consent-preferences \
  --base64EncryptionKey="$TRANSCEND_CONSENT_ENCRYPTION_KEY" \
  --base64SigningKey="$TRANSCEND_CONSENT_SIGNING_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726
```

**Upload consent preferences to partition key from file**

```sh
transcend consent upload-consent-preferences \
  --base64EncryptionKey="$TRANSCEND_CONSENT_ENCRYPTION_KEY" \
  --base64SigningKey="$TRANSCEND_CONSENT_SIGNING_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./consent.csv
```

**Upload consent preferences to partition key and set concurrency**

```sh
transcend consent upload-consent-preferences \
  --base64EncryptionKey="$TRANSCEND_CONSENT_ENCRYPTION_KEY" \
  --base64SigningKey="$TRANSCEND_CONSENT_SIGNING_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --concurrency=200
```

### `transcend consent upload-cookies-from-csv`

```txt
USAGE
  transcend consent upload-cookies-from-csv (--auth value) (--trackerStatus LIVE|NEEDS_REVIEW) [--file value] [--transcendUrl value]
  transcend consent upload-cookies-from-csv --help

Upload cookies from CSV. This command allows for uploading of cookies from CSV.

Step 1) Download the CSV of cookies that you want to edit from the Admin Dashboard under [Consent Management -> Cookies](https://app.transcend.io/consent-manager/cookies). You can download cookies from both the "Triage" and "Approved" tabs.

Step 2) You can edit the contents of the CSV file as needed. You may adjust the "Purpose" column, adjust the "Notes" column, add "Owners" and "Teams" or even add custom columns with additional metadata.

Step 3) Upload the modified CSV file back into the dashboard with this command.

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Data Flows"
      --trackerStatus  The status of the cookies you will upload.                                                                                                                                                         [LIVE|NEEDS_REVIEW]
     [--file]          Path to the CSV file to upload                                                                                                                                                                     [default = ./cookies.csv]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help           Print help information and exit
```

#### Examples

**Upload the file of cookies in ./cookies.csv into the "Approved" tab**

```sh
transcend consent upload-cookies-from-csv --auth="$TRANSCEND_API_KEY" --trackerStatus=LIVE
```

**Upload the file of cookies in ./cookies.csv into the "Triage" tab**

```sh
transcend consent upload-cookies-from-csv --auth="$TRANSCEND_API_KEY" --trackerStatus=NEEDS_REVIEW
```

**Specifying the CSV file to read from**

```sh
transcend consent upload-cookies-from-csv \
  --auth="$TRANSCEND_API_KEY" \
  --trackerStatus=LIVE \
  --file=./custom/my-cookies.csv
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent upload-cookies-from-csv \
  --auth="$TRANSCEND_API_KEY" \
  --trackerStatus=LIVE \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend consent upload-data-flows-from-csv`

```txt
USAGE
  transcend consent upload-data-flows-from-csv (--auth value) (--trackerStatus LIVE|NEEDS_REVIEW) [--file value] [--classifyService] [--transcendUrl value]
  transcend consent upload-data-flows-from-csv --help

Upload data flows from CSV. This command allows for uploading of data flows from CSV.

Step 1) Download the CSV of data flows that you want to edit from the Admin Dashboard under [Consent Management -> Data Flows](https://app.transcend.io/consent-manager/data-flows). You can download data flows from both the "Triage" and "Approved" tabs.

Step 2) You can edit the contents of the CSV file as needed. You may adjust the "Purpose" column, adjust the "Notes" column, add "Owners" and "Teams" or even add custom columns with additional metadata.

Step 3) Upload the modified CSV file back into the dashboard with this command.

FLAGS
      --auth              The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Data Flows"
      --trackerStatus     The status of the data flows you will upload.                                                                                                                                                      [LIVE|NEEDS_REVIEW]
     [--file]             Path to the CSV file to upload                                                                                                                                                                     [default = ./data-flows.csv]
     [--classifyService]  When true, automatically assign the service for a data flow based on the domain that is specified                                                                                                  [default = false]
     [--transcendUrl]     URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help              Print help information and exit
```

To get a CSV of data flows, you can download the data flows from the Admin Dashboard under [Consent Management -> Data Flows](https://app.transcend.io/consent-manager/data-flows). You can download data flows from both the "Triage" and "Approved" tabs.

<img width="4320" height="3071" alt="export-data-flows" src="https://github.com/user-attachments/assets/cfd9ea75-dd4a-42a6-98b7-2a54f565d783" />

#### Examples

**Upload the file of data flows in ./data-flows.csv into the "Approved" tab**

```sh
transcend consent upload-data-flows-from-csv --auth="$TRANSCEND_API_KEY" --trackerStatus=LIVE
```

**Upload the file of data flows in ./data-flows.csv into the "Triage" tab**

```sh
transcend consent upload-data-flows-from-csv --auth="$TRANSCEND_API_KEY" --trackerStatus=NEEDS_REVIEW
```

**Specifying the CSV file to read from**

```sh
transcend consent upload-data-flows-from-csv \
  --auth="$TRANSCEND_API_KEY" \
  --trackerStatus=LIVE \
  --file=./custom/my-data-flows.csv
```

**Have Transcend automatically fill in the service names by looking up the data flow host in Transcend's database**

```sh
transcend consent upload-data-flows-from-csv --auth="$TRANSCEND_API_KEY" --trackerStatus=LIVE --classifyService
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent upload-data-flows-from-csv \
  --auth="$TRANSCEND_API_KEY" \
  --trackerStatus=LIVE \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend consent upload-preferences`

```txt
USAGE
  transcend consent upload-preferences (--auth value) (--partition value) [--sombraAuth value] [--transcendUrl value] [--file value] [--directory value] [--receiptFilepath value] [--dryRun] [--skipExistingRecordCheck] [--receiptFileDir value] [--schemaFilePath value] [--skipWorkflowTriggers] [--forceTriggerWorkflows] [--skipConflictUpdates] [--sourceSystem value] [--mergeRecordsOnConflict] [--isSilent] [--attributes value] [--concurrency value] [--uploadConcurrency value] [--maxChunkSize value] [--rateLimitRetryDelay value] [--uploadLogInterval value] [--downloadIdentifierConcurrency value] [--maxRecordsToReceipt value] [--regenerate] [--chunkSizeMB value] [--viewerMode]
  transcend consent upload-preferences --help

Upload preference management data to your Preference Store.

Requires a config file (generated by 'configure-preference-upload') that maps
CSV columns to identifiers, purposes, and preferences. If no config exists,
pass --regenerate to run the interactive configure flow first.

Large files are automatically chunked into smaller pieces (controlled by
--chunkSizeMB) before uploading.

Parallel preference uploader (Node 22+ ESM/TS)
-----------------------------------------------------------------------------
- Spawns a pool of child *processes* (not threads) to run uploads in parallel.
- Shows a live dashboard in the parent terminal with progress per worker.
- Creates per-worker log files and (optionally) opens OS terminals to tail them.
- Uses the same module as both parent and child; the child mode is toggled
  by the presence of a CLI flag ('--as-child').

FLAGS
      --auth                                                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Modify User Stored Preferences", "View Managed Consent Database Admin API", "View Preference Store Settings", "View Identity Verification Settings"
      --partition                                           The partition key to download consent preferences to
     [--sombraAuth]                                         The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--transcendUrl]                                       URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                                                                                                                                                                                             [default = https://api.transcend.io]
     [--file]                                               Path to a single CSV file (legacy interactive mapping). Prefer --directory with a configure-preference-upload config.
     [--directory]                                          Path to the directory of CSV files to load preferences from
     [--receiptFilepath]                                    Receipt file path when using --file (legacy single-file upload)
     [--dryRun]                                             Whether to do a dry run only - will write results to receiptFileDir (or to receiptFilepath when using --file) without updating Transcend                                                                                                                                                                                                                                                                                       [default = false]
     [--skipExistingRecordCheck]                            Whether to skip the check for existing records. SHOULD ONLY BE USED FOR INITIAL UPLOAD                                                                                                                                                                                                                                                                                                                                         [default = false]
     [--receiptFileDir]                                     Directory path where the response receipts should be saved. Defaults to ./receipts
     [--schemaFilePath]                                     The path to the column-mapping config created by 'configure-preference-upload'. Defaults to <directory>/../preference-upload-schema.json
     [--skipWorkflowTriggers]                               Whether to skip workflow triggers when uploading to preference store                                                                                                                                                                                                                                                                                                                                                           [default = false]
     [--forceTriggerWorkflows]                              Whether to force trigger workflows for existing consent records                                                                                                                                                                                                                                                                                                                                                                [default = false]
     [--skipConflictUpdates]                                Whether to skip uploading of any records where the preference store and file have a hard conflict                                                                                                                                                                                                                                                                                                                              [default = false]
     [--sourceSystem]                                       Label stamped as sourceSystem on every purpose entry (max 128 chars). When not set, the server stamps its default UNKNOWN label.
     [--mergeRecordsOnConflict/--noMergeRecordsOnConflict]  Whether to merge records when an identifier already belongs to an existing record. When not set, the server default (true) applies.
     [--isSilent/--noIsSilent]                              Whether to skip sending emails in workflows                                                                                                                                                                                                                                                                                                                                                                                    [default = true]
     [--attributes]                                         Attributes to add to any DSR request if created. Comma-separated list of key:value pairs.                                                                                                                                                                                                                                                                                                                                      [default = Tags:transcend-cli,Source:transcend-cli]
     [--concurrency]                                        The number of concurrent processes to use to upload the files. When this is not set, it defaults to the number of CPU cores available on the machine. e.g. if there are 5 concurrent processes for 15 files, each parallel job would get 3 files to process. Changed in 13.x: this previously set the number of in-process uploads (default 10); total concurrent requests are now bounded by concurrency * uploadConcurrency.
     [--uploadConcurrency]                                  When uploading preferences to v1/preferences - this is the number of concurrent requests made at any given time by a single process.This is NOT the batch size—it's how many batch *tasks* run in parallel. The number of total concurrent requests is maxed out at concurrency * uploadConcurrency.                                                                                                                           [default = 25]
     [--maxChunkSize]                                       When uploading preferences to v1/preferences - this is the maximum number of records to put in a single request.The number of total concurrent records being put in at any one time is is maxed out at maxChunkSize * concurrency * uploadConcurrency.                                                                                                                                                                         [default = 25]
     [--rateLimitRetryDelay]                                When uploading preferences to v1/preferences - this is the number of milliseconds to wait before retrying a request that was rate limited. This is only used if the request is rate limited by the Transcend API. If the request fails for any other reason, it will not be retried.                                                                                                                                           [default = 3000]
     [--uploadLogInterval]                                  When uploading preferences to v1/preferences - this is the number of records after which to log progress. Output will be logged to console and also to the receipt file. Setting this value lower will allow for you to more easily pick up where you left off. Setting this value higher can avoid excessive i/o operations slowing down the upload. Default is a good optimization for most cases.                           [default = 1000]
     [--downloadIdentifierConcurrency]                      When downloading identifiers for the upload - this is the number of concurrent requests to make. This is only used if the records are not already cached in the preference store.                                                                                                                                                                                                                                              [default = 30]
     [--maxRecordsToReceipt]                                When writing out successful and pending records to the receipt file - this is the maximum number of records to write out. This is to avoid the receipt file getting too large for JSON.parse/stringify.                                                                                                                                                                                                                        [default = 10]
     [--regenerate]                                         Force re-generation of the schema config file before uploading. Runs the interactive configure flow even if a config already exists.                                                                                                                                                                                                                                                                                           [default = false]
     [--chunkSizeMB]                                        Auto-chunk threshold in MB. Any CSV file larger than this will be split into smaller files before uploading. Set to 0 to disable.                                                                                                                                                                                                                                                                                              [default = 11]
     [--viewerMode]                                         Run in non-interactive viewer mode (no attach UI, auto-artifacts)                                                                                                                                                                                                                                                                                                                                                              [default = false]
  -h  --help                                                Print help information and exit
```

A sample CSV can be found [here](./examples/cli-upload-preferences-example.csv). In this example, `Sales` and `Marketing` are two custom Purposes, and `SalesCommunications` and `MarketingCommunications` are Preference Topics. During the interactive CLI prompt, you can map these columns to the slugs stored in Transcend!

#### Examples

**Upload consent preferences to partition key `4d1c5daa-90b7-4d18-aa40-f86a43d2c726`**

```sh
transcend consent upload-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --file=./preferences.csv \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726
```

**Upload consent preferences with additional options**

```sh
transcend consent upload-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./preferences.csv \
  --dryRun \
  --skipWorkflowTriggers \
  --skipConflictUpdates \
  --isSilent=false \
  --attributes=Tags:transcend-cli,Source:transcend-cli \
  --receiptFilepath=./preference-management-upload-receipts.json
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend consent upload-preferences \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./preferences.csv \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend consent delete-preference-records`

```txt
USAGE
  transcend consent delete-preference-records (--auth value) [--sombraAuth value] (--partition value) (--timestamp value) [--file value] [--directory value] [--transcendUrl value] [--maxItemsInChunk value] [--maxConcurrency value] [--fileConcurrency value] [--receiptDirectory value]
  transcend consent delete-preference-records --help

Uses POST /v1/preferences/{partition}/delete route on sombra to delete consent preference records in bulk from Preference Store based on a CSV file input. Refer to examples/cli-upload-preferences-example.csv for the expected format of the CSV file. The CSV expects the following headers: "name" and "value". The "name" field corresponds to the identifier name as defined on https://app.transcend.io/privacy-requests/identifiers The "value" refers to the actual identifier value for the user whose preference record is being deleted. For Large scale deletions, consider chunking the input CSV into smaller files and using the --directory option to process them concurrently.

FLAGS
      --auth               The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Modify User Stored Preferences"
     [--sombraAuth]        The Sombra internal key, use for additional authentication when self-hosting Sombra
      --partition          Partition ID to used to delete preference records from
      --timestamp          The timestamp when the deletion operation is made. Used for logging purposes.
     [--file]              Path to the CSV file used to identify preference records to delete
     [--directory]         Path to the directory of CSV files to load preferences from
     [--transcendUrl]      URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
     [--maxItemsInChunk]   When chunking, how many items to delete in a single chunk (higher = faster, but more load).                                                                                                        [default = 10]
     [--maxConcurrency]    Number of concurrent requests to make when deleting preference records. (Higher = faster, but more load and rate limiting errors).                                                                 [default = 10]
     [--fileConcurrency]   Number of files to process concurrently when deleting preference records from multiple files.                                                                                                      [default = 5]
     [--receiptDirectory]  Directory to write receipts of failed deletions to.                                                                                                                                                [default = ./receipts]
  -h  --help               Print help information and exit
```

A sample CSV can be found [here](./examples/cli-delete-preference-records-example.csv).

#### Examples

**Delete preference records from preference store using a CSV file**

```sh
transcend consent delete-preference-records \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./preferences-to-delete.csv \
  --receiptDirectory=./receipts \
  --timestamp=2025-08-26T00:00:00.000Z
```

**Delete preference records from preference store using multiple CSV files in a directory**

```sh
transcend consent delete-preference-records \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --directory=./preferences-to-delete \
  --receiptDirectory=./receipts \
  --timestamp=2025-08-26T00:00:00.000Z
```

**Self-hosted Sombra: include Sombra internal key header**

```sh
transcend consent delete-preference-records \
  --auth="$TRANSCEND_API_KEY" \
  --sombraAuth="$SOMBRA_INTERNAL_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./preferences-to-delete.csv \
  --receiptDirectory=./receipts \
  --timestamp=2025-08-26T00:00:00.000Z
```

**Use a specific backend base URL (e.g., US-hosted)**

```sh
transcend consent delete-preference-records \
  --auth="$TRANSCEND_API_KEY" \
  --sombraAuth="$SOMBRA_INTERNAL_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./preferences-to-delete.csv \
  --receiptDirectory=./receipts \
  --transcendUrl=https://api.us.transcend.io \
  --timestamp=2025-08-26T00:00:00.000Z
```

**Configure maximum number of concurrent API calls for a deletion file**

```sh
transcend consent delete-preference-records \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./preferences-to-delete.csv \
  --maxConcurrency=100 \
  --fileConcurrency=10 \
  --maxItemsInChunk=5 \
  --receiptDirectory=./receipts \
  --timestamp=2025-08-26T00:00:00.000Z
```

**Configure maximum number of files to process concurrently**

```sh
transcend consent delete-preference-records \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./preferences-to-delete.csv \
  --fileConcurrency=10 \
  --receiptDirectory=./receipts \
  --timestamp=2025-08-26T00:00:00.000Z
```

**Configure maximum items in chunk**

```sh
transcend consent delete-preference-records \
  --auth="$TRANSCEND_API_KEY" \
  --partition=4d1c5daa-90b7-4d18-aa40-f86a43d2c726 \
  --file=./preferences-to-delete.csv \
  --maxItemsInChunk=5 \
  --receiptDirectory=./receipts \
  --timestamp=2025-08-26T00:00:00.000Z
```

### `transcend custom-functions init`

```txt
USAGE
  transcend custom-functions init [--manifest value] [--deno] [--editor] [--skill] [--ci] [--noInteractive] [--dryRun] [--yes] [--json] [<directory>]
  transcend custom-functions init --help

Discovers the surrounding repository, previews one safe transactional plan, and creates only the selected local authoring setup. No Transcend credentials are needed.

FLAGS
     [--manifest]           Path to transcend-functions.yml; defaults inside the target directory
     [--deno/--noDeno]      Create or merge target-scoped Deno configuration and check task
     [--editor/--noEditor]  Merge target-scoped Deno editor settings and recommendations
     [--skill/--noSkill]    Install the canonical Custom Function coding-agent skill
     [--ci/--noCi]          Generate credential-free GitHub Actions checks
     [--noInteractive]      Disable prompts                                                       [default = false]
     [--dryRun]             Preview changes without applying them                                 [default = false]
     [--yes]                Skip only the final plan confirmation                                 [default = false]
     [--json]               Emit stable JSON output and disable prompts                           [default = false]
  -h  --help                Print help information and exit

ARGUMENTS
  [directory]  Custom Function project directory [default = transcend/custom-functions]
```

#### Start with the isolated default layout

```sh
transcend custom-functions init
```

This creates the manifest under `transcend/custom-functions`, leaving room for files such as `transcend/transcend.yml`. Selected setup options can add Deno configuration and repository integrations; use `transcend custom-functions new` to create functions and fixtures. Pass a directory explicitly to use another layout.

To give an agent the same Custom Function guidance before initialization, install the standalone skill directly from this repository:

```sh
npx skills add transcend-io/tools --skill transcend-custom-functions
```

The interactive checklist selects Deno configuration, VS Code settings, the Agent Skill, and GitHub Actions by default, followed by one complete filesystem preview. When Deno setup is selected, `init` warns if local Deno is missing or is not 2.x; it never installs runtimes automatically. One existing skill directory receives a managed file directly. With multiple existing directories, `.agents/skills` holds the canonical copy and only directories whose agents cannot read that portable location receive links. Home-directory agent configuration is ignored.

#### Add support to an existing repository

```sh
transcend custom-functions init ./packages/transcend-functions \
  --deno \
  --editor \
  --skill \
  --ci \
  --noInteractive \
  --yes
```

Non-interactive setup enables only the individual flags passed; use the example above for the full setup selected by default in the interactive checklist. Existing JSONC and YAML comments are retained. A collision or unsafe merge stops before any file is written. Existing generated GitHub Actions workflows with repository-specific edits are left unchanged. Use `--dryRun` to review the same transactional plan without applying it. After a successful setup, the CLI prints a compact AI handoff for reviewing the generated files and adapting validation to the repository's CI.

### `transcend custom-functions new`

```txt
USAGE
  transcend custom-functions new [--manifest value] [--name value] [--template general|dsr-datapoint|dsr-enricher|dsr-both] [--noInteractive] [--dryRun] [--yes] [--json] [<directory>]
  transcend custom-functions new --help

Adds a deterministic starter for one of two Custom Function types: General functions triggered by Rules Automation, or DSR functions triggered by a Workflow step and supporting data point resolvers, preflight checks, or both.

FLAGS
     [--manifest]       Path to transcend-functions.yml; defaults inside the target directory
     [--name]           Customer-visible Custom Function display name
     [--template]       Function type and generated handler shape                             [general|dsr-datapoint|dsr-enricher|dsr-both]
     [--noInteractive]  Disable prompts                                                       [default = false]
     [--dryRun]         Preview changes without applying them                                 [default = false]
     [--yes]            Skip only the final plan confirmation                                 [default = false]
     [--json]           Emit stable JSON output and disable prompts                           [default = false]
  -h  --help            Print help information and exit

ARGUMENTS
  [directory]  Custom Function project directory [default = transcend/custom-functions]
```

#### Scaffold without prompts

```sh
transcend custom-functions new ./transcend/custom-functions \
  --name="Customer CRM access" \
  --template=dsr-both \
  --noInteractive \
  --yes
```

Run `transcend custom-functions init` once before adding functions. The interactive flow first asks for the Custom Function type: General functions are triggered by Rules Automation, while DSR functions are triggered by a step in a Workflow. General currently has one template, so selecting it continues immediately. Selecting DSR opens a second prompt: choose `dsr-datapoint` for a data point resolver, `dsr-enricher` for a preflight check, or `dsr-both` to support both. The `dsr-enricher` flag retains the API's technical export name, but the user-facing workflow is called preflight. Without a directory argument, `new` uses the initialized project at `transcend/custom-functions`. If that manifest is missing, it reports any other project manifest it discovers as an explicit suggestion.

Generated code contains only the selected handler exports and focused TODOs. Customer-specific API and mapping choices remain for the developer or the installed `transcend-custom-functions` skill. The final output includes a short, copyable AI handoff naming the generated source and validation command.

### `transcend custom-functions check`

```txt
USAGE
  transcend custom-functions check [--manifest value] [--variables value] [--fix] [--noInteractive] [--json] [<directory>]
  transcend custom-functions check --help

Checks manifest semantics and published payload schemas, then uses Deno 2 without executing user modules to inspect exports, type-check, lint, and verify formatting.

FLAGS
     [--manifest]       Path to transcend-functions.yml; defaults inside the target directory
     [--variables]      Comma-separated variables to template into the manifest, such as API_KEY:value [default = ""]
     [--fix]            Apply Deno formatting to manifest-referenced files                             [default = false]
     [--noInteractive]  Disable prompts                                                                [default = false]
     [--json]           Emit stable JSON output and disable prompts                                    [default = false]
  -h  --help            Print help information and exit

ARGUMENTS
  [directory]  Custom Function project directory [default = transcend/custom-functions]
```

#### Validate before pushing

```sh
transcend custom-functions check \
  --variables=TRANSCEND_API_KEY:placeholder
```

`check` defaults to `transcend/custom-functions` and needs no API key. If that manifest is missing, it reports any project manifest it discovers as an explicit suggestion. Every `<<parameters.name>>` placeholder must be provided through `--variables=name:value`; non-secret placeholder values are sufficient for validation. It validates every test fixture against the published authoring schemas, rejects local runtime imports that cannot be deployed, then asks Deno 2 to inspect exports, type-check, lint, and check formatting without executing the modules. A different Deno 2 version produces a non-blocking production-parity warning; other major versions fail with installation or version-switch guidance.

In CI, use `--noInteractive --json`. JSON diagnostics stay concise instead of embedding full format patches. Formatting differences fail unless `--fix` is explicitly passed; an interactive terminal may preview and confirm the same repair.

### `transcend custom-functions run`

```txt
USAGE
  transcend custom-functions run [--manifest value] [--function value] [--variables value] [--noInteractive] [--allowNetwork] [<directory>]
  transcend custom-functions run --help

Executes one self-contained manifest function against its configured test payloads with production-like payload preparation, restricted Deno permissions, an in-memory KV store, and a simulated sdk.fetch implementation. No credentials are required. Native fetch is disabled unless --allowNetwork is passed; module imports follow allow-third-party-imports.

FLAGS
     [--manifest]       Path to transcend-functions.yml; defaults inside the target directory
     [--function]       Exact Custom Function name or ID; prompts when omitted
     [--variables]      Comma-separated variables to template into the manifest, such as API_KEY:value [default = ""]
     [--noInteractive]  Disable prompts                                                                [default = false]
     [--allowNetwork]   Permit real native fetch calls to manifest allowed-hosts                       [default = false]
  -h  --help            Print help information and exit

ARGUMENTS
  [directory]  Custom Function project directory [default = transcend/custom-functions]
```

#### Run locally

```sh
transcend custom-functions run ./transcend/custom-functions \
  --function="Customer CRM access" \
  --variables=TRANSCEND_API_KEY:placeholder
```

The command runs every test payload configured for the selected function and prints its stdout and stderr, including `console.log` output. When `--function` is omitted, a single manifest entry is selected automatically; an interactive terminal prompts when the manifest contains several functions.

This is a credential-free development simulator, not an exact Sombra runtime. Custom Functions must be self-contained because only the entry source file is deployed; local runtime imports are rejected. The simulator mirrors production export selection, payload defaults, environment isolation, network permissions, timeout behavior, and KV limits. Each payload receives a fresh in-memory KV store. Calls to `sdk.fetch` are logged and return a simulated HTTP 200 without sending a request.

Native `fetch` is denied by default. Pass `--allowNetwork` to permit real requests only to the manifest's `allowed-hosts`; like Sombra, an empty list then permits localhost. Real requests can have side effects.

Every `<<parameters.name>>` placeholder used by the selected function must be provided through `--variables=name:value`. Colons are preserved in values; escape a literal comma as `\,` inside a quoted flag value. Configured environment values are redacted from captured output. Before deployment, run `transcend custom-functions check` and use the authenticated `push` test run for production-runtime validation.

### `transcend custom-functions push`

```txt
USAGE
  transcend custom-functions push (--auth value) [--sombraAuth value] [--transcendUrl value] [--manifest value] [--variables value] [--dryRun] [--json] [--promote] [--force] [--skipTests] [--updateManifest] [--sombraId value] [<directory>]
  transcend custom-functions push --help

Sync custom function source code from your repository to Transcend.

Given a manifest file mapping custom function names to TypeScript source files (plus execution context like allowed hosts, timeout, and environment variables), this command:

1. Signs each function's code and context against your Sombra gateway's customer ingress (pass --sombraAuth when self-hosting Sombra)
2. Creates the DSR integration (data silo) for any new DSR function that does not specify a data-silo-id
3. Test-runs the freshly signed code with each of the entry's test payloads, when defined (unless --skipTests) — DSR functions can cover both their default (DATA_POINT) and enricher (REQUEST_ENRICHER) exports. Any failing payload rolls back any integration created in step 2
4. Creates any custom functions that do not exist yet (linking new DSR functions to their integration)
5. Pushes a new code revision for any function whose code or context changed
6. Promotes new revisions to active (unless --promote=false)

Metadata-only changes (description, or name for entries pinned by id) are updated in place without signing, testing, or pushing a new code revision. Environment variable values are encrypted at sign time and cannot be diffed — pass --force to re-push when only env values changed.

Functions with any failing test run are rejected — every failing payload's reason and execution logs are printed, nothing is pushed for that function, and the command exits 1. Functions without test payloads push as before, with a warning. Test runs require backend support for pre-signed code JWTs on the runCustomFunction mutation.

Functions whose code and context are unchanged are skipped, so this command is safe to run on every CI push.

Function code is invoked with a single argument of shape { payload, environment } — payload is the invocation JSON (free-form for GENERAL functions, the webhook notification shape for DSR functions) and environment is the manifest entry's env block. DSR functions may also export an enricher entry point.

FLAGS
      --auth                  The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Data Map"
     [--sombraAuth]           The Sombra internal key, use for additional authentication when self-hosting Sombra
     [--transcendUrl]         URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                [default = https://api.transcend.io]
     [--manifest]             Path to transcend-functions.yml; defaults inside the target directory
     [--variables]            Comma-separated variables to template into the manifest, such as API_KEY:value                                                                                                                                    [default = ""]
     [--dryRun]               Preview changes without applying them                                                                                                                                                                             [default = false]
     [--json]                 Emit stable JSON output and disable prompts                                                                                                                                                                       [default = false]
     [--promote/--noPromote]  When true, promote new revisions to active. Set to false to leave new revisions as drafts for review in the dashboard.                                                                                            [default = true]
     [--force]                Push a new revision even when no changes are detected. Useful when only environment variable values changed, which cannot be diffed.                                                                              [default = false]
     [--skipTests]            Skip test runs entirely, pushing functions without executing their test-payload files. Tests also do not run on --dryRun (nothing is signed on dry runs).                                                         [default = false]
     [--updateManifest]       After pushing, write the assigned custom function IDs back into the manifest file so future pushes match by ID instead of by name. Comments and <<parameters.x>> placeholders are preserved.                      [default = false]
     [--sombraId]             Default Sombra gateway for functions whose manifest entry (or existing function) does not pin one. Each function is signed against the gateway it belongs to. Defaults to the primary Sombra of the organization.
  -h  --help                  Print help information and exit

ARGUMENTS
  [directory]  Custom Function project directory [default = transcend/custom-functions]
```

#### Manifest file

By default, `push` reads `transcend-functions.yml` from the `transcend/custom-functions` project directory. Pass another project directory positionally, or use `--manifest` to select a specific manifest file. Use `--json` in automation to emit one structured result containing the manifest path, per-function outcomes, and aggregate counts.

The manifest maps custom function names to source files in your repository:

```yaml
# transcend-functions.yml
functions:
  - name: Score Lead
    code: ./functions/score-lead.ts
    description: Scores an inbound lead against the CRM
    test-payload: ./test-payloads/score-lead.json
    allowed-hosts:
      - api.example.com
    timeout-ms: 30000
    env:
      CRM_API_KEY: <<parameters.CRM_API_KEY>>
  - name: DSR Lookup
    code: ./functions/dsr-lookup.ts
    type: DSR
    data-silo-id: 5a4b0f9c-xxxx-xxxx-xxxx-xxxxxxxxxxxx
    # DSR functions have two entry points — test both on every push
    test-payloads:
      - payload: ./test-payloads/dsr-lookup-access.json
        payload-type: DATA_POINT
      - payload: ./test-payloads/dsr-lookup-enricher.json
        payload-type: REQUEST_ENRICHER
```

| Field                       | Required | Description                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`                      | Yes      | Display name of the function. Used as the sync key when no `id` is set — renaming an id-less entry creates a new function.                                                                                                                                                                                                                                                                                                                 |
| `code`                      | Yes      | Path to the TypeScript source file. The path is resolved relative to the manifest and must remain within its directory.                                                                                                                                                                                                                                                                                                                    |
| `id`                        | No       | Custom function ID. When set, it becomes the sync key (allowing renames and disambiguating non-unique names). Find IDs via `transcend custom-functions list`, or let `--updateManifest` fill them in after a push.                                                                                                                                                                                                                         |
| `description`               | No       | Description shown in the Transcend dashboard.                                                                                                                                                                                                                                                                                                                                                                                              |
| `type`                      | No       | `GENERAL` (default) or `DSR`.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `data-silo-id`              | DSR only | The data silo (DSR integration) the DSR function is attached to. When omitted for a **new** DSR function, the integration is created automatically (see below) and `--updateManifest` writes the assigned ID back.                                                                                                                                                                                                                         |
| `sombra-id`                 | No       | The Sombra gateway the function belongs to. Each function's code is signed against its own gateway; when omitted, the existing function's gateway (or `--sombraId`, or the primary Sombra) is used. An entry cannot move an existing function to a different gateway.                                                                                                                                                                      |
| `sombra-auth-env`           | No       | Name of the environment variable holding the internal key of the function's Sombra gateway (e.g. `SOMBRA_EU_INTERNAL_KEY`). The key itself never lives in the manifest — it is read from the environment at push time. Overrides `--sombraAuth` for this entry.                                                                                                                                                                            |
| `test-payloads`             | No       | List of test payloads to run the function with before pushing. Each item has a `payload` path, resolved relative to the manifest and contained within its directory, plus an optional `payload-type`. Every payload runs and all must pass, or the push is rejected. DSR functions should list one payload per export they implement: `DATA_POINT` (default) invokes the default export, `REQUEST_ENRICHER` invokes the `enricher` export. |
| `test-payload`              | No       | Shorthand for a single-item `test-payloads` list. The JSON path is resolved relative to the manifest and must remain within its directory. Pair with `test-payload-type` for DSR functions. Mutually exclusive with `test-payloads`.                                                                                                                                                                                                       |
| `allowed-hosts`             | No       | Hosts the function may make network requests to.                                                                                                                                                                                                                                                                                                                                                                                           |
| `timeout-ms`                | No       | Execution timeout in milliseconds.                                                                                                                                                                                                                                                                                                                                                                                                         |
| `allow-third-party-imports` | No       | Whether the function may import third party modules.                                                                                                                                                                                                                                                                                                                                                                                       |
| `env`                       | No       | Environment variables exposed to the function. Use manifest variables to avoid committing secrets.                                                                                                                                                                                                                                                                                                                                         |

#### Manifest variables

Use `<<parameters.ENV_NAME>>` placeholders and supply their values with `--variables=ENV_NAME:value`. Match each placeholder name to its environment key to keep the mapping clear. Values may contain colons. Escape a literal comma as `\,` inside a quoted `--variables` value.

Note: environment variable values are encrypted by Sombra and cannot be diffed. When only an env value changes, use `--force` to push a new revision.

Functions may belong to different Sombra gateways within one manifest; the command connects to each distinct gateway as needed. `--sombraAuth` provides the default internal key; when self-hosted gateways use _different_ internal keys, set `sombra-auth-env` per entry to the name of the environment variable holding that gateway's key:

```yaml
functions:
  - name: US Function
    code: ./functions/us.ts
    # primary gateway, authenticated by --sombraAuth (if self-hosted)
  - name: EU Function
    code: ./functions/eu.ts
    sombra-id: 8c0b1f2a-xxxx-xxxx-xxxx-xxxxxxxxxxxx
    sombra-auth-env: SOMBRA_EU_INTERNAL_KEY
```

#### How manifest entries are matched to existing functions

Each entry is resolved against the custom functions in your organization in this order:

1. **By `id`, when set.** The ID is the sync key: the matched function is updated, and `name` may be changed freely (it just renames the function). If no function with that ID exists, the push **fails** for that entry — a stale or mistyped ID never silently creates a duplicate. Remove the `id` to create a new function instead.
2. **By exact `name`, when no `id` is set.**
   - Exactly one function with that name → it is updated.
   - No function with that name → a new one is created.
   - **More than one** function with that name → the push fails with an error listing the candidate IDs. Add the right `id` to the entry to disambiguate, or grab IDs from `transcend custom-functions list`.

Within the manifest itself, duplicate `id`s are always rejected, and duplicate `name`s are only allowed when every entry sharing the name has an `id`.

Because ID matching is strictly safer, prefer pinning IDs once functions exist: run `transcend custom-functions push --updateManifest` after the first push and the assigned IDs are written back into the manifest automatically (comments and `<<parameters.x>>` placeholders are preserved). For DSR functions, the assigned `data-silo-id` is written back the same way.

#### New DSR functions: the integration is created automatically

A **new** DSR entry (no `id`, no matching function by name) that omits `data-silo-id` gets its DSR integration created as part of the push:

1. A `customFunction`-catalog data silo is created, titled after the function, on the entry's Sombra gateway (`sombra-id`, else `--sombraId`, else the organization's primary Sombra). It starts `NOT_CONFIGURED` with nothing attached.
2. The signed code is test-run against that silo (when test payloads are set) — DSR test payloads always get `extras.dataSilo` injected from the resolved silo, so payload files never need to hardcode silo IDs.
3. On a passing test the custom function is created and linked to the silo (which becomes `Connected`). On a failing test the silo is **rolled back** (deleted) and the function is rejected.
4. With `--updateManifest`, both the custom function `id` and the `data-silo-id` are written back into the manifest.

DSR entries that already pin a `data-silo-id` behave as before — the integration must exist and the function is attached to it.

#### Test-before-promote

Entries with test payloads (`test-payloads`, or the single-payload `test-payload` shorthand) are tested before anything is pushed:

1. The code and context are signed against the function's Sombra gateway.
2. The signed code is executed as a test run with each payload JSON (via the `runCustomFunction` mutation — nothing is persisted). GENERAL functions run on the function's gateway; DSR functions run on the gateway of the function's data silo — `extras.dataSilo` is injected into every payload automatically from the entry's resolved silo, so payload files never need to hardcode silo IDs.
3. **All payloads pass** (no error, exit code ≤ 0): the revision is pushed and promoted as usual.
4. **Any payload fails**: the function is rejected — every failing payload's reason and logs are printed (all payloads run, so one push reports every failing case), nothing is pushed for that function, and the command exits 1.

DSR functions have two entry points — the default export (`DATA_POINT`) and the `enricher` export (`REQUEST_ENRICHER`) — so list one payload per export the function implements; a warning is printed when a DSR entry only covers one. Entries without test payloads push as before, with a warning. `--skipTests` bypasses testing entirely, and `--dryRun` never tests (nothing is signed on dry runs). Test runs require backend support for pre-signed code JWTs on the `runCustomFunction` mutation; on older backends the push fails with an upgrade hint — use `--skipTests` to bypass.

#### Examples

**Push all custom functions defined in transcend/custom-functions/transcend-functions.yml**

```sh
transcend custom-functions push --auth="$TRANSCEND_API_KEY"
```

**Preview changes without pushing anything**

```sh
transcend custom-functions push --auth="$TRANSCEND_API_KEY" --dryRun
```

**Use a manifest at a custom path with templated secrets**

```sh
transcend custom-functions push \
  --auth="$TRANSCEND_API_KEY" \
  --manifest=./transcend/functions.yml \
  --variables=CRM_API_KEY:example-secret-value
```

**Push new revisions as drafts for review instead of promoting them**

```sh
transcend custom-functions push --auth="$TRANSCEND_API_KEY" --promote=false
```

**Record the assigned custom function IDs in the manifest so future pushes match by ID**

```sh
transcend custom-functions push --auth="$TRANSCEND_API_KEY" --updateManifest
```

**Force a new revision even when no code changes are detected (e.g. env value rotation)**

```sh
transcend custom-functions push --auth="$TRANSCEND_API_KEY" --force
```

**Push without running test payloads**

```sh
transcend custom-functions push --auth="$TRANSCEND_API_KEY" --skipTests
```

**With Sombra authentication, needed when self-hosting Sombra**

```sh
transcend custom-functions push --auth="$TRANSCEND_API_KEY" --sombraAuth="$SOMBRA_INTERNAL_KEY"
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend custom-functions push --auth="$TRANSCEND_API_KEY" --transcendUrl=https://api.us.transcend.io
```

### `transcend custom-functions list`

```txt
USAGE
  transcend custom-functions list (--auth value) [--transcendUrl value] [--json]
  transcend custom-functions list --help

List all custom functions in the organization along with their lifecycle state, active version, and any pending draft version.

FLAGS
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Data Map"
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
     [--json]          Emit stable JSON output and disable prompts                                                                                                                                                        [default = false]
  -h  --help           Print help information and exit
```

Use `--json` in automation to emit safe structured metadata for every Custom Function. Signed code and context tokens are never included in the JSON output.

### `transcend auditor test`

```txt
USAGE
  transcend auditor test (--auth value) [--transcendUrl value] [--file value] [--title value]... [--concurrency value] [--timeoutMinutes value] [--reportFile value]
  transcend auditor test --help

Runs each selected `web-auditor-tests` entry through the Web Auditor, waits for the run to finish, and checks its assertions against the failing findings. Prints one summary line per test with a link to the run. Exits non-zero when any test fails or errors, so CI can gate on audit results. Tests with a `schedule` block do not need one to run here: every entry in the file can run on demand.

FLAGS
      --auth             The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Execute Auditor"
     [--transcendUrl]    URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
     [--file]            Path to the YAML file that defines the Web Auditor tests                                                                                                                                           [default = ./transcend.yml]
     [--title]...        Only run the test with this title. Repeat the flag or separate titles with commas to run several tests.                                                                                            [separator = ,]
     [--concurrency]     How many tests may run at the same time                                                                                                                                                            [default = 3]
     [--timeoutMinutes]  How long to wait for one run to finish, in minutes                                                                                                                                                 [default = 10]
     [--reportFile]      Write a JSON report of the results to this path
  -h  --help             Print help information and exit
```

#### Run Web Auditor tests

```sh
transcend auditor test --file ./transcend.yml
```

Define tests under `web-auditor-tests` in transcend.yml. Each entry names a URL to scan and may carry `assertions` that the run must satisfy. This command runs every entry (or only the ones named by `--title`), waits for each run to finish, and checks the assertions against the failing findings. A test with a `schedule` block also syncs to a Web Auditor schedule on `inventory push`; a test without one only runs here.

One summary line prints per test, with a link to the run in the Admin Dashboard and the reasons any assertions failed. The command exits non-zero when any test fails or errors, so CI can gate on audit results. Pass `--reportFile` to write a JSON report with per-test outcomes and failing finding counts by class and severity. Pass `--concurrency` to change how many runs proceed at once (default 3) and `--timeoutMinutes` to change how long to wait for one run (default 10).

### `transcend inventory pull`

```txt
USAGE
  transcend inventory pull (--auth value) [--resources all|apiKeys|customFields|templates|dataSilos|enrichers|dataFlows|businessEntities|processingActivities|actions|dataSubjects|identifiers|cookies|consentSites|consentManager|partitions|vendors|dataCategories|processingPurposes|actionItems|actionItemCollections|teams|privacyCenters|policies|messages|assessments|assessmentTemplates|purposes|preferenceOptions|systemDiscovery|preferenceWorkflowConfigs|workflowConfigs|webAuditorTests] [--file value] [--transcendUrl value] [--dataSiloIds value]... [--integrationNames value]... [--trackerStatuses LIVE|NEEDS_REVIEW] [--pageSize value] [--skipDatapoints] [--skipSubDatapoints] [--includeGuessedCategories] [--debug] [--dryRun] [--merge] [--overlayFile value]
  transcend inventory pull --help

Generates a transcend.yml by pulling the configuration from your Transcend instance.

The API key needs various scopes depending on the resources being pulled (see the CLI's README for more details).

This command can be helpful if you are looking to:

- Copy your data into another instance
- Generate a transcend.yml file as a starting point to maintain parts of your data inventory in code.

With `--merge`, `<<parameters...>>` tokens in the existing file are preserved verbatim and the merged file is schema-checked before writing. When `consentSites` is among the pulled resources, every site host is unioned into `consent-manager.domains` (ports stripped). `--overlayFile` carries `teams`, `owners`, and `attributes` from a second file onto rows with the same identity in any section that has one, for scheduled pulls that rebase an open pull request branch.

FLAGS
      --auth                       The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. The scopes required will vary depending on the operation performed. If in doubt, the Full Admin scope will always work.
     [--resources]                 The different resource types to pull in. Defaults to dataSilos,enrichers,templates,apiKeys.                                                                                                                                                                                                                                                                                                                                                                                                                [all|apiKeys|customFields|templates|dataSilos|enrichers|dataFlows|businessEntities|processingActivities|actions|dataSubjects|identifiers|cookies|consentSites|consentManager|partitions|vendors|dataCategories|processingPurposes|actionItems|actionItemCollections|teams|privacyCenters|policies|messages|assessments|assessmentTemplates|purposes|preferenceOptions|systemDiscovery|preferenceWorkflowConfigs|workflowConfigs|webAuditorTests, separator = ,]
     [--file]                      Path to the YAML file to pull into                                                                                                                                                                                                                                                                                                                                                                                                                                                                         [default = ./transcend.yml]
     [--transcendUrl]              URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                                                                                                                                                                                                                                                                         [default = https://api.transcend.io]
     [--dataSiloIds]...            The UUIDs of the data silos that should be pulled into the YAML file                                                                                                                                                                                                                                                                                                                                                                                                                                       [separator = ,]
     [--integrationNames]...       The types of integrations to pull down                                                                                                                                                                                                                                                                                                                                                                                                                                                                     [separator = ,]
     [--trackerStatuses]           The statuses of consent manager trackers to pull down. Defaults to all statuses.                                                                                                                                                                                                                                                                                                                                                                                                                           [LIVE|NEEDS_REVIEW, separator = ,]
     [--pageSize]                  The page size to use when paginating over the API                                                                                                                                                                                                                                                                                                                                                                                                                                                          [default = 50]
     [--skipDatapoints]            When true, skip pulling in datapoints alongside data silo resource                                                                                                                                                                                                                                                                                                                                                                                                                                         [default = false]
     [--skipSubDatapoints]         When true, skip pulling in subDatapoints alongside data silo resource                                                                                                                                                                                                                                                                                                                                                                                                                                      [default = false]
     [--includeGuessedCategories]  When true, included guessed data categories that came from the content classifier                                                                                                                                                                                                                                                                                                                                                                                                                          [default = false]
     [--debug]                     Set to true to include debug logs while pulling the configuration                                                                                                                                                                                                                                                                                                                                                                                                                                          [default = false]
     [--dryRun]                    Show how the file would change without writing it                                                                                                                                                                                                                                                                                                                                                                                                                                                          [default = false]
     [--merge]                     Merge the pull into the existing file instead of replacing it. Sections that were not pulled keep their values, rows that only exist in the file are kept, and new rows from the pull are added. Combine with --resources to sync only some sections, e.g. --resources dataFlows,cookies. `<<parameters...>>` tokens in the existing file are preserved and the merged result is schema-checked before writing. Pulling consentSites also unions site hosts into consent-manager.domains (ports stripped). [default = false]
     [--overlayFile]               With --merge, carry teams, owners, and attributes from this second transcend.yml onto rows with the same identity, in any section that has one (consent sites by host, data flows by value and type, cookies by name, and so on). Empty label lists in the overlay count as unset and change nothing.
  -h  --help                       Print help information and exit
```

#### Scopes

The API key permissions for this command vary based on the `resources` argument:

| Resource                    | Key in `transcend.yml`        | Description                                                                                                                                                                              | Scopes                                                           | Link                                                                                                                                                                                                                                                   |
| --------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apiKeys`                   | `api-keys`                    | API Key definitions assigned to Data Systems (formerly "Data Silos"). API keys cannot be created through the CLI, but you can map API key usage to Data Systems.                         | View API Keys                                                    | [Developer Tools -> API Keys](https://app.transcend.io/infrastructure/api-keys)                                                                                                                                                                        |
| `customFields`              | `attributes`                  | Custom Field definitions that define extra metadata for each table in the Admin Dashboard.                                                                                               | View Global Attributes                                           | [Custom Fields](https://app.transcend.io/infrastructure/attributes)                                                                                                                                                                                    |
| `templates`                 | `templates`                   | Email templates. Only template titles can be created and mapped to other resources.                                                                                                      | View Email Templates                                             | [DSR Automation -> Email Settings -> Templates](https://app.transcend.io/privacy-requests/email-settings/templates)                                                                                                                                    |
| `dataSilos`                 | `data-silos`                  | The Data System (formerly "Data Silo") definitions.                                                                                                                                      | View Data Map, View Data Subject Request Settings, View API Keys | [Data Inventory -> Data Systems](https://app.transcend.io/data-map/data-inventory/data-silos)<br>[Infrastructure -> Integrations](https://app.transcend.io/infrastructure/integrations)                                                                |
| `enrichers`                 | `preflights`                  | The Privacy Request preflight check configurations (formerly "enrichers").                                                                                                               | View Identity Verification Settings                              | [DSR Automation -> Identifiers](https://app.transcend.io/privacy-requests/identifiers)                                                                                                                                                                 |
| `dataFlows`                 | `data-flows`                  | Consent Manager Data Flow definitions.                                                                                                                                                   | View Data Flows                                                  | [Consent Management -> Data Flows](https://app.transcend.io/consent-manager/data-flows/approved)                                                                                                                                                       |
| `businessEntities`          | `business-entities`           | The business entities in the Data Inventory.                                                                                                                                             | View Data Inventory                                              | [Data Inventory -> Business Entities](https://app.transcend.io/data-map/data-inventory/business-entities)                                                                                                                                              |
| `processingActivities`      | `processing-activities`       | The processing activities in the Data Inventory.                                                                                                                                         | View Data Inventory                                              | [Data Inventory -> Processing Activities](https://app.transcend.io/data-map/data-inventory/processing-activities)                                                                                                                                      |
| `actions`                   | `actions`                     | The privacy request action settings.                                                                                                                                                     | View Data Subject Request Settings                               | [DSR Automation -> Request Settings -> Data Actions](https://app.transcend.io/privacy-requests/settings/data-actions)                                                                                                                                  |
| `dataSubjects`              | `data-subjects`               | The privacy request data subject settings.                                                                                                                                               | View Data Subject Request Settings                               | [DSR Automation -> Request Settings -> Data Subjects](https://app.transcend.io/privacy-requests/settings/data-subjects)                                                                                                                                |
| `identifiers`               | `identifiers`                 | The privacy request identifier configurations.                                                                                                                                           | View Identity Verification Settings                              | [DSR Automation -> Identifiers](https://app.transcend.io/privacy-requests/identifiers)                                                                                                                                                                 |
| `cookies`                   | `cookies`                     | Consent Manager Cookie definitions.                                                                                                                                                      | View Data Flows                                                  | [Consent Management -> Cookies](https://app.transcend.io/consent-manager/cookies/approved)                                                                                                                                                             |
| `consentSites`              | `consent-sites`               | Consent Manager Site definitions (hosts that Airgap discovers), with owners and teams.                                                                                                   | View Consent Manager                                             | [Consent Management -> Domains](https://app.transcend.io/consent-manager/domains)                                                                                                                                                                      |
| `consentManager`            | `consent-manager`             | Consent Manager general settings, including domain list.                                                                                                                                 | View Consent Manager                                             | [Consent Management -> Developer Settings](https://app.transcend.io/consent-manager/developer-settings)                                                                                                                                                |
| `partitions`                | `partitions`                  | The partitions in the account (often representative of separate data controllers).                                                                                                       | View Consent Manager                                             | [Consent Management -> Developer Settings -> Advanced Settings](https://app.transcend.io/consent-manager/developer-settings/advanced-settings)                                                                                                         |
| `vendors`                   | `vendors`                     | The vendors in the Data Inventory.                                                                                                                                                       | View Data Inventory                                              | [Data Inventory -> Vendors](https://app.transcend.io/data-map/data-inventory/vendors)                                                                                                                                                                  |
| `dataCategories`            | `data-categories`             | The data categories in the Data Inventory.                                                                                                                                               | View Data Inventory                                              | [Data Inventory -> Data Categories](https://app.transcend.io/data-map/data-inventory/data-categories)                                                                                                                                                  |
| `processingPurposes`        | `processing-purposes`         | The processing purposes in the Data Inventory.                                                                                                                                           | View Data Inventory                                              | [Data Inventory -> Processing Purposes](https://app.transcend.io/data-map/data-inventory/purposes)                                                                                                                                                     |
| `actionItems`               | `action-items`                | Onboarding-related action items                                                                                                                                                          | View All Action Items                                            | [Action Items](https://app.transcend.io/action-items/all)                                                                                                                                                                                              |
| `actionItemCollections`     | `action-item-collections`     | Onboarding-related action item group names                                                                                                                                               | View All Action Items                                            | [Action Items](https://app.transcend.io/action-items/all)                                                                                                                                                                                              |
| `teams`                     | `teams`                       | Team definitions of users and scope groupings                                                                                                                                            | View Scopes                                                      | [Administration -> Teams](https://app.transcend.io/admin/teams)                                                                                                                                                                                        |
| `privacyCenters`            | `privacy-center`              | The Privacy Center settings.                                                                                                                                                             | View Privacy Center Layout                                       | [Privacy Center](https://app.transcend.io/privacy-center/general-settings)                                                                                                                                                                             |
| `policies`                  | `policies`                    | The Privacy Center policies.                                                                                                                                                             | View Privacy Center Policies                                     | [Privacy Center -> Policies](https://app.transcend.io/privacy-center/policies)                                                                                                                                                                         |
| `messages`                  | `messages`                    | Message definitions used across Consent Management, the Privacy Center, email templates and more.                                                                                        | View Internationalization Messages                               | [Privacy Center -> Messages & Internationalization](https://app.transcend.io/privacy-center/messages-internationalization)<br>[Consent Management -> Display Settings -> Messages](https://app.transcend.io/consent-manager/display-settings/messages) |
| `assessments`               | `assessments`                 | Assessment responses.                                                                                                                                                                    | View Assessments                                                 | [Assessments -> Assessments](https://app.transcend.io/assessments/groups)                                                                                                                                                                              |
| `assessmentTemplates`       | `assessment-templates`        | Assessment template configurations.                                                                                                                                                      | View Assessments                                                 | [Assessments -> Templates](https://app.transcend.io/assessments/form-templates)                                                                                                                                                                        |
| `purposes`                  | `purposes`                    | Consent purposes and related preference management topics.                                                                                                                               | View Consent Manager, View Preference Store Settings             | [Consent Management -> Regional Experiences -> Purposes](https://app.transcend.io/consent-manager/regional-experiences/purposes)                                                                                                                       |
| `preferenceOptions`         | `preference-options`          | Preference option values for single and multi-select preference topics (Preferences -> Preference Topics -> Options tab).                                                                | View Preference Store Settings                                   | [Preferences -> Preference Topics -> Options](https://app.transcend.io/preference-store/preference-topics/preference-options)                                                                                                                          |
| `systemDiscovery`           | `system-discovery`            | System discovery results                                                                                                                                                                 | View Data Map                                                    | [System Discovery](https://app.transcend.io/data-map/data-inventory/silo-discovery)                                                                                                                                                                    |
| `preferenceWorkflowConfigs` | `preference-workflow-configs` | Preference workflow config definitions (Workflows → Preference Workflows). Legacy: action-type + data-silo-titles. V2: workflow-title (DSR workflow). Purposes drive trigger conditions. | View Preference Store Settings, Manage Workflows                 | [Workflows -> Preference Workflows](https://app.transcend.io/preference-store/consent-workflows)                                                                                                                                                       |
| `workflowConfigs`           | `workflow-configs`            | DSR workflow config settings.                                                                                                                                                            | View Workflows                                                   | [Workflows -> DSR Workflows](https://app.transcend.io/privacy-requests/workflows)                                                                                                                                                                      |
| `webAuditorTests`           | `web-auditor-tests`           | Web Auditor test definitions: URL scans with pass or fail assertions. Tests with a schedule block sync to Web Auditor schedules.                                                         | View Auditor Runs                                                | [Web Auditor](https://app.transcend.io/auditor)                                                                                                                                                                                                        |

#### Examples

**Write out file to ./transcend.yml**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY"
```

**Show how ./transcend.yml would change without writing it**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --dryRun
```

**Write out file to custom location**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --file=./custom/location.yml
```

**Pull specific data silo by ID**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --dataSiloIds=710fec3c-7bcc-4c9e-baff-bf39f9bec43e
```

**Pull specific types of data silos**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --integrationNames=salesforce,snowflake
```

**Pull specific resource types**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=apiKeys,templates,dataSilos,enrichers
```

**Pull data flows and cookies with specific tracker statuses (see [this example](./examples/data-flows-cookies.yml))**

```sh
transcend inventory pull \
  --auth="$TRANSCEND_API_KEY" \
  --resources=dataFlows,cookies \
  --trackerStatuses=NEEDS_REVIEW,LIVE
```

**Pull data silos without datapoint information**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=dataSilos --skipDatapoints
```

**Pull data silos without subdatapoint information**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=dataSilos --skipSubDatapoints
```

**Pull data silos with guessed categories**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=dataSilos --includeGuessedCategories
```

**Pull custom field definitions only (see [this example](./examples/attributes.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=customFields
```

**Pull business entities only (see [this example](./examples/business-entities.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=businessEntities
```

**Pull processing activities only (see [this example](./examples/processing-activities.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=processingActivities
```

**Pull preflight checks and identifiers (see [this example](./examples/preflights.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=enrichers,identifiers
```

**Pull onboarding action items (see [this example](./examples/action-items.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=actionItems,actionItemCollections
```

**Pull consent manager domain list (see [this example](./examples/consent-manager-domains.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=consentManager
```

**Pull identifier configurations (see [this example](./examples/identifiers.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=identifiers
```

**Pull request actions configurations (see [this example](./examples/actions.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=actions
```

**Pull consent manager purposes and preference management topics (see [this example](./examples/purposes.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=purposes
```

**Pull data subject configurations (see [this example](./examples/data-subjects.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=dataSubjects
```

**Pull privacy center and internationalized messages (see [this example](./examples/privacy-center-and-messages.yml))**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=privacyCenters,messages
```

**Pull assessments and assessment templates**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=assessments,assessmentTemplates
```

**Pull everything**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=all
```

**Merge new consent sites into the existing file, carrying labels from an open pull request branch**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=consentSites --merge --overlayFile=./bot-branch.yml
```

**Pull configuration files across multiple instances**

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="View Consent Manager" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./transcend-api-keys.json
transcend inventory pull --auth=./transcend-api-keys.json --resources=consentManager --file=./transcend/
```

Note: This command will overwrite the existing transcend.yml file that you have locally, unless `--merge` is set.

With `--merge`, the pull merges into the existing file instead of replacing it. Sections that were not pulled keep their values, repo rows keep their labels, `<<parameters...>>` tokens in the file are preserved verbatim, and the merged file is schema-checked before writing. When `consentSites` is pulled with `--merge`, every site host is also unioned into `consent-manager.domains` with its port stripped.

`--overlayFile` (with `--merge`) carries `teams`, `owners`, and `attributes` from a second transcend.yml onto rows with the same identity, in any section that has one (consent sites by host, data flows by value and type, cookies by name, and so on). Empty label lists in the overlay count as unset and change nothing. Overlay rows that are no longer in the file are ignored.

### `transcend inventory push`

```txt
USAGE
  transcend inventory push (--auth value) [--file value] [--transcendUrl value] [--pageSize value] [--variables value] [--publishToPrivacyCenter] [--classifyService] [--deleteExtraAttributeValues] [--dryRun] [--json] [--expectBundleId value] [--resources apiKeys|customFields|templates|dataSilos|enrichers|dataFlows|businessEntities|processingActivities|actions|dataSubjects|identifiers|cookies|consentSites|consentManager|partitions|vendors|dataCategories|processingPurposes|actionItems|actionItemCollections|teams|privacyCenters|policies|messages|assessments|assessmentTemplates|purposes|preferenceOptions|systemDiscovery|preferenceWorkflowConfigs|workflowConfigs|webAuditorTests]
  transcend inventory push --help

Given a transcend.yml file, sync the contents up to your Transcend instance. Use `--dryRun` to preview changes without writing anything. Use `--resources` to push only some sections of the file, and `--expectBundleId` to stop when the API key belongs to the wrong organization.

FLAGS
      --auth                         The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. The scopes required will vary depending on the operation performed. If in doubt, the Full Admin scope will always work.
     [--file]                        Path to the YAML file to push from                                                                                                                                                                                                                          [default = ./transcend.yml]
     [--transcendUrl]                URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                          [default = https://api.transcend.io]
     [--pageSize]                    The page size to use when paginating over the API                                                                                                                                                                                                           [default = 50]
     [--variables]                   Variables to template into the YAML file when pushing configuration. Comma-separated list of key:value pairs.                                                                                                                                               [default = ""]
     [--publishToPrivacyCenter]      When true, publish the configuration to the Privacy Center                                                                                                                                                                                                  [default = false]
     [--classifyService]             When true, automatically assign the service for a data flow based on the domain that is specified                                                                                                                                                           [default = false]
     [--deleteExtraAttributeValues]  When true and syncing attributes, delete any extra attributes instead of just upserting                                                                                                                                                                     [default = false]
     [--dryRun]                      Show what the push would create, update, or delete without changing anything in Transcend                                                                                                                                                                   [default = false]
     [--json]                        With --dryRun, print the plan as JSON on stdout                                                                                                                                                                                                             [default = false]
     [--expectBundleId]              Stop before anything is previewed or pushed unless the consent manager bundle id of the organization matches this id. Protects CI from using the API key of the wrong organization. Cannot be used with a list of API keys.
     [--resources]                   Push only these top-level sections of the YAML file, using the same names as `inventory pull --resources`. Every other section is ignored by the preview and the push.                                                                                      [apiKeys|customFields|templates|dataSilos|enrichers|dataFlows|businessEntities|processingActivities|actions|dataSubjects|identifiers|cookies|consentSites|consentManager|partitions|vendors|dataCategories|processingPurposes|actionItems|actionItemCollections|teams|privacyCenters|policies|messages|assessments|assessmentTemplates|purposes|preferenceOptions|systemDiscovery|preferenceWorkflowConfigs|workflowConfigs|webAuditorTests, separator = ,]
  -h  --help                         Print help information and exit
```

#### Consent as code

You can manage your consent manager, purposes, data flows, cookies, and consent sites in git. See [consent-as-code.yml](./examples/consent-as-code.yml) for a starting file.

1. Pull the current state with [`transcend inventory pull`](#transcend-inventory-pull).
2. Edit `transcend.yml`.
3. Preview the change with `transcend inventory push --dryRun`. Nothing is changed in Transcend.
4. Push the change with `transcend inventory push`. This saves the settings. It does not publish a new consent manager bundle.
5. Publish the bundle with `transcend consent update-consent-manager --deploy`. See [`transcend consent update-consent-manager`](#transcend-consent-update-consent-manager).

```sh
transcend inventory pull \
  --auth="$TRANSCEND_API_KEY" \
  --resources=consentManager,purposes,dataFlows,cookies,consentSites
transcend inventory push --auth="$TRANSCEND_API_KEY" --dryRun
transcend inventory push --auth="$TRANSCEND_API_KEY"
transcend consent update-consent-manager --auth="$TRANSCEND_API_KEY" --bundleTypes=TEST --deploy
```

Two things to know before you push:

- A push replaces the whole `consent-manager.domains` list. Domains missing from your file are removed.
- `inventory push` applies `consent-manager.version` from `transcend.yml` when you set it. It does not upgrade airgap.js. The separate `transcend consent update-consent-manager` command moves each bundle to the latest airgap.js and overrides a pinned version. Its default bundle types are `TEST` and `PRODUCTION`. Deploy `TEST` first if you want to check the new version.

#### Scopes

The API key permissions for this command vary based on the resources declared as top-level keys in your [`transcend.yml`](#transcendyml) file:

| Resource                    | Key in `transcend.yml`        | Description                                                                                                                                                                              | Scopes                                                                                                                      | Link                                                                                                                                                                                                                                                   |
| --------------------------- | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apiKeys`                   | `api-keys`                    | API Key definitions assigned to Data Systems (formerly "Data Silos"). API keys cannot be created through the CLI, but you can map API key usage to Data Systems.                         | View API Keys                                                                                                               | [Developer Tools -> API Keys](https://app.transcend.io/infrastructure/api-keys)                                                                                                                                                                        |
| `customFields`              | `attributes`                  | Custom Field definitions that define extra metadata for each table in the Admin Dashboard.                                                                                               | Manage Global Attributes                                                                                                    | [Custom Fields](https://app.transcend.io/infrastructure/attributes)                                                                                                                                                                                    |
| `templates`                 | `templates`                   | Email templates. Only template titles can be created and mapped to other resources.                                                                                                      | Manage Email Templates                                                                                                      | [DSR Automation -> Email Settings -> Templates](https://app.transcend.io/privacy-requests/email-settings/templates)                                                                                                                                    |
| `dataSilos`                 | `data-silos`                  | The Data System (formerly "Data Silo") definitions.                                                                                                                                      | Manage Data Map, Connect Data Silos, View API Keys, View Data Subject Request Settings                                      | [Data Inventory -> Data Systems](https://app.transcend.io/data-map/data-inventory/data-silos)<br>[Infrastructure -> Integrations](https://app.transcend.io/infrastructure/integrations)                                                                |
| `enrichers`                 | `preflights`                  | The Privacy Request preflight check configurations (formerly "enrichers").                                                                                                               | Manage Request Identity Verification, View Data Subject Request Settings                                                    | [DSR Automation -> Identifiers](https://app.transcend.io/privacy-requests/identifiers)                                                                                                                                                                 |
| `dataFlows`                 | `data-flows`                  | Consent Manager Data Flow definitions.                                                                                                                                                   | Manage Data Flows                                                                                                           | [Consent Management -> Data Flows](https://app.transcend.io/consent-manager/data-flows/approved)                                                                                                                                                       |
| `businessEntities`          | `business-entities`           | The business entities in the Data Inventory.                                                                                                                                             | Manage Data Inventory                                                                                                       | [Data Inventory -> Business Entities](https://app.transcend.io/data-map/data-inventory/business-entities)                                                                                                                                              |
| `processingActivities`      | `processing-activities`       | The processing activities in the Data Inventory.                                                                                                                                         | Manage Data Map, View Data Subject Request Settings                                                                         | [Data Inventory -> Processing Activities](https://app.transcend.io/data-map/data-inventory/processing-activities)                                                                                                                                      |
| `actions`                   | `actions`                     | The privacy request action settings.                                                                                                                                                     | Manage Data Subject Request Settings                                                                                        | [DSR Automation -> Request Settings -> Data Actions](https://app.transcend.io/privacy-requests/settings/data-actions)                                                                                                                                  |
| `dataSubjects`              | `data-subjects`               | The privacy request data subject settings.                                                                                                                                               | Manage Data Subject Request Settings                                                                                        | [DSR Automation -> Request Settings -> Data Subjects](https://app.transcend.io/privacy-requests/settings/data-subjects)                                                                                                                                |
| `identifiers`               | `identifiers`                 | The privacy request identifier configurations.                                                                                                                                           | Manage Request Identity Verification                                                                                        | [DSR Automation -> Identifiers](https://app.transcend.io/privacy-requests/identifiers)                                                                                                                                                                 |
| `cookies`                   | `cookies`                     | Consent Manager Cookie definitions.                                                                                                                                                      | Manage Data Flows                                                                                                           | [Consent Management -> Cookies](https://app.transcend.io/consent-manager/cookies/approved)                                                                                                                                                             |
| `consentSites`              | `consent-sites`               | Consent Manager Site definitions (hosts that Airgap discovers), with owners and teams.                                                                                                   | Manage Consent Manager                                                                                                      | [Consent Management -> Domains](https://app.transcend.io/consent-manager/domains)                                                                                                                                                                      |
| `consentManager`            | `consent-manager`             | Consent Manager general settings, including domain list.                                                                                                                                 | Manage Consent Manager Developer Settings                                                                                   | [Consent Management -> Developer Settings](https://app.transcend.io/consent-manager/developer-settings)                                                                                                                                                |
| `partitions`                | `partitions`                  | The partitions in the account (often representative of separate data controllers).                                                                                                       | Manage Consent Manager Developer Settings                                                                                   | [Consent Management -> Developer Settings -> Advanced Settings](https://app.transcend.io/consent-manager/developer-settings/advanced-settings)                                                                                                         |
| `vendors`                   | `vendors`                     | The vendors in the Data Inventory.                                                                                                                                                       | Manage Data Inventory                                                                                                       | [Data Inventory -> Vendors](https://app.transcend.io/data-map/data-inventory/vendors)                                                                                                                                                                  |
| `dataCategories`            | `data-categories`             | The data categories in the Data Inventory.                                                                                                                                               | Manage Data Inventory                                                                                                       | [Data Inventory -> Data Categories](https://app.transcend.io/data-map/data-inventory/data-categories)                                                                                                                                                  |
| `processingPurposes`        | `processing-purposes`         | The processing purposes in the Data Inventory.                                                                                                                                           | Manage Data Inventory                                                                                                       | [Data Inventory -> Processing Purposes](https://app.transcend.io/data-map/data-inventory/purposes)                                                                                                                                                     |
| `actionItems`               | `action-items`                | Onboarding-related action items                                                                                                                                                          | Manage All Action Items, View Global Attributes                                                                             | [Action Items](https://app.transcend.io/action-items/all)                                                                                                                                                                                              |
| `actionItemCollections`     | `action-item-collections`     | Onboarding-related action item group names                                                                                                                                               | Manage Action Item Collections                                                                                              | [Action Items](https://app.transcend.io/action-items/all)                                                                                                                                                                                              |
| `teams`                     | `teams`                       | Team definitions of users and scope groupings                                                                                                                                            | Manage Access Controls                                                                                                      | [Administration -> Teams](https://app.transcend.io/admin/teams)                                                                                                                                                                                        |
| `privacyCenters`            | `privacy-center`              | The Privacy Center settings.                                                                                                                                                             | Manage Privacy Center Layout                                                                                                | [Privacy Center](https://app.transcend.io/privacy-center/general-settings)                                                                                                                                                                             |
| `policies`                  | `policies`                    | The Privacy Center policies.                                                                                                                                                             | Manage Privacy Center Policies                                                                                              | [Privacy Center -> Policies](https://app.transcend.io/privacy-center/policies)                                                                                                                                                                         |
| `messages`                  | `messages`                    | Message definitions used across Consent Management, the Privacy Center, email templates and more.                                                                                        | Manage Internationalization Messages                                                                                        | [Privacy Center -> Messages & Internationalization](https://app.transcend.io/privacy-center/messages-internationalization)<br>[Consent Management -> Display Settings -> Messages](https://app.transcend.io/consent-manager/display-settings/messages) |
| `assessments`               | `assessments`                 | Assessment responses.                                                                                                                                                                    | Manage Assessments                                                                                                          | [Assessments -> Assessments](https://app.transcend.io/assessments/groups)                                                                                                                                                                              |
| `assessmentTemplates`       | `assessment-templates`        | Assessment template configurations.                                                                                                                                                      | Manage Assessments                                                                                                          | [Assessments -> Templates](https://app.transcend.io/assessments/form-templates)                                                                                                                                                                        |
| `purposes`                  | `purposes`                    | Consent purposes and related preference management topics.                                                                                                                               | Manage Consent Manager, Manage Preference Store Settings                                                                    | [Consent Management -> Regional Experiences -> Purposes](https://app.transcend.io/consent-manager/regional-experiences/purposes)                                                                                                                       |
| `preferenceOptions`         | `preference-options`          | Preference option values for single and multi-select preference topics (Preferences -> Preference Topics -> Options tab).                                                                | Manage Preference Store Settings                                                                                            | [Preferences -> Preference Topics -> Options](https://app.transcend.io/preference-store/preference-topics/preference-options)                                                                                                                          |
| `systemDiscovery`           | `system-discovery`            | System discovery results                                                                                                                                                                 | Manage Data Map                                                                                                             | [System Discovery](https://app.transcend.io/data-map/data-inventory/silo-discovery)                                                                                                                                                                    |
| `preferenceWorkflowConfigs` | `preference-workflow-configs` | Preference workflow config definitions (Workflows → Preference Workflows). Legacy: action-type + data-silo-titles. V2: workflow-title (DSR workflow). Purposes drive trigger conditions. | Manage Preference Store Settings, View Data Subject Request Settings, View Consent Manager, View Data Map, Manage Workflows | [Workflows -> Preference Workflows](https://app.transcend.io/preference-store/consent-workflows)                                                                                                                                                       |
| `workflowConfigs`           | `workflow-configs`            | DSR workflow config settings.                                                                                                                                                            | Manage Workflows                                                                                                            | [Workflows -> DSR Workflows](https://app.transcend.io/privacy-requests/workflows)                                                                                                                                                                      |
| `webAuditorTests`           | `web-auditor-tests`           | Web Auditor test definitions: URL scans with pass or fail assertions. Tests with a schedule block sync to Web Auditor schedules.                                                         | Manage Auditor Runs and Schedules                                                                                           | [Web Auditor](https://app.transcend.io/auditor)                                                                                                                                                                                                        |

#### Examples

**Looks for file at ./transcend.yml**

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY"
```

**Preview what the push would create, update, or delete. Nothing is changed in Transcend**

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY" --dryRun
```

**Looks for file at custom location ./custom/location.yml**

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY" --file=./custom/location.yml
```

**Push only the vendors and data flows sections of the file. Every other section is ignored**

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY" --resources=vendors,dataFlows
```

**Stop unless the organization has this consent manager bundle id, so CI never pushes with the wrong API key**

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY" --expectBundleId="$EXPECTED_BUNDLE_ID"
```

**Apply service classifier to all data flows**

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY" --classifyService
```

**Push up attributes, deleting any attributes that are not specified in the transcend.yml file**

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY" --deleteExtraAttributeValues
```

**Use dynamic variables in YAML files (see [./examples/multi-instance.yml](./examples/multi-instance.yml))**

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY" --variables=domain:acme.com,stage:staging
```

**Push a single .yml file configuration into multiple Transcend instances**

This uses the output of [`transcend admin generate-api-keys`](#transcend-admin-generate-api-keys).

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="View Email Templates,View Data Map" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./transcend-api-keys.json
transcend inventory pull --auth="$TRANSCEND_API_KEY"
transcend inventory push --auth=./transcend-api-keys.json
```

**Push multiple .yml file configurations into multiple Transcend instances**

This uses the output of [`transcend admin generate-api-keys`](#transcend-admin-generate-api-keys).

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="View Email Templates,View Data Map" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./transcend-api-keys.json
transcend inventory pull --auth=./transcend-api-keys.json --file=./transcend/
# <edit .yml files in folder in between these steps>
transcend inventory push --auth=./transcend-api-keys.json --file=./transcend/
```

**Apply service classifier to all data flows**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=dataFlows
transcend inventory push --auth="$TRANSCEND_API_KEY" --classifyService
```

**Push up attributes, deleting any attributes that are not specified in the transcend.yml file**

```sh
transcend inventory pull --auth="$TRANSCEND_API_KEY" --resources=customFields
transcend inventory push --auth="$TRANSCEND_API_KEY" --deleteExtraAttributeValues
```

**Preview a push before applying it**

`--dryRun` pulls the current state of your organization, compares it with your file, and lists what would be created, updated, or deleted. It also lists changes you did not write in the file, such as identifiers that get auto-created, deletion dependencies that get cleared, and footer links that get deleted. Nothing is changed in Transcend. Add `--json` for machine-readable output.

The preview needs view access to every resource in your file, because it reads the current values first.

`--resources` limits the push to the named top-level sections, using the same names as `inventory pull --resources`. Other sections are removed before a dry run or a push, so both agree. It fails for a name that is not in the file.

`--expectBundleId` reads the consent manager bundle id of the organization first. It stops before a dry run or push if the id differs or the organization has no consent manager. It cannot be used with a list of API keys.

```sh
transcend inventory push --auth="$TRANSCEND_API_KEY" --dryRun
```

Some things to note about this sync process:

1. Any field that is defined in your .yml file will be synced up to app.transcend.io. If any change was made on the Admin Dashboard, it will be overwritten.
2. If you omit a field from the .yml file, this field will not be synced. This gives you the ability to define as much or as little configuration in your transcend.yml file as you would like, and let the remainder of fields be labeled through the Admin Dashboard
3. If you define new data subjects, identifiers, data silos or datapoints that were not previously defined on the Admin Dashboard, the CLI will create these new resources automatically.
4. Currently, this CLI does not handle deleting or renaming of resources. If you need to delete or rename a data silo, identifier, enricher or API key, you should make the change on the Admin Dashboard.
5. The only resources that this CLI will not auto-generate are:

- a) Data silo owners: If you assign an email address to a data silo, you must first make sure that user is invited into your Transcend instance (https://app.transcend.io/admin/users).
- b) API keys: This CLI will not create new API keys. You will need to first create the new API keys on the Admin Dashboard (https://app.transcend.io/infrastructure/api-keys). You can then list out the titles of the API keys that you generated in your transcend.yml file, after which the CLI is capable of updating that API key to be able to respond to different data silos in your Data Map

#### Workflow configs push notes

`workflow-configs` are matched using a cascading key:

1. `internal-name` (when provided; zero matches create a new workflow instead of falling through)
2. `title`
3. `action-type`
4. `data-subject-type` (when provided in YAML)
5. `region-list` (order-independent set match)

- **Create:** If no workflow matches after the cascade, the CLI creates a DSR workflow via `createWorkflow` (starts as Draft with default associations), then applies the remaining YAML fields via `updateWorkflowConfig`.
- **Update:** If a unique match exists, fields from YAML are updated in place. When `internal-name` is provided on update, it is written back via `updateWorkflowConfig`.
- Preference-management workflows are not supported — manage those in the [Admin Dashboard](https://app.transcend.io/privacy-requests/workflows).
- Publishing (`visibility: PUBLISHED`) requires a `data-subject-type`.

#### Preference management push notes

When pushing `purposes`, `preference-options`, or nested `preference-topics`:

- **Slug format:** Preference topic and option value slugs must match `/^[A-Za-z]+$/` (alphabetical letters only — no digits, dashes, or underscores). The CLI validates this before any API calls. Topic slugs are normalized to PascalCase server-side, so YAML slugs should already be PascalCase or matching will break on subsequent pulls.
- **Built-in purposes:** Default purposes (Advertising, Analytics, Essential, Functional, SaleOfInfo) can be updated via API key for most fields (`description`, `title`, `display-order`, `show-in-privacy-center`, `auth-level`, etc.). The CLI omits `configurable` and `show-in-consent-manager` from updates for built-in purposes and logs a warning if your YAML differs on those fields — change them in the [Admin Dashboard](https://app.transcend.io/consent-manager/regional-experiences/purposes) instead.
- **BOOLEAN topics:** Do not define `options` for `BOOLEAN` preference topics — the backend auto-creates True/False options. The CLI rejects non-empty options before push.
- **Immutable topic fields:** Slug, type, and parent purpose cannot be changed for an existing preference topic. Attempting to change `type` in YAML is rejected by the CLI.

#### Preference workflow configs push notes

When pushing `preference-workflow-configs`:

- **Purposes required:** Each config needs a non-empty `purposes` list. The CLI derives `triggerCondition` from purposes on push (same shape as the Admin Dashboard).
- **Exactly one mode:** Use either legacy fields (`action-type`, optional `data-silo-titles`) **or** Workflows V2 (`workflow-title`). Do not mix them on the same config.
- **Legacy:** `action-type` and `data-subject-type` are required when creating a new config. `data-silo-titles` must match existing data silo titles exactly.
- **Workflows V2:** `workflow-title` must match a DSR workflow's `internalName` (when set) or external title. On create, `actionId` / `dataSubjectId` are taken from that workflow. Requires the Manage Workflows scope to list workflows.
- **Example:** See [preference-workflow-configs.yml](../../../../examples/preference-workflow-configs.yml).

#### CI Integration

Once you have a workflow for creating your transcend.yml file, you will want to integrate your `transcend inventory push` command on your CI.

Below is an example of how to set this up using a Github action:

```yaml
name: Transcend Data Map Syncing
# See https://app.transcend.io/infrastructure/integrations

on:
  push:
    branches:
      - 'main'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6

      - name: Setup Node.js
        uses: actions/setup-node@v6

      - name: Install Transcend CLI
        run: npm install --global @transcend-io/cli

      # If you have a script that generates your transcend.yml file from
      # an ORM or infrastructure configuration, add that step here
      # Leave this step commented out if you want to manage your transcend.yml manually
      # - name: Generate transcend.yml
      #   run: ./scripts/generate_transcend_yml.py

      - name: Push Transcend config
        run: transcend inventory push --auth=${{ secrets.TRANSCEND_API_KEY }}
```

#### Dynamic variables

If you are using this CLI to sync your Data Map between multiple Transcend instances, you may find the need to make minor modifications to your configurations between environments. The most notable difference would be the domain where your webhook URLs are hosted on.

The `transcend inventory push` command accepts `--variables` as a comma-separated list of `key:value` pairs. Colons are preserved in values; escape a literal comma as `\,` inside a quoted flag value.

This command can fill out multiple variables in a YAML file like [./examples/multi-instance.yml](./examples/multi-instance.yml), copied below:

```yml
api-keys:
  - title: Webhook Key
preflights:
  - title: Basic Identity Enrichment
    description: Enrich an email address to the userId and phone number
    # The data silo webhook URL is the same in each environment,
    # except for the base domain in the webhook URL.
    url: https://example.<<parameters.domain>>/transcend-enrichment-webhook
    input-identifier: email
    output-identifiers:
      - userId
      - phone
      - myUniqueIdentifier
  - title: Fraud Check
    description: Ensure the email address is not marked as fraudulent
    url: https://example.<<parameters.domain>>/transcend-fraud-check
    input-identifier: email
    output-identifiers:
      - email
    privacy-actions:
      - ERASURE
data-silos:
  - title: Redshift Data Warehouse
    integrationName: server
    description: The mega-warehouse that contains a copy over all SQL backed databases - <<parameters.stage>>
    url: https://example.<<parameters.domain>>/transcend-webhook
    api-key-title: Webhook Key
```

### `transcend inventory merge`

```txt
USAGE
  transcend inventory merge [--files value]... [--output value] [--variables value] [--dryRun]
  transcend inventory merge --help

Combines several transcend.yml files into a single file. Data flows, cookies, and consent sites merge by their natural identity: a row that appears in two files becomes one row. When two files set different values for the same row — for example different tracking purposes for the same data flow — the command reports every conflict and exits non-zero without writing anything. Use it to build one deployable file from per-site-group files: merge only the groups that are ready for production. No Transcend API key and no network access are needed.

FLAGS
     [--files]...   Comma-separated transcend.yml files to merge, in order. At least two files are required.                        [separator = ,]
     [--output]     Path to write the merged transcend.yml. Must differ from every input file.                                      [default = ./transcend.yml]
     [--variables]  Variables to template into the YAML files, the same as inventory push. Comma-separated list of key:value pairs. [default = ""]
     [--dryRun]     Show how the output file would change without writing it                                                        [default = false]
  -h  --help        Print help information and exit
```

#### Examples

**Merge a shared file and one site-group file into a deployable transcend.yml**

```sh
transcend inventory merge --files=./shared.yml,./labs.yml --output=./transcend.yml
```

**Preview the merged file in CI without writing it**

```sh
transcend inventory merge --files=./shared.yml,./labs.yml,./labs-live.yml --output=./transcend.yml --dryRun
```

**Merge only the site groups that are ready for production (labs-live is still in test)**

```sh
transcend inventory merge --files=./shared.yml,./labs.yml,./marketing.yml
```

Rows merge by natural identity: data flows by type and value, cookies by name and isRegex,
consent sites by host, purposes and partitions by name. When two files set different values for
the same row — for example different `trackingPurposes` for the same data flow — the command
prints every conflict and exits with code 1 without writing the output file.

`consent-manager.domains` unions across files, so a shared file can carry production domains
while a site-group file adds its own. Any other `consent-manager` field set in two files must
match.

The command runs offline. It reads files with the same parser as `inventory push`, so a file
that merges cleanly here also passes `inventory check`.

### `transcend inventory check`

```txt
USAGE
  transcend inventory check [--file value] [--rules *|consentSitesHaveOwners|consentSitesInDomains|uniqueConsentSiteHosts|uniqueTrackers|dataCollectionTagsMatchMessages] [--variables value] [--json]
  transcend inventory check --help

Reads a transcend.yml the same way inventory push does and checks that it matches the schema. Pass --rules to also run opt-in rules. Exits non-zero when any error is found. No Transcend API key and no network access are needed.

FLAGS
     [--file]       Path to the transcend.yml file to check                                                                        [default = ./transcend.yml]
     [--rules]      Comma-separated opt-in rules to run, or * for every rule. By default only the schema check runs.               [*|consentSitesHaveOwners|consentSitesInDomains|uniqueConsentSiteHosts|uniqueTrackers|dataCollectionTagsMatchMessages, separator = ,]
     [--variables]  Variables to template into the YAML file, the same as inventory push. Comma-separated list of key:value pairs. [default = ""]
     [--json]       Print the result as JSON on stdout                                                                             [default = false]
  -h  --help        Print help information and exit
```

#### Examples

**Check that ./transcend.yml matches the schema**

```sh
transcend inventory check
```

**Check a file at a custom location**

```sh
transcend inventory check --file=./custom/location.yml
```

**Run opt-in rules on consent sites**

```sh
transcend inventory check --rules=consentSitesHaveOwners,consentSitesInDomains,uniqueConsentSiteHosts
```

**Run every opt-in rule in CI and read the result as JSON**

```sh
transcend inventory check --rules=* --json
```

**Fill in template variables, the same as inventory push**

```sh
transcend inventory check --variables=domain:example.com
```

By default `check` only decodes the file with the same codecs as `inventory push`. Decode errors
include the key path. Pass `--rules` to turn on more checks.

| Rule                     | What it checks                                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `*`                      | Runs every rule below. New rules join this set as the SDK gains them.                                                                                               |
| `consentSitesHaveOwners` | Every `consent-sites` row has a real owner or team. Empty lists and the placeholders UNASSIGNED, TBD, and TODO (any case) do not count.                             |
| `consentSitesInDomains`  | Every `consent-sites` host is in `consent-manager.domains`. Case and a leading `www.` are ignored. Hosts with a port, such as `localhost:5173`, must match exactly. |
| `uniqueConsentSiteHosts` | No duplicate hosts in `consent-sites`.                                                                                                                              |
| `uniqueTrackers`         | No duplicate `data-flows` (value and type) or `cookies` (name and isRegex).                                                                                         |

The command exits with code 1 when any error is found.

### `transcend inventory scan-packages`

```txt
USAGE
  transcend inventory scan-packages (--auth value) [--scanPath value] [--ignoreDirs value]... [--repositoryName value] [--transcendUrl value]
  transcend inventory scan-packages --help

Transcend scans packages and dependencies for the following frameworks:

- package.json
- requirements.txt & setup.py
- Podfile
- Package.resolved
- build.gradle
- pubspec.yaml
- Gemfile & .gemspec
- composer.json

This command will scan the folder you point at to look for any of these files. Once found, the build file will be parsed in search of dependencies. Those code packages and dependencies will be uploaded to Transcend. The information uploaded to Transcend is:

- repository name
- package names
- dependency names and versions
- package descriptions

FLAGS
      --auth             The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Code Scanning"
     [--scanPath]        File path in the project to scan                                                                                                                                                                   [default = ./]
     [--ignoreDirs]...   List of directories to ignore in scan                                                                                                                                                              [separator = ,]
     [--repositoryName]  Name of the git repository that the package should be tied to
     [--transcendUrl]    URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help             Print help information and exit
```

#### Examples

**Scan the current directory**

```sh
transcend inventory scan-packages --auth="$TRANSCEND_API_KEY"
```

**Scan a specific directory**

```sh
transcend inventory scan-packages --auth="$TRANSCEND_API_KEY" --scanPath=./examples/
```

**Ignore certain folders**

```sh
transcend inventory scan-packages --auth="$TRANSCEND_API_KEY" --ignoreDirs=./test,./build
```

**Specify the name of the repository**

```sh
transcend inventory scan-packages --auth="$TRANSCEND_API_KEY" --repositoryName=transcend-io/test
```

### `transcend inventory discover-silos`

```txt
USAGE
  transcend inventory discover-silos (--scanPath value) (--dataSiloId value) (--auth value) [--fileGlobs value] [--ignoreDirs value] [--transcendUrl value]
  transcend inventory discover-silos --help

We support scanning for new data silos in JavaScript, Python, Gradle, and CocoaPods projects.

To get started, add a data silo for the corresponding project type with the "silo discovery" plugin enabled. For example, if you want to scan a JavaScript project, add a package.json data silo. Then, specify the data silo ID in the "--dataSiloId" parameter.

FLAGS
      --scanPath       File path in the project to scan
      --dataSiloId     The UUID of the corresponding data silo
      --auth           The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. This key must be associated with the data silo(s) being operated on. Requires scopes: "Manage Assigned Data Inventory"
     [--fileGlobs]     You can pass a glob syntax pattern(s) to specify additional file paths to scan. Comma-separated list of globs.                                                                                                                                             [default = ""]
     [--ignoreDirs]    Comma-separated list of directories to ignore.                                                                                                                                                                                                             [default = ""]
     [--transcendUrl]  URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported.                                                         [default = https://api.transcend.io]
  -h  --help           Print help information and exit
```

#### Examples

**Scan a JavaScript package.json**

```sh
transcend inventory discover-silos \
  --scanPath=./myJavascriptProject \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=445ee241-5f2a-477b-9948-2a3682a43d0e
```

**Scan multiple file types (Podfile, Gradle, etc.) in examples directory**

```sh
transcend inventory discover-silos \
  --scanPath=./examples/ \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloId=b6776589-0b7d-466f-8aad-4378ffd3a321
```

This call will look for all the package.json files in the scan path `./myJavascriptProject`, parse each of the dependencies into their individual package names, and send it to our Transcend backend for classification. These classifications can then be viewed [here](https://app.transcend.io/data-map/data-inventory/silo-discovery/triage). The process is the same for scanning requirements.txt, podfiles and build.gradle files.

Here are some examples of a [Podfile](./examples/code-scanning/test-cocoa-pods/Podfile) and [Gradle file](./examples/code-scanning/test-gradle/build.gradle).

### `transcend inventory pull-datapoints`

```txt
USAGE
  transcend inventory pull-datapoints (--auth value) [--file value] [--transcendUrl value] [--dataSiloIds value]... [--includeAttributes] [--includeGuessedCategories] [--parentCategories FINANCIAL|HEALTH|CONTACT|LOCATION|DEMOGRAPHIC|ID|ONLINE_ACTIVITY|USER_PROFILE|SOCIAL_MEDIA|CONNECTION|TRACKING|DEVICE|SURVEY|OTHER|UNSPECIFIED|NOT_PERSONAL_DATA|INTEGRATION_IDENTIFIER] [--subCategories value]...
  transcend inventory pull-datapoints --help

Export the datapoints from your Data Inventory into a CSV.

FLAGS
      --auth                       The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Data Inventory"
     [--file]                      The file to save datapoints to                                                                                                                                                                     [default = ./datapoints.csv]
     [--transcendUrl]              URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
     [--dataSiloIds]...            List of data silo IDs to filter by                                                                                                                                                                 [separator = ,]
     [--includeAttributes]         Whether to include attributes in the output                                                                                                                                                        [default = false]
     [--includeGuessedCategories]  Whether to include guessed categories in the output                                                                                                                                                [default = false]
     [--parentCategories]          List of parent categories to filter by                                                                                                                                                             [FINANCIAL|HEALTH|CONTACT|LOCATION|DEMOGRAPHIC|ID|ONLINE_ACTIVITY|USER_PROFILE|SOCIAL_MEDIA|CONNECTION|TRACKING|DEVICE|SURVEY|OTHER|UNSPECIFIED|NOT_PERSONAL_DATA|INTEGRATION_IDENTIFIER, separator = ,]
     [--subCategories]...          List of subcategories to filter by                                                                                                                                                                 [separator = ,]
  -h  --help                       Print help information and exit
```

#### Examples

**All arguments**

```sh
transcend inventory pull-datapoints \
  --auth="$TRANSCEND_API_KEY" \
  --file=./datapoints.csv \
  --includeGuessedCategories \
  --parentCategories=CONTACT,ID,LOCATION \
  --subCategories=79d998b7-45dd-481c-ae3a-856fd93458b2,9ecc213a-cd46-46d6-afd9-46cea713f5d1 \
  --dataSiloIds=f956ccce-5534-4328-a78d-3a924b1fe429
```

**Pull datapoints for specific data silos**

```sh
transcend inventory pull-datapoints \
  --auth="$TRANSCEND_API_KEY" \
  --file=./datapoints.csv \
  --dataSiloIds=f956ccce-5534-4328-a78d-3a924b1fe429
```

**Include attributes in the output**

```sh
transcend inventory pull-datapoints --auth="$TRANSCEND_API_KEY" --file=./datapoints.csv --includeAttributes
```

**Include guessed categories in the output**

```sh
transcend inventory pull-datapoints --auth="$TRANSCEND_API_KEY" --file=./datapoints.csv --includeGuessedCategories
```

**Filter by parent categories**

```sh
transcend inventory pull-datapoints \
  --auth="$TRANSCEND_API_KEY" \
  --file=./datapoints.csv \
  --parentCategories=ID,LOCATION
```

**Filter by subcategories**

```sh
transcend inventory pull-datapoints \
  --auth="$TRANSCEND_API_KEY" \
  --file=./datapoints.csv \
  --subCategories=79d998b7-45dd-481c-ae3a-856fd93458b2,9ecc213a-cd46-46d6-afd9-46cea713f5d1
```

**Specify the backend URL, needed for US hosted backend infrastructure**

```sh
transcend inventory pull-datapoints \
  --auth="$TRANSCEND_API_KEY" \
  --file=./datapoints.csv \
  --transcendUrl=https://api.us.transcend.io
```

### `transcend inventory pull-unstructured-discovery-files`

```txt
USAGE
  transcend inventory pull-unstructured-discovery-files (--auth value) [--file value] [--transcendUrl value] [--dataSiloIds value]... [--subCategories value]... [--status MANUALLY_ADDED|CORRECTED|VALIDATED|CLASSIFIED|REJECTED] [--includeEncryptedSnippets]
  transcend inventory pull-unstructured-discovery-files --help

This command allows for pulling Unstructured Discovery into a CSV.

FLAGS
      --auth                       The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Data Inventory"
     [--file]                      The file to save datapoints to                                                                                                                                                                     [default = ./unstructured-discovery-files.csv]
     [--transcendUrl]              URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
     [--dataSiloIds]...            List of data silo IDs to filter by                                                                                                                                                                 [separator = ,]
     [--subCategories]...          List of data categories to filter by                                                                                                                                                               [separator = ,]
     [--status]                    List of classification statuses to filter by                                                                                                                                                       [MANUALLY_ADDED|CORRECTED|VALIDATED|CLASSIFIED|REJECTED, separator = ,]
     [--includeEncryptedSnippets]  Whether to include encrypted snippets of the entries classified                                                                                                                                    [default = false]
  -h  --help                       Print help information and exit
```

#### Examples

**All arguments**

```sh
transcend inventory pull-unstructured-discovery-files \
  --auth="$TRANSCEND_API_KEY" \
  --file=./unstructured-discovery-files.csv \
  --transcendUrl=https://api.us.transcend.io \
  --dataSiloIds=f956ccce-5534-4328-a78d-3a924b1fe429 \
  --subCategories=79d998b7-45dd-481c-ae3a-856fd93458b2,9ecc213a-cd46-46d6-afd9-46cea713f5d1 \
  --status=VALIDATED,MANUALLY_ADDED,CORRECTED \
  --includeEncryptedSnippets
```

**Specify the backend URL, needed for US hosted backend infrastructure**

```sh
transcend inventory pull-unstructured-discovery-files \
  --auth="$TRANSCEND_API_KEY" \
  --transcendUrl=https://api.us.transcend.io
```

**Pull entries for specific data silos**

```sh
transcend inventory pull-unstructured-discovery-files \
  --auth="$TRANSCEND_API_KEY" \
  --dataSiloIds=f956ccce-5534-4328-a78d-3a924b1fe429
```

**Filter by data categories**

```sh
transcend inventory pull-unstructured-discovery-files \
  --auth="$TRANSCEND_API_KEY" \
  --subCategories=79d998b7-45dd-481c-ae3a-856fd93458b2,9ecc213a-cd46-46d6-afd9-46cea713f5d1
```

**Filter by classification status (exclude unconfirmed recommendations)**

```sh
transcend inventory pull-unstructured-discovery-files \
  --auth="$TRANSCEND_API_KEY" \
  --status=VALIDATED,MANUALLY_ADDED,CORRECTED
```

**Filter by classification status (include rejected recommendations)**

```sh
transcend inventory pull-unstructured-discovery-files --auth="$TRANSCEND_API_KEY" --status=REJECTED
```

### `transcend inventory derive-data-silos-from-data-flows`

```txt
USAGE
  transcend inventory derive-data-silos-from-data-flows (--auth value) (--dataFlowsYmlFolder value) (--dataSilosYmlFolder value) [--ignoreYmls value]... [--transcendUrl value]
  transcend inventory derive-data-silos-from-data-flows --help

Given a folder of data flow transcend.yml configurations, convert those configurations to set of data silo transcend.yml configurations.

FLAGS
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. No scopes are required for this command.
      --dataFlowsYmlFolder  The folder that contains data flow yml files
      --dataSilosYmlFolder  The folder that contains data silo yml files
     [--ignoreYmls]...      The set of yml files that should be skipped when uploading                                                                                                                                         [separator = ,]
     [--transcendUrl]       URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help                Print help information and exit
```

#### Examples

**Convert data flow configurations in folder to data silo configurations in folder**

```sh
transcend inventory derive-data-silos-from-data-flows \
  --auth="$TRANSCEND_API_KEY" \
  --dataFlowsYmlFolder=./working/data-flows/ \
  --dataSilosYmlFolder=./working/data-silos/
```

**Use with US backend**

```sh
transcend inventory derive-data-silos-from-data-flows \
  --auth="$TRANSCEND_API_KEY" \
  --dataFlowsYmlFolder=./working/data-flows/ \
  --dataSilosYmlFolder=./working/data-silos/ \
  --transcendUrl=https://api.us.transcend.io
```

**Skip a set of yml files**

```sh
transcend inventory derive-data-silos-from-data-flows \
  --auth="$TRANSCEND_API_KEY" \
  --dataFlowsYmlFolder=./working/data-flows/ \
  --dataSilosYmlFolder=./working/data-silos/ \
  --ignoreYmls=Skip.yml,Other.yml
```

### `transcend inventory derive-data-silos-from-data-flows-cross-instance`

```txt
USAGE
  transcend inventory derive-data-silos-from-data-flows-cross-instance (--auth value) (--dataFlowsYmlFolder value) [--output value] [--ignoreYmls value]... [--transcendUrl value]
  transcend inventory derive-data-silos-from-data-flows-cross-instance --help

Given a folder of data flow transcend.yml configurations, convert those configurations to a single transcend.yml configurations of all related data silos.

FLAGS
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. No scopes are required for this command.
      --dataFlowsYmlFolder  The folder that contains data flow yml files
     [--output]             The output transcend.yml file containing the data silo configurations                                                                                                                              [default = ./transcend.yml]
     [--ignoreYmls]...      The set of yml files that should be skipped when uploading                                                                                                                                         [separator = ,]
     [--transcendUrl]       URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help                Print help information and exit
```

#### Examples

**Convert data flow configurations in folder to data silo configurations in file**

```sh
transcend inventory derive-data-silos-from-data-flows-cross-instance \
  --auth="$TRANSCEND_API_KEY" \
  --dataFlowsYmlFolder=./working/data-flows/
```

**Use with US backend**

```sh
transcend inventory derive-data-silos-from-data-flows-cross-instance \
  --auth="$TRANSCEND_API_KEY" \
  --dataFlowsYmlFolder=./working/data-flows/ \
  --transcendUrl=https://api.us.transcend.io
```

**Skip a set of yml files**

```sh
transcend inventory derive-data-silos-from-data-flows-cross-instance \
  --auth="$TRANSCEND_API_KEY" \
  --dataFlowsYmlFolder=./working/data-flows/ \
  --ignoreYmls=Skip.yml,Other.yml
```

**Convert data flow configurations in folder to data silo configurations in file**

```sh
transcend inventory derive-data-silos-from-data-flows-cross-instance \
  --auth="$TRANSCEND_API_KEY" \
  --dataFlowsYmlFolder=./working/data-flows/ \
  --output=./output.yml
```

### `transcend inventory consent-manager-service-json-to-yml`

```txt
USAGE
  transcend inventory consent-manager-service-json-to-yml [--file value] [--output value]
  transcend inventory consent-manager-service-json-to-yml --help

Import the services from an airgap.js file into a Transcend instance.

1. Run `await airgap.getMetadata()` on a site with airgap
2. Right click on the printed object, and click `Copy object`
3. Place output of file in a file named `services.json`
4. Run:

   transcend inventory consent-manager-service-json-to-yml --file=./services.json --output=./transcend.yml

5. Run:

   transcend inventory push --auth="$TRANSCEND_API_KEY" --file=./transcend.yml --classifyService

FLAGS
     [--file]    Path to the services.json file, output of await airgap.getMetadata() [default = ./services.json]
     [--output]  Path to the output transcend.yml to write to                         [default = ./transcend.yml]
  -h  --help     Print help information and exit
```

#### Examples

**Convert data flow configurations in folder to yml in ./transcend.yml**

```sh
transcend inventory consent-manager-service-json-to-yml
```

**With file locations**

```sh
transcend inventory consent-manager-service-json-to-yml --file=./folder/services.json --output=./folder/transcend.yml
```

### `transcend inventory consent-managers-to-business-entities`

```txt
USAGE
  transcend inventory consent-managers-to-business-entities (--consentManagerYmlFolder value) [--output value]
  transcend inventory consent-managers-to-business-entities --help

This command allows for converting a folder or Consent Manager transcend.yml files into a single transcend.yml file where each consent manager configuration is a Business Entity in the data inventory.

FLAGS
      --consentManagerYmlFolder  Path to the folder of Consent Manager transcend.yml files to combine
     [--output]                  Path to the output transcend.yml with business entity configuration  [default = ./combined-business-entities.yml]
  -h  --help                     Print help information and exit
```

#### Examples

**Combine files in folder to file ./combined-business-entities.yml**

```sh
transcend inventory consent-managers-to-business-entities --consentManagerYmlFolder=./working/consent-managers/
```

**Specify custom output file**

```sh
transcend inventory consent-managers-to-business-entities \
  --consentManagerYmlFolder=./working/consent-managers/ \
  --output=./custom.yml
```

### `transcend admin generate-api-keys`

```txt
USAGE
  transcend admin generate-api-keys (--email value) (--password value) (--apiKeyTitle value) (--file value) (--scopes View Only|Full Admin|Rotate Hosted Sombra keys|Manage Global Attributes|Manage Access Controls|Manage Billing|Manage SSO|Manage API Keys|Manage Organization Information|Manage Email Domains|Manage Data Sub Categories|View Customer Data in Privacy Requests|View Customer Data in Data Mapping|View API Keys|View Audit Events|View SSO|View Scopes|View All Action Items|Manage All Action Items|View Employees|View Email Domains|View Global Attributes|View Legal Hold|Manage Legal Holds|Manage Request Security|Manage Request Compilation|Manage Assigned Privacy Requests|Manage Assigned Bulk Respond|Submit New Data Subject Request|Manage Data Subject Request Settings|Manage Email Templates|Manage Request Identity Verification|Publish Privacy Center|Manage Data Map|Manage Privacy Center Layout|Manage Privacy Center Policies|View Privacy Center Policies|View Policy|Manage Policy|Activate Policy|Manage Internationalization Messages|View Internationalization Messages|Request Approval and Communication|View Data Subject Request Settings|View the Request Compilation|View Identity Verification Settings|View Incoming Requests|View Assigned Privacy Requests|View Privacy Center Layout|View Email Templates|Connect Data Silos|Manage Data Inventory|Manage Assigned Data Inventory|Manage Assigned Integrations|Approve Requests for Assigned Integrations|View Data Map|View Assigned Integrations|View Assigned Data Inventory|View Data Inventory|Manage Consent Manager|Manage Consent Manager Developer Settings|Manage Consent Manager Display Settings|Deploy Test Consent Manager|Deploy Consent Manager|Manage Assigned Consent Manager|Manage Data Flows|View Data Flows|View Assigned Consent Manager|View Consent Manager|View Assessments|Manage Assessments|View Assigned Assessments|Manage Assigned Assessments|View Prompts|Manage Prompts|View Prompt Runs|Manage Prompt Runs|View Code Scanning|Manage Code Scanning|Execute Prompt|View Auditor Runs|Manage Auditor Runs and Schedules|Execute Auditor|Approve Prompts|Manage Action Item Collections|View Managed Consent Database Admin API|Modify User Stored Preferences|Manage Preference Store Settings|View Preference Store Settings|LLM Log Transfer|View Workflows|Manage Workflows|View Data Sub Categories|Generate Preference Access Tokens|View Rules|Manage Rules|View Assigned Rules|Manage Assigned Rules|Execute Rules|View Custom Functions|Manage Custom Functions|View Usage|Execute LLM Classification) [--deleteExistingApiKey] [--createNewApiKey] [--parentOrganizationId value] [--transcendUrl value]
  transcend admin generate-api-keys --help

This command allows for creating API keys across multiple Transcend instances. This is useful for customers that are managing many Transcend instances and need to regularly create, cycle or delete API keys across all of their instances.

Unlike the other commands that rely on API key authentication, this command relies upon username/password authentication. This command will spit out the API keys into a JSON file, and that JSON file can be used in subsequent CLI commands.

Authentication requires your email and password for the Transcend account. This command will only generate API keys for Transcend instances where you have the permission to "Manage API Keys".

FLAGS
      --email                                           The email address that you use to log into Transcend
      --password                                        The password for your account login
      --apiKeyTitle                                     The title of the API key being generated or destroyed
      --file                                            The file where API keys should be written to
      --scopes                                          The list of scopes that should be given to the API key                                                                                                                                             [View Only|Full Admin|Rotate Hosted Sombra keys|Manage Global Attributes|Manage Access Controls|Manage Billing|Manage SSO|Manage API Keys|Manage Organization Information|Manage Email Domains|Manage Data Sub Categories|View Customer Data in Privacy Requests|View Customer Data in Data Mapping|View API Keys|View Audit Events|View SSO|View Scopes|View All Action Items|Manage All Action Items|View Employees|View Email Domains|View Global Attributes|View Legal Hold|Manage Legal Holds|Manage Request Security|Manage Request Compilation|Manage Assigned Privacy Requests|Manage Assigned Bulk Respond|Submit New Data Subject Request|Manage Data Subject Request Settings|Manage Email Templates|Manage Request Identity Verification|Publish Privacy Center|Manage Data Map|Manage Privacy Center Layout|Manage Privacy Center Policies|View Privacy Center Policies|View Policy|Manage Policy|Activate Policy|Manage Internationalization Messages|View Internationalization Messages|Request Approval and Communication|View Data Subject Request Settings|View the Request Compilation|View Identity Verification Settings|View Incoming Requests|View Assigned Privacy Requests|View Privacy Center Layout|View Email Templates|Connect Data Silos|Manage Data Inventory|Manage Assigned Data Inventory|Manage Assigned Integrations|Approve Requests for Assigned Integrations|View Data Map|View Assigned Integrations|View Assigned Data Inventory|View Data Inventory|Manage Consent Manager|Manage Consent Manager Developer Settings|Manage Consent Manager Display Settings|Deploy Test Consent Manager|Deploy Consent Manager|Manage Assigned Consent Manager|Manage Data Flows|View Data Flows|View Assigned Consent Manager|View Consent Manager|View Assessments|Manage Assessments|View Assigned Assessments|Manage Assigned Assessments|View Prompts|Manage Prompts|View Prompt Runs|Manage Prompt Runs|View Code Scanning|Manage Code Scanning|Execute Prompt|View Auditor Runs|Manage Auditor Runs and Schedules|Execute Auditor|Approve Prompts|Manage Action Item Collections|View Managed Consent Database Admin API|Modify User Stored Preferences|Manage Preference Store Settings|View Preference Store Settings|LLM Log Transfer|View Workflows|Manage Workflows|View Data Sub Categories|Generate Preference Access Tokens|View Rules|Manage Rules|View Assigned Rules|Manage Assigned Rules|Execute Rules|View Custom Functions|Manage Custom Functions|View Usage|Execute LLM Classification, separator = ,]
     [--deleteExistingApiKey/--noDeleteExistingApiKey]  When true, if an API key exists with the specified apiKeyTitle, the existing API key is deleted                                                                                                    [default = true]
     [--createNewApiKey/--noCreateNewApiKey]            When true, new API keys will be created. Set to false if you simply want to delete all API keys with a title                                                                                       [default = true]
     [--parentOrganizationId]                           Filter for only a specific organization by ID, returning all child accounts associated with that organization
     [--transcendUrl]                                   URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
  -h  --help                                            Print help information and exit
```

#### Examples

**Generate API keys for cross-instance usage**

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="View Email Templates,View Data Map" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./working/auth.json
```

**Specifying the backend URL, needed for US hosted backend infrastructure**

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="View Email Templates,View Data Map" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./working/auth.json \
  --transcendUrl=https://api.us.transcend.io
```

**Filter for only a specific organization by ID, returning all child accounts associated with that organization**

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="View Email Templates,View Data Map" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./working/auth.json \
  --parentOrganizationId=7098bb38-070d-4f26-8fa4-1b61b9cdef77
```

**Delete all API keys with a certain title**

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="View Email Templates,View Data Map" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./working/auth.json \
  --createNewApiKey=false
```

**Throw error if an API key already exists with that title, default behavior is to delete the existing API key and create a new one with that same title**

```sh
transcend admin generate-api-keys \
  --email=test@transcend.io \
  --password="$TRANSCEND_PASSWORD" \
  --scopes="View Email Templates,View Data Map" \
  --apiKeyTitle="CLI Usage Cross Instance Sync" \
  --file=./working/auth.json \
  --deleteExistingApiKey=false
```

**Find your organization ID**

You can use the following GQL query on the [EU GraphQL Playground](https://api.us.transcend.io/graphql) or [US GraphQL Playground](https://api.us.transcend.io/graphql) to get your organization IDs and their parent/child relationships.

```gql
query {
  user {
    organization {
      id
      parentOrganizationId
    }
  }
}
```

If you wish to manually construct this api-keys.json file instead of using this command, it should look like the following:

```json
[
  {
    "organizationName": "Acme Corp",
    "apiKey": "a9893544734df8eb8c3bc4925926c9b1f5eb54c8c9a5cc936a11622fbd9fb2da",
    "organizationId": "6a3218db-5703-44eb-8d01-e3ea57ab8e49"
  },
  {
    "organizationName": "Other Org",
    "apiKey": "bd1d2b6cefeb9233f333271fc4ab14ed96ac71dcbab91fa28c894bb2648d834a",
    "organizationId": "0dc4b936-61ba-43ea-80bf-86471f8e0052"
  }
]
```

### `transcend admin chunk-csv`

```txt
USAGE
  transcend admin chunk-csv (--directory value) [--outputDir value] [--clearOutputDir] [--chunkSizeMB value] [--concurrency value] [--viewerMode]
  transcend admin chunk-csv --help

Streams every CSV in --directory and writes chunked files of approximately N MB each.
- Runs files in parallel across worker processes (configurable via --concurrency).
- Validates row-length consistency against the header row; logs periodic progress and memory usage.

FLAGS
      --directory                           Directory containing CSV files to split (required)
     [--outputDir]                          Directory to write chunk files (defaults to each input file's directory)
     [--clearOutputDir/--noClearOutputDir]  Clear the output directory before writing chunks                           [default = true]
     [--chunkSizeMB]                        Approximate chunk size in megabytes. Keep well under JS string size limits [default = 10]
     [--concurrency]                        Max number of worker processes (defaults based on CPU and file count)
     [--viewerMode]                         Run in non-interactive viewer mode (no attach UI, auto-artifacts)          [default = false]
  -h  --help                                Print help information and exit
```

#### Examples

**Chunk a file into smaller CSV files**

```sh
transcend admin chunk-csv --directory=./working/files --outputDir=./working/chunks
```

**Specify chunk size in MB**

```sh
transcend admin chunk-csv --directory=./working/files --outputDir=./working/chunks --chunkSizeMB=250
```

**Specify concurrency (pool size)**

```sh
transcend admin chunk-csv --directory=./working/files --outputDir=./working/chunks --concurrency=4
```

**Viewer mode - no ability to switch between files**

```sh
transcend admin chunk-csv --directory=./working/files --outputDir=./working/chunks --viewerMode
```

**Clear output directory before writing chunks**

```sh
transcend admin chunk-csv --directory=./working/files --outputDir=./working/chunks --clearOutputDir
```

**Run with all options**

```sh
transcend admin chunk-csv \
  --directory=./working/files \
  --outputDir=./working/chunks \
  --chunkSizeMB=100 \
  --concurrency=2 \
  --viewerMode=false \
  --clearOutputDir
```

**Run with no output directory specified (defaults to input directory)**

```sh
transcend admin chunk-csv --directory=./working/files
```

### `transcend admin find-text-in-folder`

```txt
USAGE
  transcend admin find-text-in-folder (--needle value) [--root value] [--exts value] [--noParquet] [--concurrency value] [--maxBytes value]
  transcend admin find-text-in-folder --help

Searches a folder of files for a given text string (case-insensitive).

Useful for finding a needle in a haystack when you have many large files
(e.g. multi-GB CSV exports, JSON dumps, log archives) and need to know
which ones contain a specific value like an email address, ID, or keyword.

Files are streamed so memory stays flat even for very large inputs.
Concurrency is configurable and files are scanned in parallel.

Supported file types:
- Text-based files (csv, json, txt, ndjson, log, etc.) are scanned via streaming byte comparison.
- Parquet files are scanned via DuckDB (must be on PATH unless --noParquet is set).

Outputs one matching file path per line to stdout as hits are found.

FLAGS
      --needle        The text string to search for (case-insensitive)
     [--root]         Root directory to search                                              [default = .]
     [--exts]         Comma-separated file extensions to search (without leading dots)      [default = csv,json,txt,ndjson,log]
     [--noParquet]    Skip parquet file scanning (requires duckdb on PATH)                  [default = false]
     [--concurrency]  Max number of files to scan concurrently                              [default = 16]
     [--maxBytes]     Stop scanning each file after this many bytes (useful for huge files)
  -h  --help          Print help information and exit
```

### `transcend admin parquet-to-csv`

```txt
USAGE
  transcend admin parquet-to-csv (--directory value) [--outputDir value] [--clearOutputDir] [--concurrency value] [--viewerMode]
  transcend admin parquet-to-csv --help

Streams every .parquet in --directory and writes CSV output files
- Runs files in parallel across worker processes (configurable via --concurrency).
- Validates row consistency; logs periodic progress and memory usage.

This is a useful administrative tool for converting Parquet exports to CSV for the purposes
of uploading DSRs or Consent Preferences. e.g. transcend consent upload-preferences ...

FLAGS
      --directory                           Directory containing Parquet files to convert (required)
     [--outputDir]                          Directory to write CSV files (defaults to each input file's directory)
     [--clearOutputDir/--noClearOutputDir]  Clear the output directory before writing CSVs                         [default = true]
     [--concurrency]                        Max number of worker processes (defaults based on CPU and file count)
     [--viewerMode]                         Run in non-interactive viewer mode (no attach UI, auto-artifacts)      [default = false]
  -h  --help                                Print help information and exit
```

#### Examples

https://github.com/user-attachments/assets/dc9262ee-0478-4eb7-8cc2-935efc062b18

**Convert all Parquet files in a directory to CSV**

```sh
transcend admin parquet-to-csv --directory=./working/parquet --outputDir=./working/csv
```

**Limit worker pool concurrency**

```sh
transcend admin parquet-to-csv --directory=./working/parquet --outputDir=./working/csv --concurrency=4
```

**Viewer mode - non-interactive dashboard**

```sh
transcend admin parquet-to-csv --directory=./working/parquet --outputDir=./working/csv --viewerMode
```

**Clear output directory before writing**

```sh
transcend admin parquet-to-csv --directory=./working/parquet --outputDir=./working/csv --clearOutputDir
```

**Run with all options**

```sh
transcend admin parquet-to-csv \
  --directory=./working/parquet \
  --outputDir=./working/csv \
  --concurrency=2 \
  --viewerMode=false \
  --clearOutputDir
```

**Default output directory (writes next to each input file)**

```sh
transcend admin parquet-to-csv --directory=./working/parquet
```

### `transcend migration sync-ot`

```txt
USAGE
  transcend migration sync-ot [--hostname value] [--oneTrustAuth value] [--source oneTrust|file] [--transcendAuth value] [--transcendUrl value] [--file value] [--resource assessments] [--dryRun] [--debug]
  transcend migration sync-ot --help

Pulls resources from a OneTrust and syncs them to a Transcend instance. For now, it only supports retrieving OneTrust Assessments.

This command can be helpful if you are looking to:
- Pull resources from your OneTrust account.
- Migrate your resources from your OneTrust account to Transcend.

OneTrust authentication requires an OAuth Token with scope for accessing the assessment endpoints.
If syncing the resources to Transcend, you will also need to generate an API key on the Transcend Admin Dashboard.

FLAGS
     [--hostname]       The domain of the OneTrust environment from which to pull the resource
     [--oneTrustAuth]   The OAuth access token with the scopes necessary to access the OneTrust Public APIs
     [--source]         Whether to read the assessments from OneTrust or from a file                                                                                                                                       [oneTrust|file, default = oneTrust]
     [--transcendAuth]  The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Assessments"
     [--transcendUrl]   URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcendUrl may be omitted if it is exported. [default = https://api.transcend.io]
     [--file]           Path to the file to pull the resource into. Must be a json file!
     [--resource]       The resource to pull from OneTrust. For now, only assessments is supported                                                                                                                         [assessments, default = assessments]
     [--dryRun]         Whether to export the resource to a file rather than sync to Transcend                                                                                                                             [default = false]
     [--debug]          Whether to print detailed logs in case of error                                                                                                                                                    [default = false]
  -h  --help            Print help information and exit
```

#### Authentication

In order to use this command, you will need to generate a OneTrust OAuth Token with scope for accessing the following endpoints:

- [GET /v2/assessments](https://developer.onetrust.com/onetrust/reference/getallassessmentbasicdetailsusingget)
- [GET /v2/assessments/{assessmentId}/export](https://developer.onetrust.com/onetrust/reference/exportassessmentusingget)
- [GET /risks/{riskId}](https://developer.onetrust.com/onetrust/reference/getriskusingget)
- [GET /v2/Users/{userId}](https://developer.onetrust.com/onetrust/reference/getuserusingget)

To learn how to generate the token, see the [OAuth 2.0 Scopes](https://developer.onetrust.com/onetrust/reference/oauth-20-scopes) and [Generate Access Token](https://developer.onetrust.com/onetrust/reference/getoauthtoken) pages.

#### Examples

**Syncs all assessments from the OneTrust instance to Transcend**

```sh
transcend migration sync-ot \
  --hostname=trial.onetrust.com \
  --oneTrustAuth="$ONE_TRUST_OAUTH_TOKEN" \
  --transcendAuth="$TRANSCEND_API_KEY"
```

**Set dryRun to true and sync the resource to disk (writes out file to ./oneTrustAssessments.json)**

```sh
transcend migration sync-ot \
  --hostname=trial.onetrust.com \
  --oneTrustAuth="$ONE_TRUST_OAUTH_TOKEN" \
  --dryRun \
  --file=./oneTrustAssessments.json
```

**Sync to Transcend by reading from file instead of OneTrust**

```sh
transcend migration sync-ot --source=file --file=./oneTrustAssessments.json --transcendAuth="$TRANSCEND_API_KEY"
```

### `transcend policy activate`

```txt
USAGE
  transcend policy activate (--remote-bundle-name value) [--version value] (--auth value) [--transcend-url value] [--dry-run] [--json] [--debug]
  transcend policy activate --help

Calls the Policy Engine activate endpoint to make an uploaded version live. Addressed by bundle name (resolved to the parent bundle UUID internally). When --version is omitted, activates the latest uploaded version by createdAt. Requires a Transcend API key with Activate Policy scope.

FLAGS
      --remote-bundle-name  Remote Policy Engine bundle name (not the local folder or --name root)
     [--version]            Caller-supplied version label to activate; defaults to the latest uploaded version by createdAt
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Activate Policy"
     [--transcend-url]      URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcend-url may be omitted if it is exported. [default = https://api.transcend.io]
     [--dry-run]            Validate activation without flipping the active version                                                                                                                                             [default = false]
     [--json]               Print the raw JSON API response                                                                                                                                                                     [default = false]
     [--debug/--noDebug]    Include technical error details (underlying API message and stack trace) when a command fails
  -h  --help                Print help information and exit
```

#### Examples

**Activate the latest uploaded version for a bundle**

```sh
transcend policy activate --remote-bundle-name=main --auth="$TRANSCEND_API_KEY"
```

**Activate a specific version label by bundle name**

```sh
transcend policy activate --version=abc123 --remote-bundle-name=main --auth="$TRANSCEND_API_KEY"
```

**Validate activation without flipping the active version**

```sh
transcend policy activate --version=abc123 --remote-bundle-name=main --auth="$TRANSCEND_API_KEY" --dry-run
```

**Omit --auth by exporting TRANSCEND_API_KEY in the environment**

```sh
transcend policy activate --remote-bundle-name=main
```

Requires the **Activate Policy** scope on your API key.

### `transcend policy check`

```txt
USAGE
  transcend policy check [--fix] [--noInteractive] [--json] [<workspace|bundle>]
  transcend policy check --help

Defaults to the policy workspace (`transcend/policy`) and verifies every publishable child directory that contains a `.manifest`. Pass one bundle path to verify a single unit. Validates manifest roots and package coverage, verifies OPA 1.x and Regal, checks or repairs OPA formatting, runs a production-only strict OPA check, treats Regal warnings as failures, and requires non-empty OPA tests. No Transcend API key is needed.

FLAGS
     [--fix]            Apply OPA formatting without running broad Regal fixes [default = false]
     [--noInteractive]  Disable the optional formatting confirmation           [default = false]
     [--json]           Emit stable JSON output and disable prompts            [default = false]
  -h  --help            Print help information and exit

ARGUMENTS
  [workspace|bundle]  Policy workspace or bundle directory (workspace runs every .manifest child) [default = transcend/policy]
```

#### Examples

**Verify every bundle under the default workspace**

```sh
transcend policy check
```

**Verify and format every bundle under the default workspace**

```sh
transcend policy check --fix
```

**Run the verification gate in CI or an editor**

```sh
transcend policy check --noInteractive --json
```

**Verify a single local publish directory**

```sh
transcend policy check transcend/policy/example-bundle --fix
```

With no directory argument, `policy check` verifies every immediate child under the default
workspace (`transcend/policy`) that contains a `.manifest`. Pass one bundle path to verify a
single unit.

### `transcend policy deactivate`

```txt
USAGE
  transcend policy deactivate (--remote-bundle-name value) (--auth value) [--transcend-url value] [--json] [--debug]
  transcend policy deactivate --help

Calls the Policy Engine deactivate endpoint to take the currently active version of a bundle offline, clearing its active version pointer. Addressed by bundle name (resolved to the parent bundle UUID internally). Requires a Transcend API key with Activate Policy scope.

FLAGS
      --remote-bundle-name  Remote Policy Engine bundle name (not the local folder or --name root)
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Activate Policy"
     [--transcend-url]      URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcend-url may be omitted if it is exported. [default = https://api.transcend.io]
     [--json]               Print the raw JSON API response                                                                                                                                                                     [default = false]
     [--debug/--noDebug]    Include technical error details (underlying API message and stack trace) when a command fails
  -h  --help                Print help information and exit
```

#### Examples

**Deactivate the active version of a bundle by name**

```sh
transcend policy deactivate --remote-bundle-name=main --auth="$TRANSCEND_API_KEY"
```

**Print the raw JSON response**

```sh
transcend policy deactivate --remote-bundle-name=main --auth="$TRANSCEND_API_KEY" --json
```

**Omit --auth by exporting TRANSCEND_API_KEY in the environment**

```sh
transcend policy deactivate --remote-bundle-name=main
```

Requires the **Activate Policy** scope on your API key.

### `transcend policy download`

```txt
USAGE
  transcend policy download (--remote-bundle-name value) [--version value] [--output value] (--auth value) [--transcend-url value] [--json] [--debug]
  transcend policy download --help

Resolves a bundle name and optional version label, fetches a short-lived presigned URL from the Policy Engine API, and downloads the compiled OPA bundle tarball (.tar.gz) to disk. When --version is omitted, downloads the currently active version (errors if none is active). With --json, prints metadata and the presigned URL without writing a file. Requires a Transcend API key with View Policy scope.

FLAGS
      --remote-bundle-name  Remote Policy Engine bundle name (not the local folder or --name root)
     [--version]            Caller-supplied version label to download; defaults to the bundle's currently active version
     [--output]             Destination file path for the compiled .tar.gz bundle (defaults to {bundleName}-{version}.tar.gz)
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Policy"
     [--transcend-url]      URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcend-url may be omitted if it is exported. [default = https://api.transcend.io]
     [--json]               Print version metadata and the presigned download URL as JSON without writing a file                                                                                                                [default = false]
     [--debug/--noDebug]    Include technical error details (underlying API message and stack trace) when a command fails
  -h  --help                Print help information and exit
```

#### Examples

**Download the currently active version of a policy bundle**

```sh
transcend policy download --remote-bundle-name=main --auth="$TRANSCEND_API_KEY"
```

**Download a specific compiled policy bundle version to the default path**

```sh
transcend policy download --remote-bundle-name=main --version=2026-06-25 --auth="$TRANSCEND_API_KEY"
```

**Download to an explicit output path**

```sh
transcend policy download \
  --remote-bundle-name=main \
  --version=2026-06-25 \
  --auth="$TRANSCEND_API_KEY" \
  --output=./bundles/main-2026-06-25.tar.gz
```

**Print version metadata and the presigned URL as JSON without writing a file**

```sh
transcend policy download --remote-bundle-name=main --version=2026-06-25 --auth="$TRANSCEND_API_KEY" --json
```

**Omit --auth by exporting TRANSCEND_API_KEY in the environment**

```sh
transcend policy download --remote-bundle-name=main
```

Requires the **View Policy** scope on your API key.

The downloaded artifact is a compiled OPA bundle tarball (`.tar.gz`), not a `.zip`.

### `transcend policy eval`

```txt
USAGE
  transcend policy eval (--package value) [--input value] [--stdin-input] [--format pretty|json|values|bindings|source|raw|discard] [--schema value] [--explain off|notes|fails|full|debug] [--metrics] [--instrument] [--profile] [--timeout value] [--var-values] [--show-builtin-errors] <bundle>
  transcend policy eval --help

Wraps `opa eval` for local policy debugging against one bundle directory. Always loads the directory as a bundle (`-b`) and ignores local `*_test.rego` files (same as check/publish — tests are not shipped to Evaluate). Provide input via `--input` or `--stdin-input` (exactly one). Pass-through flags cover format, schema, explain, metrics, instrument, profile, timeout, var-values, and show-builtin-errors. `-b` and `--ignore` stay owned by the CLI. Exit-on-result flags like OPA `--fail` are omitted: production Evaluate uses the Data API (policy deny is a successful evaluation; missing result is an engine failure), so process exit-on-result is not Evaluate parity. Requires an explicit directory containing a `.manifest`, and the `opa` CLI on PATH. No Transcend API key is needed.

FLAGS
      --package               OPA query path to evaluate (e.g. data.example.result)
     [--input]                Path to a JSON envelope input file (mutually exclusive with --stdin-input)
     [--stdin-input]          Read the input document from stdin (opa eval --stdin-input)                [default = false]
     [--format]               Output format (opa eval --format)                                          [pretty|json|values|bindings|source|raw|discard, default = pretty]
     [--schema]               JSON Schema file or directory for input type-checking (opa eval --schema)
     [--explain]              Explanation mode (opa eval --explain)                                      [off|notes|fails|full|debug]
     [--metrics]              Report evaluation metrics (opa eval --metrics)                             [default = false]
     [--instrument]           Enable instrumentation; implies --metrics (opa eval --instrument)          [default = false]
     [--profile]              Enable performance profiling (opa eval --profile)                          [default = false]
     [--timeout]              Evaluation timeout duration, e.g. 5s (opa eval --timeout)
     [--var-values]           Show variable values with --explain (opa eval --var-values)                [default = false]
     [--show-builtin-errors]  Collect and report built-in errors (opa eval --show-builtin-errors)        [default = false]
  -h  --help                  Print help information and exit

ARGUMENTS
  bundle  Local policy bundle directory containing a .manifest
```

#### Examples

**Evaluate a generic decision query with a local envelope**

```sh
transcend policy eval transcend/policy/example-bundle \
  --package=data.example.result \
  --input=transcend/policy/example-bundle/input.json
```

**Simulate the Permissions API (query + envelope + input schema)**

```sh
transcend policy eval transcend/policy/permissions-bundle \
  --package=data.permissions.purposes \
  --input=transcend/policy/permissions-bundle/input.json \
  --schema=transcend/policy/permissions-bundle/input.schema.json
```

**Pipe an envelope on stdin**

```sh
cat transcend/policy/example-bundle/input.json | transcend policy eval transcend/policy/example-bundle --package=data.example.result --stdin-input
```

The `<bundle>` positional is required (one local publish directory with a `.manifest` per
invocation). Pass `--schema` with the bundle's `input.schema.json` when you want OPA to
type-check `input` (e.g. `transcend/policy/permissions-bundle/input.schema.json`).

### `transcend policy init`

```txt
USAGE
  transcend policy init [--editor] [--skill] [--ci] [--noInteractive] [--dryRun] [--yes] [--json] [<workspace>]
  transcend policy init --help

Probes OPA and Regal, previews one safe transactional plan, and creates an empty multi-bundle workspace with shared Regal config and README. Add bundles with `transcend policy new`. Optional editor, Agent Skill, and validation-only CI setup preserve repository customization. No Transcend credentials are needed.

FLAGS
     [--editor/--noEditor]  Merge strict target-scoped VS Code settings, extensions, and check task
     [--skill/--noSkill]    Install the canonical Policy Engine coding-agent skill
     [--ci/--noCi]          Generate credential-free validation-only GitHub Actions
     [--noInteractive]      Disable prompts and enable optional setup only through explicit flags   [default = false]
     [--dryRun]             Preview changes without applying them                                   [default = false]
     [--yes]                Skip only the final plan confirmation                                   [default = false]
     [--json]               Emit stable JSON output and disable prompts                             [default = false]
  -h  --help                Print help information and exit

ARGUMENTS
  [workspace]  Policy workspace directory [default = transcend/policy]
```

#### Create an empty multi-bundle workspace

```sh
transcend policy init
```

This creates a multi-bundle Policy Engine workspace under `transcend/policy` with shared Regal config (`project.roots: []`) and a README. No bundles or Rego are created — add them with `transcend policy new`.

The interactive checklist selects repository-level VS Code setup, the `transcend-policy-engine` Agent Skill, and credential-free validation-only GitHub Actions by default. VS Code setup recommends the official OPA extension and configures strict Rego v1 formatting.

To give an agent the same policy guidance before initialization, install the standalone skill directly from this repository:

```sh
npx skills add transcend-io/tools --skill transcend-policy-engine
```

#### Preview or choose another directory

```sh
transcend policy init ./policies --dryRun --json
transcend policy init ./policies --editor --skill --ci --noInteractive --yes
```

Non-interactive setup enables only the individual `--editor`, `--skill`, and `--ci` flags passed. There are no setup presets. The complete plan is applied transactionally. Existing or partially initialized policy targets are left unchanged with actionable warnings.

Generated CI pins OPA 1.18.2, Regal 0.42.0, immutable setup action commits, and the current Transcend CLI release. After initialization, the next step is `transcend policy new` to add a bundle from a template.

### `transcend policy lint`

```txt
USAGE
  transcend policy lint [--fix] [--noInteractive] [--json] [<workspace|bundle>]
  transcend policy lint --help

Defaults to the policy workspace (`transcend/policy`) and lints every publishable child directory that contains a `.manifest`. Pass one bundle path to lint a single unit. Verifies OPA 1.x and Regal, checks or repairs OPA formatting, and treats Regal warnings as failures. For the full verification gate (manifest, strict OPA check, and tests), use `transcend policy check`. No Transcend API key is needed.

FLAGS
     [--fix]            Apply OPA formatting without running broad Regal fixes [default = false]
     [--noInteractive]  Disable the optional formatting confirmation           [default = false]
     [--json]           Emit stable JSON output and disable prompts            [default = false]
  -h  --help            Print help information and exit

ARGUMENTS
  [workspace|bundle]  Policy workspace or bundle directory (workspace runs every .manifest child) [default = transcend/policy]
```

#### Examples

**Lint every bundle under the default workspace**

```sh
transcend policy lint
```

**Lint and format every bundle under the default workspace**

```sh
transcend policy lint --fix
```

**Run lint in CI or an editor**

```sh
transcend policy lint --noInteractive --json
```

**Lint a single local publish directory**

```sh
transcend policy lint transcend/policy/example-bundle --fix
```

With no directory argument, `policy lint` lints every immediate child under the default
workspace (`transcend/policy`) that contains a `.manifest`. Pass one bundle path to lint a
single unit. Use `policy check` for the full verification gate.

### `transcend policy new`

```txt
USAGE
  transcend policy new [--name value] [--bundle-dir value] [--template generic|permissions] [--noInteractive] [--dryRun] [--yes] [--json] [<workspace>]
  transcend policy new --help

Adds a publishable bundle directory to an initialized policy workspace. `--name` is the Rego package root; `--bundle-dir` is the local folder basename under the workspace (defaults to `{name}-bundle`). This is not the remote Policy Engine `--remote-bundle-name` used at publish time. Requires `.regal/config.yaml` (run `transcend policy init` first). Creates bundle files, merges the root into Regal config, and updates editor setup when present.

FLAGS
     [--name]           Rego / .manifest package root (not the remote --remote-bundle-name); default folder is {name}-bundle/
     [--bundle-dir]     Local publish folder basename under the workspace (default: {name}-bundle; not --remote-bundle-name)
     [--template]       Bundle template                                                                                       [generic|permissions]
     [--noInteractive]  Disable prompts and require explicit --name and --template                                            [default = false]
     [--dryRun]         Preview changes without applying them                                                                 [default = false]
     [--yes]            Skip only the final plan confirmation                                                                 [default = false]
     [--json]           Emit stable JSON output and disable prompts                                                           [default = false]
  -h  --help            Print help information and exit

ARGUMENTS
  [workspace]  Policy workspace directory [default = transcend/policy]
```

#### Examples

**Add a generic example bundle**

```sh
transcend policy new --template=generic --name=example --yes
```

**Add a permissions bundle**

```sh
transcend policy new --template=permissions --name=permissions --yes
```

**Custom local folder, same package root**

```sh
transcend policy new --template=permissions --name=permissions --bundle-dir=my-bundle --yes
```

**Preview without writing**

```sh
transcend policy new --template=generic --name=myapp --dryRun --json
```

Requires an initialized workspace (`transcend policy init` first). Naming triad:

- `--name` — Rego / `.manifest` package root (default local folder: `{name}-bundle/`)
- `--bundle-dir` — local publish directory basename under the workspace only
- `--remote-bundle-name` (on `policy publish`) — remote Policy Engine name; unrelated to the local folder

The positional argument is the **workspace** (default `transcend/policy`).

### `transcend policy bundles`

```txt
USAGE
  transcend policy bundles (--auth value) [--transcend-url value] [--limit value] [--offset value] [--json] [--debug]
  transcend policy bundles --help

Lists policy bundles registered for the authenticated organization. Requires a Transcend API key with View Policy scope.

FLAGS
      --auth              The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Policy"
     [--transcend-url]    URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcend-url may be omitted if it is exported. [default = https://api.transcend.io]
     [--limit]            Maximum number of bundles to return (1-100)                                                                                                                                                         [default = 50]
     [--offset]           Number of records to skip before returning results                                                                                                                                                  [default = 0]
     [--json]             Print the raw JSON API response                                                                                                                                                                     [default = false]
     [--debug/--noDebug]  Include technical error details (underlying API message and stack trace) when a command fails
  -h  --help              Print help information and exit
```

#### Examples

**List policy bundles for the current organization**

```sh
transcend policy bundles --auth="$TRANSCEND_API_KEY"
```

**Fetch the next page using offset pagination**

```sh
transcend policy bundles --auth="$TRANSCEND_API_KEY" --offset=50
```

**Omit --auth by exporting TRANSCEND_API_KEY in the environment**

```sh
transcend policy bundles
```

Requires the **View Policy** scope on your API key.

### `transcend policy publish`

```txt
USAGE
  transcend policy publish (--remote-bundle-name value) (--auth value) [--transcend-url value] [--version value] [--description value] [--json] [--yes] [--debug] <bundle>
  transcend policy publish --help

Packages `.manifest` and `.rego` policy files from one local bundle directory into a tarball and uploads it to Transcend. Requires an explicit directory containing a `.manifest`. Creates the bundle on first upload, then appends immutable versions. Requires the `opa` CLI on PATH (for `opa check` and `opa build` validation) and a Transcend API key with Manage Policy scope.

FLAGS
      --remote-bundle-name  Remote Policy Engine bundle name (not the local folder or --name root)
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "Manage Policy"
     [--transcend-url]      URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcend-url may be omitted if it is exported. [default = https://api.transcend.io]
     [--version]            Version label (defaults to {bundleName}-yyyy-mm-dd-hh-mm-ss)
     [--description]        Optional description for the uploaded version
     [--json]               Print the raw JSON API response                                                                                                                                                                     [default = false]
     [--yes]                Skip the "create new bundle" confirmation (for CI/non-interactive use)                                                                                                                              [default = false]
     [--debug/--noDebug]    Include technical error details (underlying API message and stack trace) when a command fails
  -h  --help                Print help information and exit

ARGUMENTS
  bundle  Local policy bundle directory containing a .manifest
```

#### Examples

**Publish a local policy bundle as the main bundle**

```sh
transcend policy publish transcend/policy/example-bundle --remote-bundle-name=main --auth="$TRANSCEND_API_KEY"
```

**Publish with an explicit version label and description**

```sh
transcend policy publish transcend/policy/example-bundle \
  --remote-bundle-name=main \
  --auth="$TRANSCEND_API_KEY" \
  --version=2026-06-25 \
  --description="Quarterly policy update"
```

**Publish to the US-hosted Transcend API**

```sh
transcend policy publish transcend/policy/example-bundle \
  --remote-bundle-name=common \
  --auth="$TRANSCEND_API_KEY" \
  --transcend-url=https://api.us.transcend.io
```

**Publish the Permissions API bundle (fixed remote name)**

```sh
transcend policy publish transcend/policy/permissions-bundle \
  --remote-bundle-name=permissions \
  --auth="$TRANSCEND_API_KEY"
```

**Omit --auth by exporting TRANSCEND_API_KEY in the environment**

```sh
transcend policy publish transcend/policy/example-bundle --remote-bundle-name=main
```

`--remote-bundle-name` is the remote Policy Engine name (not the local folder). The `<bundle>`
positional is the local publish directory containing a `.manifest`.

Requires the **Manage Policy** scope on your API key.

### `transcend policy test`

```txt
USAGE
  transcend policy test [--format pretty|json|gobench] [--verbose] [--run value] [--coverage] [--threshold value] [--timeout value] [--var-values] [--explain notes|fails|full|debug] [--schema value] [--exit-zero-on-skipped] [<workspace|bundle>]
  transcend policy test --help

Defaults to the policy workspace (`transcend/policy`) and runs `opa test -b --fail-on-empty` for every child directory that contains a `.manifest`. Pass one bundle path to test a single unit. Pass-through flags cover format, verbose, run, coverage, threshold, timeout, var-values, explain, schema, and exit-zero-on-skipped; `-b` and `--fail-on-empty` stay owned by the CLI. Requires the `opa` CLI on PATH. No Transcend API key is needed.

FLAGS
     [--format]                Output format (opa test --format)                                            [pretty|json|gobench, default = pretty]
     [--verbose]               Show detailed test results (opa test --verbose)                              [default = false]
     [--run]                   Regex filter for test names (opa test --run)
     [--coverage]              Report coverage (opa test --coverage)                                        [default = false]
     [--threshold]             Fail when coverage is below this % (requires --coverage)
     [--timeout]               Test timeout duration, e.g. 5s (opa test --timeout)
     [--var-values]            Show variable values in failures (opa test --var-values)                     [default = false]
     [--explain]               Explanation mode (opa test --explain)                                        [notes|fails|full|debug]
     [--schema]                JSON Schema file or directory for input type-checking (opa test --schema)
     [--exit-zero-on-skipped]  Exit 0 when all matching tests are skipped (opa test --exit-zero-on-skipped) [default = false]
  -h  --help                   Print help information and exit

ARGUMENTS
  [workspace|bundle]  Policy workspace or bundle directory (workspace runs every .manifest child) [default = transcend/policy]
```

#### Examples

**Run tests for every bundle under the default workspace**

```sh
transcend policy test
```

**Filter tests and emit JSON**

```sh
transcend policy test --format=json --run=test_allows --verbose
```

**Fail CI when coverage is below a threshold**

```sh
transcend policy test --coverage --threshold=80
```

**Test a single local publish directory**

```sh
transcend policy test transcend/policy/example-bundle
```

With no directory argument, `policy test` runs every immediate child under the default workspace
(`transcend/policy`) that contains a `.manifest`. Pass one bundle path to test a single unit.

### `transcend policy versions`

```txt
USAGE
  transcend policy versions (--remote-bundle-name value) (--auth value) [--transcend-url value] [--limit value] [--after value] [--json] [--debug]
  transcend policy versions --help

Resolves a bundle name to its UUID and lists uploaded versions. Requires a Transcend API key with View Policy scope.

FLAGS
      --remote-bundle-name  Remote Policy Engine bundle name (not the local folder or --name root)
      --auth                The Transcend API key. Defaults to the TRANSCEND_API_KEY environment variable when set, so --auth may be omitted if it is exported. Requires scopes: "View Policy"
     [--transcend-url]      URL of the Transcend backend. Use https://api.us.transcend.io for US hosting. Defaults to the TRANSCEND_API_URL environment variable when set, so --transcend-url may be omitted if it is exported. [default = https://api.transcend.io]
     [--limit]              Maximum number of versions to return (1-100)                                                                                                                                                        [default = 50]
     [--after]              Opaque cursor from a previous response pageInfo.endCursor
     [--json]               Print the raw JSON API response                                                                                                                                                                     [default = false]
     [--debug/--noDebug]    Include technical error details (underlying API message and stack trace) when a command fails
  -h  --help                Print help information and exit
```

#### Examples

**List versions for a policy bundle**

```sh
transcend policy versions --remote-bundle-name=main --auth="$TRANSCEND_API_KEY"
```

**Fetch the next page of versions using an after cursor**

```sh
transcend policy versions --remote-bundle-name=main --auth="$TRANSCEND_API_KEY" --after="$POLICY_VERSION_CURSOR"
```

**Omit --auth by exporting TRANSCEND_API_KEY in the environment**

```sh
transcend policy versions --remote-bundle-name=main
```

Requires the **View Policy** scope on your API key.

<!-- COMMANDS_END -->

## Proxy usage

If you are trying to use the CLI inside a corporate firewall and need to send traffic through a proxy, you can do so via the `http_proxy` environment variable,with a command like `http_proxy=http://localhost:5051 transcend inventory pull --auth=$TRANSCEND_API_KEY`.

## Using non-primary Sombra

By default, if a CLI command has to call a Sombra endpoint, the primary Sombra gateway on the account will be used. If the primary Sombra is self hosted, you will need to provide the --sombraAuth variable.

If you want to use a non-primary Sombra, you can specify the environment variable `SOMBRA_URL` e.g. `SOMBRA_URL="https://multi-tenant.sombra.us.transcend.io"` and that Sombra will be used instead.

To associate a data silo with a specific configured Sombra instance in `transcend.yml`, set optional `sombra-id` on the data silo (the configured Sombra UUID). `transcend inventory pull --resources=dataSilos` writes this field when present; `transcend inventory push` updates it when set. Omitting `sombra-id` on push leaves the existing association unchanged.
