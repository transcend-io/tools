---
name: preference-data-upload
description: End-to-end workflow for bulk uploading preference data to the Transcend Preference Store with the CLI. Covers transforming raw files, chunking, column mapping config, test uploads with verification, full production uploads, and error recovery. Use when the user mentions uploading preferences, preference migration, consent data upload, or bulk preference import.
---

# Preference Data Upload

Upload preference data from raw CSV files to the Transcend Preference Store.

```
transform -> chunk -> configure mapping -> test upload -> full upload -> summary
```

## Safety Rules

- **Keep customer data out of this repo.** It is public, and `working/` at the repo root is not git-ignored. Create the project directory outside the checkout.
- **Never pass the API key as a flag.** Export `TRANSCEND_API_KEY` so the key stays out of shell history and logs.
- **Get user approval before each real upload.** Show the partition, the row count, and the dry run totals first.
- **Use one receipts directory per partition and batch.** See [Resume a run](#53-resume-a-run) for why.

## Prerequisites

Install the published CLI, or build it from this repo:

```bash
npm install -g @transcend-io/cli

# Or, from the repo root:
pnpm install && pnpm exec turbo run build --filter=@transcend-io/cli
transcend() { node "<absolute-path-to-repo>/packages/cli/dist/bin/cli.mjs" "$@"; }
```

Do not use `pnpm -F @transcend-io/cli start`. It runs from `packages/cli`, so relative paths resolve to the wrong place.

Set these variables in every shell that runs the commands below:

```bash
export TRANSCEND_API_KEY="<api-key>"
export TRANSCEND_API_URL="https://api.us.transcend.io" # EU-hosted: https://api.transcend.io
export PARTITION="<partition-id>"
export PROJECT="<absolute-path-outside-the-repo>/<project-name>"
```

The API key needs these scopes:

| Scope                                     | Configure | Upload | Verify |
| ----------------------------------------- | --------- | ------ | ------ |
| `View Preference Store Settings`          | Yes       | Yes    | Yes    |
| `View Identity Verification Settings`     | Yes       | Yes    | Yes    |
| `View Managed Consent Database Admin API` |           | Yes    | Yes    |
| `Modify User Stored Preferences`          |           | Yes    |        |

For self-hosted Sombra, also pass `--sombraAuth` to the upload and verify commands.

If a flag here does not match the CLI, trust `transcend consent upload-preferences --help`.

## Phase 1: Transform Raw Data

### 1.1 Set up the project directory

```
$PROJECT/
├── raw/                  # Original files (never modify)
├── exclusions/           # Block or suppression lists
├── transform.py          # or transform.ts
├── output/
│   ├── full/batch_a/     # Transform output, before chunking
│   ├── full/batch_b/     # Second pass, only if timestamps are split
│   ├── batch_a/          # Chunks to upload first
│   ├── batch_b/          # Chunks to upload second
│   ├── all_chunks/       # Symlinks to every chunk, for the config scan
│   ├── test/             # Small sample for the test upload
│   └── preference-upload-schema.json   # Written in Phase 3
└── receipts/             # Upload receipts and combined logs
```

### 1.2 Ask the user

- **Source files**: What are the input files and their columns?
- **Identifiers**: Which columns identify a person (email, phone, customer ID)? Which are unique in the Preference Store?
- **Purposes and preferences**: Which columns map to which purposes or preference topics?
- **Timestamp**: Which column records when the preference was last updated, and in which time zone?
- **Exclusions**: Is there a block or suppression list?
- **Split timestamps**: Does any record have several consent dates that need separate uploads?
- **Duplicates**: When one person has several rows, which row wins? Default: the latest timestamp.

### 1.3 Write the transform script

The script must:

1. Read every column as a string (`dtype=str` in pandas) to preserve leading zeros and IDs.
2. Normalize identifiers and the exclusion list the same way (trim, and lowercase emails). Then remove excluded people.
3. Clean placeholder values such as `[none]`.
4. Drop and count rows that have no unique identifier or no valid timestamp. One such row fails its whole file during upload.
5. Write timestamps as ISO 8601 with a time zone, for example `2024-05-01T00:00:00Z`. A date-time without a zone is read in the local time zone of the machine.
6. Merge records for the same person across sources.
7. Deduplicate (see below).
8. Split rows with several consent dates: earliest date in `batch_a`, later date in `batch_b`.
9. Write `output/full/batch_a/batch_a.csv` and, if needed, `output/full/batch_b/batch_b.csv`. Use the same columns in every file.
10. Print row counts for each step, and assert that no excluded person remains.

Example output columns:

```
email, phone, customerId, country, <purpose>_subscribed, timestamp
```

Use `True`, `False`, or an empty string for purpose values. An empty string means no preference, and the upload omits that purpose.

If a column maps to a preference topic, the same row also needs a `True` or `False` value for the parent purpose. Otherwise the file fails.

**Deduplicate on the primary key.** The uploader keys each row by its first non-empty unique identifier. It checks `email` first, then the other unique identifiers in alphabetical order. When two rows in one file share that key:

- Identical rows: the uploader skips the second row.
- Different rows: the uploader sends both. It logs `Duplicate primary key` and adds an `___<row index>` suffix in the receipts.

Do not depend on the second case. Requests run in parallel, so the upload order is not guaranteed. Keep one row per person in each batch.

### 1.4 Run and verify counts

```bash
cd "$PROJECT" && python3 transform.py
```

Reconcile the output with the source counts. Explain every difference: exclusions, dropped rows, merged duplicates, and `batch_b` splits.

## Phase 2: Chunk Large Files

The uploader runs one worker process per file, so chunks allow parallel uploads. Skip `batch_b` if it does not exist.

```bash
transcend admin chunk-csv --directory "$PROJECT/output/full/batch_a" --outputDir "$PROJECT/output/batch_a" --viewerMode
transcend admin chunk-csv --directory "$PROJECT/output/full/batch_b" --outputDir "$PROJECT/output/batch_b" --viewerMode
```

Chunks are about 10MB by default (`--chunkSizeMB`) and are named `batch_a_chunk_0001.csv`. A rerun replaces earlier chunks of the same source file.

Verify the counts before you continue. Count CSV records, not lines, because quoted fields can contain newlines:

```bash
count_rows() {
  python3 -c '
import csv, glob, sys
total = 0
for path in glob.glob(sys.argv[1] + "/*.csv"):
    with open(path, newline="") as f:
        total += sum(1 for _ in csv.DictReader(f))
print(sys.argv[1], total)' "$1"
}
for dir in full/batch_a batch_a full/batch_b batch_b; do count_rows "$PROJECT/output/$dir"; done
```

Each chunk directory must match its `full/` directory. Do not upload until they match.

Link every chunk into one directory for the config scan, and write a 100-row test file:

```bash
mkdir -p "$PROJECT/output/all_chunks" "$PROJECT/output/test"
find "$PROJECT/output/batch_a" "$PROJECT/output/batch_b" -name '*_chunk_*.csv' \
  -exec ln -sf {} "$PROJECT/output/all_chunks/" \;

python3 -c '
import csv, itertools, sys
with open(sys.argv[1], newline="") as src, open(sys.argv[2], "w", newline="") as dst:
    csv.writer(dst).writerows(itertools.islice(csv.reader(src), 101))' \
  "$PROJECT/output/batch_a/batch_a_chunk_0001.csv" "$PROJECT/output/test/test_100.csv"
```

Add rows for the corner cases that the user wants to check.

## Phase 3: Configure the Column Mapping

### 3.1 Run the interactive config

This command needs an interactive terminal. Ask the user to run it, and tell them which answers to pick:

```bash
transcend consent configure-preference-upload --directory "$PROJECT/output/all_chunks"
```

| Step | Prompt                | Answer                                                                      |
| ---- | --------------------- | --------------------------------------------------------------------------- |
| 1    | Identifier columns    | Every column that identifies a person                                       |
| 2    | Identifier names      | The matching Transcend identifier. At least one must be unique              |
| 3    | Timestamp column      | The last-updated column. `[NONE]` stamps each record with the upload time   |
| 4    | Purpose columns       | Every purpose and preference topic column                                   |
| 5    | Locale and birth date | Optional. Pick `(none)` if the data has neither                             |
| 6    | Purpose values        | Opted in, opted out, or null for each value. Check each suggested default   |
| 7    | Metadata columns      | Columns to store as metadata. The CLI ignores the columns you do not select |

Empty strings and values such as `null`, `none`, and `n/a` map to null automatically.

The command writes `preference-upload-schema.json` to the parent of `--directory`. Here that is `$PROJECT/output/`. The upload command looks in the parent of its own `--directory`, so `test`, `batch_a`, and `batch_b` all share this file. For any other layout, pass `--schemaFilePath` to both commands.

A rerun keeps existing mappings. To start over, move the old file away first.

### 3.2 Validate the config

Read `preference-upload-schema.json` and check these keys:

- `columnToIdentifier`: correct names, and `isUniqueOnPreferenceStore` is `true` for at least one
- `timestampColumn`: the correct column
- `columnToPurposeName`: the correct purpose or preference, and a correct `valueMapping` for every value
- `columnToMetadata` and `columnsToIgnore`: every other column is in the intended list
- `localeColumn` and `birthDateColumn`: set only if the data has them

Show the mapping to the user and get their confirmation. A reversed `valueMapping` opts people in against their choice.

## Phase 4: Test Upload

### 4.1 Dry run

The command uploads every CSV in `--directory`, so `test/` must contain only the test file.

```bash
transcend consent upload-preferences \
  --partition "$PARTITION" \
  --directory "$PROJECT/output/test" \
  --receiptFileDir "$PROJECT/receipts/test" \
  --skipWorkflowTriggers \
  --viewerMode \
  --dryRun
```

`--viewerMode` turns off the interactive dashboard, so agents can run the command.

If the command warns `No config file found`, stop it. It has fallen back to the legacy interactive upload.

Check the totals in the `All done` line:

- `PendingSafe` + `PendingConflicts` + `Skipped` equals the number of rows.
- `Skipped` counts identical duplicates and records that already match the store.
- `PendingConflicts` counts rows that disagree with an existing record. The upload overwrites those records unless you pass `--skipConflictUpdates`. Ask the user which one they want.

### 4.2 Upload the test file

After the user approves, run the same command without `--dryRun`.

### 4.3 Verify the records

Pick people who cover each case: opted in, opted out, mixed, empty value, metadata present, and each data source. Pull their records:

```bash
transcend consent pull-consent-preferences \
  --partition "$PARTITION" \
  --identifiers "email:user1@example.com,email:user2@example.com" \
  --noShouldChunk \
  --file "$PROJECT/output/verify.csv"
```

Keep `--noShouldChunk`. The default mode adds timestamp filters, and the API does not allow those together with identifier filters. If the command writes no file, it found no matching records.

Compare `verify.csv` with the source rows:

- Each purpose column has the expected `true` or `false`.
- A purpose with an empty source value is blank, not `false`. It can hold a value if the person already had a record.
- Identifiers, metadata, and `timestamp` match the source.

For a visual check, build Admin Dashboard links. The filter must be URL-encoded JSON:

```bash
python3 -c '
import json, sys, urllib.parse
partition, name, value = sys.argv[1:]
filters = {"partition": partition, "identifiers": [{"name": name, "value": value}]}
print("https://app.transcend.io/preference-store/user-preferences?filters=" + urllib.parse.quote(json.dumps(filters)))' \
  "$PARTITION" email user1@example.com
```

Show the results to the user. Get their approval before the full upload.

## Phase 5: Full Upload

### 5.1 Choose the flags

| Flag                        | Default            | When to use it                                                                                                            |
| --------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `--skipWorkflowTriggers`    | Off                | Use for bulk imports, unless the user wants a workflow to run for each record                                             |
| `--skipExistingRecordCheck` | Off                | Use only for the first load into an empty partition. It is much faster, but it turns off conflict and no-change detection |
| `--skipConflictUpdates`     | Off                | Use to keep existing records when they disagree with the file. It has no effect with `--skipExistingRecordCheck`          |
| `--sourceSystem`            | Server default     | Use to label where the data came from (max 128 characters)                                                                |
| `--mergeRecordsOnConflict`  | Server default, on | Pass `--noMergeRecordsOnConflict` to stop merges when an identifier already belongs to another record                     |
| `--forceTriggerWorkflows`   | Off                | Rare. Every row must already have a record, so do not combine it with `--skipExistingRecordCheck`                         |
| `--chunkSizeMB`             | `11`               | Pass `0` for files that you already chunked                                                                               |
| `--concurrency`             | CPU cores          | Worker processes, at most one per file                                                                                    |
| `--uploadConcurrency`       | `25`               | Parallel requests per worker                                                                                              |
| `--maxChunkSize`            | `25`               | Records per request                                                                                                       |

Maximum records in flight = `concurrency` x `uploadConcurrency` x `maxChunkSize`. With 10 workers and the defaults, that is 6,250.

### 5.2 Run the upload

This example is for a first load into an empty partition. For any other load, remove `--skipExistingRecordCheck` and do a dry run first.

```bash
upload_batch() {
  transcend consent upload-preferences \
    --partition "$PARTITION" \
    --directory "$PROJECT/output/$1" \
    --receiptFileDir "$PROJECT/receipts/$1" \
    --skipExistingRecordCheck \
    --skipWorkflowTriggers \
    --chunkSizeMB 0 \
    --viewerMode
}

upload_batch batch_a
```

Check the `batch_a` results and fix its errors. Then upload the later timestamps:

```bash
upload_batch batch_b
```

Do not run the two batches at the same time. `batch_b` must land after `batch_a`. Do not pass `--skipExistingRecordCheck` for `batch_b` if you need conflict detection against `batch_a`.

### 5.3 Resume a run

To resume, run the same command again with the same `--receiptFileDir`. The uploader skips records that the receipts mark as successful, and it retries the failed ones. After a crash it can resend a few recent records, because it saves progress about every 1,000 records (`--uploadLogInterval`).

Receipts are matched by CSV file name only: `<receiptFileDir>/<csv name>-receipts.json`. They do not record the partition or the file contents. This causes two traps:

- **Another partition**: old receipts make the uploader skip people who were never uploaded there. Use a new receipts directory.
- **Changed CSV data**: people already marked successful keep their old values. Use a new receipts directory to upload the corrected rows.

The default receipts directory is `./receipts` in the current directory, so always pass `--receiptFileDir`.

## Phase 6: Fix Errors

| File                                   | Contents                         |
| -------------------------------------- | -------------------------------- |
| `<receiptFileDir>/failing-updates.csv` | Every failed record. Start here  |
| `<receiptFileDir>/combined-errors.log` | Errors from all workers          |
| `<receiptFileDir>/combined-warns.log`  | Warnings, such as duplicate keys |
| `<receiptFileDir>/combined-info.log`   | Progress messages                |
| `<receiptFileDir>/combined-all.log`    | All worker output                |
| `<directory>/logs/worker-<n>.err.log`  | Raw error output from one worker |

The next run clears the worker logs and replaces the combined files. Copy them first if you need them.

| Error                                      | Cause and fix                                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `has no mapping in the config`             | A value or column is not in the config. Rerun Phase 3 on all the chunks                                       |
| `do not have any unique identifier values` | Drop or fix those rows in the transform. The whole file fails until you do                                    |
| `timestamp column ... missing or invalid`  | Fix those timestamps in the transform. The whole file fails until you do                                      |
| `Invalid email format`                     | The email has no `@`, or it contains `/`. Fix the source value                                                |
| Status 401 or 403                          | The upload of that file stops. Check the key, its scopes, and that the Preference Store is set up             |
| Status 429 or 5xx                          | The CLI retries up to 5 times, then marks the batch as failed. Lower `--concurrency` or `--uploadConcurrency` |
| Other failed requests                      | The CLI splits the batch in half until it isolates the bad record. Read the message in `failing-updates.csv`  |

After a config fix or a temporary error, resume with the same command. After a data fix, use a new receipts directory.

## Phase 7: Summary

Give the user this summary. Use counts only, with no personal data:

```markdown
# Preference Upload Summary: <project name>

- **Sources**: <files and row counts>
- **Removed**: <count> excluded, <count> without a timestamp or identifier, <count> duplicates
- **Uploaded**: batch_a <count> records in <n> chunks, batch_b <count> records in <n> chunks
- **Failed**: <count> (<reasons>)
- **Mapping**: identifiers <list>, purposes <list>, metadata <list>
- **Flags**: <flags that changed behavior>
- **Verified**: <count> sample records matched the source
- **Follow-ups**: <open items, or none>
```

Then ask the user whether to delete the raw files, chunks, receipts, and logs. They all contain personal data.
