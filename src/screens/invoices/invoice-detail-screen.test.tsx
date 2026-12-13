import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { api, NotFoundError } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { pdfExporter } from '@/lib/pdf/pdf-exporter';
import { SharingUnavailableError } from '@/lib/pdf/pdf-exporter.types';
import { invoice, service } from '@/test/fixtures';
import { t } from '@/test/i18n';
import { resetAuth, routerMock } from '@/test/mocks';
import { renderWithProviders } from '@/test/render';

import { InvoiceDetailScreen } from './invoice-detail-screen';

jest.mock('expo-router', () => jest.requireActual('@/test/router-module'));
jest.mock('@/lib/auth/auth-context', () => jest.requireActual('@/test/auth-module'));
jest.mock('@/lib/confirm', () => ({ confirmAsync: jest.fn() }));

const confirm = jest.mocked(confirmAsync);

beforeEach(() => {
  resetAuth();
  confirm.mockResolvedValue(true);
  jest.spyOn(api.services, 'list').mockResolvedValue([
    service({ id: 's_crown', name: 'Zirconia crown', translations: { en: null, it: 'Corona in zirconia', sq: null } }),
  ]);
  jest.spyOn(api.invoices, 'get').mockResolvedValue(invoice({ validUntil: '2099-01-01' }));
});

async function open(): Promise<void> {
  await renderWithProviders(<InvoiceDetailScreen id="i1" />);
  await screen.findByText('PF-2026-0001');
}

describe('InvoiceDetailScreen', () => {
  it('shows the saved pro-forma: patient, dates, lines and totals', async () => {
    await open();
    expect(screen.getByLabelText(`${t('invoices.sectionPatient')}: Ana Berisha · P-0001`)).toBeOnTheScreen();
    expect(screen.getByText('Root canal treatment')).toBeOnTheScreen();
    expect(screen.getByText('Zirconia crown')).toBeOnTheScreen();
    expect(screen.getByText('Treatment in two sessions.')).toBeOnTheScreen();
    const total = screen.getAllByLabelText(new RegExp(`^${t('invoices.grandTotal')}: `));
    expect(total[0]?.props.accessibilityLabel.replace(/\D/g, '')).toBe('43500');
    expect(screen.getAllByText(t('invoiceStatus.issued'))).toHaveLength(2); // the badge and the selected status
    expect(screen.getByRole('radio', { name: t('invoiceStatus.issued') })).toBeChecked();
  });

  it('shares the PDF named after the invoice, in the UI language', async () => {
    const send = jest.spyOn(pdfExporter, 'send').mockResolvedValue();
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.share') }));
    await waitFor(() => expect(send).toHaveBeenCalled());
    const document = send.mock.calls[0]![0];
    expect(document.fileName).toBe('PF-2026-0001.pdf');
    expect(document.html()).toContain(t('pdf.title'));
    expect(document.html()).toContain('Root canal treatment');
    expect(JSON.stringify(document.definition())).toContain('Zirconia crown');
  });

  it('changes the PDF language, and writes the treatments and the PDF in it', async () => {
    const changed = invoice({ language: 'it', validUntil: '2099-01-01' });
    const setLanguage = jest.spyOn(api.invoices, 'setLanguage').mockImplementation(async () => {
      jest.spyOn(api.invoices, 'get').mockResolvedValue(changed);
      return changed;
    });
    const send = jest.spyOn(pdfExporter, 'send').mockResolvedValue();
    await open();
    await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${t('invoices.pdfLanguage')}`) }));
    await fireEvent.press(screen.getByRole('button', { name: t('languages.it') }));
    expect(setLanguage).toHaveBeenCalledWith('i1', 'it');
    expect(await screen.findByText(t('invoices.languageChanged'))).toBeOnTheScreen();
    expect(await screen.findByText('Corona in zirconia')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: t('invoices.share') }));
    await waitFor(() => expect(send).toHaveBeenCalled());
    const html = send.mock.calls.at(-1)![0].html();
    expect(html).toContain('lang="it"');
    expect(html).toContain('Corona in zirconia');
    expect(html).toContain('Il pagamento deve essere effettuato');
  });

  it('previews the PDF', async () => {
    const preview = jest.spyOn(pdfExporter, 'preview').mockResolvedValue();
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.preview') }));
    await waitFor(() => expect(preview).toHaveBeenCalledWith(expect.objectContaining({ fileName: 'PF-2026-0001.pdf' })));
  });

  it('says why the PDF could not be shared', async () => {
    jest.spyOn(pdfExporter, 'send').mockRejectedValueOnce(new SharingUnavailableError('no'));
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.share') }));
    expect(await screen.findByText(t('invoices.shareUnavailable'))).toBeOnTheScreen();

    jest.spyOn(pdfExporter, 'send').mockRejectedValueOnce(new Error('print failed'));
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.share') }));
    expect(await screen.findByText(t('invoices.pdfFailed'))).toBeOnTheScreen();
  });

  it('marks it accepted in one tap and confirms it', async () => {
    const setStatus = jest.spyOn(api.invoices, 'setStatus').mockResolvedValue(invoice({ status: 'accepted', validUntil: '2099-01-01' }));
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: t('invoiceStatus.accepted') }));
    expect(setStatus).toHaveBeenCalledWith('i1', 'accepted');
    expect(await screen.findByText(t('invoices.statusChanged', { status: t('invoiceStatus.accepted') }))).toBeOnTheScreen();
  });

  it('puts the status back and says so when the change fails', async () => {
    jest.spyOn(api.invoices, 'setStatus').mockRejectedValue(new Error('boom'));
    await open();
    await fireEvent.press(screen.getByRole('radio', { name: t('invoiceStatus.accepted') }));
    expect(await screen.findByText(new RegExp(`^${t('invoices.statusFailed')}`))).toBeOnTheScreen();
    await waitFor(() => expect(screen.getByRole('radio', { name: t('invoiceStatus.issued') })).toBeChecked());
  });

  it('warns that an issued pro-forma is past its date', async () => {
    jest.spyOn(api.invoices, 'get').mockResolvedValue(invoice({ validUntil: '2020-01-31' }));
    await renderWithProviders(<InvoiceDetailScreen id="i1" />);
    expect(await screen.findByText(t('invoices.expiredOn', { date: '31/01/2020' }))).toBeOnTheScreen();
    expect(screen.getByText(t('invoiceStatus.expired'))).toBeOnTheScreen();
  });

  it('duplicates, edits and opens the patient', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.duplicate') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/invoices/new', params: { from: 'i1' } });
    await fireEvent.press(screen.getByRole('button', { name: t('common.edit') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/invoices/[id]/edit', params: { id: 'i1' } });
    await fireEvent.press(screen.getByRole('button', { name: t('invoices.openPatient') }));
    expect(routerMock.push).toHaveBeenCalledWith({ pathname: '/patients/[id]', params: { id: 'p1' } }, { withAnchor: true });
  });

  it('deletes after confirmation and goes back', async () => {
    const remove = jest.spyOn(api.invoices, 'remove').mockResolvedValue();
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.delete') }));
    expect(confirm).toHaveBeenCalledWith(t('invoices.deleteConfirm', { number: 'PF-2026-0001' }), t('common.delete'));
    expect(await screen.findByText(t('invoices.deleted'))).toBeOnTheScreen();
    expect(remove).toHaveBeenCalledWith('i1');
    expect(routerMock.back).toHaveBeenCalled();
  });

  it('keeps it when the confirmation is declined', async () => {
    confirm.mockResolvedValue(false);
    const remove = jest.spyOn(api.invoices, 'remove');
    await open();
    await fireEvent.press(screen.getByRole('button', { name: t('common.delete') }));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(remove).not.toHaveBeenCalled();
  });

  it('says so when the invoice no longer exists', async () => {
    jest.spyOn(api.invoices, 'get').mockRejectedValue(new NotFoundError('gone'));
    await renderWithProviders(<InvoiceDetailScreen id="nope" />);
    expect(await screen.findByText(t('invoices.notFound'))).toBeOnTheScreen();
  });
});
