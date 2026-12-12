import { describe, expect, it } from 'vitest';

import { readEventFilters, toApiFilters, validateEventFilters } from './eventFilters.js';

describe('Event filter boundaries', () => {
  it('includes local midnight through the final millisecond of a selected calendar day', () => {
    const filters = { startDate: '2032-08-19', endDate: '2032-08-19' };
    const apiFilters = toApiFilters(filters);

    expect(apiFilters).toEqual({
      startDate: new Date(2032, 7, 19, 0, 0, 0, 0).toISOString(),
      endDate: new Date(2032, 7, 19, 23, 59, 59, 999).toISOString()
    });
    expect(new Date(apiFilters.endDate).getTime() + 1).toBe(new Date(2032, 7, 20, 0, 0, 0, 0).getTime());
    expect(filters).toEqual({ startDate: '2032-08-19', endDate: '2032-08-19' });
  });

  it('preserves exact timestamps and explicit timezone offsets', () => {
    const filters = { startDate: '2032-08-19T15:30:00+05:30', endDate: '2032-08-19T16:30:00.123+05:30' };

    expect(validateEventFilters(filters)).toEqual({});
    expect(toApiFilters(filters)).toEqual(filters);
  });

  it.each(['2031-02-29', '2032-02-30'])('rejects the nonexistent calendar day %s instead of rolling it forward', startDate => {
    expect(validateEventFilters({ startDate })).toHaveProperty('startDate');
  });

  it('omits blank and unsupported parameters while retaining zero-price bounds', () => {
    const filters = readEventFilters(new URLSearchParams({
      name: '  Monsoon  ', venue: '  ', category: '', minPrice: '0', maxPrice: '0', userId: 'ignored'
    }));

    expect(filters).toEqual({ name: 'Monsoon', minPrice: '0', maxPrice: '0' });
    expect(validateEventFilters(filters)).toEqual({});
  });
});
