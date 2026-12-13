import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { NativePdfExporter } from './native-pdf-exporter';
import type { PdfExporter } from './pdf-exporter.types';

/** Writes `<cache>/<fileName>`, replacing an older copy with the same name. */
async function save(base64: string, fileName: string): Promise<string> {
  const file = new File(Paths.cache, fileName);
  await file.write(base64, { encoding: 'base64' });
  return file.uri;
}

export const pdfExporter: PdfExporter = new NativePdfExporter({
  printToFile: (options) => Print.printToFileAsync(options),
  print: (options) => Print.printAsync(options),
  save,
  canShare: () => Sharing.isAvailableAsync(),
  share: (uri, options) => Sharing.shareAsync(uri, options),
});
