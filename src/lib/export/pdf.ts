import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Receipt, Expense, Currency } from '@/types';

export function generatePDF(
  receipts: Receipt[],
  expenses: Expense[],
  displayCurrency: Currency,
  dateRange: { start: string; end: string }
): Blob {
  const doc = new jsPDF();

  // Title
  doc.setFontSize(18);
  doc.text('Receipt & Expense Report', 14, 20);
  doc.setFontSize(11);
  doc.setTextColor(100);
  doc.text(`Period: ${dateRange.start} to ${dateRange.end}`, 14, 28);
  doc.text(`Currency: ${displayCurrency}`, 14, 34);

  let y = 44;

  // Receipts section
  if (receipts.length > 0) {
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Grocery Receipts', 14, y);
    y += 6;

    for (const receipt of receipts) {
      doc.setFontSize(11);
      doc.setTextColor(40);
      const storeLine = `${receipt.stores?.name ?? receipt.store_name_raw ?? 'Unknown'} — ${receipt.purchased_at}`;
      doc.text(storeLine, 14, y);
      if (receipt.person_name) doc.text(`Person: ${receipt.person_name}`, 120, y);
      y += 5;
      if (receipt.comments) {
        doc.setFontSize(9);
        doc.setTextColor(100);
        doc.text(`Note: ${receipt.comments}`, 14, y);
        y += 5;
      }

      if (receipt.receipt_items?.length) {
        autoTable(doc, {
          startY: y,
          head: [['Item', 'Brand', 'Qty', 'Unit', 'Unit Price', 'Total']],
          body: receipt.receipt_items.map((item) => [
            item.name,
            item.brand ?? '',
            item.quantity,
            item.unit ?? '',
            `${displayCurrency} ${item.unit_price.toFixed(2)}`,
            `${displayCurrency} ${item.total_price.toFixed(2)}`,
          ]),
          theme: 'striped',
          headStyles: { fillColor: [59, 130, 246] },
          margin: { left: 14 },
          styles: { fontSize: 9 },
        });
        y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
      }

      if (y > 260) { doc.addPage(); y = 20; }
    }
  }

  // Manual expenses section
  if (expenses.length > 0) {
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Manual Expenses', 14, y);
    y += 6;

    autoTable(doc, {
      startY: y,
      head: [['Date', 'Category', 'Description', 'Amount', 'Person', 'EZ-Link', 'Comments']],
      body: expenses.map((e) => [
        e.expense_date,
        e.category,
        e.description ?? '',
        `${e.currency} ${e.amount.toFixed(2)}`,
        e.person_name ?? '',
        e.ez_link_ref ?? '',
        e.comments ?? '',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [16, 185, 129] },
      margin: { left: 14 },
      styles: { fontSize: 9 },
    });
  }

  return doc.output('blob');
}
