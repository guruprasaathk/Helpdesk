function chunkText(text, chunkSize = 650, overlap = 120) {
  const cleaned = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!cleaned) return [];

  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);

    if (end < cleaned.length) {
      const lastParagraph = cleaned.lastIndexOf('\n\n', end);
      const lastSentence = cleaned.lastIndexOf('. ', end);
      const breakPoint = Math.max(lastParagraph, lastSentence);
      if (breakPoint > start + Math.floor(chunkSize * 0.4)) {
        end = breakPoint + (breakPoint === lastSentence ? 1 : 0);
      }
    }

    const slice = cleaned.slice(start, end).trim();
    if (slice.length > 0) {
      chunks.push(slice);
    }

    if (end >= cleaned.length) break;
    start = Math.max(0, end - overlap);
  }

  return chunks;
}

module.exports = { chunkText };
