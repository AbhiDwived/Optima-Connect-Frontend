"use client";

import React, { useEffect } from 'react';
import { formatPrice } from '@/lib/utils/productUtils';
import {
  INVOICE_COMPANY,
  INVOICE_LOGO_SRC,
  INVOICE_SIGNATURE_SRC,
  INVOICE_STAMP_SRC,
} from '@/lib/constants/invoiceCompany';

export interface QuotationItem {
  productId?: string;
  name: string;
  sku?: string;
  hsnCode?: string;
  sacCode?: string;
  image?: string;
  quantity: number;
  unit?: string;
  originalPrice: number;
  unitPrice: number;
  discountPercent?: number;
  extraDiscountPercent?: number;
  discountAmount?: number;
  grossAmount: number;
  taxableValue: number;
  gstRate: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  totalAmount: number;
}

export interface QuotationAddress {
  name?: string;
  phone?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin?: string;
}

export interface QuotationDocumentProps {
  quoteNumber: string;
  quoteDate: string;
  validUntil: string;
  validityDays?: number;
  status?: string;
  publicToken?: string;

  companyName?: string;
  parentCompanyName?: string;
  companyAddress?: string;
  companyGstin?: string;
  companyPan?: string;
  companyCin?: string;
  companyPhone?: string;

  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  companyTitle?: string;
  customerGstin?: string;
  customerCin?: string;

  billingAddress: QuotationAddress;
  shippingAddress: QuotationAddress;

  sellerAddress?: QuotationAddress;

  placeOfSupply?: string;
  isIntrastate?: boolean;

  items: QuotationItem[];

  totalQuantity: number;
  totalGrossAmount: number;
  totalOriginalAmount?: number;
  totalProductDiscount?: number;
  orderDiscount?: number;
  orderCouponCode?: string;
  shippingCost?: number;
  totalTaxableValue: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  grandTotal: number;
  grandTotalWords?: string;

  showDiscountBreakdown?: boolean;
  paymentTerms?: string;
  deliveryTerms?: string;
  notes?: string;

  showActions?: boolean;
  autoSave?: boolean;
}

const QuotationDocument: React.FC<QuotationDocumentProps> = ({
  quoteNumber,
  quoteDate,
  validUntil,
  validityDays = 7,
  status = 'draft',
  publicToken,
  companyName,
  parentCompanyName,
  companyAddress,
  companyGstin,
  companyPan,
  companyCin,
  companyPhone,
  customerName,
  customerPhone,
  customerEmail,
  companyTitle,
  customerGstin,
  customerCin,
  billingAddress,
  shippingAddress,
  sellerAddress,
  placeOfSupply,
  isIntrastate,
  items = [],
  totalQuantity = 0,
  totalGrossAmount = 0,
  totalOriginalAmount = 0,
  totalProductDiscount = 0,
  orderDiscount = 0,
  orderCouponCode,
  shippingCost = 0,
  totalTaxableValue = 0,
  totalCgst = 0,
  totalSgst = 0,
  totalIgst = 0,
  grandTotal = 0,
  grandTotalWords,
  showDiscountBreakdown = true,
  paymentTerms = '100% advance against Proforma / Quotation confirmation.',
  deliveryTerms = 'Dispatch within 2-4 business days after confirmation.',
  notes,
  showActions = true,
  autoSave = false,
}) => {
  const buyerState = shippingAddress?.state || billingAddress?.state || '';
  const sellerState = sellerAddress?.state || INVOICE_COMPANY.state;
  const isActuallyIntrastate =
    typeof isIntrastate === 'boolean'
      ? isIntrastate
      : buyerState &&
        sellerState &&
        buyerState.toLowerCase().trim() === sellerState.toLowerCase().trim();

  const handleDownload = async () => {
    const container = document.querySelector('.invoice-container') as HTMLElement;
    if (!container) return;

    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);

      const savedStyle = container.getAttribute('style') || '';

      // Move to top-left of viewport so html2canvas captures the full height correctly.
      // Off-screen elements (top: -9999px) cause html2canvas to clip the bottom.
      container.style.cssText = `
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 794px !important;
        max-width: none !important;
        padding: 20px 20px 60px 20px !important;
        box-shadow: none !important;
        margin: 0 !important;
        z-index: 9999 !important;
        pointer-events: none !important;
        overflow: visible !important;
      `;

      // Let the DOM reflow
      await new Promise<void>((r) => setTimeout(r, 300));

      const fullHeight = container.offsetHeight;

      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        logging: false,
        allowTaint: true,
        backgroundColor: '#ffffff',
        windowWidth: 794,
        windowHeight: fullHeight,
        width: 794,
        height: fullHeight,
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
      });

      // Restore original style
      container.setAttribute('style', savedStyle);

      const imgData = canvas.toDataURL('image/jpeg', 0.82);
      const pdf = new jsPDF('p', 'mm', 'a4');

      const A4_W = 210;
      const A4_H = 297;
      const ratio = canvas.height / canvas.width;
      let drawW = A4_W;
      let drawH = A4_W * ratio;

      // Scale down proportionally if content is taller than A4
      if (drawH > A4_H) {
        drawH = A4_H;
        drawW = A4_H / ratio;
      }

      const x = (A4_W - drawW) / 2;
      const y = (A4_H - drawH) / 2;

      pdf.addImage(imgData, 'JPEG', x, y, drawW, drawH);
      pdf.save(`Quotation-${quoteNumber}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      window.print();
    }
  };

  useEffect(() => {
    if (autoSave) {
      const timer = setTimeout(() => {
        handleDownload();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [autoSave]);

  const qrUrl =
    typeof window !== 'undefined'
      ? `https://api.qrserver.com/v1/create-qr-code/?size=65x65&data=${encodeURIComponent(
          `${window.location.origin}/quotation/${publicToken || quoteNumber}`
        )}`
      : '';

  return (
    <div className="invoice-container">
      {/* Printable / Canvas Document Area */}
      <div className="invoice-content">
        <div className="doc-title-row">
          <h2 className="doc-title">QUOTATION</h2>
        </div>

        {/* Company Header */}
        <div className="company-header">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="company-name">
                {parentCompanyName || companyName || INVOICE_COMPANY.legalName}
              </h1>
              <p className="sold-by">
                Quoted By: {companyName || INVOICE_COMPANY.soldBy} (Optima Connect)
              </p>
              <p className="address-label">Bill-from Address</p>
              <p className="address-text">
                {companyAddress || INVOICE_COMPANY.billFromAddress}
              </p>
              <p className="company-details">
                GSTIN: {companyGstin || INVOICE_COMPANY.gstin}
              </p>
              <p className="company-details">
                PAN: {companyPan || INVOICE_COMPANY.pan}
              </p>
              <p className="company-details">
                CIN: {companyCin || INVOICE_COMPANY.cin}
              </p>
              <p className="company-details">
                Contact: {companyPhone || INVOICE_COMPANY.phone} | info@optimaconnect.in
              </p>
            </div>
            <div className="text-right">
              <div className="qr-section">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt="Quotation QR Code"
                    className="qr-code"
                    width="65"
                    height="65"
                  />
                ) : null}
                <p className="invoice-number font-mono">{quoteNumber}</p>
              </div>
              <p className="page-info">Official Quotation</p>
            </div>
          </div>
        </div>

        {/* Quotation Metadata */}
        <div className="invoice-details">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p>
                <strong>Quotation Number:</strong> {quoteNumber}
              </p>
              <p>
                <strong>Quotation Date:</strong> {quoteDate}
              </p>
              <p>
                <strong>Valid Till Date:</strong> {validUntil} ({validityDays} Days)
              </p>
            </div>
            <div>
              <p>
                <strong>Customer Mobile:</strong> {customerPhone}
              </p>
              <p>
                <strong>Customer Email:</strong> {customerEmail || 'N/A'}
              </p>
              <p>
                <strong>Place of Supply:</strong> {placeOfSupply || buyerState || 'Delhi'}
              </p>
              <p>
                <strong>Tax Application:</strong>{' '}
                {isActuallyIntrastate ? 'Intrastate (CGST + SGST)' : 'Interstate (IGST)'}
              </p>
            </div>
          </div>
        </div>

        {/* Address Blocks */}
        <div className="addresses-section">
          <div className="address-block">
            <h3 className="address-title">Quoted To / Buyer</h3>
            <p className="customer-name">
              {companyTitle ? `${companyTitle} (Attn: ${customerName})` : customerName}
            </p>
            <p>{billingAddress.address || 'Address on record'}</p>
            <p>
              {billingAddress.city}, {billingAddress.state} - {billingAddress.pincode}
            </p>
            <p>Phone: {customerPhone}</p>
            {customerGstin && (
              <p>
                <strong>GSTIN:</strong> {customerGstin}
              </p>
            )}
            {customerCin && (
              <p>
                <strong>CIN:</strong> {customerCin}
              </p>
            )}
          </div>

          <div className="address-block">
            <h3 className="address-title">Dispatch From</h3>
            <p className="customer-name">
              {sellerAddress?.name || INVOICE_COMPANY.legalName}
            </p>
            <p>{sellerAddress?.address || INVOICE_COMPANY.billFromAddress}</p>
            <p>
              {sellerAddress?.city || INVOICE_COMPANY.city},{' '}
              {sellerAddress?.state || INVOICE_COMPANY.state} -{' '}
              {sellerAddress?.pincode || INVOICE_COMPANY.pincode}
            </p>
            <p>Phone: {sellerAddress?.phone || INVOICE_COMPANY.phone}</p>
          </div>

          <div className="address-block">
            <h3 className="address-title">Delivery / Shipping Site</h3>
            <p className="customer-name">
              {shippingAddress.name || companyTitle || customerName}
            </p>
            <p>{shippingAddress.address || billingAddress.address || 'Standard Delivery Site'}</p>
            <p>
              {shippingAddress.city || billingAddress.city},{' '}
              {shippingAddress.state || billingAddress.state} -{' '}
              {shippingAddress.pincode || billingAddress.pincode}
            </p>
            <p>Phone: {shippingAddress.phone || customerPhone}</p>
          </div>
        </div>

        {/* Product Items Table */}
        <div className="table-container">
          <table className="items-table">
            <thead>
              <tr className="table-header">
                <th className="table-cell text-left">#</th>
                <th className="table-cell text-left">Product Title & Specs</th>
                <th className="table-cell text-center">HSN/SAC</th>
                <th className="table-cell text-center">Qty</th>
                {showDiscountBreakdown && (
                  <>
                    <th className="table-cell text-right">List Price ₹</th>
                    <th className="table-cell text-right">Discount ₹</th>
                  </>
                )}
                <th className="table-cell text-right">Unit Rate ₹</th>
                <th className="table-cell text-right">Taxable ₹</th>
                {isActuallyIntrastate ? (
                  <>
                    <th className="table-cell text-right">CGST ₹</th>
                    <th className="table-cell text-right">SGST ₹</th>
                  </>
                ) : (
                  <th className="table-cell text-right">IGST ₹</th>
                )}
                <th className="table-cell text-right">Total ₹</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const discPerUnit = item.discountAmount || 0;
                const totalItemDisc = discPerUnit * item.quantity;
                const itemTax = (item.taxableValue * item.gstRate) / 100;
                const itemCgst = isActuallyIntrastate ? itemTax / 2 : 0;
                const itemSgst = isActuallyIntrastate ? itemTax / 2 : 0;
                const itemIgst = !isActuallyIntrastate ? itemTax : 0;

                return (
                  <tr key={index}>
                    <td className="table-cell text-center text-gray-500">{index + 1}</td>
                    <td className="table-cell">
                      <div>
                        <p className="product-name">{item.name}</p>
                        {item.sku && (
                          <p className="text-[9px] text-gray-500">SKU: {item.sku}</p>
                        )}
                        <p className="tax-info">
                          {isActuallyIntrastate
                            ? `CGST+SGST: ${item.gstRate}%`
                            : `IGST: ${item.gstRate}%`}
                        </p>
                      </div>
                    </td>
                    <td className="table-cell text-center">
                      {item.hsnCode || item.sacCode || 'N/A'}
                    </td>
                    <td className="table-cell text-center font-medium">
                      {item.quantity} {item.unit || 'Pcs'}
                    </td>
                    {showDiscountBreakdown && (
                      <>
                        <td className="table-cell text-right text-gray-500">
                          ₹{formatPrice(item.originalPrice || item.unitPrice)}
                        </td>
                        <td className="table-cell text-right text-emerald-600">
                          {totalItemDisc > 0 ? (
                            <div>
                              <span>-₹{formatPrice(totalItemDisc)}</span>
                              {((item.discountPercent || 0) > 0 || (item.extraDiscountPercent || 0) > 0) && (
                                <span className="block text-[9px] text-gray-500 font-normal">
                                  ({(item.discountPercent || 0) > 0 && `${item.discountPercent}%`}
                                  {(item.discountPercent || 0) > 0 && (item.extraDiscountPercent || 0) > 0 && ' + '}
                                  {(item.extraDiscountPercent || 0) > 0 && `${item.extraDiscountPercent}% extra`})
                                </span>
                              )}
                            </div>
                          ) : (
                            '₹0.00'
                          )}
                        </td>
                      </>
                    )}
                    <td className="table-cell text-right font-medium">
                      ₹{formatPrice(item.unitPrice)}
                    </td>
                    <td className="table-cell text-right">
                      ₹{formatPrice(item.taxableValue)}
                    </td>
                    {isActuallyIntrastate ? (
                      <>
                        <td className="table-cell text-right">₹{formatPrice(itemCgst)}</td>
                        <td className="table-cell text-right">₹{formatPrice(itemSgst)}</td>
                      </>
                    ) : (
                      <td className="table-cell text-right">₹{formatPrice(itemIgst)}</td>
                    )}
                    <td className="table-cell total-amount text-right font-bold text-gray-900">
                      ₹{formatPrice(item.totalAmount)}
                    </td>
                  </tr>
                );
              })}

              {/* Shipping / Logistics Row */}
              {shippingCost > 0 && (
                <tr>
                  <td className="table-cell text-center text-gray-500">
                    {items.length + 1}
                  </td>
                  <td className="table-cell">
                    <div>
                      <p className="product-name">Freight / Door Delivery Charges</p>
                      <p className="tax-info">
                        {isActuallyIntrastate ? 'CGST+SGST: 18%' : 'IGST: 18%'}
                      </p>
                    </div>
                  </td>
                  <td className="table-cell text-center">996519</td>
                  <td className="table-cell text-center font-medium">1 Trip</td>
                  {showDiscountBreakdown && (
                    <>
                      <td className="table-cell text-right">₹{formatPrice(shippingCost)}</td>
                      <td className="table-cell text-right">₹0.00</td>
                    </>
                  )}
                  <td className="table-cell text-right">₹{formatPrice(shippingCost)}</td>
                  <td className="table-cell text-right">₹{formatPrice(shippingCost)}</td>
                  {isActuallyIntrastate ? (
                    <>
                      <td className="table-cell text-right">
                        ₹{formatPrice(shippingCost * 0.09)}
                      </td>
                      <td className="table-cell text-right">
                        ₹{formatPrice(shippingCost * 0.09)}
                      </td>
                    </>
                  ) : (
                    <td className="table-cell text-right">
                      ₹{formatPrice(shippingCost * 0.18)}
                    </td>
                  )}
                  <td className="table-cell total-amount text-right font-bold">
                    ₹{formatPrice(shippingCost * 1.18)}
                  </td>
                </tr>
              )}

              {/* Summary Row */}
              <tr className="total-row font-bold">
                <td className="table-cell text-center">Total</td>
                <td className="table-cell"></td>
                <td className="table-cell"></td>
                <td className="table-cell text-center">{totalQuantity}</td>
                {showDiscountBreakdown && (
                  <>
                    <td className="table-cell text-right">
                      ₹{formatPrice(totalOriginalAmount || totalGrossAmount)}
                    </td>
                    <td className="table-cell text-right text-emerald-600">
                      {totalProductDiscount > 0
                        ? `-₹${formatPrice(totalProductDiscount)}`
                        : '₹0.00'}
                    </td>
                  </>
                )}
                <td className="table-cell text-right"></td>
                <td className="table-cell text-right">
                  ₹{formatPrice(totalTaxableValue + (shippingCost || 0))}
                </td>
                {isActuallyIntrastate ? (
                  <>
                    <td className="table-cell text-right">₹{formatPrice(totalCgst)}</td>
                    <td className="table-cell text-right">₹{formatPrice(totalSgst)}</td>
                  </>
                ) : (
                  <td className="table-cell text-right">₹{formatPrice(totalIgst)}</td>
                )}
                <td className="table-cell total-amount text-right">
                  ₹{formatPrice(grandTotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Price Breakdown Card */}
        <div className="price-breakdown">
          <div className="price-details">
            <h4 className="price-title">Price Details</h4>
            <div className="price-items">
              <div className="price-item">
                <span>Actual Price (MRP) ({totalQuantity} items)</span>
                <span>₹{formatPrice(totalOriginalAmount || totalGrossAmount)}</span>
              </div>
              {totalProductDiscount > 0 && (
                <div className="price-item discount-item text-emerald-600">
                  <span>Product Discount</span>
                  <span>-₹{formatPrice(totalProductDiscount)}</span>
                </div>
              )}
              {orderDiscount > 0 && (
                <div className="price-item discount-item text-emerald-600 font-semibold">
                  <span>
                    Order Discount{orderCouponCode ? ` (${orderCouponCode})` : ''}
                  </span>
                  <span>-₹{formatPrice(orderDiscount)}</span>
                </div>
              )}
              <div className="price-item subtotal-item">
                <span>Subtotal</span>
                <span>₹{formatPrice(totalTaxableValue)}</span>
              </div>
              <div className="price-item">
                <span>Delivery Charges</span>
                <span>{!shippingCost ? 'FREE' : `₹${formatPrice(shippingCost)}`}</span>
              </div>
              <div className="price-item subtotal-item">
                <span>Taxable Value (Incl. Delivery)</span>
                <span>₹{formatPrice(totalTaxableValue + (shippingCost || 0))}</span>
              </div>
              {isActuallyIntrastate ? (
                <>
                  <div className="price-item">
                    <span>CGST (9%)</span>
                    <span>₹{formatPrice(totalCgst)}</span>
                  </div>
                  <div className="price-item">
                    <span>SGST (9%)</span>
                    <span>₹{formatPrice(totalSgst)}</span>
                  </div>
                </>
              ) : (
                <div className="price-item">
                  <span>IGST (18%)</span>
                  <span>₹{formatPrice(totalIgst)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Grand Total */}
        <div className="grand-total-section">
          <div className="text-right">
            <p className="grand-total">Grand Total: ₹{formatPrice(grandTotal)}</p>
            {grandTotalWords && (
              <p className="mt-1 text-xs font-medium italic text-gray-700">
                Amount in Words: {grandTotalWords}
              </p>
            )}
          </div>
        </div>

        {/* Terms, Bank Details & Signatory */}
        <div className="footer-section">
          <div className="footer-content">
            {/* Left: Terms & Bank Details */}
            <div className="footer-left">
              <p className="footer-text font-bold text-gray-800">
                Commercial Terms & Conditions:
              </p>
              <p className="footer-text">
                1. <strong>Validity:</strong> Rates quoted are valid until{' '}
                <strong>{validUntil}</strong> ({validityDays} Days).
              </p>
              <p className="footer-text">
                2. <strong>Payment Terms:</strong> {paymentTerms}
              </p>
              <p className="footer-text">
                3. <strong>Delivery:</strong> {deliveryTerms}
              </p>
              <p className="footer-text">
                {notes ? '4.' : '4.'} <strong>Returns Policy:</strong> Please return items with original packaging and invoice.
              </p>
              {notes && (
                <p className="footer-text">
                  5. <strong>Remarks:</strong> {notes}
                </p>
              )}
              <div style={{ marginTop: '10px' }}>
                <p style={{ fontSize: '11px', fontWeight: '700', color: '#000', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '7px' }}>
                  Bank Details (for RTGS / NEFT / IMPS)
                </p>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', lineHeight: '1.7' }}>
                  <tbody>
                    <tr>
                      <td style={{ color: '#444', paddingRight: '8px', whiteSpace: 'nowrap', width: '38%' }}>Beneficiary Name</td>
                      <td style={{ color: '#000', fontWeight: '700' }}>OPTIMA CONNECT PVT. LTD</td>
                    </tr>
                    <tr>
                      <td style={{ color: '#444', paddingRight: '8px', whiteSpace: 'nowrap' }}>Bank</td>
                      <td style={{ color: '#000', fontWeight: '600' }}>HDFC Bank LTD, Rajender Nagar Sect-05, Sahibabad</td>
                    </tr>
                    <tr>
                      <td style={{ color: '#444', paddingRight: '8px', whiteSpace: 'nowrap' }}>Account No.</td>
                      <td style={{ color: '#000', fontWeight: '700' }}>50200092152364</td>
                    </tr>
                    <tr>
                      <td style={{ color: '#444', paddingRight: '8px', whiteSpace: 'nowrap' }}>IFSC Code</td>
                      <td style={{ color: '#000', fontWeight: '700' }}>HDFC0001266</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Authorized Signatory */}
            <div className="footer-right">
              <p className="company-signature">
                For {companyName || INVOICE_COMPANY.legalName}
              </p>
              <div className="logo-section">
                <div style={{ position: 'relative', width: '110px', height: '120px', marginLeft: 'auto', marginBottom: '6px' }}>
                  <img
                    src={INVOICE_STAMP_SRC}
                    alt="Company Stamp"
                    style={{ position: 'absolute', top: '5px', left: '50%', transform: 'translateX(-50%)', width: '110px', height: '110px', objectFit: 'contain', zIndex: 0 }}
                  />
                  <img
                    src={INVOICE_SIGNATURE_SRC}
                    alt="Authorized Signatory"
                    style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', maxHeight: '50px', maxWidth: '85px', objectFit: 'contain', zIndex: 1 }}
                  />
                </div>
                <p className="signature-text">Authorized Signatory</p>
                <img
                  src={INVOICE_LOGO_SRC}
                  alt="Optima Connect Logo"
                  className="company-logo"
                />
                <p className="thank-you">Thank you for your business!</p>
                <p className="shopping-text">Optima Connect — Industrial Supply Partner</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bottom-footer">
          E. &amp; O.E. | Contact: {companyPhone || INVOICE_COMPANY.phone} | www.Optima Connect.com
        </div>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .invoice-container {
          width: 210mm;
          min-height: 297mm;
          margin: 0 auto;
          background: white;
          padding: 10mm;
          font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
          font-size: 11px;
          line-height: 1.3;
          color: #000;
          box-shadow: 0 0 10px rgba(0,0,0,0.1);
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
        }

        .invoice-content {
          border: 1px solid #000;
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .doc-title-row {
          text-align: center;
          padding: 14px 8px;
          border-bottom: 1px solid #000;
        }

        .doc-title {
          font-size: 24px;
          font-weight: bold;
          letter-spacing: 0.03em;
          margin: 0;
        }

        .company-header {
          padding: 12px;
          border-bottom: 1px solid #000;
        }

        .company-name {
          font-size: 16px;
          font-weight: bold;
          margin-bottom: 4px;
        }

        .sold-by {
          font-size: 12px;
          font-weight: 500;
          color: #333;
          margin-bottom: 4px;
        }

        .address-label {
          font-size: 10px;
          font-weight: 500;
          margin-bottom: 2px;
        }

        .address-text {
          font-size: 10px;
          margin-bottom: 4px;
        }

        .company-details {
          font-size: 10px;
          margin-bottom: 1px;
        }

        .qr-section {
          margin-bottom: 8px;
        }

        .qr-code {
          border: 1px solid #000;
        }

        .invoice-number {
          font-size: 10px;
          font-weight: bold;
          margin-top: 4px;
        }

        .page-info {
          font-size: 10px;
        }

        .invoice-details {
          padding: 12px;
          border-bottom: 1px solid #000;
        }

        .addresses-section {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          border-bottom: 1px solid #000;
        }

        .address-block {
          padding: 12px;
          border-right: 1px solid #000;
        }

        .address-block:last-child {
          border-right: none;
        }

        .address-title {
          font-weight: bold;
          margin-bottom: 8px;
          font-size: 12px;
        }

        .customer-name {
          font-weight: 600;
          margin-bottom: 2px;
        }

        .table-container {
          overflow-x: auto;
        }

        .items-table {
          width: 100%;
          border-collapse: collapse;
        }

        .table-header {
          background: #f5f5f5;
        }

        .table-cell {
          border: 1px solid #000;
          padding: 7px 8px;
          font-size: 10px;
          vertical-align: top;
        }

        .product-name {
          font-weight: 500;
          margin-bottom: 2px;
        }

        .tax-info {
          font-size: 9px;
          color: #666;
        }

        .total-row {
          background: #f5f5f5;
          font-weight: bold;
        }

        .total-amount {
          font-weight: 600;
        }

        .price-breakdown {
          padding: 12px;
          border-top: 1px solid #000;
        }

        .price-details {
          max-width: 300px;
          margin-left: auto;
        }

        .price-title {
          font-weight: bold;
          margin-bottom: 8px;
          font-size: 12px;
        }

        .price-items {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .price-item {
          display: flex;
          justify-content: space-between;
          font-size: 10px;
        }

        .discount-item {
          color: #dc2626;
        }

        .subtotal-item {
          font-weight: 500;
          border-top: 1px solid #ccc;
          padding-top: 2px;
        }

        .free-shipping {
          color: #16a34a;
          font-weight: 500;
        }

        .taxable-item {
          font-weight: 500;
          background: #f9f9f9;
          padding: 2px 4px;
          border-radius: 2px;
        }

        .grand-total-section {
          padding: 12px;
          border-top: 1px solid #000;
        }

        .grand-total {
          font-size: 14px;
          font-weight: bold;
          text-align: right;
        }

        .footer-section {
          padding: 16px;
          border-top: 1px solid #000;
          flex: 1;
        }

        .footer-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }

        .footer-left {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .footer-text {
          font-size: 9px;
          line-height: 1.4;
        }

        .footer-right {
          text-align: right;
          align-self: flex-end;
        }

        .company-signature {
          font-weight: bold;
          margin-bottom: 8px;
        }

        .signature-text {
          font-size: 10px;
          margin-top: 4px;
        }

        .logo-section {
          text-align: right;
        }

        .stamp-sig-wrap {
          position: relative;
          width: 100px;
          margin-left: auto;
          margin-bottom: 6px;
          padding-top: 55px;
        }

        .stamp-image {
          position: absolute;
          top: 0;
          right: 0;
          width: 100px;
          height: 100px;
          object-fit: contain;
          z-index: 0;
        }

        .signature-image {
          display: block;
          position: relative;
          max-height: 40px;
          max-width: 75px;
          width: auto;
          height: auto;
          margin-left: auto;
          object-fit: contain;
          z-index: 1;
        }

        .company-logo {
          display: block;
          max-height: 48px;
          max-width: 140px;
          width: auto;
          height: auto;
          margin-left: auto;
          object-fit: contain;
        }

        .thank-you {
          font-size: 10px;
          font-weight: 500;
          margin-top: 4px;
        }

        .shopping-text {
          font-size: 8px;
        }

        .bottom-footer {
          background: #f5f5f5;
          padding: 4px;
          text-align: center;
          font-size: 10px;
        }

        @media print {
          header, footer, nav, #app-root-shell > div:first-child, .no-print, .cv-auto {
            display: none !important;
          }

          .invoice-container {
            max-width: 100% !important;
            width: 100% !important;
            min-height: unset !important;
            margin: 0 !important;
            padding: 5mm !important;
            font-size: 9px !important;
            box-shadow: none !important;
            border: none !important;
          }

          .company-logo {
            max-height: 40px;
            max-width: 120px;
          }

          body, html {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          @page {
            size: A4 portrait;
            margin: 5mm;
          }

          .price-breakdown,
          .grand-total-section,
          .footer-section {
            page-break-inside: avoid;
          }
        }
      `,
        }}
      />
    </div>
  );
};

export default QuotationDocument;
