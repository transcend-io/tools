import { defineConfig } from 'tsdown';

import sharedConfig from '../../tsdown.config.base.ts';

export default defineConfig([
  {
    ...sharedConfig,
    entry: ['src/index.ts'],
  },
  {
    ...sharedConfig,
    entry: { index: 'src/custom-function/index.ts' },
    outDir: 'dist/custom-function',
  },
]);
