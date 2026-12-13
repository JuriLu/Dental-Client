import { colors } from '@/theme/colors';

import type { InvoiceContent, LabelledText } from './invoice-content';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Text as safe HTML; line breaks are kept. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c).replace(/\r?\n/g, '<br>');
}

/** "Label: value" lines. */
function details(rows: readonly LabelledText[]): string {
  return rows
    .map(({ label, value }) => `<div><span class="muted">${escapeHtml(label)}:</span> ${escapeHtml(value)}</div>`)
    .join('');
}

function section(className: string, { label, value }: LabelledText): string {
  return `<div class="${className}"><h3>${escapeHtml(label)}</h3><div>${escapeHtml(value)}</div></div>`;
}

/** The pro-forma as a printable A4 HTML page (what `expo-print` turns into a PDF on the phone). */
export function invoiceHtml(c: InvoiceContent): string {
  const cell = (tag: 'th' | 'td', text: string, index: number): string => {
    const column = c.columns[index];
    const classes = [
      column?.align === 'right' ? 'num' : '',
      tag === 'td' && column?.kind === 'index' ? 'muted' : '',
      tag === 'td' && index === c.columns.length - 1 ? 'strong' : '',
    ].filter(Boolean);
    return `<${tag}${classes.length ? ` class="${classes.join(' ')}"` : ''}>${escapeHtml(text)}</${tag}>`;
  };
  const head = c.columns.map((column, i) => cell('th', column.label, i)).join('');
  const rows = c.rows.map((row) => `<tr>${row.map((text, i) => cell('td', text, i)).join('')}</tr>`).join('');
  const dates = c.dates
    .map((d) => `<div class="small">${escapeHtml(d.label)}: <span class="strong">${escapeHtml(d.value)}</span></div>`)
    .join('');
  const totals = c.subtotals
    .map((r) => `<tr><td class="muted">${escapeHtml(r.label)}</td><td class="num">${escapeHtml(r.value)}</td></tr>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="${c.language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(c.number)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Roboto, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; font-size: 11pt;
         color: ${colors.text}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { max-width: 186mm; margin: 0 auto; }
  .muted { color: ${colors.textSecondary}; }
  .strong { font-weight: 600; }
  header { display: flex; justify-content: space-between; gap: 16px; padding-bottom: 12px;
           border-bottom: 3px solid ${colors.primary}; }
  .clinic { display: flex; gap: 12px; align-items: flex-start; }
  .clinic img { width: 64px; height: 64px; object-fit: contain; }
  .clinic h1 { margin: 0 0 4px; font-size: 16pt; color: ${colors.primaryDark}; }
  .meta { text-align: right; }
  .meta h2 { margin: 0 0 6px; font-size: 15pt; letter-spacing: 0.5px; text-transform: uppercase; color: ${colors.primary}; }
  .meta .number { font-size: 13pt; font-weight: 700; margin-bottom: 4px; }
  .small { font-size: 9.5pt; line-height: 1.45; }
  .parties { display: flex; gap: 16px; margin: 16px 0; }
  .box { flex: 1; padding: 10px 12px; border-radius: 8px; background: ${colors.primarySoft}; }
  .box h3 { margin: 0 0 4px; font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.8px; color: ${colors.primary}; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.5px; color: ${colors.textSecondary};
       border-bottom: 1px solid ${colors.borderStrong}; padding: 6px 6px; }
  td { padding: 7px 6px; border-bottom: 1px solid ${colors.border}; vertical-align: top; }
  tr { page-break-inside: avoid; }
  .num { text-align: right; white-space: nowrap; }
  .totals { margin: 12px 0 0 auto; width: 260px; }
  .totals td { border: none; padding: 3px 6px; }
  .totals .grand td { border-top: 2px solid ${colors.primary}; padding-top: 7px; font-size: 13pt; font-weight: 700; color: ${colors.primaryDark}; }
  .due { margin-top: 18px; font-weight: 600; }
  .notes { margin-top: 18px; }
  .notes h3, .bank h3 { margin: 0 0 4px; font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.8px; color: ${colors.primary}; }
  .bank { margin-top: 8px; }
  .bottom { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; margin-top: 24px; page-break-inside: avoid; }
  .sign { min-width: 200px; text-align: center; }
  .sign img { max-width: 200px; max-height: 70px; object-fit: contain; }
  .sign .line { border-top: 1px solid ${colors.borderStrong}; padding-top: 4px; margin-top: 4px; }
  footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid ${colors.border}; text-align: center; }
</style>
</head>
<body>
<div class="page">
  <header>
    <div class="clinic">
      ${c.clinic.logoUrl ? `<img src="${c.clinic.logoUrl}" alt="">` : ''}
      <div>
        <h1>${escapeHtml(c.clinic.name)}</h1>
        <div class="small muted">${c.clinic.lines.map((line) => `<div>${escapeHtml(line)}</div>`).join('')}</div>
      </div>
    </div>
    <div class="meta">
      <h2>${escapeHtml(c.title)}</h2>
      <div class="number">${escapeHtml(c.numberLine)}</div>
      ${dates}
    </div>
  </header>

  <div class="parties">
    <div class="box">
      <h3>${escapeHtml(c.patient.heading)}</h3>
      <div class="strong">${escapeHtml(c.patient.name)}</div>
      <div class="small">
        ${details(c.patient.details)}
        ${c.patient.address ? `<div>${escapeHtml(c.patient.address)}</div>` : ''}
      </div>
    </div>
    <div class="box">
      <h3>${escapeHtml(c.dentist.heading)}</h3>
      <div class="strong">${escapeHtml(c.dentist.name)}</div>
      <div class="small">${details(c.dentist.details)}</div>
    </div>
  </div>

  <table>
    <thead><tr>${head}</tr></thead>
    <tbody>${rows}</tbody>
  </table>

  <table class="totals">
    ${totals}
    <tr class="grand"><td>${escapeHtml(c.total.label)}</td><td class="num">${escapeHtml(c.total.value)}</td></tr>
  </table>
  <div class="small muted" style="text-align: right; margin-top: 4px;">${escapeHtml(c.amountsIn)}</div>

  ${c.dueSentence ? `<div class="due">${escapeHtml(c.dueSentence)}</div>` : ''}
  ${c.notes ? section('notes', c.notes) : ''}

  <div class="bottom">
    <div class="small">
      ${c.payment ? details([c.payment.method]) : ''}
      ${c.payment?.bank ? section('bank', c.payment.bank) : ''}
    </div>
    <div class="sign">
      ${c.signature.imageUrl ? `<img src="${c.signature.imageUrl}" alt="">` : '<div style="height: 56px"></div>'}
      <div class="line small">${escapeHtml(c.signature.caption)}</div>
    </div>
  </div>

  ${c.footer ? `<footer class="small muted">${escapeHtml(c.footer)}</footer>` : ''}
</div>
</body>
</html>`;
}
