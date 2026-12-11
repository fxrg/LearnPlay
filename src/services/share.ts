import type { CourseBundle } from '@/types/curriculum';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function readStreamBytes(readable: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function compressString(text: string): Promise<string> {
  const utf8 = new TextEncoder().encode(text);
  if (typeof CompressionStream === 'undefined') {
    return `u_${toBase64Url(utf8)}`;
  }

  const cs = new CompressionStream('deflate-raw');
  const readPromise = readStreamBytes(cs.readable);
  const writer = cs.writable.getWriter();
  await writer.write(utf8);
  await writer.close();

  const compressed = await readPromise;
  return `z_${toBase64Url(compressed)}`;
}

async function decompressString(payload: string): Promise<string> {
  if (payload.startsWith('u_')) {
    const bytes = fromBase64Url(payload.slice(2));
    return new TextDecoder().decode(bytes);
  }

  const raw = payload.startsWith('z_') ? payload.slice(2) : payload;
  const bytes = fromBase64Url(raw);

  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream is not supported in this browser');
  }

  const ds = new DecompressionStream('deflate-raw');
  const readPromise = readStreamBytes(ds.readable);
  const writer = ds.writable.getWriter();
  await writer.write(new Uint8Array(bytes));
  await writer.close();

  const decompressed = await readPromise;
  return new TextDecoder().decode(decompressed);
}

export async function encodeCourseSharePayload(bundle: CourseBundle): Promise<string> {
  const json = JSON.stringify(bundle);
  return compressString(json);
}

export async function decodeCourseSharePayload(payload: string): Promise<CourseBundle> {
  const json = await decompressString(payload);
  const parsed = JSON.parse(json) as Partial<CourseBundle>;
  if (!parsed.course || !Array.isArray(parsed.modules) || !Array.isArray(parsed.lessons)) {
    throw new Error('Invalid shared course payload');
  }
  return {
    course: parsed.course,
    modules: parsed.modules,
    lessons: parsed.lessons,
  };
}

export async function createCourseShareUrl(bundle: CourseBundle): Promise<string> {
  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://learnplay.app/';

  const compressed = await encodeCourseSharePayload(bundle);
  return `${baseUrl}#share=${compressed}`;
}

export async function resolveIncomingSharedCourse(): Promise<CourseBundle | null> {
  if (typeof window === 'undefined') return null;

  const hash = window.location.hash;
  if (hash.startsWith('#share=')) {
    const payload = decodeURIComponent(hash.slice('#share='.length));
    if (payload) {
      return decodeCourseSharePayload(payload);
    }
  }

  return null;
}

export function clearShareParamsFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.delete('shareId');
  if (url.hash.startsWith('#share=')) {
    url.hash = '';
  }
  window.history.replaceState({}, '', url.toString());
}
