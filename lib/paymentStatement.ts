/**
 * The text of the file the "Download receipt" button saves. Amounts are rounded to cents and grouped, so a sum such as
 * 0.1 + 0.2 never prints as 0.30000000000000004. It is titled a receipt only once the payment is settled; until then it
 * is a statement of what has been paid and what is left, so an unpaid payment is never handed out as a receipt.
 */
export type StatementInput = {
  invoiceNumber: string;
  dateText: string;
  statusLabel: string;
  settled: boolean;
  eventTitle: string;
  photographerName: string;
  paymentType: string;
  currency: string;
  amount: number;
  paidAmount: number;
  escrowLines?: string[];
};

export function formatStatementAmount(n: number): string {
  const rounded = Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
  return rounded.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function buildPaymentStatement(p: StatementInput): string {
  const title = p.settled ? 'PAYMENT RECEIPT' : 'PAYMENT STATEMENT';
  const remaining = Math.max(Math.round((p.amount - p.paidAmount) * 100) / 100, 0);
  const money = (n: number) => `${p.currency} ${formatStatementAmount(n)}`;
  const lines = [
    '=====================================',
    `        ${title}`,
    '=====================================',
    '',
    `Invoice: ${p.invoiceNumber}`,
    `Date: ${p.dateText}`,
    `Status: ${p.statusLabel}`,
    '',
    `Event: ${p.eventTitle}`,
    `Photographer: ${p.photographerName}`,
    `Payment Type: ${p.paymentType}`,
    '',
    `Amount: ${money(p.amount)}`,
    `Paid: ${money(p.paidAmount)}`,
    `Remaining: ${money(remaining)}`,
    ...(p.escrowLines && p.escrowLines.length ? ['', ...p.escrowLines] : []),
    '',
    '=====================================',
    '    Thank you for using Connekt',
    '=====================================',
  ];
  return lines.join('\n');
}
