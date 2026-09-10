const { calculate, RATES } = require('../services/stampDutyService');

describe('stampDutyService.calculate', () => {
  test('computes 6% duty and 1% registration for Delhi', () => {
    const result = calculate(1000000, 'Delhi', 'Residential');
    expect(result.duty).toBe(60000);
    expect(result.registrationFee).toBe(10000);
    expect(result.dutyFormatted).toMatch(/60,000/);
    expect(result.registrationFeeFormatted).toMatch(/10,000/);
    expect(result.note).toContain('Delhi');
  });

  test('uses the rate table for Maharashtra', () => {
    expect(RATES.Maharashtra.dutyRate).toBe(0.06);
    const result = calculate(2500000, 'Maharashtra', 'Commercial');
    expect(result.duty).toBe(150000);
    expect(result.registrationFee).toBe(25000);
    expect(result.propertyType).toBe('Commercial');
  });

  test('rejects unknown states', () => {
    expect(() => calculate(1000, 'Goa', 'Residential')).toThrow(/No stamp duty table/);
  });

  test('rejects non-positive values', () => {
    expect(() => calculate(0, 'Delhi', 'Residential')).toThrow(/positive number/);
  });
});
