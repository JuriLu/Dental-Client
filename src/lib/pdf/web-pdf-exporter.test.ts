import { describe, expect, it, vi } from 'vitest';

import { WebPdfExporter, type BrowserDependencies, type PreviewTab } from './web-pdf-exporter';

const definition = { content: ['hi'] };
const doc = { html: () => '', definition: () => definition, fileName: 'PF-2026-0001.pdf', dialogTitle: 'PF-2026-0001' };

function fakeBrowser(): { browser: BrowserDependencies; tab: PreviewTab; later: (() => void)[] } {
  const later: (() => void)[] = [];
  const tab: PreviewTab = { location: { href: '' }, close: vi.fn() };
  const browser: BrowserDependencies = {
    createPdf: vi.fn(async () => new Blob(['%PDF'])),
    openTab: vi.fn(() => tab),
    createObjectUrl: vi.fn(() => 'blob:pdf'),
    revokeObjectUrl: vi.fn(),
    download: vi.fn(),
    later: (callback) => void later.push(callback),
  };
  return { browser, tab, later };
}

describe('WebPdfExporter', () => {
  it('downloads the PDF under the invoice’s name, without a print dialog', async () => {
    const { browser, later } = fakeBrowser();
    const exporter = new WebPdfExporter(browser);
    expect(exporter.sendKind).toBe('download');
    await exporter.send(doc);
    expect(browser.createPdf).toHaveBeenCalledWith(definition);
    expect(browser.download).toHaveBeenCalledWith('blob:pdf', 'PF-2026-0001.pdf');
    later.forEach((run) => run());
    expect(browser.revokeObjectUrl).toHaveBeenCalledWith('blob:pdf');
  });

  it('opens the preview tab at once and points it at the PDF', async () => {
    const { browser, tab } = fakeBrowser();
    const done = new WebPdfExporter(browser).preview(doc);
    expect(browser.openTab).toHaveBeenCalled();
    await done;
    expect(tab.location.href).toBe('blob:pdf');
  });

  it('closes the tab when the PDF cannot be built', async () => {
    const { browser, tab } = fakeBrowser();
    vi.mocked(browser.createPdf).mockRejectedValue(new Error('bad image'));
    await expect(new WebPdfExporter(browser).preview(doc)).rejects.toThrow('bad image');
    expect(tab.close).toHaveBeenCalled();
  });

  it('fails when the preview tab is blocked', async () => {
    const { browser } = fakeBrowser();
    vi.mocked(browser.openTab).mockReturnValue(null);
    await expect(new WebPdfExporter(browser).preview(doc)).rejects.toThrow();
  });
});
