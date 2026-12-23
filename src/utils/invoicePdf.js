import { jsPDF } from 'jspdf';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { formatLKR } from '../data/initialData.js';

const getStatusColors = (status) => {
  if (status === 'Unpaid') {
    return { bg: [254, 226, 226], text: [185, 28, 28] };
  }
  if (status === 'Partial') {
    return { bg: [254, 243, 199], text: [180, 83, 9] };
  }
  if (status === 'Open' || status === 'Converted') {
    return { bg: [224, 242, 254], text: [3, 105, 161] };
  }
  return { bg: [209, 250, 229], text: [4, 120, 87] };
};

export const createInvoicePdfDocument = (docData, business, { isQuote = false } = {}) => {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const statusText = isQuote
    ? docData.status || 'Open'
    : docData.status || (Number(docData.balanceDue) <= 0 ? 'Paid' : Number(docData.amountPaid) > 0 ? 'Partial' : 'Unpaid');

  // Top Header Band
  pdf.setFillColor(15, 23, 42);
  pdf.roundedRect(margin, y, contentWidth, 32, 3, 3, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.text(String(business?.name || 'Explora Tech'), margin + 6, y + 10);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(203, 213, 225);
  if (business?.tagline) {
    pdf.text(String(business.tagline), margin + 6, y + 16);
  }
  const addressLine = [business?.address, business?.phone].filter(Boolean).join('  |  ');
  if (addressLine) {
    pdf.text(addressLine, margin + 6, y + 22);
  }
  if (business?.email) {
    pdf.text(String(business.email), margin + 6, y + 27);
  }

  // Right-aligned title & doc number
  pdf.setTextColor(94, 234, 212);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text(isQuote ? 'QUOTATION' : 'SALES INVOICE', pageWidth - margin - 6, y + 11, { align: 'right' });

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(10);
  pdf.text(String(docData.id || ''), pageWidth - margin - 6, y + 18, { align: 'right' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(203, 213, 225);
  pdf.text(`Date: ${docData.date || ''}`, pageWidth - margin - 6, y + 24, { align: 'right' });

  y += 38;

  // Customer Info Box + Payment Status Badge
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(226, 232, 240);
  pdf.roundedRect(margin, y, contentWidth, 24, 2.5, 2.5, 'FD');

  pdf.setTextColor(100, 116, 139);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.text('BILL TO', margin + 5, y + 6);

  pdf.setTextColor(15, 23, 42);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text(String(docData.customerName || 'Walk-in Customer'), margin + 5, y + 12);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(71, 85, 105);
  const contactParts = [
    docData.customerPhone ? `WhatsApp: ${docData.customerPhone}` : null,
    docData.customerEmail ? `Email: ${docData.customerEmail}` : null,
  ].filter(Boolean);
  pdf.text(contactParts.length > 0 ? contactParts.join('   •   ') : 'Direct retail customer', margin + 5, y + 18);

  // Payment Status Pill on right
  const badgeColors = getStatusColors(statusText);
  const pillText = isQuote ? statusText.toUpperCase() : `STATUS: ${statusText.toUpperCase()}`;
  const pillWidth = Math.max(36, pdf.getTextWidth(pillText) + 12);
  pdf.setFillColor(...badgeColors.bg);
  pdf.roundedRect(pageWidth - margin - pillWidth - 5, y + 6, pillWidth, 8, 4, 4, 'F');
  pdf.setTextColor(...badgeColors.text);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.text(pillText, pageWidth - margin - pillWidth / 2 - 5, y + 11.4, { align: 'center' });

  if (!isQuote && docData.paymentMethod) {
    pdf.setTextColor(100, 116, 139);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(`Payment Method: ${docData.paymentMethod}`, pageWidth - margin - 5, y + 19, { align: 'right' });
  } else if (isQuote && docData.validUntil) {
    pdf.setTextColor(100, 116, 139);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(`Valid Until: ${docData.validUntil}`, pageWidth - margin - 5, y + 19, { align: 'right' });
  }

  y += 30;

  // Itemized Table Header
  const colIdxX = margin + 3;
  const colItemX = margin + 12;
  const colQtyX = margin + contentWidth * 0.56;
  const colUnitX = margin + contentWidth * 0.77;
  const colTotalX = pageWidth - margin - 3;

  const drawTableHeader = (topY) => {
    pdf.setFillColor(15, 118, 110);
    pdf.rect(margin, topY, contentWidth, 9, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.text('#', colIdxX, topY + 6);
    pdf.text('Item Description', colItemX, topY + 6);
    pdf.text('Qty', colQtyX, topY + 6, { align: 'right' });
    pdf.text('Unit Price', colUnitX, topY + 6, { align: 'right' });
    pdf.text('Total', colTotalX, topY + 6, { align: 'right' });
    return topY + 9;
  };

  y = drawTableHeader(y);

  const items = docData.items || [];
  items.forEach((item, idx) => {
    const nameLines = pdf.splitTextToSize(String(item.name || 'Item'), contentWidth * 0.42);
    const rowHeight = Math.max(8.5, nameLines.length * 4.5 + 4);

    if (y + rowHeight > pageHeight - 48) {
      pdf.addPage();
      y = 18;
      y = drawTableHeader(y);
    }

    if (idx % 2 === 1) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(margin, y, contentWidth, rowHeight, 'F');
    }
    pdf.setDrawColor(226, 232, 240);
    pdf.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

    const textY = y + 5.5;
    pdf.setTextColor(100, 116, 139);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.text(String(idx + 1), colIdxX, textY);

    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.text(nameLines, colItemX, textY);

    pdf.setFont('helvetica', 'normal');
    pdf.text(String(item.qty ?? 0), colQtyX, textY, { align: 'right' });
    pdf.text(formatLKR(item.price), colUnitX, textY, { align: 'right' });

    pdf.setFont('helvetica', 'bold');
    pdf.text(formatLKR((Number(item.qty) || 0) * (Number(item.price) || 0)), colTotalX, textY, { align: 'right' });

    y += rowHeight;
  });

  y += 6;
  if (y > pageHeight - 55) {
    pdf.addPage();
    y = 20;
  }

  // Totals Summary Box
  const summaryWidth = 82;
  const summaryX = pageWidth - margin - summaryWidth;
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(226, 232, 240);

  let rowsCount = 2; // Subtotal + Grand Total
  if (Number(docData.discount) > 0) rowsCount += 1;
  if (!isQuote) rowsCount += 1; // Amount Paid
  if (!isQuote && Number(docData.balanceDue) > 0) rowsCount += 1;

  const boxHeight = rowsCount * 7 + 8;
  pdf.roundedRect(summaryX, y, summaryWidth, boxHeight, 2.5, 2.5, 'FD');

  let sy = y + 6.5;
  const printSummaryRow = (label, value, { bold = false, color = [15, 23, 42], size = 9 } = {}) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    pdf.text(label, summaryX + 4, sy);
    pdf.text(value, pageWidth - margin - 4, sy, { align: 'right' });
    sy += 7;
  };

  printSummaryRow('Subtotal', formatLKR(docData.subtotal), { color: [71, 85, 105] });
  if (Number(docData.discount) > 0) {
    printSummaryRow('Discount', `-${formatLKR(docData.discount)}`, { color: [4, 120, 87] });
  }
  pdf.setDrawColor(203, 213, 225);
  pdf.line(summaryX + 4, sy - 4, pageWidth - margin - 4, sy - 4);
  printSummaryRow('Grand Total', formatLKR(docData.total), { bold: true, size: 10.5 });

  if (!isQuote) {
    printSummaryRow('Amount Paid', formatLKR(docData.amountPaid), { color: [4, 120, 87], bold: true });
    if (Number(docData.balanceDue) > 0) {
      printSummaryRow('Balance Due', formatLKR(docData.balanceDue), { color: [185, 28, 28], bold: true });
    }
  }

  // Non-VAT & Footer Note
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.text(String(business?.taxMode || 'Non-VAT Registered (All prices net LKR)'), margin, y + 7);
  if (docData.note) {
    const noteLines = pdf.splitTextToSize(`Note: ${docData.note}`, contentWidth - summaryWidth - 8);
    pdf.text(noteLines, margin, y + 14);
  }

  const footerY = pageHeight - 16;
  pdf.setDrawColor(226, 232, 240);
  pdf.line(margin, footerY - 5, pageWidth - margin, footerY - 5);
  pdf.setFontSize(8.5);
  pdf.setTextColor(71, 85, 105);
  pdf.text(
    String(business?.receiptFooter || 'Thank you for shopping with Explora Tech!'),
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );

  return pdf;
};

export const exportInvoicePdf = async (docData, business, { isQuote = false } = {}) => {
  const safeShop = String(business?.name || 'Explora-Tech').trim().replace(/[^a-zA-Z0-9]+/g, '-');
  const safeId = String(docData?.id || 'invoice').trim().replace(/[^a-zA-Z0-9_-]+/g, '-');
  const fileName = `${safeShop}-${safeId}.pdf`;
  const pdf = createInvoicePdfDocument(docData, business, { isQuote });

  if (Capacitor.isNativePlatform()) {
    const dataUri = pdf.output('datauristring');
    const base64Data = dataUri.split(',')[1];
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title: `${isQuote ? 'Quotation' : 'Invoice'} ${docData.id}`,
      text: `${business?.name || 'Explora Tech'} — ${docData.id}`,
      url: saved.uri,
      dialogTitle: 'Download or Share Invoice PDF',
    });
    return { mode: 'native-share', fileName, uri: saved.uri };
  }

  pdf.save(fileName);
  return { mode: 'download', fileName };
};
