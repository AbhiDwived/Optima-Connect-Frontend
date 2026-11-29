"use client";

import React, { useEffect } from 'react';
import { formatPrice } from '@/lib/utils/productUtils';
import {
  INVOICE_COMPANY,
  INVOICE_LOGO_SRC,
  INVOICE_SIGNATURE_SRC,
  INVOICE_STAMP_SRC,
} from '@/lib/constants/invoiceCompany';

interface InvoiceItem {
  productId: string;
  name: string;
  hsnCode?: string;
  sacCode?: string;
  quantity: number;
  grossAmount: number;
  discount: number;
  taxableValue: number;
  gstRate: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  totalAmount: number;
  price?: number;
  finalPrice?: number;
}

interface InvoiceAddress {
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone?: string;
  gstin?: string;
}

interface InvoiceProps {
  invoiceNumber: string;
  invoiceDate: string;
  orderNumber: string;
  orderDate: string;

  companyName: string;
  parentCompanyName?: string;
  companyAddress: string;
  companyGstin: string;
  companyPan: string;
  companyCin?: string;
  companyPhone: string;

  billingAddress: InvoiceAddress;
  shippingAddress: InvoiceAddress;

  sellerAddress?: InvoiceAddress;

  placeOfSupply: string;
  isIntrastate: boolean;
  isReverseCharge: boolean;
  natureOfTransaction: string;
  natureOfSupply: string;

  items: InvoiceItem[];

  totalQuantity: number;
  totalGrossAmount: number;
  totalDiscount: number;
  totalTaxableValue: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  grandTotal: number;

  deliveryCharges?: number;
  platformFee?: number;
  shippingCost?: number;

  originalAmount?: number;
  productDiscount?: number;
  currentTotal?: number;

  autoSave?: boolean;
}

const Invoice: React.FC<InvoiceProps> = ({
  invoiceNumber,
  invoiceDate,
  orderNumber,
  orderDate,
  companyName,
  parentCompanyName,
  companyAddress,
  companyGstin,
  companyPan,
  companyCin,
  companyPhone,
  billingAddress,
  shippingAddress,
  placeOfSupply,
  isIntrastate,
  isReverseCharge,
  natureOfTransaction,
  natureOfSupply,
  items,
  totalQuantity,
  totalGrossAmount,
  totalDiscount,
  totalTaxableValue,
  totalCgst,
  totalSgst,
  totalIgst,
  grandTotal,
  deliveryCharges = 0,
  platformFee = 0,
  shippingCost = 0,
  sellerAddress,
  originalAmount,
  productDiscount,
  currentTotal,
  autoSave = false
}) => {
  const buyerState = billingAddress?.state || shippingAddress?.state;
  const sellerState = sellerAddress?.state || 'Delhi';
  const isActuallyIntrastate = buyerState && sellerState &&
    buyerState.toLowerCase().trim() === sellerState.toLowerCase().trim();
  const getTaxRateByCategory = (categoryOrHsn: string): number => {
    if (!categoryOrHsn) return 18; 

    const category = categoryOrHsn.toLowerCase();

    if (category.includes('gold') || category.includes('silver') ||
      category.includes('jewelry') || category.includes('jewellery') ||
      categoryOrHsn === '7113' || categoryOrHsn === '7114') {
      return 3;
    }

    if (category.includes('food') || category.includes('medicine') ||
      category.includes('book') || category.includes('newspaper')) {
      return 5;
    }

    if (category.includes('luxury') || category.includes('automobile') ||
      category.includes('tobacco') || category.includes('aerated')) {
      return 28;
    }

    if (categoryOrHsn === '996519' || category.includes('delivery') ||
      category.includes('service') || category.includes('shipping')) {
      return 18;
    }

    return 18;
  };
  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    if (autoSave) {
      const timer = setTimeout(() => {
        handleDownload();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [autoSave]);

  const handleDownload = async () => {
    const element = document.querySelector('.invoice-content') as HTMLElement;
    const container = document.querySelector('.invoice-container') as HTMLElement;
    if (!element || !container) return;
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);

      // Pin to exact A4 dimensions (794×1123 px at 96 dpi) for consistent capture
      const savedStyle = container.getAttribute('style') || '';
      container.style.cssText = `
        width: 794px !important;
        height: 1123px !important;
        max-width: 794px !important;
        padding: 0 !important;
        box-shadow: none !important;
        margin: 0 !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      `;
      await new Promise<void>((r) => setTimeout(r, 120));

      const canvas = await html2canvas(container, {
        scale: 2,
        useCORS: true,
        logging: false,
        allowTaint: true,
        backgroundColor: '#ffffff',
        width: 794,
        height: 1123,
        windowWidth: 794,
      });

      container.setAttribute('style', savedStyle);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      pdf.addImage(imgData, 'PNG', 0, 0, 210, 297);
      pdf.save(`invoice-${invoiceNumber}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      window.print();
    }
  };

  return (
    <div className="invoice-container">
      <div className="no-print mb-4 text-right space-x-2">
        <button
          onClick={handleDownload}
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
        >
          Download PDF
        </button>
        <button
          onClick={handlePrint}
          className="bg-navy-600 text-white px-4 py-2 rounded hover:bg-navy-700"
        >
          Print Invoice
        </button>
      </div>

      <div className="invoice-content">
        <div className="text-center py-2">
          <h2 className="text-2xl font-bold">TAX INVOICE</h2>
        </div>

        <div className="company-header">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="company-name">
                {parentCompanyName || companyName || INVOICE_COMPANY.legalName}
              </h1>
              <p className="sold-by">
                Sold By: {companyName || INVOICE_COMPANY.soldBy}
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
                Contact No.: {companyPhone || INVOICE_COMPANY.phone}
              </p>
            </div>
            <div className="text-right">
              <div className="qr-section">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=60x60&data=${encodeURIComponent(`${typeof window !== 'undefined' ? window.location.origin : ''}/invoice/${orderNumber}`)}`}
                  alt="Invoice QR Code"
                  className="qr-code"
                  width="60"
                  height="60"
                />
                <p className="invoice-number">{invoiceNumber}</p>
              </div>
              <p className="page-info">Page 1 of 1</p>
            </div>
          </div>
        </div>

        <div className="invoice-details">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p><strong>Tax Invoice Number:</strong> {invoiceNumber}</p>
              <p><strong>Invoice Date:</strong> {invoiceDate}</p>
              <p><strong>Order Number:</strong> {orderNumber}</p>
              <p><strong>Order Date:</strong> {orderDate}</p>
            </div>
            <div>
              <p><strong>Is the supply subject to reverse charge:</strong> {isReverseCharge ? 'Yes' : 'No'}</p>
              <p><strong>Nature of transaction:</strong> {natureOfTransaction}</p>
              <p><strong>Nature Of Supply:</strong> {natureOfSupply}</p>
              <p><strong>Place of Supply:</strong> {placeOfSupply}</p>
            </div>
          </div>
        </div>

        <div className="addresses-section">
          <div className="address-block">
            <h3 className="address-title">Billed To</h3>
            <p className="customer-name">{billingAddress.name}</p>
            <p>{billingAddress.address}</p>
            <p>{billingAddress.city}, {billingAddress.state} - {billingAddress.pincode}</p>
            {billingAddress.phone && <p>Phone: {billingAddress.phone}</p>}
            <p><strong>State:</strong> {billingAddress.state}</p>
            {billingAddress.gstin && <p><strong>GSTIN:</strong> {billingAddress.gstin}</p>}
          </div>

          <div className="address-block">
            <h3 className="address-title">Shipped From</h3>
            <>
              <p className="customer-name">
                {sellerAddress?.name || INVOICE_COMPANY.legalName}
              </p>
              <p>{sellerAddress?.address || INVOICE_COMPANY.billFromAddress}</p>
              <p>
                {sellerAddress?.city || INVOICE_COMPANY.city},{" "}
                {sellerAddress?.state || INVOICE_COMPANY.state} -{" "}
                {sellerAddress?.pincode || INVOICE_COMPANY.pincode}
              </p>
              <p>Phone: {sellerAddress?.phone || INVOICE_COMPANY.phone}</p>
            </>
          </div>

          <div className="address-block">
            <h3 className="address-title">Shipped To</h3>
            <p className="customer-name">{shippingAddress.name}</p>
            <p>{shippingAddress.address}</p>
            <p>{shippingAddress.city}, {shippingAddress.state} - {shippingAddress.pincode}</p>
            {shippingAddress.phone && <p>Phone: {shippingAddress.phone}</p>}
          </div>
        </div>

        <div className="table-container">
          <table className="items-table">
            <thead>
              <tr className="table-header">
                <th className="table-cell text-left">Product Title</th>
                <th className="table-cell text-center">HSN/SAC</th>
                <th className="table-cell text-center">Qty</th>
                <th className="table-cell text-right">Original Price ₹</th>
                <th className="table-cell text-right">Discounts ₹</th>
                <th className="table-cell text-right">Gross Amount ₹</th>
                <th className="table-cell text-right">Taxable Value ₹</th>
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
                const itemOriginalPrice = originalAmount ? (originalAmount / totalQuantity) * item.quantity : item.grossAmount;
                const itemProductDiscount = productDiscount ? (productDiscount / totalQuantity) * item.quantity : 0;

                return (
                  <tr key={index}>
                    <td className="table-cell">
                      <div>
                        <p className="product-name">{item.name}</p>
                        <p className="tax-info">
                          {item.gstRate === 0 ? 'Exempt' : (isActuallyIntrastate ? `CGST+SGST: ${item.gstRate}%` : `IGST: ${item.gstRate}%`)}
                        </p>
                      </div>
                    </td>
                    <td className="table-cell text-center">
                      {item.hsnCode || item.sacCode || 'N/A'}
                    </td>
                    <td className="table-cell text-center">{item.quantity}</td>
                    <td className="table-cell text-right">₹{formatPrice(itemOriginalPrice)}</td>
                    <td className="table-cell text-right discount-text">
                      {itemProductDiscount > 0 ? `-₹${formatPrice(itemProductDiscount)}` : '₹0.00'}
                    </td>
                    <td className="table-cell text-right">₹{formatPrice(item.grossAmount)}</td>
                    <td className="table-cell text-right">₹{formatPrice(item.taxableValue)}</td>
                    {(() => {
                      const actualCgst = item.gstRate === 0 ? 0 : (item.cgst || 0);
                      const actualSgst = item.gstRate === 0 ? 0 : (item.sgst || 0);
                      const actualIgst = item.gstRate === 0 ? 0 : (item.igst || 0);
                      const actualTotal = item.gstRate === 0 ? item.taxableValue : item.totalAmount;

                      return (
                        <>
                          {isActuallyIntrastate ? (
                            <>
                              <td className="table-cell text-right">₹{formatPrice(actualCgst)}</td>
                              <td className="table-cell text-right">₹{formatPrice(actualSgst)}</td>
                            </>
                          ) : (
                            <td className="table-cell text-right">₹{formatPrice(actualIgst)}</td>
                          )}
                          <td className="table-cell text-right total-amount">₹{formatPrice(actualTotal)}</td>
                        </>
                      );
                    })()}
                  </tr>
                );
              })}

              {shippingCost > 0 && (
                <tr>
                  <td className="table-cell">
                    <div>
                      <p className="product-name">Delivery Charges</p>
                      <p className="tax-info">{isActuallyIntrastate ? 'CGST+SGST: 18%' : 'IGST: 18.0%'}</p>
                    </div>
                  </td>
                  <td className="table-cell text-center">996519</td>
                  <td className="table-cell text-center">1</td>
                  <td className="table-cell text-right">₹{formatPrice(shippingCost)}</td>
                  <td className="table-cell text-right">₹0.00</td>
                  <td className="table-cell text-right">₹{formatPrice(shippingCost)}</td>
                  <td className="table-cell text-right">₹{formatPrice(shippingCost)}</td>
                  {isActuallyIntrastate ? (
                    <>
                      <td className="table-cell text-right">₹{formatPrice(shippingCost * 0.09)}</td>
                      <td className="table-cell text-right">₹{formatPrice(shippingCost * 0.09)}</td>
                    </>
                  ) : (
                    <td className="table-cell text-right">₹{formatPrice(shippingCost * 0.18)}</td>
                  )}
                  <td className="table-cell text-right total-amount">₹{formatPrice(shippingCost * 1.18)}</td>
                </tr>
              )}

              {platformFee > 0 && (
                <tr>
                  <td className="table-cell">
                    <div>
                      <p className="product-name">Platform Fee</p>
                      <p className="tax-info">{isActuallyIntrastate ? 'CGST+SGST: 18%' : 'IGST: 18.0%'}</p>
                    </div>
                  </td>
                  <td className="table-cell text-center">998599</td>
                  <td className="table-cell text-center">1</td>
                  <td className="table-cell text-right">₹{formatPrice(platformFee)}</td>
                  <td className="table-cell text-right">₹0.00</td>
                  <td className="table-cell text-right">₹{formatPrice(platformFee)}</td>
                  <td className="table-cell text-right">₹{formatPrice(platformFee / 1.18)}</td>
                  {isActuallyIntrastate ? (
                    <>
                      <td className="table-cell text-right">₹{formatPrice(platformFee * 0.09 / 1.18)}</td>
                      <td className="table-cell text-right">₹{formatPrice(platformFee * 0.09 / 1.18)}</td>
                    </>
                  ) : (
                    <td className="table-cell text-right">₹{formatPrice(platformFee * 0.18 / 1.18)}</td>
                  )}
                  <td className="table-cell text-right total-amount">₹{formatPrice(platformFee)}</td>
                </tr>
              )}

              <tr className="total-row">
                <td className="table-cell">Total</td>
                <td className="table-cell"></td>
                <td className="table-cell text-center">{totalQuantity}</td>
                <td className="table-cell text-right">₹{formatPrice(originalAmount || totalGrossAmount)}</td>
                <td className="table-cell text-right discount-text">
                  {productDiscount && productDiscount > 0 ? `-₹${formatPrice(productDiscount)}` : '₹0.00'}
                </td>
                <td className="table-cell text-right">₹{formatPrice(totalGrossAmount + (shippingCost || 0) + platformFee)}</td>
                <td className="table-cell text-right">₹{formatPrice(totalTaxableValue + (shippingCost || 0) + (platformFee ? platformFee / 1.18 : 0))}</td>
                {isActuallyIntrastate ? (
                  <>
                    <td className="table-cell text-right">₹{formatPrice(totalCgst + (shippingCost > 0 ? shippingCost * 0.09 : 0) + (platformFee > 0 ? (platformFee * 0.09) / 1.18 : 0))}</td>
                    <td className="table-cell text-right">₹{formatPrice(totalSgst + (shippingCost > 0 ? shippingCost * 0.09 : 0) + (platformFee > 0 ? (platformFee * 0.09) / 1.18 : 0))}</td>
                  </>
                ) : (
                  <td className="table-cell text-right">₹{formatPrice(totalIgst + (shippingCost > 0 ? shippingCost * 0.18 : 0) + (platformFee > 0 ? (platformFee * 0.18) / 1.18 : 0))}</td>
                )}
                <td className="table-cell text-right">₹{formatPrice(grandTotal)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="price-breakdown">
          <div className="price-details">
            <h4 className="price-title">Price Details</h4>
            <div className="price-items">
              {(() => {
                const origAmount = originalAmount || totalGrossAmount;
                const currTotal = currentTotal || totalTaxableValue;
                const prodDiscount = productDiscount || Math.max(0, origAmount - currTotal);

                return (
                  <>
                    <div className="price-item">
                      <span>Original Price ({totalQuantity} items)</span>
                      <span>₹{formatPrice(origAmount)}</span>
                    </div>
                    {prodDiscount > 0 && (
                      <div className="price-item discount-item">
                        <span>Product Discount</span>
                        <span>-₹{formatPrice(prodDiscount)}</span>
                      </div>
                    )}
                    <div className="price-item subtotal-item">
                      <span>Subtotal</span>
                      <span>₹{formatPrice(currTotal)}</span>
                    </div>
                    <div className="price-item">
                      <span>Delivery Charges</span>
                      <span className={shippingCost === 0 ? "free-shipping" : ""}>
                        {shippingCost === 0 ? "FREE" : `₹${formatPrice(shippingCost)}`}
                      </span>
                    </div>
                    <div className="price-item taxable-item">
                      <span>Taxable Value (Incl. Delivery)</span>
                      <span>₹{formatPrice(currTotal + (shippingCost || 0))}</span>
                    </div>
                    {(() => {
                      const avgGstRate = items.length > 0 ? items.reduce((sum, item) => sum + item.gstRate, 0) / items.length : 18;
                      const totalTax = totalCgst + totalSgst + totalIgst;
                      if (totalTax <= 0) return null;
                      return isActuallyIntrastate ? (
                        <>
                          <div className="price-item">
                            <span>CGST ({(avgGstRate / 2).toFixed(0)}%)</span>
                            <span>₹{formatPrice(totalCgst)}</span>
                          </div>
                          <div className="price-item">
                            <span>SGST ({(avgGstRate / 2).toFixed(0)}%)</span>
                            <span>₹{formatPrice(totalSgst)}</span>
                          </div>
                        </>
                      ) : (
                        <div className="price-item">
                          <span>IGST ({avgGstRate.toFixed(0)}%)</span>
                          <span>₹{formatPrice(totalIgst)}</span>
                        </div>
                      );
                    })()}
                  </>
                );
              })()}
            </div>
          </div>
        </div>

        <div className="grand-total-section">
          <div className="text-right">
            <p className="grand-total">Grand Total: ₹{formatPrice(grandTotal)}</p>
          </div>
        </div>

        <div className="footer-section">
          <div className="footer-content">
            <div className="footer-left">
              <p className="footer-text">
                <strong>Returns Policy:</strong> Please return items with original packaging and invoice.
              </p>
              <p className="footer-text">
                The goods sold are intended for end user consumption and not for re-sale.
              </p>
              <p className="footer-text">
                *Keep this invoice and manufacturer box for warranty purposes.
              </p>
            </div>
            <div className="footer-right">
              <p className="company-signature">
                {companyName || INVOICE_COMPANY.legalName}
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
                    alt="Authorized Signature"
                    style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', maxHeight: '50px', maxWidth: '85px', objectFit: 'contain', zIndex: 1 }}
                  />
                </div>
                <img src={INVOICE_LOGO_SRC} alt="Optima Connect Logo" className="company-logo" />
                <p className="signature-text">Authorized Signatory</p>
                <p className="thank-you">Thank you</p>
                <p className="shopping-text">(Shopping with us)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bottom-footer">
          <p>E. & O.E. | Contact: {companyPhone} | www.optimaconnect.in</p>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .invoice-container {
          max-width: 210mm;
          margin: 0 auto;
          background: white;
          padding: 10mm;
          font-size: 11px;
          line-height: 1.3;
          color: #000;
        }
        
        @media (max-width: 768px) {
          .invoice-container {
            max-width: 100vw;
            width: 100vw;
            margin: 0;
            padding: 4px;
            box-sizing: border-box;
          }
        }
        
        .invoice-content {
          border: 1px solid #000;
        }
        
        .company-header {
          padding: 8px;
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
          margin-top: 4px;
        }
        
        .page-info {
          font-size: 10px;
        }
        
        .invoice-details {
          padding: 8px;
          border-bottom: 1px solid #000;
        }
        
        .addresses-section {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          border-bottom: 1px solid #000;
        }
        
        .address-block {
          padding: 8px;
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
          padding: 4px 6px;
          font-size: 10px;
        }
        
        .product-name {
          font-weight: 500;
          margin-bottom: 2px;
        }
        
        .tax-info {
          font-size: 9px;
          color: #666;
        }
        
        .discount-text {
          color: #dc2626;
        }
        
        .total-amount {
          font-weight: 600;
        }
        
        .total-row {
          background: #f5f5f5;
          font-weight: bold;
        }
        
        .price-breakdown {
          padding: 8px;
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
          gap: 2px;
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
          padding: 8px;
          border-top: 1px solid #000;
        }
        
        .grand-total {
          font-size: 14px;
          font-weight: bold;
        }
        
        .footer-section {
          padding: 8px;
          border-top: 1px solid #000;
        }
        
        .footer-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        
        .footer-left {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .footer-text {
          font-size: 10px;
        }
        
        .footer-right {
          text-align: right;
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
      ` }} />
    </div>
  );
};

export default Invoice;