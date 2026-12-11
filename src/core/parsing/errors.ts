export type ParseErrorCode =
  | 'FILE_TOO_LARGE'
  | 'TOO_MANY_PAGES'
  | 'LEGACY_PPT'
  | 'UNSUPPORTED_FORMAT'
  | 'SCANNED_PDF'
  | 'ENCRYPTED_FILE'
  | 'CORRUPT_FILE'
  | 'EMPTY_CONTENT';

export class SlideParseError extends Error {
  public readonly code: ParseErrorCode;

  constructor(code: ParseErrorCode, message: string) {
    super(message);
    this.name = 'SlideParseError';
    this.code = code;
  }
}

export const PARSE_LIMITS = {
  MAX_FILE_SIZE_BYTES: 50 * 1024 * 1024, // 50 MB
  MAX_PAGES: 300,
} as const;
