/**
 * Per-court cause-list adapters.
 *
 * Each court is configured individually in utils/constants.js. This module
 * never scrapes arbitrary court websites. `pdf-link` and `html-table` only
 * return the official URL unless that court has `extract: true` AND
 * `verifiedAccessible: true` AND a court-specific extractor registered below.
 */

const { getCauseListSource } = require('../../utils/constants');

const EXTRACTORS = {
  // Register a court-specific extractor only after its published PDF/HTML is
  // confirmed freely accessible and machine-readable, e.g.:
  // 'Delhi HC': require('./delhiHcPdfExtractor'),
};

async function resolveCauseList(court, { date } = {}) {
  const source = getCauseListSource(court);
  const resolved = {
    ...source,
    date: date || null,
    entries: [],
    extractEnabled: Boolean(source.extract && source.verifiedAccessible && EXTRACTORS[court]),
  };

  if (resolved.extractEnabled) {
    try {
      resolved.entries = await EXTRACTORS[court].extract({ url: source.url, date });
    } catch (err) {
      resolved.extractError = err.message;
      resolved.entries = [];
    }
  }

  return resolved;
}

function attachSources(groups) {
  return (groups || []).map((group) => ({
    ...group,
    causeListSource: getCauseListSource(group.court),
  }));
}

module.exports = { resolveCauseList, attachSources, EXTRACTORS };
