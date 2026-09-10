import { formatDate } from './dates.js';
import { GYM_NAME, GYM_NAME_FULL, GYM_ADDRESS, GYM_WHATSAPP } from '../config/gym.config.js';

/**
 * Invoice Number Formatter & Sequence Generator
 * Format: FP-YYYY-XXXXXX
 */
export function generateInvoiceNumber(sequenceNumber = 1, year = new Date().getFullYear()) {
  const padded = String(sequenceNumber).padStart(6, '0');
  return `FP-${year}-${padded}`;
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(num);
}

/**
 * Triggers standard browser window print for an invoice element
 */
export function printInvoice() {
  window.print();
}

/**
 * Generates an HTML document and triggers download as file
 */
export function downloadInvoiceHtml(invoice, member, gymSettings = null) {
  const settings = gymSettings || invoice?.settings || (typeof globalThis !== 'undefined' && globalThis.__fitplus_mem_data?.settings) || {};
  const content = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice ${invoice.invoice_number} - ${GYM_NAME}</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #111; max-width: 700px; margin: auto; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #3B82F6; padding-bottom: 20px; }
          .logo { font-size: 28px; font-weight: bold; letter-spacing: -1px; }
          .logo span { color: #3B82F6; }
          .meta { margin-top: 30px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
          .box { background: #f8f9fa; padding: 15px; border-radius: 6px; border: 1px solid #e2e8f0; }
          table { width: 100%; border-collapse: collapse; margin-top: 30px; }
          th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
          th { background: #f1f5f9; font-size: 12px; }
          .total { text-align: right; margin-top: 25px; font-size: 20px; font-weight: bold; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #777; border-top: 1px solid #eee; padding-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">FIT <span>PLUS</span></div>
          <div style="text-align: right;">
            <strong>INVOICE</strong><br>
            ${invoice.invoice_number}<br>
            Date: ${formatDate(invoice.generated_at || new Date())}
          </div>
        </div>
        <div class="meta">
          <div class="box">
            <strong>Billed To:</strong><br>
            ${member?.full_name || 'Member'}<br>
            Mobile: ${member?.mobile || '—'}<br>
            Username: ${member?.username || '—'}
          </div>
          <div class="box">
            <strong>Gym Details:</strong><br>
            ${settings.gym_name || GYM_NAME_FULL}<br>
            ${settings.address || GYM_ADDRESS}<br>
            Phone: ${settings.phone || ''}<br>
            WhatsApp: +${settings.whatsapp || GYM_WHATSAPP}
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>DESCRIPTION</th>
              <th>DURATION</th>
              <th>VALIDITY</th>
              <th>AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>${invoice.plan_name_snapshot}</strong></td>
              <td>${invoice.duration_months ? `${invoice.duration_months} Month(s)` : 'Standard'}</td>
              <td>${formatDate(invoice.start_date_snapshot)} - ${formatDate(invoice.end_date_snapshot)}</td>
              <td>${formatCurrency(invoice.amount)}</td>
            </tr>
          </tbody>
        </table>
        <div class="total">
          Total Paid: ${formatCurrency(invoice.amount)} (${invoice.payment_status.toUpperCase()})
        </div>
        <div class="footer">
          Thank you for choosing ${GYM_NAME}. Keep pushing your limits!
        </div>
      </body>
    </html>
  `;

  const blob = new Blob([content], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${GYM_NAME.replace(/\s/g, '')}-Invoice-${invoice.invoice_number}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
