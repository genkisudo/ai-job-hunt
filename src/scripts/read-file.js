// Turns a résumé file into text, in the browser.
const MAX = 10 * 1024 * 1024;
export class ReadError extends Error {}

async function pdf(buffer) {
  const [lib, { default: worker }] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  lib.GlobalWorkerOptions.workerSrc = worker;
  const task = lib.getDocument({ data: buffer });
  try {
    const doc = await task.promise, pages = [];
    for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
      const { items } = await (await doc.getPage(i)).getTextContent();
      pages.push(items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join(''));
    }
    return pages.join('\n');
  } catch (e) {
    throw new ReadError(e?.name === 'PasswordException' ? 'This PDF has a password. Save a copy without one, or paste the text.' : 'This PDF could not be opened. Paste the text instead.');
  } finally {
    task.destroy();
  }
}

// A .docx is a zip. The text is in word/document.xml.
async function docx(buffer) {
  const v = new DataView(buffer), bytes = new Uint8Array(buffer);
  let end = bytes.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  let at = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), nameLen = v.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    if (name === 'word/document.xml') {
      const local = v.getUint32(at + 42, true), start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const raw = bytes.subarray(start, start + size);
      const xml = method === 0 ? new TextDecoder().decode(raw)
        : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      const doc = new DOMParser().parseFromString(xml.replace(/<\/w:p>|<w:(?:br|tab)\b[^>]*\/>/g, '$& '), 'application/xml');
      return doc.documentElement.textContent;
    }
    at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  throw new Error('no document');
}

export async function readFile(file) {
  const ext = file.name.toLowerCase().split('.').pop();
  if (!['pdf', 'docx', 'txt', 'md'].includes(ext)) throw new ReadError('Use a PDF, a Word file (.docx) or plain text.');
  if (file.size > MAX) throw new ReadError('This file is over 10 MB. Use a smaller one, or paste the text.');
  let text;
  if (ext === 'pdf') text = await pdf(await file.arrayBuffer());
  else if (ext === 'docx') text = await docx(await file.arrayBuffer()).catch(() => { throw new ReadError('This Word file could not be opened. Paste the text instead.'); });
  else text = await file.text();
  if (!text.trim()) throw new ReadError('There is no text in this file. If it is a scan, paste the text instead.');
  return text;
}
