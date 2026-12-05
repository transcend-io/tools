import * as either from 'fp-ts/lib/Either.js';
import { describe, expect, it } from 'vitest';

import { ConsentManagerInput } from './consentManagerInput.js';

describe('ConsentManagerInput', () => {
  it('decodes reportOnly, experiences and regions', () => {
    const result = ConsentManagerInput.decode({
      reportOnly: true,
      domains: ['example.com'],
      experiences: [
        {
          name: 'EU',
          operator: 'IN',
          viewState: 'QuickOptions',
          onConsentExpiry: 'Prompt',
          regions: [{ country: 'DE' }],
        },
      ],
    });

    expect(either.isRight(result)).toBe(true);
    if (either.isRight(result)) {
      expect(result.right.reportOnly).toBe(true);
    }
  });

  it('rejects a non-boolean reportOnly', () => {
    expect(either.isLeft(ConsentManagerInput.decode({ reportOnly: 'yes' }))).toBe(true);
  });

  it('decodes experience load options with any key', () => {
    const loadOptions = { prompt: '2', notARealOption: 'x' };
    const result = ConsentManagerInput.decode({ experiences: [{ name: 'EU', loadOptions }] });

    expect(either.isRight(result)).toBe(true);
    if (either.isRight(result)) {
      expect(result.right.experiences?.[0]?.loadOptions).toEqual(loadOptions);
    }
  });

  it('rejects an experience load option whose value is not a string', () => {
    const result = ConsentManagerInput.decode({
      experiences: [{ name: 'EU', loadOptions: { prompt: 2 } }],
    });
    expect(either.isLeft(result)).toBe(true);
  });

  it('rejects an unknown experience operator', () => {
    const result = ConsentManagerInput.decode({ experiences: [{ name: 'EU', operator: 'MAYBE' }] });
    expect(either.isLeft(result)).toBe(true);
  });
});
