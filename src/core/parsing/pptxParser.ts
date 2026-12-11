import JSZip from 'jszip';
import type { Slide, SlideBullet } from '@/types/curriculum';
import { PARSE_LIMITS, SlideParseError } from './errors';
import { isBarePageNumber, normalizeLine, stripLeadingBullet } from './normalize';
import { filterSlideBullets } from './slideFilter';

const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const NS_P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function parseXml(xmlString: string): Document {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  const parseError = doc.getElementsByTagName('parsererror')[0];
  if (parseError) {
    throw new SlideParseError('CORRUPT_FILE', 'This PowerPoint file contains unreadable XML.');
  }
  return doc;
}

function resolveZipPath(baseDir: string, target: string): string {
  const cleanTarget = target.replace(/\\/g, '/');
  if (cleanTarget.startsWith('/')) {
    return cleanTarget.slice(1);
  }
  const baseParts = baseDir ? baseDir.split('/').filter(Boolean) : [];
  const targetParts = cleanTarget.split('/').filter(Boolean);
  const stack = [...baseParts];
  for (const part of targetParts) {
    if (part === '..') {
      stack.pop();
    } else if (part !== '.') {
      stack.push(part);
    }
  }
  return stack.join('/');
}

function getElementsByLocalName(root: Document | Element, localName: string, ns?: string): Element[] {
  if (ns) {
    const byNs = Array.from(root.getElementsByTagNameNS(ns, localName));
    if (byNs.length > 0) return byNs;
  }
  return Array.from(root.getElementsByTagName('*')).filter((el) => el.localName === localName);
}

function parseRelationships(xmlString: string): Map<string, { target: string; type: string }> {
  const doc = parseXml(xmlString);
  const rels = new Map<string, { target: string; type: string }>();
  const elements = getElementsByLocalName(doc, 'Relationship');
  for (const el of elements) {
    const id = el.getAttribute('Id');
    const target = el.getAttribute('Target');
    const type = el.getAttribute('Type') ?? '';
    if (id && target) {
      rels.set(id, { target, type });
    }
  }
  return rels;
}

function extractParagraphsFromShape(shape: Element): {
  lines: SlideBullet[];
  boldTerms: string[];
} {
  const paragraphs = getElementsByLocalName(shape, 'p', NS_A);
  const lines: SlideBullet[] = [];
  const boldTerms: string[] = [];

  for (const p of paragraphs) {
    const pPr = getElementsByLocalName(p, 'pPr', NS_A)[0];
    const lvlRaw = pPr?.getAttribute('lvl');
    const level = lvlRaw ? Number.parseInt(lvlRaw, 10) || 0 : 0;

    const runs = getElementsByLocalName(p, 'r', NS_A);
    const parts: string[] = [];
    for (const run of runs) {
      const tNodes = getElementsByLocalName(run, 't', NS_A);
      const runText = tNodes.map((n) => n.textContent ?? '').join('');
      if (!runText) continue;
      parts.push(runText);

      const rPr = getElementsByLocalName(run, 'rPr', NS_A)[0];
      const isBold = rPr?.getAttribute('b') === '1' || rPr?.getAttribute('b') === 'true';
      if (isBold) {
        const cleanBold = normalizeLine(runText).replace(/[:：\-–—]+$/, '').trim();
        if (cleanBold.length >= 2 && cleanBold.length <= 50) {
          boldTerms.push(cleanBold);
        }
      }
    }

    // Fallback: some slides put <a:t> directly or in fields (<a:fld>)
    if (parts.length === 0) {
      const allT = getElementsByLocalName(p, 't', NS_A);
      for (const t of allT) {
        if (t.textContent) parts.push(t.textContent);
      }
    }

    const joined = normalizeLine(parts.join(''));
    if (joined && !isBarePageNumber(joined)) {
      lines.push({ text: stripLeadingBullet(joined), level });
    }
  }

  return { lines, boldTerms };
}

function isTitleShape(shape: Element): boolean {
  const ph = getElementsByLocalName(shape, 'ph', NS_P)[0];
  if (!ph) return false;
  const type = ph.getAttribute('type') ?? '';
  return type === 'title' || type === 'ctrTitle';
}

export async function parsePptxBuffer(
  buffer: ArrayBuffer,
  onProgress?: (progress: number) => void,
): Promise<Slide[]> {
  if (buffer.byteLength > PARSE_LIMITS.MAX_FILE_SIZE_BYTES) {
    throw new SlideParseError('FILE_TOO_LARGE', 'File exceeds the 50 MB limit.');
  }

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new SlideParseError('CORRUPT_FILE', 'Could not open PPTX archive. Re-export the file as .pptx.');
  }

  const presFile = zip.file('ppt/presentation.xml');
  const presRelsFile = zip.file('ppt/_rels/presentation.xml.rels');

  if (!presFile || !presRelsFile) {
    throw new SlideParseError('CORRUPT_FILE', 'Missing presentation.xml inside PPTX.');
  }

  const presDoc = parseXml(await presFile.async('string'));
  const presRels = parseRelationships(await presRelsFile.async('string'));

  // Take slide order from ppt/presentation.xml (p:sldIdLst) and its relationships
  const sldIdNodes = getElementsByLocalName(presDoc, 'sldId', NS_P);
  const orderedSlidePaths: string[] = [];

  for (const node of sldIdNodes) {
    const rId = node.getAttributeNS(NS_R, 'id') ?? node.getAttribute('r:id');
    if (!rId) continue;
    const rel = presRels.get(rId);
    if (!rel) continue;
    orderedSlidePaths.push(resolveZipPath('ppt', rel.target));
  }

  if (orderedSlidePaths.length === 0) {
    throw new SlideParseError('EMPTY_CONTENT', 'No slides found in this presentation.');
  }
  if (orderedSlidePaths.length > PARSE_LIMITS.MAX_PAGES) {
    throw new SlideParseError('TOO_MANY_PAGES', 'Presentation exceeds the 300-slide limit.');
  }

  const slides: Slide[] = [];

  for (let i = 0; i < orderedSlidePaths.length; i += 1) {
    const slidePath = orderedSlidePaths[i];
    if (!slidePath) continue;
    const slideFile = zip.file(slidePath);
    if (!slideFile) continue;

    const slideDoc = parseXml(await slideFile.async('string'));
    const shapes = getElementsByLocalName(slideDoc, 'sp', NS_P);

    let title: string | null = null;
    const bullets: SlideBullet[] = [];
    const boldSet = new Set<string>();

    for (const sp of shapes) {
      const { lines, boldTerms } = extractParagraphsFromShape(sp);
      if (lines.length === 0) continue;

      if (!title && isTitleShape(sp)) {
        title = lines.map((l) => l.text).join(' ').trim();
      } else {
        bullets.push(...lines);
        for (const term of boldTerms) {
          boldSet.add(term);
        }
      }
    }

    // If no placeholder title existed, promote the first short line as title
    if (!title && bullets.length > 0) {
      const first = bullets[0];
      if (first && first.text.length <= 90) {
        title = first.text;
        bullets.shift();
      }
    }

    // Resolve speaker notes if present
    let notes: string | null = null;
    const pathParts = slidePath.split('/');
    const fileName = pathParts.pop() ?? '';
    const slideDir = pathParts.join('/');
    const slideRelsPath = `${slideDir}/_rels/${fileName}.rels`;
    const slideRelsFile = zip.file(slideRelsPath);

    if (slideRelsFile) {
      try {
        const sRels = parseRelationships(await slideRelsFile.async('string'));
        for (const rel of sRels.values()) {
          if (rel.type.includes('notesSlide')) {
            const notesPath = resolveZipPath(slideDir, rel.target);
            const notesFile = zip.file(notesPath);
            if (notesFile) {
              const notesDoc = parseXml(await notesFile.async('string'));
              const notesShapes = getElementsByLocalName(notesDoc, 'sp', NS_P);
              const noteLines: string[] = [];
              for (const nSp of notesShapes) {
                const ph = getElementsByLocalName(nSp, 'ph', NS_P)[0];
                if (ph?.getAttribute('type') === 'sldNum') continue;
                const extracted = extractParagraphsFromShape(nSp);
                for (const l of extracted.lines) {
                  noteLines.push(l.text);
                }
              }
              const joinedNotes = normalizeLine(noteLines.join(' '));
              if (joinedNotes) notes = joinedNotes;
            }
          }
        }
      } catch {
        // Notes are optional; ignore malformed notes relationships
      }
    }

    slides.push({
      index: i + 1,
      title,
      bullets: filterSlideBullets(bullets),
      boldTerms: Array.from(boldSet),
      notes,
    });

    onProgress?.(Math.round(((i + 1) / orderedSlidePaths.length) * 100));
  }

  const totalText = slides.reduce(
    (sum, s) => sum + (s.title?.length ?? 0) + s.bullets.reduce((bSum, b) => bSum + b.text.length, 0),
    0,
  );

  if (totalText < 20) {
    throw new SlideParseError('EMPTY_CONTENT', 'No readable text found in this presentation.');
  }

  return slides;
}
