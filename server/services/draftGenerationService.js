const FIRM = 'Sharma and Associates';
const DEFAULT_GEMINI_MODEL = 'gemini-2.0-flash';
const DEFAULT_TIMEOUT_MS = 12000;
const REVIEW_DISCLAIMER =
  "[This draft was generated for review. It is not a substitute for counsel's judgment.]";

const TEMPLATES = {
  'Legal notice': (d) =>
    `LEGAL NOTICE\n\nUnder instructions from ${d.sender || d.client || 'our client'}, I hereby serve you, ${d.recipient || 'the addressee'}, this notice.\n\nReference: ${d.reference || '—'}\n\nFACTS\n${d.facts || '—'}\n\nYou are called upon to comply within 15 days of receipt, failing which my client shall initiate appropriate proceedings, entirely at your risk as to costs.\n\n${FIRM}\nAdvocates\n`,

  'Bail application': (d) =>
    `IN THE COURT OF ${d.court || 'the Hon\'ble Court'}\n\nBAIL APPLICATION\n\nIn the matter of ${d.accused || 'the accused'}\nFIR / Case: ${d.fir || d.reference || '—'}\n\nMOST RESPECTFULLY SHOWETH:\n\n${d.facts || d.grounds || '—'}\n\nPRAYER\nIt is therefore prayed that this Hon'ble Court may be pleased to grant bail to the applicant on such terms as this Court deems fit.\n\n${FIRM}\nAdvocates\n`,

  Affidavit: (d) =>
    `AFFIDAVIT\n\nI, ${d.deponent || d.client || 'the deponent'}, do hereby solemnly affirm and state as under:\n\n1. That I am conversant with the facts of ${d.reference || 'the present matter'}.\n\n${d.facts || d.statements || '—'}\n\nDEPONENT\n\nVerification: Verified at New Delhi on this date that the contents are true to my knowledge.\n`,

  Vakalatnama: (d) =>
    `VAKALATNAMA\n\nI, ${d.client || d.party || 'the client'}, do hereby appoint ${FIRM} as my advocates in ${d.caseNumber || d.reference || 'the present matter'} pending before ${d.court || 'the Hon\'ble Court'}, and authorise them to act, appear, plead, compromise and do all acts necessary on my behalf.\n\nClient\nAdvocate\n`,

  'Written statement': (d) =>
    `WRITTEN STATEMENT\n\nIn ${d.caseNumber || d.reference || 'the present suit'}\n${d.defendant || 'the Defendant'} (Defendant) vs ${d.plaintiff || 'the Plaintiff'} (Plaintiff)\n\nPRELIMINARY OBJECTIONS AND REPLY\n\n${d.facts || d.reply || '—'}\n\nThe defendant therefore prays that the plaint be dismissed with costs.\n\n${FIRM}\nAdvocates\n`,

  'Rent agreement': (d) =>
    `RENT AGREEMENT\n\nThis agreement is made between ${d.landlord || 'the Landlord'} (Landlord) and ${d.tenant || 'the Tenant'} (Tenant) for the property at ${d.property || d.propertyDescription || 'the demised premises'}.\n\n1. Term: ${d.term || '11 months'}\n2. Rent: Rs ${d.rent || '—'} per month, payable in advance.\n3. The tenant shall use the premises for lawful purposes only and restore vacant possession on expiry.\n\nIN WITNESS WHEREOF the parties have signed this agreement.\n`,

  'Sale deed': (d) =>
    `SALE DEED\n\nThis sale deed is executed by ${d.seller || 'the Seller'} (Seller) in favour of ${d.buyer || 'the Buyer'} (Buyer).\n\nThe Seller hereby conveys the property described as ${d.property || d.propertyDescription || 'the scheduled property'} for a consideration of Rs ${d.consideration || '—'}.\nThe Seller confirms that the title is clear and marketable and that the Buyer shall enjoy the property absolutely.\n`,

  'Gift deed': (d) =>
    `GIFT DEED\n\nThis gift deed is executed by ${d.donor || 'the Donor'} (Donor) in favour of ${d.donee || 'the Donee'} (Donee).\n\nOut of natural love and affection, the Donor hereby gifts the property ${d.property || d.propertyDescription || 'the scheduled property'} to the Donee, who accepts the gift.\n`,

  'Lease deed': (d) =>
    `LEASE DEED\n\nThis lease is granted by ${d.lessor || 'the Lessor'} (Lessor) to ${d.lessee || 'the Lessee'} (Lessee) for ${d.property || d.propertyDescription || 'the demised premises'}.\n\nTerm: ${d.term || '—'}\nRent: Rs ${d.rent || '—'} per month.\nThe Lessee shall keep the premises in good condition and yield vacant possession on expiry.\n`,

  'Mortgage deed': (d) =>
    `MORTGAGE DEED\n\nThis mortgage is created by ${d.mortgagor || 'the Mortgagor'} (Mortgagor) in favour of ${d.mortgagee || 'the Mortgagee'} (Mortgagee) over ${d.property || d.propertyDescription || 'the scheduled property'} to secure a loan of Rs ${d.loan || '—'}.\n\nUpon repayment, the Mortgagee shall reconvey the security. In default, the Mortgagee may enforce the mortgage in accordance with law.\n`,
};

function fromTemplate(templateName, fields = {}) {
  const renderer = TEMPLATES[templateName];
  if (!renderer) {
    const err = new Error(`Unknown template: ${templateName}`);
    err.statusCode = 422;
    throw err;
  }
  return renderer(fields);
}

/**
 * Templated "AI" draft from case facts. Swap the body of this function
 * for an LLM call without changing the controller/route contract.
 */
function fromFacts({ facts, caseContext }) {
  const matter = caseContext
    ? `${caseContext.clientName || ''} — ${caseContext.caseNumber || caseContext.title || ''}`.trim()
    : 'General advice';
  const court = caseContext?.court || '—';

  return `AI-ASSISTED DRAFT\n\nIN THE MATTER OF: ${matter}\nCourt: ${court}\n\nSTATEMENT OF FACTS\n${facts || '—'}\n\nSUBMISSIONS\n1. The facts set out above disclose a cause that requires adjudication.\n2. The client is entitled to the reliefs indicated by the record.\n\nPRAYER\nIt is most respectfully prayed that this Hon'ble Court may be pleased to grant such orders as are just and proper in the facts of the case.\n\n[This draft was generated for review. It is not a substitute for counsel's judgment.]\n`;
}

function buildDraftPrompt({ facts, caseContext }) {
  const matter = caseContext
    ? `${caseContext.clientName || ''} — ${caseContext.caseNumber || caseContext.title || ''}`.trim()
    : 'General advice';
  const court = caseContext?.court || 'Not specified';

  return [
    `You are a legal drafting assistant for an Indian law firm (${FIRM}).`,
    'Prepare a concise, well-structured legal draft in plain text (no markdown code fences) suitable for advocate review.',
    'Use clear headings: IN THE MATTER OF, STATEMENT OF FACTS, SUBMISSIONS, and PRAYER.',
    'Do NOT fabricate case citations, statute sections, dates, or party names not provided in the facts.',
    'Mark any missing factual details with [TO BE CONFIRMED].',
    '',
    `Matter: ${matter}`,
    `Court: ${court}`,
    `Facts: ${facts || '—'}`,
  ].join('\n');
}

/**
 * Generate a draft from case facts using Google Gemini (free tier supported)
 * when GEMINI_API_KEY is configured, falling back to the local template otherwise.
 */
async function generateFromFactsWithAI({ facts, caseContext }) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || typeof fetch !== 'function') {
    return { content: fromFacts({ facts, caseContext }), provider: 'template', model: null };
  }

  const model = String(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  const timeoutMs = Number(process.env.GEMINI_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: buildDraftPrompt({ facts, caseContext }) }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 1200,
        },
      }),
    });

    if (!response.ok) {
      console.warn(`Gemini draft generation failed with HTTP ${response.status}; using template fallback.`);
      return { content: fromFacts({ facts, caseContext }), provider: 'template', model: null };
    }

    const payload = await response.json();
    const parts = payload?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts
          .map((part) => part?.text || '')
          .join('\n')
          .trim()
      : '';

    if (!text) {
      console.warn('Gemini returned an empty draft response; using template fallback.');
      return { content: fromFacts({ facts, caseContext }), provider: 'template', model: null };
    }

    const content = text.includes('not a substitute for counsel')
      ? text
      : `${text}\n\n${REVIEW_DISCLAIMER}\n`;

    return { content, provider: 'gemini', model };
  } catch (err) {
    console.warn(`Gemini draft generation unavailable (${err.name || 'Error'}); using template fallback.`);
    return { content: fromFacts({ facts, caseContext }), provider: 'template', model: null };
  } finally {
    clearTimeout(timer);
  }
}

function generate({ templateName, fields, facts, caseContext, mode }) {
  if (mode === 'ai' || (!templateName && facts)) {
    return fromFacts({ facts, caseContext });
  }
  return fromTemplate(templateName, fields || {});
}

module.exports = {
  generate,
  fromTemplate,
  fromFacts,
  generateFromFactsWithAI,
  buildDraftPrompt,
  TEMPLATES,
};
