import type { Tone } from '@/theme/colors';
import type { Invoice, InvoiceStatus } from '@/types/api';

/** The statuses the owner sets by hand. "Expired" follows from the date instead (see `shownStatus`). */
export const SETTABLE_INVOICE_STATUSES = ['draft', 'issued', 'accepted'] as const satisfies readonly InvoiceStatus[];

export const invoiceStatusTone = {
  draft: 'neutral',
  issued: 'info',
  accepted: 'success',
  expired: 'danger',
} as const satisfies Record<InvoiceStatus, Tone>;

/**
 * The status to show: an issued pro-forma whose validity has run out reads "Expired" without anyone saving it.
 * @param today `yyyy-MM-dd`, local.
 */
export function shownStatus(invoice: Pick<Invoice, 'status' | 'validUntil'>, today: string): InvoiceStatus {
  return invoice.status === 'issued' && invoice.validUntil < today ? 'expired' : invoice.status;
}

/** `PF-2026-0001.pdf`; anything a file system might refuse becomes a dash. */
export function invoiceFileName(number: string): string {
  return `${number.replace(/[^\w.-]+/g, '-') || 'invoice'}.pdf`;
}
