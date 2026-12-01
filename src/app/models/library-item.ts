import { LocalizedText } from '../i18n/i18n.service';

/**
 * One file in a library page. Texts can be a plain string (same in every
 * language, e.g. a book title) or `{ en: '…', 'pt-BR': '…' }`.
 */
export interface LibraryItem {
  title: LocalizedText;
  description?: LocalizedText;
  /** Path to a thumbnail image (png/jpg) under /assets */
  imagePath?: string;
  /** Path to a pdf file under /assets, or a full URL */
  pdfPath?: string;
  /** External link, e.g. a video or reference page */
  linkUrl?: string;
  linkLabel?: LocalizedText;
  embedded?: boolean;
}
