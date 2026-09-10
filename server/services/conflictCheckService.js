const Client = require('../models/Client');
const Case = require('../models/Case');
const { similarity } = require('../utils/fuzzy');

const THRESHOLD = 0.72;

async function check({ name, opposingParty }) {
  const queries = [];
  if (name) queries.push(String(name).trim());
  if (opposingParty) queries.push(String(opposingParty).trim());
  const unique = [...new Set(queries.filter(Boolean))];
  if (!unique.length) return { matches: [], warning: false };

  const [clients, cases] = await Promise.all([
    Client.find().select('name email phone'),
    Case.find().select('title caseNumber opposingParty client').populate({ path: 'client', select: 'name' }),
  ]);

  const matches = [];

  unique.forEach((query) => {
    clients.forEach((client) => {
      const score = similarity(query, client.name);
      if (score >= THRESHOLD) {
        matches.push({
          kind: 'client',
          id: client._id,
          name: client.name,
          detail: client.email || client.phone || '',
          score,
          query,
        });
      }
    });
    cases.forEach((item) => {
      const against = [item.opposingParty, item.client?.name, item.title].filter(Boolean);
      against.forEach((label) => {
        const score = similarity(query, label);
        if (score >= THRESHOLD) {
          matches.push({
            kind: 'case',
            id: item._id,
            name: item.caseNumber || item.title,
            detail: [item.opposingParty, item.client?.name].filter(Boolean).join(' · '),
            score,
            query,
          });
        }
      });
    });
  });

  const seen = new Set();
  const deduped = matches
    .sort((a, b) => b.score - a.score)
    .filter((row) => {
      const key = `${row.kind}:${row.id}:${row.query}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);

  return {
    matches: deduped,
    warning: deduped.length > 0,
  };
}

module.exports = { check, THRESHOLD };
