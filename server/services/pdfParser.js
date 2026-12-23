/**
 * Extract plain text from an uploaded resume PDF (in-memory buffer).
 * Uses `unpdf`, a maintained PDF.js-based parser that installs cleanly on
 * modern Node versions. It ships as an ES module, so it is loaded with a
 * dynamic import() from this CommonJS file.
 */
async function extractPdfText(buffer) {
  const { extractText, getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return (text || '').replace(/\s+/g, ' ').trim();
}

module.exports = { extractPdfText };
