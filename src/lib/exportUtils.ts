import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ExportData {
  [key: string]: string | number | boolean | null | undefined;
}

export function exportToCSV(data: ExportData[], filename: string) {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Escape commas and quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value ?? '';
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}.csv`;
  link.click();
}

export function exportToExcel(data: ExportData[], filename: string, sheetName = 'Data') {
  if (data.length === 0) return;

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  
  // Auto-size columns
  const colWidths = Object.keys(data[0]).map(key => ({
    wch: Math.max(key.length, ...data.map(row => String(row[key] || '').length)) + 2
  }));
  worksheet['!cols'] = colWidths;

  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportToPDF(
  data: ExportData[], 
  filename: string, 
  title: string,
  columns?: { header: string; dataKey: string }[]
) {
  if (data.length === 0) return;

  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(18);
  doc.text(title, 14, 22);
  
  // Add date
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString('id-ID')}`, 14, 30);

  // Prepare columns and data
  const headers = columns || Object.keys(data[0]).map(key => ({ header: key, dataKey: key }));
  const tableData = data.map(row => headers.map(col => row[col.dataKey] ?? ''));

  autoTable(doc, {
    head: [headers.map(col => col.header)],
    body: tableData,
    startY: 35,
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
    headStyles: {
      fillColor: [16, 185, 129], // Emerald color
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245],
    },
  });

  doc.save(`${filename}.pdf`);
}

export interface TransactionExportData {
  id: string;
  user: string;
  email: string;
  type: string;
  amount: number;
  status: string;
  bank: string;
  account: string;
  date: string;
  processedAt?: string;
}

export function formatTransactionsForExport(transactions: TransactionExportData[]) {
  return transactions.map(tx => ({
    ID: tx.id,
    User: tx.user,
    Email: tx.email,
    Type: tx.type === 'deposit' ? 'Deposit' : 'Withdrawal',
    Amount: `Rp ${tx.amount.toLocaleString('id-ID')}`,
    Status: tx.status.charAt(0).toUpperCase() + tx.status.slice(1),
    Bank: tx.bank || '-',
    Account: tx.account || '-',
    'Created Date': new Date(tx.date).toLocaleString('id-ID'),
    'Processed Date': tx.processedAt ? new Date(tx.processedAt).toLocaleString('id-ID') : '-',
  }));
}
