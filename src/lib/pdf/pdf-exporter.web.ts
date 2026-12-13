import type { TDocumentDefinitions } from 'pdfmake/interfaces';

import type { PdfExporter } from './pdf-exporter.types';
import { WebPdfExporter } from './web-pdf-exporter';

/** pdfmake and its fonts are large, so they are loaded the first time a PDF is asked for. */
async function createPdf(definition: TDocumentDefinitions): Promise<Blob> {
  const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  pdfMake.addVirtualFileSystem(fonts);
  return pdfMake.createPdf(definition).getBlob();
}

export const pdfExporter: PdfExporter = new WebPdfExporter({
  createPdf,
  openTab: () => globalThis.open('', '_blank'),
  createObjectUrl: (blob) => URL.createObjectURL(blob),
  revokeObjectUrl: (url) => URL.revokeObjectURL(url),
  download: (url, fileName) => {
    const link = globalThis.document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
  },
  later: (callback, ms) => void setTimeout(callback, ms),
});
