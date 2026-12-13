import { describe, expect, it, vi } from 'vitest';

import { A4, NativePdfExporter, type NativePdfDependencies } from './native-pdf-exporter';
import { SharingUnavailableError } from './pdf-exporter.types';

const doc = { html: () => '<p>hi</p>', definition: () => ({ content: [] }), fileName: 'PF-2026-0001.pdf', dialogTitle: 'PF-2026-0001' };

function fakes(canShare = true): NativePdfDependencies & { [K in keyof NativePdfDependencies]: ReturnType<typeof vi.fn> } {
  return {
    printToFile: vi.fn(async () => ({ uri: 'file:///cache/Print/abc.pdf' })),
    print: vi.fn(async () => undefined),
    rename: vi.fn(async (_uri: string, name: string) => `file:///cache/${name}`),
    canShare: vi.fn(async () => canShare),
    share: vi.fn(async () => undefined),
  };
}

describe('NativePdfExporter', () => {
  it('previews in the system print dialog, on A4', async () => {
    const native = fakes();
    await new NativePdfExporter(native).preview(doc);
    expect(native.print).toHaveBeenCalledWith({ html: '<p>hi</p>', ...A4 });
  });

  it('prints an A4 PDF, names it after the invoice and opens the share sheet', async () => {
    const native = fakes();
    const exporter = new NativePdfExporter(native);
    expect(exporter.sendKind).toBe('share');
    await exporter.send(doc);
    expect(native.printToFile).toHaveBeenCalledWith({ html: '<p>hi</p>', width: 595, height: 842 });
    expect(native.rename).toHaveBeenCalledWith('file:///cache/Print/abc.pdf', 'PF-2026-0001.pdf');
    expect(native.share).toHaveBeenCalledWith('file:///cache/PF-2026-0001.pdf', {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: 'PF-2026-0001',
    });
  });

  it('says so when the phone cannot share, before printing anything', async () => {
    const native = fakes(false);
    await expect(new NativePdfExporter(native).send(doc)).rejects.toBeInstanceOf(SharingUnavailableError);
    expect(native.printToFile).not.toHaveBeenCalled();
  });
});
