const draftGenerationService = require('../services/draftGenerationService');

describe('draftGenerationService', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
    global.fetch = jest.fn();
  });

  afterAll(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  it('falls back to template without calling fetch when GEMINI_API_KEY is unset', async () => {
    const result = await draftGenerationService.generateFromFactsWithAI({
      facts: 'Dishonoured cheque for Rs 50,000.',
      caseContext: { clientName: 'Ravi Kumar', caseNumber: 'CS/101/2026', court: 'Saket Court' },
    });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.provider).toBe('template');
    expect(result.model).toBeNull();
    expect(result.content).toContain('AI-ASSISTED DRAFT');
    expect(result.content).toContain('Dishonoured cheque for Rs 50,000.');
    expect(result.content).toContain('Ravi Kumar');
  });

  it('returns Gemini-generated content and appends review disclaimer when API succeeds', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    process.env.GEMINI_MODEL = 'gemini-2.0-flash';
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: 'IN THE MATTER OF\nDraft prepared from facts.' }],
            },
          },
        ],
      }),
    });

    const result = await draftGenerationService.generateFromFactsWithAI({
      facts: 'Tenant failed to pay rent for 3 months.',
      caseContext: { clientName: 'Sharma Estate', court: 'Delhi High Court' },
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][0]).toContain('gemini-2.0-flash:generateContent');
    expect(result.provider).toBe('gemini');
    expect(result.model).toBe('gemini-2.0-flash');
    expect(result.content).toContain('IN THE MATTER OF');
    expect(result.content).toContain("not a substitute for counsel's judgment");
  });

  it('falls back to template when Gemini returns a non-OK HTTP status', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    global.fetch.mockResolvedValue({ ok: false, status: 429 });

    const result = await draftGenerationService.generateFromFactsWithAI({
      facts: 'Notice for breach of contract.',
      caseContext: null,
    });

    expect(result.provider).toBe('template');
    expect(result.content).toContain('Notice for breach of contract.');
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('falls back to template when Gemini request throws or times out', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const abortErr = new Error('aborted');
    abortErr.name = 'AbortError';
    global.fetch.mockRejectedValue(abortErr);

    const result = await draftGenerationService.generateFromFactsWithAI({
      facts: 'Urgent interim injunction facts.',
      caseContext: null,
    });

    expect(result.provider).toBe('template');
    expect(result.content).toContain('Urgent interim injunction facts.');
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('throws 422 for unknown template names', () => {
    expect(() => draftGenerationService.fromTemplate('Unknown template')).toThrow('Unknown template');
  });
});
