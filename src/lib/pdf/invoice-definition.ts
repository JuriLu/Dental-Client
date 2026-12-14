import type { Column, Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';

import { colors } from '@/theme/colors';

import type { InvoiceContent, LabelledText } from './invoice-content';

/** A4 is 595 pt wide; these margins leave 515 pt of content. */
const MARGIN = 40;
const CONTENT_WIDTH = 515;

/** pdfmake embeds PNG and JPEG data URLs; anything else is left out rather than failing the whole document. */
function embeddable(url: string | null): string | null {
  return url && /^data:image\/(png|jpe?g);base64,/.test(url) ? url : null;
}

function labelled(rows: readonly LabelledText[]): Content[] {
  return rows.map(({ label, value }) => ({ text: [{ text: `${label}: `, style: 'muted' }, value] }));
}

function heading(text: string, top = 0): Content {
  return { text: text.toUpperCase(), style: 'heading', margin: [0, top, 0, 2] };
}

function party(title: string, name: string, lines: Content[]): TableCell {
  return { fillColor: colors.primarySoft, stack: [heading(title), { text: name, bold: true }, { stack: lines, style: 'small' }] };
}

function rule(width: number, color: string, margin: [number, number, number, number] = [0, 0, 0, 0]): Content {
  return {
    margin,
    canvas: [{ type: 'line', x1: 0, y1: 0, x2: CONTENT_WIDTH, y2: 0, lineWidth: width, lineColor: color }],
  };
}

function header(c: InvoiceContent): Content {
  const logo = embeddable(c.clinic.logoUrl);
  const clinic: Column = {
    width: '*',
    columnGap: 10,
    columns: [
      ...(logo ? [{ image: logo, fit: [48, 48] as [number, number], width: 48 }] : []),
      {
        width: '*',
        stack: [
          { text: c.clinic.name, style: 'clinicName' },
          { text: c.clinic.lines.join('\n'), style: ['small', 'muted'] },
        ],
      },
    ],
  };
  const meta: Column = {
    width: 210,
    alignment: 'right',
    stack: [
      { text: c.title.toUpperCase(), style: 'title' },
      { text: c.numberLine, style: 'number' },
      ...c.dates.map((d): Content => ({ text: [`${d.label}: `, { text: d.value, bold: true }], style: 'small' })),
    ],
  };
  return { columns: [clinic, meta], columnGap: 16, margin: [0, 0, 0, 10] };
}

function parties(c: InvoiceContent): Content {
  const address: Content[] = c.patient.address ? [c.patient.address] : [];
  return {
    margin: [0, 14, 0, 14],
    table: {
      widths: ['*', 8, '*'],
      body: [
        [
          party(c.patient.heading, c.patient.name, [...labelled(c.patient.details), ...address]),
          { text: '' },
          party(c.dentist.heading, c.dentist.name, labelled(c.dentist.details)),
        ],
      ],
    },
    layout: {
      hLineWidth: () => 0,
      vLineWidth: () => 0,
      paddingLeft: (i) => (i === 1 ? 0 : 9),
      paddingRight: (i) => (i === 1 ? 0 : 9),
      paddingTop: () => 8,
      paddingBottom: () => 8,
    },
  };
}

function lines(c: InvoiceContent): Content {
  const head: TableCell[] = c.columns.map((column) => ({
    text: column.label.toUpperCase(),
    style: 'columnHead',
    alignment: column.align,
  }));
  const body: TableCell[][] = c.rows.map((row) =>
    row.map((text, i) => ({
      text,
      alignment: c.columns[i]?.align ?? 'left',
      color: c.columns[i]?.kind === 'index' ? colors.textSecondary : colors.text,
      bold: i === row.length - 1,
      noWrap: c.columns[i]?.kind === 'amount',
    })),
  );
  return {
    table: {
      headerRows: 1,
      dontBreakRows: true,
      // The description takes what the other columns leave.
      widths: c.columns.map((_column, i) => (i === 1 ? '*' : 'auto')),
      body: [head, ...body],
    },
    layout: {
      hLineWidth: (i) => (i === 0 ? 0 : 0.8),
      vLineWidth: () => 0,
      hLineColor: (i) => (i === 1 ? colors.borderStrong : colors.border),
      paddingTop: () => 5,
      paddingBottom: () => 5,
    },
  };
}

function totals(c: InvoiceContent): Content {
  const body: TableCell[][] = [
    ...c.subtotals.map((r): TableCell[] => [
      { text: r.label, style: 'muted' },
      { text: r.value, alignment: 'right' },
    ]),
    [
      { text: c.total.label, style: 'grand' },
      { text: c.total.value, style: 'grand', alignment: 'right' },
    ],
  ];
  return {
    margin: [0, 8, 0, 0],
    columns: [
      { width: '*', text: '' },
      {
        width: 210,
        table: { widths: ['*', 'auto'], body },
        layout: {
          hLineWidth: (i) => (i === body.length - 1 ? 1.5 : 0),
          vLineWidth: () => 0,
          hLineColor: () => colors.primary,
        },
      },
    ],
  };
}

/** Payment details on the left (when not paid in cash), the signature on the right. */
function bottom(c: InvoiceContent): Content {
  const signature = embeddable(c.signature.imageUrl);
  const payment: Content[] = c.payment ? labelled([c.payment.method]) : [];
  if (c.payment?.bank) payment.push(heading(c.payment.bank.label, 8), c.payment.bank.value);
  return {
    unbreakable: true,
    margin: [0, 24, 0, 0],
    columnGap: 24,
    columns: [
      { width: '*', style: 'small', stack: payment },
      {
        width: 180,
        alignment: 'center',
        stack: [
          signature
            ? { image: signature, fit: [170, 60], alignment: 'center' }
            : { text: ' ', margin: [0, 40, 0, 0] },
          { canvas: [{ type: 'line', x1: 0, y1: 4, x2: 180, y2: 4, lineWidth: 0.8, lineColor: colors.borderStrong }] },
          { text: c.signature.caption, style: 'small', margin: [0, 4, 0, 0] },
        ],
      },
    ],
  };
}

/**
 * The same pro-forma as `invoiceHtml`, described for pdfmake. The web app builds the PDF file itself with this, so the
 * download is immediate and carries none of the browser's print headers (date, address, page number).
 */
export function invoiceDefinition(c: InvoiceContent): TDocumentDefinitions {
  const content: Content[] = [
    header(c),
    rule(2.5, colors.primary),
    parties(c),
    lines(c),
    totals(c),
    { text: c.amountsIn, style: ['small', 'muted'], alignment: 'right', margin: [0, 3, 0, 0] },
  ];
  if (c.dueSentence) content.push({ text: c.dueSentence, bold: true, margin: [0, 16, 0, 0] });
  if (c.notes) content.push({ stack: [heading(c.notes.label, 16), c.notes.value] });
  content.push(bottom(c));
  if (c.footer) {
    content.push(rule(0.8, colors.border, [0, 20, 0, 6]), { text: c.footer, style: ['small', 'muted'], alignment: 'center' });
  }

  return {
    pageSize: 'A4',
    pageMargins: [MARGIN, MARGIN, MARGIN, MARGIN],
    info: { title: c.number },
    language: c.language,
    defaultStyle: { fontSize: 10, color: colors.text },
    styles: {
      muted: { color: colors.textSecondary },
      small: { fontSize: 8.5, lineHeight: 1.2 },
      clinicName: { fontSize: 15, bold: true, color: colors.primaryDark, margin: [0, 0, 0, 3] },
      title: { fontSize: 13, bold: true, color: colors.primary, margin: [0, 0, 0, 4] },
      number: { fontSize: 12, bold: true, margin: [0, 0, 0, 3] },
      heading: { fontSize: 7.5, bold: true, color: colors.primary, characterSpacing: 0.6 },
      columnHead: { fontSize: 7.5, bold: true, color: colors.textSecondary },
      grand: { fontSize: 12, bold: true, color: colors.primaryDark },
    },
    content,
  };
}
