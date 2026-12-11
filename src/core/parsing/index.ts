import type { Slide } from '@/types/curriculum';
import { PARSE_LIMITS, SlideParseError } from './errors';
import { parsePdfBuffer } from './pdfParser';
import { parsePptxBuffer } from './pptxParser';

export { SlideParseError, PARSE_LIMITS } from './errors';
export { buildSlidesFromPdfPages, parsePdfBuffer } from './pdfParser';
export { parsePptxBuffer } from './pptxParser';
export { filterContentSlides, filterSlideBullets, isNonContentSlide } from './slideFilter';
export { detectLanguage, isBarePageNumber, normalizeLine, normalizeText, stableHash } from './normalize';

export async function parseSlideFile(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<Slide[]> {
  if (file.size > PARSE_LIMITS.MAX_FILE_SIZE_BYTES) {
    throw new SlideParseError('FILE_TOO_LARGE', 'File exceeds the 50 MB limit.');
  }

  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.ppt')) {
    throw new SlideParseError(
      'LEGACY_PPT',
      'Legacy .ppt files are not supported. Open it in PowerPoint and save as .pptx or .pdf.',
    );
  }

  const buffer = await file.arrayBuffer();

  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePdfBuffer(buffer, onProgress);
  }

  if (
    lowerName.endsWith('.pptx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ) {
    return parsePptxBuffer(buffer, onProgress);
  }

  throw new SlideParseError(
    'UNSUPPORTED_FORMAT',
    'Unsupported file format. Please upload a .pdf or .pptx lecture file.',
  );
}
