const { calculateLiability, RATE_SLABS } = require('../services/gstService');

describe('gstService.calculateLiability', () => {
  test('computes output tax and net payable at 18%', () => {
    const result = calculateLiability(100000, 18, 5000);
    expect(result.outputTax).toBe(18000);
    expect(result.inputTaxCredit).toBe(5000);
    expect(result.netPayable).toBe(13000);
    expect(result.outputTaxFormatted).toMatch(/18,000/);
    expect(result.netPayableFormatted).toMatch(/13,000/);
  });

  test('accepts decimal rate slabs and uses the exported RATE_SLABS table', () => {
    expect(RATE_SLABS).toEqual([5, 12, 18, 28]);
    const result = calculateLiability(200000, 0.05, 0);
    expect(result.rateSlab).toBe(5);
    expect(result.outputTax).toBe(10000);
    expect(result.netPayable).toBe(10000);
  });

  test('allows net payable to go negative when ITC exceeds output tax', () => {
    const result = calculateLiability(50000, 12, 10000);
    expect(result.outputTax).toBe(6000);
    expect(result.netPayable).toBe(-4000);
    expect(result.note).toMatch(/credit/i);
  });

  test('rejects unknown rate slabs and negative values', () => {
    expect(() => calculateLiability(1000, 9, 0)).toThrow(/5\/12\/18\/28/);
    expect(() => calculateLiability(-1, 18, 0)).toThrow(/non-negative/);
    expect(() => calculateLiability(1000, 18, -10)).toThrow(/Input tax credit/);
  });
});
