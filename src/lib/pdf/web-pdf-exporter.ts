import type { TDocumentDefinitions } from 'pdfmake/interfaces';

import type { PdfDocument, PdfExporter } from './pdf-exporter.types';

/** A browser tab opened empty, to be pointed at the PDF once it is built. */
export type PreviewTab = { location: { href: string }; close: () => void };

/** The parts of the browser the exporter uses, injected so it can be tested without one. */
export type BrowserDependencies = {
  createPdf: (definition: TDocumentDefinitions) => Promise<Blob>;
  /** Null when a pop-up blocker refuses. */
  openTab: () => PreviewTab | null;
  createObjectUrl: (blob: Blob) => string;
  revokeObjectUrl: (url: string) => void;
  download: (url: string, fileName: string) => void;
  /** Runs `callback` later (setTimeout). */
  later: (callback: () => void, ms: number) => void;
};

/** How long the file's temporary address stays valid; the tab or download has read it long before. */
const URL_LIFETIME_MS = 60_000;

/** Web: builds the PDF file itself. Preview opens it in a new tab; download saves it without any print dialog. */
export class WebPdfExporter implements PdfExporter {
  public readonly sendKind: 'download' = 'download';

  public constructor(private readonly browser: BrowserDependencies) {}

  public async preview({ definition }: PdfDocument): Promise<void> {
    // Opened at once, inside the click, so pop-up blockers allow it.
    const tab = this.browser.openTab();
    if (!tab) throw new Error('The preview tab was blocked.');
    try {
      tab.location.href = await this.temporaryUrl(definition());
    } catch (error) {
      tab.close();
      throw error;
    }
  }

  public async send({ definition, fileName }: PdfDocument): Promise<void> {
    this.browser.download(await this.temporaryUrl(definition()), fileName);
  }

  private async temporaryUrl(definition: TDocumentDefinitions): Promise<string> {
    const url = this.browser.createObjectUrl(await this.browser.createPdf(definition));
    this.browser.later(() => this.browser.revokeObjectUrl(url), URL_LIFETIME_MS);
    return url;
  }
}
