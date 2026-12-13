import { SharingUnavailableError, type PdfDocument, type PdfExporter } from './pdf-exporter.types';

/** A4 in points (72 per inch): expo-print defaults to US Letter. */
export const A4 = { width: 595, height: 842 } as const;

/** The native calls the exporter needs, injected so the class can be tested without a device. */
export type NativePdfDependencies = {
  /** Renders HTML to a PDF file in the cache; resolves with its URI (expo-print `printToFileAsync`). */
  printToFile: (options: { html: string; width: number; height: number }) => Promise<{ uri: string }>;
  /** Opens the system print preview (expo-print `printAsync`). */
  print: (options: { html: string; width: number; height: number }) => Promise<void>;
  /** Gives the file `fileName` (expo-file-system); resolves with the new URI. */
  rename: (uri: string, fileName: string) => Promise<string>;
  canShare: () => Promise<boolean>;
  /** expo-sharing `shareAsync`. */
  share: (uri: string, options: { mimeType: string; UTI: string; dialogTitle: string }) => Promise<void>;
};

/** Android (and iOS): a real PDF file, handed to the share sheet; preview through the system print dialog. */
export class NativePdfExporter implements PdfExporter {
  public readonly sendKind: 'share' = 'share';

  public constructor(private readonly native: NativePdfDependencies) {}

  public async preview({ html }: PdfDocument): Promise<void> {
    await this.native.print({ html: html(), ...A4 });
  }

  public async send({ html, fileName, dialogTitle }: PdfDocument): Promise<void> {
    if (!(await this.native.canShare())) throw new SharingUnavailableError('Sharing is not available on this device.');
    const { uri } = await this.native.printToFile({ html: html(), ...A4 });
    // The printed file has a random name; the receiver should see the invoice number instead.
    const named = await this.native.rename(uri, fileName);
    await this.native.share(named, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle });
  }
}
