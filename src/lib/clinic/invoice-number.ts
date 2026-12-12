/**
 * The pro-forma number the server will assign: `PREFIX-YYYY-####` (see ../Dental-Server/server.js).
 * Used to preview the numbering while the prefix is being edited.
 */
export function formatInvoiceNumber(prefix: string, year: number, sequence: number): string {
  return `${prefix}-${year}-${String(sequence).padStart(4, '0')}`;
}
