const aiAssistantService = require('../services/aiAssistantService');

describe('aiAssistantService', () => {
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

  it('summarizes a document using local fallback when GEMINI_API_KEY is unset', async () => {
    const result = await aiAssistantService.summarizeDocument({
      title: 'Notice under Sec 138',
      text: 'Cheque dated 12/05/2026 was dishonoured on 18/05/2026. Notice issued under Section 138 NI Act. Reply due within 15 days of receipt.',
    });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.provider).toBe('fallback');
    expect(result.data.bullets.length).toBeGreaterThan(0);
    expect(result.data.keyDates).toContain('12/05/2026');
    expect(result.data.sections.some((s) => s.includes('138'))).toBe(true);
  });

  it('summarizes a document with Gemini JSON output when configured', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    bullets: ['Cheque dishonoured', 'Demand notice sent'],
                    keyDates: ['12/05/2026'],
                    parties: ['Ravi Kumar'],
                    sections: ['Section 138 NI Act'],
                    actionItems: ['Verify return memo'],
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const result = await aiAssistantService.summarizeDocument({
      title: 'Cheque notice',
      text: 'Sample notice text.',
    });

    expect(result.provider).toBe('gemini');
    expect(result.data.bullets).toEqual(['Cheque dishonoured', 'Demand notice sent']);
    expect(result.data.parties).toEqual(['Ravi Kumar']);
  });

  it('generates hearing prep tasks with due dates computed relative to hearingDate', async () => {
    const result = await aiAssistantService.generateHearingPrep({
      caseContext: { title: 'State vs Sharma', caseType: 'Criminal' },
      hearingDate: '2026-12-30T10:00:00.000Z',
    });

    expect(result.provider).toBe('fallback');
    expect(result.data.tasks.length).toBeGreaterThanOrEqual(5);
    expect(result.data.tasks[0].dueDate).toBeTruthy();
    expect(new Date(result.data.tasks[0].dueDate).getTime()).toBeLessThan(
      new Date('2026-12-30T10:00:00.000Z').getTime()
    );
  });

  it('drafts a Hinglish WhatsApp client update in fallback mode', async () => {
    const result = await aiAssistantService.draftClientUpdate({
      caseContext: { clientName: 'Ravi', title: 'Land Dispute', caseNumber: 'CS/12/2026' },
      update: 'Adjourned for arguments',
      channel: 'whatsapp',
      language: 'hinglish',
      nextHearingDate: '2027-01-10',
    });

    expect(result.provider).toBe('fallback');
    expect(result.data.channel).toBe('whatsapp');
    expect(result.data.language).toBe('hinglish');
    expect(result.data.message).toContain('Namaste Ravi');
    expect(result.data.message).toContain('Adjourned for arguments');
  });

  it('returns clear empty message when no records match Case Q&A', async () => {
    const result = await aiAssistantService.answerCaseQuestion({
      question: 'Any bail matters?',
      records: [],
    });

    expect(result.data.answer).toContain('No matching cases');
    expect(result.data.references).toEqual([]);
  });

  it('answers Case Q&A using matched workspace records with Gemini', async () => {
    process.env.GEMINI_API_KEY = 'test-key';
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: 'Your bail matter [1] is listed for hearing next week.' }],
            },
          },
        ],
      }),
    });

    const result = await aiAssistantService.answerCaseQuestion({
      question: 'When is the bail hearing?',
      records: [
        {
          id: 'case-1',
          type: 'Case',
          title: 'Bail Application (BA/44/2026)',
          snippet: 'Status: Pending | Next Hearing: 26/12/2026',
        },
      ],
    });

    expect(result.provider).toBe('gemini');
    expect(result.data.answer).toContain('[1]');
    expect(result.data.references).toEqual([
      { id: 'case-1', type: 'Case', title: 'Bail Application (BA/44/2026)' },
    ]);
  });
});
