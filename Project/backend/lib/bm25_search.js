const FIELD_WEIGHTS = {
  title: 3.2,
  tags: 2.4,
  summary: 1.7,
  body: 1,
  slug: 0.6,
};

const K1 = 1.2;
const B = 0.75;

function normalizeText(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, ' and ')
    .replace(/&quot;|&#39;|&apos;/gi, ' ')
    .replace(/&lt;/gi, ' ')
    .replace(/&gt;/gi, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, ' ')
    .toLocaleLowerCase('vi')
    .replace(/[đÐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function tokenize(value) {
  const normalized = normalizeText(value);
  return normalized ? normalized.match(/[\p{L}\p{N}]+/gu) || [] : [];
}

function termCounts(tokens) {
  const counts = new Map();
  for (const token of tokens) counts.set(token, (counts.get(token) || 0) + 1);
  return counts;
}

function bm25Rank(documents, query) {
  const queryTerms = [...new Set(tokenize(query))];
  if (!queryTerms.length || !documents.length) return documents.map(document => ({ ...document, bm25Score: 0 }));

  const prepared = documents.map(document => {
    const fields = {};
    for (const field of Object.keys(FIELD_WEIGHTS)) {
      const tokens = tokenize(document.searchFields?.[field]);
      fields[field] = { length: tokens.length, counts: termCounts(tokens) };
    }
    return { document, fields };
  });

  const averageLengths = {};
  for (const field of Object.keys(FIELD_WEIGHTS)) {
    averageLengths[field] = prepared.reduce((sum, item) => sum + item.fields[field].length, 0) / prepared.length || 1;
  }

  const documentFrequencies = new Map(queryTerms.map(term => [term, 0]));
  for (const item of prepared) {
    for (const term of queryTerms) {
      if (Object.keys(FIELD_WEIGHTS).some(field => item.fields[field].counts.has(term))) {
        documentFrequencies.set(term, documentFrequencies.get(term) + 1);
      }
    }
  }

  return prepared.map(({ document, fields }) => {
    let score = 0;
    for (const term of queryTerms) {
      const df = documentFrequencies.get(term);
      const inverseDocumentFrequency = Math.log(1 + ((prepared.length - df + 0.5) / (df + 0.5)));
      for (const [field, weight] of Object.entries(FIELD_WEIGHTS)) {
        const { length, counts } = fields[field];
        const frequency = counts.get(term) || 0;
        if (!frequency) continue;
        const lengthRatio = length / averageLengths[field];
        const termScore = (frequency * (K1 + 1)) / (frequency + K1 * (1 - B + B * lengthRatio));
        score += inverseDocumentFrequency * termScore * weight;
      }
    }
    return { ...document, bm25Score: score };
  });
}

module.exports = { bm25Rank, normalizeText, tokenize };