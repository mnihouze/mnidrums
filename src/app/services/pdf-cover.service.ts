import { DOCUMENT, Injectable, inject } from '@angular/core';

const CACHE_PREFIX = 'mnidrums.cover.';
/** Cover width in pixels (twice the 120px card cover, for sharp screens). */
const COVER_WIDTH = 240;

/**
 * Draws the first page of a PDF as an image, to use as a book cover.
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

  private async render(url: string): Promise<string | null> {
    // The legacy build also runs in older browsers (the modern one needs Promise.try).
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('assets/pdfjs/pdf.worker.min.mjs', this.document.baseURI).href;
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
