import { defineConfig } from 'tsdown';

import sharedConfig from '../../../tsdown.config.mcp.ts';

export default defineConfig([
  {
    ...sharedConfig,
    // `src/transcend-yml/index.ts` is a separate build entry for the `./transcend-yml`
    // export (`dist/transcend-yml/index.mjs`); tsdown does not infer that from package.json.
    entry: ['src/index.ts', 'src/transcend-yml/index.ts'],
  },
  {
    ...sharedConfig,
    // `src/ui/index.ts` is a browser-only entry, published as the `./ui` subpath so
    // view code never resolves through the Node-only root barrel.
    //
    // A separate build because `tsconfig.json` excludes `src/ui/**`, and on
    // TypeScript 7.0 declarations come from running `tsgo` on the tsconfig, which
    // only emits files the project includes.
    entry: { 'ui/index': 'src/ui/index.ts' },
    tsconfig: 'tsconfig.ui.json',
    // `tsconfig.ui.json` turns declaration maps off because Vite never emits
    // them; the published subpath still ships one like every other entry.
    dts: { sourcemap: true },
    // Copied rather than bundled: a consuming view imports this from its own
    // stylesheet, so Tailwind reads it as CSS and never as a module.
    copy: [{ from: 'src/ui/theme.css', to: 'dist/ui' }],
  },
]);
