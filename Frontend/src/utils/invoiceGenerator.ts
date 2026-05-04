import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface InvoiceSettings {
  invoiceName: string;
  logoUrl: string;
  storeName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  prefix: string;
  footerText: string;
  terms: string;
  paymentText: string;
  contactText: string;
  customerPrefix: string;
  currencySymbol: string;
  labelBillTo: string;
  labelTerms: string;
  pageSize: 'a4' | 'a5';
}

interface InvoiceData {
  orderId: string;
  date: string;
  customerName: string;
  customerAddress: string;
  customerCity: string;
  customerPhone: string;
  items: {
    name: string;
    price: number;
    quantity: number;
    size: string | null;
  }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  settings?: InvoiceSettings;
}

export const generateInvoice = (data: InvoiceData) => {
  const settings = data.settings;
  const doc = new jsPDF({
    format: settings?.pageSize || 'a4',
    unit: 'mm'
  });

  const isA5 = settings?.pageSize === 'a5';
  const pageWidth = isA5 ? 148 : 210;
  const pageHeight = isA5 ? 210 : 297;

  // Colors
  const primaryColor = [44, 62, 80]; // Dark blue/grey

  // Header - Logo and Title
  let headerY = 25;
  if (settings?.logoUrl) {
    try {
      // If logoUrl is Base64 or a valid URL, we can try to add it
      if (settings.logoUrl.startsWith('data:image')) {
        doc.addImage(settings.logoUrl, 'PNG', 20, 10, isA5 ? 30 : 40, isA5 ? 15 : 20);
        headerY = isA5 ? 30 : 35;
      } else {
        // Try to add as URL if it's not base64
        doc.addImage(settings.logoUrl, 'PNG', 20, 10, isA5 ? 30 : 40, isA5 ? 15 : 20);
        headerY = isA5 ? 30 : 35;
      }
    } catch (e) {
      console.error('Error adding logo to PDF:', e);
      // Fallback to store name if logo fails
      doc.setFontSize(isA5 ? 18 : 24);
      doc.setTextColor(0, 0, 0);
      doc.setFont('helvetica', 'bold');
      doc.text(settings?.storeName || 'E-HYPE', 20, 25);
      headerY = isA5 ? 30 : 35;
    }
  } else {
    // No logo, show store name as text
    doc.setFontSize(isA5 ? 18 : 24);
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.text(settings?.storeName || 'E-HYPE', 20, 25);
    headerY = isA5 ? 30 : 35;
  }

  doc.setFontSize(isA5 ? 18 : 24);
  doc.setTextColor(100, 149, 237); // Light blue
  doc.text(settings?.invoiceName || 'INVOICE', pageWidth - (isA5 ? 40 : 60), 25);

  // Company Info
  doc.setFontSize(isA5 ? 7 : 9);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  
  const companyInfo: string[] = [];
  if (settings) {
    if (settings.address) {
      // Split address by newlines if any
      const addressLines = settings.address.split('\n');
      companyInfo.push(...addressLines);
    }
    if (settings.phone) companyInfo.push(`Phone: ${settings.phone}`);
    if (settings.website) companyInfo.push(`Website: ${settings.website}`);
    if (settings.email) companyInfo.push(`Email: ${settings.email}`);
  } else {
    // Fallback defaults if no settings provided
    companyInfo.push(
      'Street Address :- Syed Bari,Md. Kafil Uddin, kh-40,South Badda,',
      'Near, South Badda Islamia Orphanaga Lillah Boarding',
      'City, ST ZIP :- Dhaka-1212',
      'Phone: [01779773886]',
      'Website: www.ehypebd.com',
      'Email :ehypefashionbd@gmail.com'
    );
  }

  companyInfo.forEach((line, index) => {
    doc.text(line, 20, headerY + (index * (isA5 ? 4 : 5)));
  });

  // Invoice Details Table (Top Right)
  const detailsX = pageWidth - (isA5 ? 55 : 70);
  const detailsY = isA5 ? 35 : 35;
  doc.setDrawColor(200);
  doc.setFillColor(240, 240, 240);
  doc.rect(detailsX, detailsY, isA5 ? 45 : 50, isA5 ? 20 : 25);
  
  doc.setFontSize(isA5 ? 7 : 9);
  doc.setFont('helvetica', 'bold');
  doc.text('DATE', detailsX + 2, detailsY + (isA5 ? 5 : 7));
  doc.text('INVOICE #', detailsX + 2, detailsY + (isA5 ? 11 : 15));
  doc.text('CUSTOMER ID', detailsX + 2, detailsY + (isA5 ? 17 : 23));

  doc.setFont('helvetica', 'normal');
  doc.text(data.date, detailsX + (isA5 ? 25 : 30), detailsY + (isA5 ? 5 : 7));
  const invoiceNumber = settings?.prefix 
    ? `${settings.prefix}${data.orderId.substring(0, 8).toUpperCase()}`
    : data.orderId.substring(0, 8).toUpperCase();
  doc.text(invoiceNumber, detailsX + (isA5 ? 25 : 30), detailsY + (isA5 ? 11 : 15));
  doc.text((settings?.customerPrefix || 'CUST-') + data.customerName.substring(0, 3).toUpperCase(), detailsX + (isA5 ? 25 : 30), detailsY + (isA5 ? 17 : 23));

  // Bill To Section
  doc.setFillColor(44, 62, 80);
  doc.rect(20, isA5 ? 65 : 75, isA5 ? 50 : 70, isA5 ? 6 : 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(settings?.labelBillTo || 'BILL TO', 22, isA5 ? 69 : 80);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(isA5 ? 8 : 9);
  doc.setFont('helvetica', 'normal');
  doc.text(data.customerName, 20, isA5 ? 76 : 88);
  doc.text(data.customerAddress, 20, isA5 ? 81 : 94);
  doc.text(data.customerCity, 20, isA5 ? 86 : 100);
  doc.text(data.customerPhone, 20, isA5 ? 91 : 106);

  // Main Items Table
  autoTable(doc, {
    startY: isA5 ? 100 : 115,
    head: [['DESCRIPTION', 'UNIT PRICE', 'QTY', 'SIZE', 'AMOUNT']],
    body: data.items.map(item => [
      item.name,
      `${settings?.currencySymbol || 'TK'} ${item.price.toLocaleString()}`,
      item.quantity,
      item.size || '-',
      `${settings?.currencySymbol || 'TK'} ${(item.price * item.quantity).toLocaleString()}`
    ]),
    theme: 'grid',
    headStyles: {
      fillColor: [44, 62, 80],
      textColor: [255, 255, 255],
      fontSize: isA5 ? 8 : 10,
      fontStyle: 'bold',
      halign: 'center'
    },
    columnStyles: {
      0: { cellWidth: isA5 ? 50 : 80 },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'center' },
      4: { halign: 'right' }
    },
    styles: {
      fontSize: isA5 ? 7 : 9,
      cellPadding: isA5 ? 2 : 3
    },
    margin: { left: 20, right: 20 }
  });

  const finalY = (doc as any).lastAutoTable.finalY || (isA5 ? 130 : 150);

  // Other Comments / Terms
  doc.setFillColor(44, 62, 80);
  doc.rect(20, finalY + (isA5 ? 5 : 10), isA5 ? 70 : 110, isA5 ? 6 : 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(settings?.labelTerms || 'TERMS & CONDITIONS', 22, finalY + (isA5 ? 9 : 15));

  doc.setDrawColor(44, 62, 80);
  doc.rect(20, finalY + (isA5 ? 12 : 17), isA5 ? 70 : 110, isA5 ? 20 : 30);
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(isA5 ? 7 : 9);
  doc.setFont('helvetica', 'normal');
  
  if (settings?.terms) {
    const splitTerms = doc.splitTextToSize(settings.terms, isA5 ? 65 : 100);
    doc.text(splitTerms, 25, finalY + (isA5 ? 18 : 25));
  } else {
    doc.text('1. Delivery in 2/3 Day', 25, finalY + (isA5 ? 18 : 25));
    doc.text('2. Please include the invoice number on your check', 25, finalY + (isA5 ? 23 : 31));
  }

  // Totals
  const totalsX = pageWidth - (isA5 ? 50 : 70);
  const totalsY = finalY + (isA5 ? 5 : 10);
  doc.setFontSize(isA5 ? 8 : 9);
  doc.setFont('helvetica', 'bold');
  doc.text('Subtotal', totalsX, totalsY + (isA5 ? 4 : 5));
  doc.text('Discount', totalsX, totalsY + (isA5 ? 9 : 12));
  doc.text('Shipping', totalsX, totalsY + (isA5 ? 14 : 19));
  
  doc.setFont('helvetica', 'normal');
  doc.text(`${settings?.currencySymbol || 'TK'} ${data.subtotal.toLocaleString()}`, totalsX + (isA5 ? 20 : 30), totalsY + (isA5 ? 4 : 5));
  doc.text(`${settings?.currencySymbol || 'TK'} ${data.discount.toLocaleString()}`, totalsX + (isA5 ? 20 : 30), totalsY + (isA5 ? 9 : 12));
  doc.text(`${settings?.currencySymbol || 'TK'} ${data.shipping.toLocaleString()}`, totalsX + (isA5 ? 20 : 30), totalsY + (isA5 ? 14 : 19));

  doc.setLineWidth(0.5);
  doc.line(totalsX, totalsY + (isA5 ? 18 : 25), totalsX + (isA5 ? 40 : 50), totalsY + (isA5 ? 18 : 25));

  doc.setFontSize(isA5 ? 10 : 12);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL', totalsX, totalsY + (isA5 ? 24 : 32));
  doc.setFillColor(200, 220, 255);
  doc.rect(totalsX + (isA5 ? 18 : 25), totalsY + (isA5 ? 20 : 27), isA5 ? 22 : 25, isA5 ? 6 : 7, 'F');
  doc.text(`${settings?.currencySymbol || 'TK'} ${data.total.toLocaleString()}`, totalsX + (isA5 ? 20 : 27), totalsY + (isA5 ? 24 : 32));

  // Footer
  doc.setFontSize(isA5 ? 7 : 9);
  doc.setFont('helvetica', 'normal');
  doc.text(settings?.paymentText || 'Make all payments to', pageWidth / 2 + (isA5 ? 20 : 45), totalsY + (isA5 ? 35 : 45), { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text(`[${settings?.storeName || 'E-HYPE'}]`, pageWidth / 2 + (isA5 ? 20 : 45), totalsY + (isA5 ? 40 : 52), { align: 'center' });

  doc.setFontSize(isA5 ? 6 : 8);
  doc.setFont('helvetica', 'normal');
  doc.text(settings?.contactText || 'If you have any questions about this invoice, please contact', pageWidth / 2, pageHeight - (isA5 ? 15 : 17), { align: 'center' });
  doc.text(`[Phone: ${settings?.phone || '01779773886'}, Email: ${settings?.email || 'ehypefashionbd@gmail.com'}]`, pageWidth / 2, pageHeight - (isA5 ? 11 : 12), { align: 'center' });
  
  doc.setFontSize(isA5 ? 10 : 12);
  doc.setFont('helvetica', 'italic');
  doc.text(settings?.footerText || 'Thank You For Your Business!', pageWidth / 2, pageHeight - (isA5 ? 5 : 5), { align: 'center' });

  doc.save(`Invoice_${data.orderId.substring(0, 8)}.pdf`);
};
