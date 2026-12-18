const { callGemini, parseJsonBlock } = require('./geminiService');

const FIRM = 'Sharma and Associates';
const DISCLAIMER = 'AI-assisted output for review. Verify against official case records before acting.';

function extractRegexMatches(text, regex, limit = 10) {
  const matches = new Set();
  const re = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : `${regex.flags}g`);
  let m;
  while ((m = re.exec(text)) !== null && matches.size < limit) {
    matches.add(m[0].trim());
  }
  return [...matches];
}

function localSummaryFallback({ text, title }) {
  const clean = String(text || '').trim();
  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  const summary = sentences.slice(0, 5);
  const keyDates = extractRegexMatches(
    clean,
    /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{4})\b/gi,
    8
  );
  const sections = extractRegexMatches(
    clean,
    /\b(?:Section|Sec\.?|Article|Order|Rule|FIR\s*No\.?)\s+[0-9A-Za-z()/-]+(?:\s+(?:IPC|BNS|CrPC|BNSS|CPC|IEA|BSA))?\b/gi,
    10
  );

  return {
    title: title || 'Document Summary',
    bullets: summary.length ? summary : [clean.slice(0, 240) || 'No text provided.'],
    keyDates,
    parties: [],
    sections,
    actionItems: [
      'Review original document carefully and confirm dates and statutory references.',
      'Link verified facts to the relevant case file before next hearing.',
    ],
    disclaimer: DISCLAIMER,
  };
}

/**
 * Summarize a legal document, notice, FIR, or judgment excerpt.
 */
async function summarizeDocument({ text, title }) {
  const clean = String(text || '').trim().slice(0, 18000);
  const prompt = [
    `You are a legal assistant for an Indian law firm (${FIRM}).`,
    'Summarize the following legal text into a strict JSON object with these keys:',
    '{ "bullets": string[] (max 5 concise points), "keyDates": string[], "parties": string[], "sections": string[], "actionItems": string[] (max 5) }',
    'Do NOT invent dates, parties, or legal sections that are not present in the text.',
    title ? `Document title: ${title}` : '',
    '',
    `Text:\n${clean}`,
  ]
    .filter(Boolean)
    .join('\n');

  const res = await callGemini({ prompt, jsonMode: true, temperature: 0.2, maxOutputTokens: 900 });
  if (res) {
    const parsed = parseJsonBlock(res.text);
    if (parsed && Array.isArray(parsed.bullets)) {
      return {
        data: {
          title: title || 'Document Summary',
          bullets: parsed.bullets.slice(0, 5).map(String),
          keyDates: Array.isArray(parsed.keyDates) ? parsed.keyDates.map(String) : [],
          parties: Array.isArray(parsed.parties) ? parsed.parties.map(String) : [],
          sections: Array.isArray(parsed.sections) ? parsed.sections.map(String) : [],
          actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems.slice(0, 5).map(String) : [],
          disclaimer: DISCLAIMER,
        },
        provider: 'gemini',
        model: res.model,
      };
    }
  }

  return {
    data: localSummaryFallback({ text: clean, title }),
    provider: 'fallback',
    model: null,
  };
}

function localHearingPrepFallback({ caseContext, hearingDate }) {
  const caseType = caseContext?.caseType || 'Civil';
  const baseTasks = [
    { label: 'Review previous order sheet and pending directions', daysBefore: 3 },
    { label: 'Verify vakalatnama, pleadings, and indexed annexures', daysBefore: 2 },
    { label: `Prepare brief list of dates & arguments (${caseType})`, daysBefore: 2 },
    { label: 'Confirm client presence / instructions before hearing', daysBefore: 1 },
    { label: 'Check cause list item number and courtroom/bench details', daysBefore: 0 },
  ];

  const targetDate = hearingDate ? new Date(hearingDate) : null;
  const tasks = baseTasks.map((t) => {
    let dueDate = null;
    if (targetDate && !Number.isNaN(targetDate.getTime())) {
      const d = new Date(targetDate.getTime() - t.daysBefore * 86400000);
      dueDate = d.toISOString();
    }
    return { label: t.label, daysBefore: t.daysBefore, dueDate };
  });

  return {
    summary: `Standard ${caseType} hearing preparation checklist${caseContext?.title ? ` for ${caseContext.title}` : ''}.`,
    tasks,
    disclaimer: DISCLAIMER,
  };
}

/**
 * Generate a structured hearing preparation checklist.
 */
async function generateHearingPrep({ caseContext, hearingDate, notes }) {
  const prompt = [
    `You are a senior litigation clerk assisting ${FIRM} in India.`,
    'Generate a practical hearing preparation checklist as a strict JSON object:',
    '{ "summary": string, "tasks": [{ "label": string, "daysBefore": number }] (5 to 7 concise actionable tasks, daysBefore between 0 and 7) }',
    `Case Title: ${caseContext?.title || 'Not specified'}`,
    `Case Number: ${caseContext?.caseNumber || 'Not specified'}`,
    `Case Type: ${caseContext?.caseType || 'Civil'}`,
    `Court: ${caseContext?.court || 'Not specified'}`,
    `Status: ${caseContext?.status || 'Pending'}`,
    `Hearing Date: ${hearingDate || 'Not specified'}`,
    `Notes: ${notes || caseContext?.notes || '—'}`,
  ].join('\n');

  const res = await callGemini({ prompt, jsonMode: true, temperature: 0.3, maxOutputTokens: 700 });
  if (res) {
    const parsed = parseJsonBlock(res.text);
    if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length) {
      const targetDate = hearingDate ? new Date(hearingDate) : null;
      const tasks = parsed.tasks
        .filter((t) => t && t.label)
        .slice(0, 7)
        .map((t) => {
          const daysBefore = Math.min(30, Math.max(0, Number(t.daysBefore) || 0));
          let dueDate = null;
          if (targetDate && !Number.isNaN(targetDate.getTime())) {
            dueDate = new Date(targetDate.getTime() - daysBefore * 86400000).toISOString();
          }
          return { label: String(t.label).trim(), daysBefore, dueDate };
        });

      return {
        data: {
          summary: String(parsed.summary || 'Hearing preparation checklist'),
          tasks,
          disclaimer: DISCLAIMER,
        },
        provider: 'gemini',
        model: res.model,
      };
    }
  }

  return {
    data: localHearingPrepFallback({ caseContext, hearingDate }),
    provider: 'fallback',
    model: null,
  };
}

function localClientUpdateFallback({ caseContext, update, channel, language, nextHearingDate }) {
  const clientName = caseContext?.clientName || 'Sir/Ma’am';
  const matter = caseContext?.caseNumber
    ? `${caseContext.title || 'your case'} (${caseContext.caseNumber})`
    : caseContext?.title || 'your matter';
  const nextLine = nextHearingDate
    ? `Next hearing date: ${new Date(nextHearingDate).toLocaleDateString('en-IN')}.`
    : 'Next date will be confirmed once the order sheet is uploaded.';

  if (language === 'hinglish') {
    const body =
      channel === 'email'
        ? `Subject: Case Update — ${matter}\n\nNamaste ${clientName},\n\nAapke matter (${matter}) ka latest update:\n${update || 'Hearing complete hui hai; details share kar rahe hain.'}\n\n${nextLine}\n\nKisi bhi query ke liye please reply karein.\n\nRegards,\n${FIRM}`
        : `Namaste ${clientName}, aapke matter (${matter}) ka update: ${update || 'Hearing complete hui hai.'} ${nextLine} — ${FIRM}`;
    return { subject: `Case Update — ${matter}`, message: body, channel, language, disclaimer: DISCLAIMER };
  }

  const body =
    channel === 'email'
      ? `Subject: Case Update — ${matter}\n\nDear ${clientName},\n\nPlease find below the latest update regarding ${matter}:\n${update || 'The matter was listed and attended today.'}\n\n${nextLine}\n\nFeel free to reach out if you have any questions.\n\nWarm regards,\n${FIRM}`
      : `Hello ${clientName}, update for ${matter}: ${update || 'The matter was listed and attended today.'} ${nextLine} — ${FIRM}`;

  return { subject: `Case Update — ${matter}`, message: body, channel, language, disclaimer: DISCLAIMER };
}

/**
 * Draft a polite client-facing update for WhatsApp or Email in English or Hinglish.
 */
async function draftClientUpdate({ caseContext, update, channel = 'whatsapp', language = 'english', nextHearingDate }) {
  const normalizedChannel = channel === 'email' ? 'email' : 'whatsapp';
  const normalizedLang = language === 'hinglish' ? 'hinglish' : 'english';

  const prompt = [
    `You are drafting a polite client update message for ${FIRM} (Indian law firm).`,
    `Channel: ${normalizedChannel === 'email' ? 'Email (concise subject + body)' : 'WhatsApp (short, crisp, easy to read)'}.`,
    `Language: ${normalizedLang === 'hinglish' ? 'Polite Hinglish (Hindi written in English script, professional)' : 'Clear, plain English'}.`,
    'Do NOT invent dates, orders, or legal outcomes not provided below.',
    'Return a strict JSON object: { "subject": string, "message": string }',
    `Client: ${caseContext?.clientName || 'Client'}`,
    `Case: ${caseContext?.title || 'Matter'} (${caseContext?.caseNumber || '—'})`,
    `Court: ${caseContext?.court || '—'}`,
    `Update / Hearing Outcome: ${update || '—'}`,
    `Next Hearing Date: ${nextHearingDate || 'Not specified'}`,
  ].join('\n');

  const res = await callGemini({ prompt, jsonMode: true, temperature: 0.4, maxOutputTokens: 500 });
  if (res) {
    const parsed = parseJsonBlock(res.text);
    if (parsed && parsed.message) {
      return {
        data: {
          subject: String(parsed.subject || `Case Update — ${caseContext?.title || 'Matter'}`),
          message: String(parsed.message).trim(),
          channel: normalizedChannel,
          language: normalizedLang,
          disclaimer: DISCLAIMER,
        },
        provider: 'gemini',
        model: res.model,
      };
    }
  }

  return {
    data: localClientUpdateFallback({
      caseContext,
      update,
      channel: normalizedChannel,
      language: normalizedLang,
      nextHearingDate,
    }),
    provider: 'fallback',
    model: null,
  };
}

/**
 * Simple RAG Q&A over matching MongoDB case/hearing/draft snippets.
 */
async function answerCaseQuestion({ question, records }) {
  if (!records || !records.length) {
    return {
      data: {
        answer: 'No matching cases, hearings, or drafts were found in your workspace for that question.',
        references: [],
        disclaimer: DISCLAIMER,
      },
      provider: 'fallback',
      model: null,
    };
  }

  const contextLines = records
    .map((r, i) => `[${i + 1}] (${r.type}) ${r.title}: ${r.snippet}`)
    .join('\n');

  const prompt = [
    `You are an internal case assistant for ${FIRM}.`,
    'Answer the user question ONLY using the workspace records below.',
    'If the records do not contain enough information, say so clearly. Do NOT invent facts.',
    'Cite matching records using [1], [2], etc.',
    '',
    `Records:\n${contextLines}`,
    '',
    `Question: ${question}`,
  ].join('\n');

  const res = await callGemini({ prompt, temperature: 0.2, maxOutputTokens: 600 });
  if (res) {
    return {
      data: {
        answer: res.text,
        references: records.map((r) => ({ id: r.id, type: r.type, title: r.title })),
        disclaimer: DISCLAIMER,
      },
      provider: 'gemini',
      model: res.model,
    };
  }

  const fallbackAnswer = [
    `Found ${records.length} matching workspace record(s) (Gemini not configured — showing direct matches):`,
    ...records.map((r, i) => `[${i + 1}] ${r.type}: ${r.title} — ${r.snippet}`),
  ].join('\n');

  return {
    data: {
      answer: fallbackAnswer,
      references: records.map((r) => ({ id: r.id, type: r.type, title: r.title })),
      disclaimer: DISCLAIMER,
    },
    provider: 'fallback',
    model: null,
  };
}

module.exports = {
  summarizeDocument,
  generateHearingPrep,
  draftClientUpdate,
  answerCaseQuestion,
};
