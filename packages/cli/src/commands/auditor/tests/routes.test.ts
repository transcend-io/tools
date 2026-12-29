import { run } from '@stricli/core';
import { describe, expect, it } from 'vitest';

import { app } from '../../../app.js';
import { buildContextForTest } from '../../../lib/tests/helpers/buildContextForTest.js';

describe('auditor routes', () => {
  it('registers the test command in command help', async () => {
    const context = buildContextForTest({ exitBehavior: 'record', stdinIsTTY: false });

    await run(app, ['auditor', '--help'], context);

    const output = `${context.stdout}\n${context.stderr}`;
    expect(output).toContain('test');
    expect(output).toContain('Run Web Auditor tests defined in transcend.yml');
  });

  it('documents the test flags in command help', async () => {
    const context = buildContextForTest({ exitBehavior: 'record', stdinIsTTY: false });

    await run(app, ['auditor', 'test', '--help'], context);

    const output = `${context.stdout}\n${context.stderr}`;
    expect(output).toContain('--file');
    expect(output).toContain('--title');
    expect(output).toContain('--concurrency');
    expect(output).toContain('--timeoutMinutes');
    expect(output).toContain('--reportFile');
  });
});
