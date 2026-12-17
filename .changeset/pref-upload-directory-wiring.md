---
'@transcend-io/cli': minor
---

Opt-in directory-based preference uploads with worker pool, schema config, and chunked CSV handling. Single-file `--file` uploads keep the legacy interactive mapper.

## Behavior changes for existing `--directory` users

If you already upload with `--directory` and change nothing, your commands keep working, but review these differences:

- **No schema yet, no pool:** when no `configure-preference-upload` config exists and `--regenerate` is not passed, each file falls back to the legacy per-file interactive upload with a deprecation warning, instead of exiting. Once a config exists (or with `--regenerate`), directory runs use the worker pool.
- **`--concurrency` changed meaning:** it previously set the number of in-process uploads (default 10). It now sets the number of worker processes (default: your CPU core count), and each process runs up to `--uploadConcurrency` uploads at once (default 25). An unchanged command can therefore send substantially more API traffic and hit rate limits sooner. Lower `--concurrency` or `--uploadConcurrency` to stay near your previous traffic.
- **Auto-chunking is on by default:** pool runs split CSVs larger than `--chunkSizeMB` (default 11 MB) into `<name>_chunk_*.csv` files written next to your originals. Originals stay on disk and are not uploaded. Pass `--chunkSizeMB 0` to disable chunking.

Receipts stay where they were: the default receipts folder remains `./receipts` unless you pass `--receiptFileDir`.

## Migrating

1. Run `transcend consent configure-preference-upload` once to create the schema config, or pass `--regenerate` on the upload command, so directory runs use the worker pool instead of the legacy fallback.
2. Check your `--concurrency` and `--uploadConcurrency` values against the new meaning above.
3. Confirm `--receiptFileDir` (default `./receipts`), and pass `--chunkSizeMB 0` if you don't want chunk files written into your input directory.
