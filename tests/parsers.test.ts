import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
  buildSlidesFromPdfPages,
  filterContentSlides,
  filterSlideBullets,
  parsePptxBuffer,
  SlideParseError,
} from '@/core/parsing';
import { decodeCourseSharePayload, encodeCourseSharePayload } from '@/services/share';
import { runSlidePipeline } from '@/services/slidePipeline';
import { createDemoCourseBundle } from '@/core/game/demoDecks';

describe('PDF slide builder', () => {
  it('extracts title from top 25%, drops repeated headers (>70% on 4+ pages) and bare page numbers', () => {
    const pages = [1, 2, 3, 4].map((num) => ({
      pageNumber: num,
      width: 800,
      height: 600,
      items: [
        // Repeated header on all 4 pages
        { str: 'CS 301 — University Lecture', x: 40, y: 580, width: 200, height: 10 },
        // Title in top 25% (y >= 450) with largest font
        { str: `Topic ${num}`, x: 40, y: 520, width: 140, height: 28 },
        // Body bullet
        {
          str: `Term ${num}: detailed academic explanation for topic number ${num}`,
          x: 60,
          y: 380,
          width: 400,
          height: 14,
        },
        // Bare page number at bottom
        { str: `${num}`, x: 750, y: 20, width: 10, height: 10 },
      ],
    }));

    const slides = buildSlidesFromPdfPages(pages);
    expect(slides).toHaveLength(4);
    expect(slides[0]?.title).toBe('Topic 1');
    expect(slides[0]?.bullets.map((b) => b.text)).toEqual([
      'Term 1: detailed academic explanation for topic number 1',
    ]);
  });

  it('throws SCANNED_PDF when extractable text is nearly empty', () => {
    const emptyPages = [{ pageNumber: 1, width: 800, height: 600, items: [] }];
    expect(() => buildSlidesFromPdfPages(emptyPages)).toThrowError(SlideParseError);
    try {
      buildSlidesFromPdfPages(emptyPages);
    } catch (e) {
      expect((e as SlideParseError).code).toBe('SCANNED_PDF');
    }
  });
});

describe('PPTX parser', () => {
  it('reads slide order from ppt/presentation.xml relationships, not file names, and extracts bold terms + notes', async () => {
    const zip = new JSZip();

    zip.file(
      'ppt/presentation.xml',
      `<?xml version="1.0" encoding="UTF-8"?>
      <p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
                      xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <p:sldIdLst>
          <p:sldId id="256" r:id="rId2"/>
          <p:sldId id="257" r:id="rId1"/>
        </p:sldIdLst>
      </p:presentation>`,
    );

    zip.file(
      'ppt/_rels/presentation.xml.rels',
      `<?xml version="1.0" encoding="UTF-8"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
        <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/>
      </Relationships>`,
    );

    // slide2 is FIRST according to p:sldIdLst
    zip.file(
      'ppt/slides/slide2.xml',
      `<?xml version="1.0" encoding="UTF-8"?>
      <p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld><p:spTree>
          <p:sp>
            <p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
            <p:txBody><a:p><a:r><a:t>First Slide Title</a:t></a:r></a:p></p:txBody>
          </p:sp>
          <p:sp>
            <p:nvSpPr><p:nvPr/></p:nvSpPr>
            <p:txBody>
              <a:p>
                <a:pPr lvl="0"/>
                <a:r><a:rPr b="1"/><a:t>Cache:</a:t></a:r>
                <a:r><a:t> fast small memory storing frequently accessed data</a:t></a:r>
              </a:p>
            </p:txBody>
          </p:sp>
        </p:spTree></p:cSld>
      </p:sld>`,
    );

    zip.file(
      'ppt/slides/slide1.xml',
      `<?xml version="1.0" encoding="UTF-8"?>
      <p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
             xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld><p:spTree>
          <p:sp>
            <p:nvSpPr><p:nvPr><p:ph type="ctrTitle"/></p:nvPr></p:nvSpPr>
            <p:txBody><a:p><a:r><a:t>الشريحة الثانية</a:t></a:r></a:p></p:txBody>
          </p:sp>
          <p:sp>
            <p:nvSpPr><p:nvPr/></p:nvSpPr>
            <p:txBody>
              <a:p><a:r><a:t>التشفير هو تحويل البيانات المقروءة إلى صيغة مشفرة لحمايتها</a:t></a:r></a:p>
            </p:txBody>
          </p:sp>
        </p:spTree></p:cSld>
      </p:sld>`,
    );

    const buffer = await zip.generateAsync({ type: 'arraybuffer' });
    const slides = await parsePptxBuffer(buffer);

    expect(slides).toHaveLength(2);
    expect(slides[0]?.title).toBe('First Slide Title');
    expect(slides[0]?.boldTerms).toContain('Cache');
    expect(slides[1]?.title).toBe('الشريحة الثانية');
  });
});

describe('Smart slide & citation filtering', () => {
  it('skips cover slide, syllabus/references slides, Thank You slides, and citation lines', () => {
    const filtered = filterContentSlides([
      {
        index: 1,
        title: 'Machine Learning — DS471',
        bullets: [
          { text: 'DS471', level: 0 },
          { text: 'Instructor: Dr. Tariq', level: 0 },
          { text: 'Fall 2026', level: 0 },
        ],
        boldTerms: [],
        notes: null,
      },
      {
        index: 2,
        title: 'Course Syllabus & References',
        bullets: [
          { text: 'Primary book: Pattern Recognition (Ch 1, pg. 1-20)', level: 0 },
          { text: 'Secondary book: Elements of Statistical Learning', level: 0 },
        ],
        boldTerms: [],
        notes: null,
      },
      {
        index: 3,
        title: 'Supervised Learning',
        bullets: [
          { text: 'DS471', level: 0 },
          { text: 'Regression: predicting continuous numeric values from input features (Ch 5, pg. 122-140)', level: 0 },
          { text: 'Ch 5, pg. 122-140', level: 0 },
        ],
        boldTerms: [],
        notes: null,
      },
      {
        index: 4,
        title: 'Thank You! Questions?',
        bullets: [{ text: 'شكرا لحسن استماعكم', level: 0 }],
        boldTerms: [],
        notes: null,
      },
    ]);

    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.title).toBe('Supervised Learning');
    expect(filtered[0]?.bullets.map((b) => b.text)).toEqual([
      'Regression: predicting continuous numeric values from input features',
    ]);
  });

  it('strips inline parenthetical citations and isolated course codes', () => {
    const cleaned = filterSlideBullets([
      { text: 'DS471', level: 0 },
      { text: 'Overfitting: fitting noise instead of signal (Ch 3, pg. 44-49)', level: 0 },
    ]);
    expect(cleaned.map((b) => b.text)).toEqual([
      'Overfitting: fitting noise instead of signal',
    ]);
  });
});

describe('Course share payload round-trip', () => {
  it('encodes and decodes a full CourseBundle cleanly', async () => {
    const bundle = createDemoCourseBundle('en');
    const encoded = await encodeCourseSharePayload(bundle);
    const decoded = await decodeCourseSharePayload(encoded);
    expect(decoded.course.name).toBe(bundle.course.name);
    expect(decoded.modules).toHaveLength(bundle.modules.length);
    expect(decoded.lessons).toHaveLength(bundle.lessons.length);
  });
});

describe('4-stage slidePipeline', () => {
  it('strips institutional boilerplate, drops syllabus/divider slides, filters citations, and splits modules', () => {
    const chunks = runSlidePipeline(
      [
        {
          index: 1,
          title: 'Module 1: Overview of Security and Privacy',
          bullets: [
            { text: 'SAUDI ELECTRONIC UNIVERSITY', level: 0 },
            { text: 'College of Computing and Informatics', level: 0 },
            { text: 'DS470', level: 0 },
            { text: '26/12/2021', level: 0 },
          ],
          boldTerms: [],
          notes: null,
        },
        {
          index: 2,
          title: 'Weekly Learning Outcomes',
          bullets: [{ text: 'Understand security principles', level: 0 }],
          boldTerms: [],
          notes: null,
        },
        {
          index: 3,
          title: 'Authentication',
          bullets: [],
          boldTerms: [],
          notes: null,
        },
        {
          index: 4,
          title: 'CIA Triad',
          bullets: [
            { text: 'Confidentiality: ensuring data is accessible only to authorized users', level: 0 },
            { text: 'Source: Stallings, 6th Edition, Pearson, pg. 42', level: 0 },
          ],
          boldTerms: [],
          notes: null,
        },
        {
          index: 5,
          title: 'Module 2: Basic Cryptography',
          bullets: [
            { text: 'Symmetric Encryption: using one shared secret key for both encryption and decryption', level: 0 },
          ],
          boldTerms: [],
          notes: null,
        },
      ],
      'Fallback Module',
    );

    expect(chunks).toHaveLength(2);
    expect(chunks[0]?.title).toBe('Module 1: Overview of Security and Privacy');
    expect(chunks[0]?.slides).toHaveLength(1);
    expect(chunks[0]?.slides[0]?.bullets.map((b) => b.text)).toEqual([
      'Confidentiality: ensuring data is accessible only to authorized users',
    ]);
    expect(chunks[1]?.title).toBe('Module 2: Basic Cryptography');
    expect(chunks[1]?.slides).toHaveLength(1);
  });
});
