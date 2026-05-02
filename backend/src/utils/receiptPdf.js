const PDFDocument = require('pdfkit');

const generateReceiptPdfBuffer = (receipt) => new Promise((resolve, reject) => {
  const doc = new PDFDocument({ margin: 40 });
  const chunks = [];

  doc.on('data', (chunk) => chunks.push(chunk));
  doc.on('end', () => resolve(Buffer.concat(chunks)));
  doc.on('error', reject);

  doc.fontSize(20).text('Society Maintenance Receipt', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`Receipt No: ${receipt.receiptNumber}`);
  doc.text(`Date: ${new Date(receipt.approvedAt).toLocaleString()}`);
  doc.moveDown();
  doc.text(`Society: ${receipt.society?.name || ''}`);
  doc.text(`Resident: ${receipt.user?.fullName || ''}`);
  doc.text(`Email: ${receipt.user?.email || ''}`);
  doc.text(`Wing: ${receipt.membershipSnapshot?.wing || ''}`);
  doc.text(`Flat: ${receipt.membershipSnapshot?.flatNumber || ''}`);
  doc.text(`Building: ${receipt.membershipSnapshot?.buildingName || ''}`);
  doc.moveDown();

  doc.text(`Base Amount: ${receipt.baseAmount}`);
  (receipt.extraCharges || []).forEach((charge, index) => {
    doc.text(`Extra Charge ${index + 1}: ${charge.label} - ${charge.amount}`);
  });
  doc.text(`Total Amount: ${receipt.totalAmount}`);
  doc.moveDown();

  doc.text(`Approved By: ${receipt.approvedBy?.fullName || ''}`);
  doc.text(`Approved At: ${new Date(receipt.approvedAt).toLocaleString()}`);
  doc.end();
});

module.exports = { generateReceiptPdfBuffer };
