const DEFAULT_GEMINI_MODEL = 'gemini-2.0-flash';
const DEFAULT_TIMEOUT_MS = 12000;

function isGeminiConfigured() {
  return Boolean(String(process.env.GEMINI_API_KEY || '').trim()) && typeof fetch === 'function';
}

function getGeminiModel() {
  return String(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
}

/**
 * Call Google Gemini generateContent API using Node's built-in fetch.
 * Returns { text, model } on success, or null when unconfigured/unavailable/failed.
 */
async function callGemini({ prompt, temperature = 0.3, maxOutputTokens = 1200, jsonMode = false }) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || typeof fetch !== 'function') {
    return null;
  }

  const model = getGeminiModel();
  const timeoutMs = Number(process.env.GEMINI_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const generationConfig = {
    temperature,
    maxOutputTokens,
  };
  if (jsonMode) {
    generationConfig.responseMimeType = 'application/json';
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        generationConfig,
      }),
    });

    if (!response.ok) {
      console.warn(`Gemini API failed with HTTP ${response.status}; using local fallback.`);
      return null;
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
      console.warn('Gemini returned an empty response; using local fallback.');
      return null;
    }

    return { text, model };
  } catch (err) {
    console.warn(`Gemini API unavailable (${err.name || 'Error'}); using local fallback.`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Safely parse JSON returned by an LLM (stripping optional markdown code fences).
 */
function parseJsonBlock(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch (_err) {
    return null;
  }
}

module.exports = {
  DEFAULT_GEMINI_MODEL,
  isGeminiConfigured,
  getGeminiModel,
  callGemini,
  parseJsonBlock,
};
