import type { Currency, Invoice, InvoiceInput, InvoiceStatus, Language } from '@/types/api';

import type { Page } from '../http-client';

import { CrudRepository } from './crud-repository';

export type InvoiceQuery = {
  /** Full-text search over number, patient name, lines, … */
  q?: string;
  patientId?: string;
  appointmentId?: string;
  status?: InvoiceStatus;
  currency?: Currency;
  /** `yyyy-MM-dd`, inclusive. Used to tell expired from still-valid issued invoices. */
  validUntil_gte?: string;
  validUntil_lte?: string;
  _sort?: string;
  _order?: string;
  _page?: number;
  _limit?: number;
};

/** Pro-forma invoices (`/invoices`). The server numbers them, totals them and freezes the snapshots. */
export class InvoiceRepository extends CrudRepository<Invoice, InvoiceInput, InvoiceQuery> {
  protected override readonly path: string = '/invoices';

  /** One page of invoices plus the total, for the infinite list. */
  public listPage(query: InvoiceQuery, signal?: AbortSignal): Promise<Page<Invoice>> {
    return this.http.requestPage<Invoice>(this.path, { query, signal });
  }

  public setStatus(id: string, status: InvoiceStatus): Promise<Invoice> {
    return this.update(id, { status });
  }

  public setLanguage(id: string, language: Language): Promise<Invoice> {
    return this.update(id, { language });
  }
}
