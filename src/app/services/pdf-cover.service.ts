import { DOCUMENT, Injectable, inject } from '@angular/core';

const CACHE_PREFIX = 'mnidrums.cover.';

/** An open PDF, to show its pages one at a time. */
export interface PdfReader {
  pages: number;
  /** Draws page `page` (from 1) on `canvas`, `width` CSS pixels wide; a newer call cancels an older one. */
  render(page: number, canvas: HTMLCanvasElement, width: number): Promise<void>;
  /** Frees the PDF (call when the reader closes). */
  destroy(): Promise<void>;
}
/** Cover width in pixels (twice the 120px card cover, for sharp screens). */
const COVER_WIDTH = 240;

/**
 * Draws the first page of a PDF as an image, to use as a book cover, and
 * opens PDFs to read page by page (the book window).
 * pdf.js is only downloaded when a cover is needed, and each cover is kept in
 * this browser (localStorage), so the PDF isn't read again on the next visit.
 */
@Injectable({ providedIn: 'root' })
export class PdfCoverService {
  private readonly document = inject(DOCUMENT);
  private readonly pending = new Map<string, Promise<string | null>>();

  /**
   * A data: URL with the first page of the PDF at `url`, or null if it can't
   * be read. `key` names the cover in the cache (use the file's path, since
   * Storage links change).
   */
  cover(key: string, url: string): Promise<string | null> {
    const cached = readCache(key);
    if (cached) return Promise.resolve(cached);
    let job = this.pending.get(key);
    if (!job) {
      job = this.render(url)
        .then((image) => {
          if (image) writeCache(key, image);
          return image;
        })
        .catch((error) => {
          console.warn('Could not draw the PDF cover', error);
          this.pending.delete(key);
          return null;
        });
      this.pending.set(key, job);
    }
    return job;
  }

  /** Opens the PDF at `url` to read its pages (the book viewer). */
  async open(url: string): Promise<PdfReader> {
    const pdfjs = await this.pdfjs();
    const task = pdfjs.getDocument({ url });
    const pdf = await task.promise;
    let current: { cancel(): void; promise: Promise<void> } | null = null;
    return {
      pages: pdf.numPages,
      async render(number, canvas, width) {
        current?.cancel();
        const page = await pdf.getPage(number);
        const base = page.getViewport({ scale: 1 });
        const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: (width * ratio) / base.width });
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const job = page.render({ canvas, viewport });
        current = job;
        try {
          await job.promise;
        } catch (error) {
          // A newer page replaced this one before it finished.
          if ((error as { name?: string })?.name !== 'RenderingCancelledException') throw error;
        }
      },
      destroy: () => task.destroy(),
    };
  }

  private async pdfjs() {
    // The legacy build also runs in older browsers (the modern one needs Promise.try).
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('assets/pdfjs/pdf.worker.min.mjs', this.document.baseURI).href;
    return pdfjs;
  }

  private async render(url: string): Promise<string | null> {
    const pdfjs = await this.pdfjs();
    // Range requests + no auto-fetch: only the parts needed for page 1 are downloaded.
    const task = pdfjs.getDocument({ url, disableAutoFetch: true, disableStream: true });
    const pdf = await task.promise;
    try {
      const page = await pdf.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: COVER_WIDTH / base.width });
      const canvas = this.document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      return canvas.toDataURL('image/jpeg', 0.8);
    } finally {
      await task.destroy();
    }
  }
}

function readCache(key: string): string | null {
  try {
    return localStorage.getItem(CACHE_PREFIX + key);
  } catch {
    return null;
  }
}

function writeCache(key: string, image: string): void {
  try {
    localStorage.setItem(CACHE_PREFIX + key, image);
  } catch {
    // Storage full or blocked: the cover is just drawn again next time.
  }
}
