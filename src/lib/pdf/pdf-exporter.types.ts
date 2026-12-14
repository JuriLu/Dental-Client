import type { TDocumentDefinitions } from 'pdfmake/interfaces';

/** A pro-forma ready to leave the app, in both forms: each platform's exporter uses the one it can turn into a file. */
export type PdfDocument = {
  /** For `expo-print` on the phone. */
  html: () => string;
  /** For pdfmake on the web. */
  definition: () => TDocumentDefinitions;
  /** e.g. `PF-2026-0001.pdf` */
  fileName: string;
  /** Title of the share dialog (Android). */
  dialogTitle: string;
};

/** How the PDF leaves the app on this platform. One implementation per platform. */
export interface PdfExporter {
  /** `share`: the phone's share sheet (WhatsApp, email…). `download`: the file is saved by the browser. */
  readonly sendKind: 'share' | 'download';
  /** Shows the document; from there it can also be printed. */
  preview(document: PdfDocument): Promise<void>;
  /** Shares the PDF file (Android) or downloads it (web). */
  send(document: PdfDocument): Promise<void>;
}

/** The phone cannot share files (no app to share to). */
export class SharingUnavailableError extends Error {}
