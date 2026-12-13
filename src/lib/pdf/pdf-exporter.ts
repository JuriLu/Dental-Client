import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { NativePdfExporter } from './native-pdf-exporter';
import type { PdfExporter } from './pdf-exporter.types';

/** Moves the printed file to `<cache>/<fileName>`, replacing an older copy with the same name. */
async function rename(uri: string, fileName: string): Promise<string> {
  const target = new File(Paths.cache, fileName);
  if (target.exists) target.delete();
  const file = new File(uri);
  await file.move(target);
  return file.uri;
}

export const pdfExporter: PdfExporter = new NativePdfExporter({
  printToFile: (options) => Print.printToFileAsync(options),
  print: (options) => Print.printAsync(options),
  rename,
  canShare: () => Sharing.isAvailableAsync(),
  share: (uri, options) => Sharing.shareAsync(uri, options),
});
