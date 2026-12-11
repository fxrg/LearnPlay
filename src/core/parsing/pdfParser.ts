import type { Slide, SlideBullet } from '@/types/curriculum';
import { PARSE_LIMITS, SlideParseError } from './errors';
import { detectLanguage, isBarePageNumber, normalizeLine, stripLeadingBullet } from './normalize';
import { filterSlideBullets } from './slideFilter';

export interface RawPdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontName?: string;
}

export interface RawPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  items: RawPdfTextItem[];
}

interface GroupedLine {
  y: number;
  xStart: number;
  fontSize: number;
  text: string;
  boldTerms: string[];
}

/**
 * Pure function that converts raw PDF page text items into structured Slide[].
 * Separated from pdfjs-dist loading so it can be deterministically unit-tested.
 */
export function buildSlidesFromPdfPages(pages: RawPdfPage[]): Slide[] {
  if (pages.length === 0) {
    throw new SlideParseError('EMPTY_CONTENT', 'No pages found in PDF.');
  }
  if (pages.length > PARSE_LIMITS.MAX_PAGES) {
    throw new SlideParseError('TOO_MANY_PAGES', 'PDF exceeds the 300-page limit.');
  }

  // Group items into lines per page
  const pageLines: { page: RawPdfPage; lines: GroupedLine[] }[] = pages.map((page) => {
    const validItems = page.items.filter((it) => it.str.trim().length > 0);
    const buckets: { y: number; items: RawPdfTextItem[] }[] = [];

    for (const item of validItems) {
      const tolerance = Math.max(2.5, item.height * 0.45);
      const existing = buckets.find((b) => Math.abs(b.y - item.y) <= tolerance);
      if (existing) {
        existing.items.push(item);
      } else {
        buckets.push({ y: item.y, items: [item] });
      }
    }

    // PDF origin is bottom-left: sort lines top-to-bottom (descending Y)
    buckets.sort((a, b) => b.y - a.y);

    const lines: GroupedLine[] = [];
    for (const bucket of buckets) {
      const rawJoined = bucket.items.map((i) => i.str).join(' ');
      const isRtl = detectLanguage(rawJoined) === 'ar';

      // Sort horizontally according to reading direction
      bucket.items.sort((a, b) => (isRtl ? b.x - a.x : a.x - b.x));

      let lineText = '';
      const boldTerms: string[] = [];
      let maxFont = 0;

      for (let idx = 0; idx < bucket.items.length; idx += 1) {
        const cur = bucket.items[idx];
        if (!cur) continue;
        maxFont = Math.max(maxFont, cur.height);

        if (idx > 0) {
          const prev = bucket.items[idx - 1];
          if (prev) {
            const gap = isRtl
              ? prev.x - (cur.x + cur.width)
              : cur.x - (prev.x + prev.width);
            if (gap > Math.max(1.5, cur.height * 0.15) && !lineText.endsWith(' ') && !cur.str.startsWith(' ')) {
              lineText += ' ';
            }
          }
        }
        lineText += cur.str;

        if (cur.fontName && /bold|black|heavy|semibold/i.test(cur.fontName)) {
          const clean = normalizeLine(cur.str).replace(/[:：\-–—]+$/, '').trim();
          if (clean.length >= 2 && clean.length <= 50) {
            boldTerms.push(clean);
          }
        }
      }

      const normalized = normalizeLine(lineText);
      if (normalized && !isBarePageNumber(normalized)) {
        const xStart = Math.min(...bucket.items.map((i) => i.x));
        lines.push({
          y: bucket.y,
          xStart,
          fontSize: maxFont,
          text: normalized,
          boldTerms,
        });
      }
    }

    return { page, lines };
  });

  // Drop lines repeated on > 70% of pages (only for files with 4+ pages)
  const repeatedLines = new Set<string>();
  if (pages.length >= 4) {
    const counts = new Map<string, number>();
    for (const entry of pageLines) {
      const seenOnPage = new Set(entry.lines.map((l) => l.text.toLowerCase()));
      for (const text of seenOnPage) {
        counts.set(text, (counts.get(text) ?? 0) + 1);
      }
    }
    const threshold = pages.length * 0.7;
    for (const [text, count] of counts.entries()) {
      if (count > threshold) {
        repeatedLines.add(text);
      }
    }
  }

  const slides: Slide[] = [];
  let totalCharCount = 0;

  for (const { page, lines } of pageLines) {
    const filtered = lines.filter((l) => !repeatedLines.has(l.text.toLowerCase()));

    // PDF origin is bottom-left: top 25% of page means y >= page.height * 0.75
    const topThreshold = page.height * 0.72;
    const topLines = filtered.filter((l) => l.y >= topThreshold);
    let titleLine: GroupedLine | null = null;

    if (topLines.length > 0) {
      titleLine = topLines.reduce((best, cur) => (cur.fontSize > best.fontSize ? cur : best));
    } else if (filtered.length > 0) {
      const first = filtered[0];
      if (first && first.text.length <= 90) {
        titleLine = first;
      }
    }

    const title = titleLine ? stripLeadingBullet(titleLine.text) : null;
    const bodyLines = filtered.filter((l) => l !== titleLine);

    const minX = bodyLines.length > 0 ? Math.min(...bodyLines.map((l) => l.xStart)) : 0;
    const rawBullets: SlideBullet[] = bodyLines.map((l) => {
      const indent = Math.max(0, Math.round((l.xStart - minX) / 18));
      return {
        text: stripLeadingBullet(l.text),
        level: Math.min(indent, 3),
      };
    });
    const bullets = filterSlideBullets(rawBullets);

    const boldSet = new Set<string>();
    for (const l of bodyLines) {
      for (const b of l.boldTerms) {
        boldSet.add(b);
      }
    }

    totalCharCount += (title?.length ?? 0) + bullets.reduce((s, b) => s + b.text.length, 0);

    slides.push({
      index: page.pageNumber,
      title,
      bullets,
      boldTerms: Array.from(boldSet),
      notes: null,
    });
  }

  if (totalCharCount < 25) {
    throw new SlideParseError(
      'SCANNED_PDF',
      'This file looks scanned. Upload a text-based PDF.',
    );
  }

  return slides;
}

export async function parsePdfBuffer(
  buffer: ArrayBuffer,
  onProgress?: (progress: number) => void,
): Promise<Slide[]> {
  if (buffer.byteLength > PARSE_LIMITS.MAX_FILE_SIZE_BYTES) {
    throw new SlideParseError('FILE_TOO_LARGE', 'File exceeds the 50 MB limit.');
  }

  // Dynamic import so pure unit tests don't require DOM/Worker setup
  const pdfjs = await import('pdfjs-dist');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString();
  }

  let doc;
  try {
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    doc = await loadingTask.promise;
  } catch (err: unknown) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'PasswordException') {
      throw new SlideParseError(
        'ENCRYPTED_FILE',
        'This PDF is password-protected. Export an unlocked copy and try again.',
      );
    }
    throw new SlideParseError(
      'CORRUPT_FILE',
      'Could not read this PDF. Try re-exporting it from PowerPoint or Google Slides.',
    );
  }

  if (doc.numPages > PARSE_LIMITS.MAX_PAGES) {
    throw new SlideParseError('TOO_MANY_PAGES', 'PDF exceeds the 300-page limit.');
  }

  const rawPages: RawPdfPage[] = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();

    const items: RawPdfTextItem[] = [];
    for (const raw of textContent.items) {
      if (!('str' in raw)) continue;
      const transform = raw.transform as number[];
      const x = transform[4] ?? 0;
      const y = transform[5] ?? 0;
      const height = raw.height > 0 ? raw.height : Math.hypot(transform[2] ?? 0, transform[3] ?? 0);
      items.push({
        str: raw.str,
        x,
        y,
        width: raw.width ?? 0,
        height,
        fontName: raw.fontName,
      });
    }

    rawPages.push({
      pageNumber: pageNum,
      width: viewport.width,
      height: viewport.height,
      items,
    });

    onProgress?.(Math.round((pageNum / doc.numPages) * 100));
  }

  return buildSlidesFromPdfPages(rawPages);
}
