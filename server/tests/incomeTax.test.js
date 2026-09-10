const { calculate, SLABS, normalizeFinancialYear } = require('../services/incomeTaxService');

describe('incomeTaxService.calculate', () => {
  test('old regime FY2025-26: 10L income applies standard deduction and slabs', () => {
    const result = calculate(1000000, 'old', 'FY2025-26');
    expect(result.taxableIncome).toBe(950000);
    expect(result.tax).toBe(102500);
    expect(result.cess).toBe(4100);
    expect(result.total).toBe(106600);
    expect(result.taxFormatted).toMatch(/1,02,500/);
    expect(result.totalFormatted).toMatch(/1,06,600/);
    expect(result.note).toMatch(/Estimate only/);
  });

  test('old regime applies 80C (capped), 80D and HRA', () => {
    const result = calculate(1000000, 'old', 'FY2025-26', {
      section80C: 200000,
      section80D: 25000,
      hra: 50000,
    });
    // std 50k + 80C cap 1.5L + 80D 25k + HRA 50k = 275k → taxable 725000
    expect(result.taxableIncome).toBe(725000);
    // 0–2.5L nil + 2.5–5L 12500 + 5–7.25L 45000 = 57500
    expect(result.tax).toBe(57500);
    expect(result.cess).toBe(2300);
    expect(result.total).toBe(59800);
  });

  test('new regime FY2025-26 ignores 80C/80D/HRA and uses new slabs', () => {
    const withDeductions = calculate(1500000, 'new', 'FY2025-26', {
      section80C: 150000,
      section80D: 25000,
      hra: 80000,
    });
    const without = calculate(1500000, 'new', 'FY2025-26');
    expect(withDeductions.taxableIncome).toBe(without.taxableIncome);
    expect(withDeductions.taxableIncome).toBe(1425000);
    // 4–8L 20k + 8–12L 40k + 12–14.25L 33750 = 93750
    expect(withDeductions.tax).toBe(93750);
    expect(withDeductions.cess).toBe(3750);
    expect(withDeductions.total).toBe(97500);
  });

  test('new regime rebate zeros tax when taxable income is within the limit', () => {
    const result = calculate(800000, 'new', 'FY2025-26');
    expect(result.taxableIncome).toBe(725000);
    expect(result.tax).toBe(0);
    expect(result.cess).toBe(0);
    expect(result.total).toBe(0);
  });

  test('unknown year falls back to the default table', () => {
    expect(normalizeFinancialYear('2025-26')).toBe('FY2025-26');
    const known = calculate(1500000, 'new', 'FY2025-26');
    const unknown = calculate(1500000, 'new', 'FY2099-00');
    expect(unknown.financialYear).toBe('default');
    expect(unknown.total).toBe(known.total);
  });

  test('slab table is keyed by year and regime so rates can be swapped', () => {
    expect(SLABS['FY2025-26'].new.slabs[0].upTo).toBe(400000);
    expect(SLABS['FY2024-25'].new.slabs[0].upTo).toBe(300000);
    const fy24 = calculate(1500000, 'new', 'FY2024-25');
    const fy25 = calculate(1500000, 'new', 'FY2025-26');
    expect(fy24.tax).not.toBe(fy25.tax);
  });

  test('rejects negative income and unknown regime', () => {
    expect(() => calculate(-1, 'old', 'FY2025-26')).toThrow(/non-negative/);
    expect(() => calculate(100, 'hybrid', 'FY2025-26')).toThrow(/old.*new/);
  });
});
