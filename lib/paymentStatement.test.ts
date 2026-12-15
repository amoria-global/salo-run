import { describe, it, expect } from 'vitest';
import { buildPaymentStatement, formatStatementAmount, type StatementInput } from './paymentStatement';

const base: StatementInput = {
  invoiceNumber: 'INV-1', dateText: '1 Jan', statusLabel: 'Partial', settled: false, eventTitle: 'E', photographerName: 'P',
  paymentType: 'BOOKING', currency: 'USD', amount: 0.3, paidAmount: 0.1 + 0.0,
};

describe('payment statement (MNY-39)', () => {
  it('rounds so a float sum never leaks', () => {
    expect(formatStatementAmount(0.1 + 0.2)).toBe('0.3');
    expect(formatStatementAmount(1234567.891)).toBe('1,234,567.89');
    const text = buildPaymentStatement({ ...base, amount: 0.3, paidAmount: 0.1 + 0.2 - 0.3 + 0.1 });
    expect(text).not.toMatch(/\d\.\d{3,}/);
  });
  it('is a statement until the payment is settled, then a receipt', () => {
    expect(buildPaymentStatement(base)).toContain('PAYMENT STATEMENT');
    expect(buildPaymentStatement({ ...base, settled: true })).toContain('PAYMENT RECEIPT');
  });
  it('remaining never goes below zero', () => {
    expect(buildPaymentStatement({ ...base, amount: 10, paidAmount: 12 })).toContain('Remaining: USD 0');
  });
});
