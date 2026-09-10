const { calculate, SCHEDULE, DISCLAIMER } = require('../services/courtFeeService');

describe('courtFeeService.calculate', () => {
  test('computes ad valorem civil suit fee with min floor', () => {
    const result = calculate(10000, 'Delhi', 'Civil suit');
    expect(result.mode).toBe('ad_valorem');
    expect(result.fee).toBe(200);
    expect(result.feeFormatted).toMatch(/200/);
    expect(result.note).toBe(DISCLAIMER);
  });

  test('caps ad valorem fee at the schedule maximum', () => {
    const result = calculate(50_000_000, 'Delhi', 'Civil suit');
    expect(result.fee).toBe(75000);
  });

  test('uses flat fee for criminal complaints', () => {
    const result = calculate(0, 'Maharashtra', 'Criminal complaint');
    expect(result.mode).toBe('flat');
    expect(result.fee).toBe(50);
  });

  test('rejects unknown state or suit type', () => {
    expect(() => calculate(1000, 'Goa', 'Civil suit')).toThrow(/No court-fee table/);
    expect(() => calculate(1000, 'Delhi', 'Arbitration')).toThrow(/No court-fee schedule/);
  });

  test('exposes a schedule for every seeded state', () => {
    expect(Object.keys(SCHEDULE).sort()).toEqual(['Delhi', 'Karnataka', 'Maharashtra', 'Uttar Pradesh']);
  });
});
