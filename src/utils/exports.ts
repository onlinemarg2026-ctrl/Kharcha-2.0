import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Transaction, UdhaarEntry } from '../types';
import { formatDateIN, formatINR, transactionsToCSV } from './finance';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTransactionsCSV(transactions: Transaction[], filename = 'daily-kharcha-transactions.csv') {
  const csv = transactionsToCSV(transactions);
  triggerDownload(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }), filename);
}

export function exportTransactionsExcel(transactions: Transaction[], filename = 'daily-kharcha-transactions.xlsx') {
  const rows = transactions.map((tx) => ({
    Date: formatDateIN(tx.date),
    Type: tx.type,
    Title: tx.title,
    Category: tx.category,
    AmountINR: tx.amount,
    PaymentMethod: tx.paymentMethod,
    Notes: tx.notes || '',
    UPIRef: tx.upiRef || '',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
  XLSX.writeFile(wb, filename);
}

export function exportTransactionsPDF(transactions: Transaction[], title = 'Kharcha 2.0 Statement') {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(16);
  doc.text(title, 14, 16);
  doc.setFontSize(9);
  doc.text(`Generated on ${formatDateIN(new Date().toISOString().slice(0, 10))} | Currency: INR`, 14, 22);

  autoTable(doc, {
    startY: 28,
    head: [['Date', 'Type', 'Title', 'Category', 'Amount', 'Method', 'Notes']],
    body: transactions.map((tx) => [
      formatDateIN(tx.date),
      tx.type.toUpperCase(),
      tx.title,
      tx.category,
      formatINR(tx.amount).replace('₹', 'Rs. '),
      tx.paymentMethod,
      tx.notes || '-',
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [23, 37, 84] },
  });

  doc.save('daily-kharcha-report.pdf');
}

export function exportUdhaarCustomerPDF(personName: string, entries: UdhaarEntry[]) {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(`Udhaar Khata Ledger — ${personName}`, 14, 18);
  doc.setFontSize(9);
  doc.text(`Generated on ${formatDateIN(new Date().toISOString().slice(0, 10))}`, 14, 24);

  autoTable(doc, {
    startY: 30,
    head: [['Date', 'Type', 'Amount', 'Settled', 'Pending', 'Due Date', 'Status', 'Notes']],
    body: entries.map((e) => [
      formatDateIN(e.date),
      e.direction === 'given' ? 'Given' : 'Taken',
      formatINR(e.amount).replace('₹', 'Rs. '),
      formatINR(e.settledAmount).replace('₹', 'Rs. '),
      formatINR(Math.max(0, e.amount - e.settledAmount)).replace('₹', 'Rs. '),
      e.dueDate ? formatDateIN(e.dueDate) : '-',
      e.status,
      e.notes || '-',
    ]),
    headStyles: { fillColor: [23, 37, 84] },
    styles: { fontSize: 8.5 },
  });

  const safeName = personName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`udhaar-ledger-${safeName}.pdf`);
}

export function exportFullBackupJSON(payload: Record<string, unknown>) {
  const json = JSON.stringify(payload, null, 2);
  triggerDownload(new Blob([json], { type: 'application/json' }), `daily-kharcha-backup-${new Date().toISOString().slice(0, 10)}.json`);
}
