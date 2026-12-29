import { buildRouteMap } from '@stricli/core';

import { testCommand } from './test/command.js';

export const auditorRoutes = buildRouteMap({
  routes: {
    test: testCommand,
  },
  docs: {
    brief: 'Test your websites with the Web Auditor',
  },
});
