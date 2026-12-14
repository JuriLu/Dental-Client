import { SharingUnavailableError, type PdfDocument, type PdfExporter } from './pdf-exporter.types';

/** A4 in points (72 per inch): expo-print defaults to US Letter. */
export const A4 = { width: 595, height: 842 } as const;

/** The native calls the exporter needs, injected so the class can be tested without a device. */
export type NativePdfDependencies = {
  /** Renders HTML to a PDF; resolves with its bytes as base64 (expo-print `printToFileAsync`). */
  printToFile: (options: { html: string; width: number; height: number; base64: true }) => Promise<{ base64?: string }>;
  /** Opens the system print preview (expo-print `printAsync`). */
  print: (options: { html: string; width: number; height: number }) => Promise<void>;
  /** Writes the bytes to `fileName` in the app's own cache (expo-file-system); resolves with its URI. */
  save: (base64: string, fileName: string) => Promise<string>;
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
    // The printed file has a random name and lies outside the folder the app may touch (in Expo Go), so it is not
    // moved: its bytes are written again under the invoice number, which is what the receiver sees.
    const { base64 } = await this.native.printToFile({ html: html(), base64: true, ...A4 });
    if (!base64) throw new Error('The PDF could not be read.');
    const named = await this.native.save(base64, fileName);
    await this.native.share(named, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle });
  }
}
