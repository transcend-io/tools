import { describe, expect, it } from 'vitest';

import { ConsentCollectionPrivacySignal, ConsentTrigger } from './consentReceipt.js';

describe('consent receipt enums', () => {
  it('exports ConsentTrigger wire values for record of consent receipts', () => {
    expect(Object.values(ConsentTrigger)).toEqual(['ui', 'api', 'privacy-signal', 'sync']);
  });

  it('exports ConsentCollectionPrivacySignal wire values', () => {
    expect(Object.values(ConsentCollectionPrivacySignal)).toEqual(['GPC', 'DNT']);
  });
});
