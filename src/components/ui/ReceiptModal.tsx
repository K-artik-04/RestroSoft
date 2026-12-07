'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { MessageCircle, Printer } from 'lucide-react';
import { BrandMark, Modal } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { fix, fmtDate, fmtTime, pad } from '@/lib/billing';
import type { Bill } from '@/types/restro';

export function ReceiptPreview({ bill }: { bill: Bill }) {
  const { data } = useRestro();
  const pr = data.profile;
  const st = data.settings;
  const none = st.gstMode === 'Not Registered';
  const paid = Boolean(bill.mode && bill.mode !== 'Unpaid');
  const rates = Object.keys(bill.byRate || {});
  const half = rates.length === 1 ? ` (${Number(rates[0]) / 2}%)` : '';
  const rs = (n: number) => `₹${fix(n)}`;
  const dt = `${fmtDate(bill.at)}, ${fmtTime(bill.at).toUpperCase()}`;
  const orderType = bill.type === 'Dine-in' ? 'Dine-In' : bill.type;
  const waiter =
    bill.waiter === 'QR Menu' ? 'Self order (QR)' : bill.waiter || '—';
  const addr =
    [pr.raddress, pr.rcity].filter(Boolean).join(', ') +
    (pr.rpin ? ` – ${pr.rpin}` : '');
  const upi =
    !paid && pr.bupi
      ? `upi://pay?pa=${encodeURIComponent(pr.bupi)}&pn=${encodeURIComponent(
          pr.rname
        )}&am=${fix(bill.total)}&cu=INR&tn=${encodeURIComponent(bill.no)}`
      : '';

  return (
    <div className="bg-white text-[#15233a] border border-[#e1e7ef] rounded-xl p-5 text-[12px] leading-relaxed shadow-sm">
      <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#e1e7ef]">
        <BrandMark logo={pr.logo} size="sm" />
        <div>
          <div className="font-extrabold text-sm leading-tight">RestroSoft</div>
          <div className="text-[11px] text-[#6a7990]">
            Restaurant Management Platform
          </div>
        </div>
      </div>

      <div className="text-center py-3 border-b border-dashed border-[#cbd5e1]">
        <h3 className="text-base font-extrabold">{pr.rname}</h3>
        {pr.rtag && <p className="text-[11px] text-[#6a7990]">{pr.rtag}</p>}
        {addr && <p className="text-[11px] text-[#3a4a62] mt-1">{addr}</p>}
        {(pr.omobile || pr.rweb) && (
          <p className="text-[11px] text-[#3a4a62]">
            {pr.omobile ? `+91 ${pr.omobile}` : ''}
            {pr.omobile && pr.rweb ? ' | ' : ''}
            {pr.rweb}
          </p>
        )}
        {((pr.rgst && !none) || pr.rfssai) && (
          <p className="text-[11px] font-semibold text-[#15233a] mt-0.5">
            {pr.rgst && !none ? `GSTIN: ${pr.rgst}` : ''}
            {pr.rgst && !none && pr.rfssai ? ' | ' : ''}
            {pr.rfssai ? `FSSAI: ${pr.rfssai}` : ''}
          </p>
        )}
      </div>

      <div className="text-center font-extrabold tracking-wide text-xs py-2 border-b border-dashed border-[#cbd5e1]">
        {none ? 'BILL' : 'TAX INVOICE (RESTAURANT)'}
      </div>

      <div className="grid grid-cols-2 gap-2 py-2.5 text-[11px] border-b border-[#e1e7ef]">
        <div className="space-y-0.5">
          <div>
            <span className="text-[#6a7990]">Invoice No:</span>{' '}
            <b>{bill.no}</b>
          </div>
          <div>
            <span className="text-[#6a7990]">Order No:</span>{' '}
            <b>ORD-{pad(bill.orderNo, 6)}</b>
          </div>
          <div>
            <span className="text-[#6a7990]">Date:</span> <b>{dt}</b>
          </div>
        </div>
        <div className="text-right space-y-0.5">
          <span className="inline-block px-2 py-0.5 rounded bg-[#e0f4f1] text-[#0a7a6e] font-bold text-[10px]">
            {orderType}
          </span>
          {bill.tableName && (
            <div>
              <span className="text-[#6a7990]">Table:</span>{' '}
              <b>{bill.tableName}</b>
            </div>
          )}
          <div>
            <span className="text-[#6a7990]">Staff:</span> <b>{waiter}</b>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center py-2 text-[11px] border-b border-[#e1e7ef]">
        <span>
          <b>Customer:</b> {bill.customer || 'Walk-in'}
        </span>
        {bill.phone && <span>+91 {bill.phone}</span>}
      </div>

      <table className="w-full my-2 text-[11px]">
        <thead>
          <tr className="border-b border-[#e1e7ef] text-[#6a7990] text-left">
            <th className="py-1 font-semibold">#</th>
            <th className="py-1 font-semibold">Item</th>
            <th className="py-1 text-right font-semibold">Qty</th>
            <th className="py-1 text-right font-semibold">Rate</th>
            <th className="py-1 text-right font-semibold">Amount</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((it, idx) => (
            <tr key={idx} className="border-b border-[#f1f4f8]">
              <td className="py-1">{idx + 1}</td>
              <td className="py-1 font-medium">{it.name}</td>
              <td className="py-1 text-right font-mono">{it.qty}</td>
              <td className="py-1 text-right font-mono">{rs(it.price)}</td>
              <td className="py-1 text-right font-mono font-semibold">
                {rs(it.price * it.qty)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="space-y-1 pt-2 border-t border-dashed border-[#cbd5e1] text-[11px]">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="font-mono">{rs(bill.gross)}</span>
        </div>
        {bill.disc > 0 && (
          <div className="flex justify-between text-[#178452]">
            <span>
              Discount
              {bill.discType === '%' && bill.discVal
                ? ` (${bill.discVal}%)`
                : ''}
            </span>
            <span className="font-mono">– {rs(bill.disc)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>Taxable Amount</span>
          <span className="font-mono">{rs(bill.taxable)}</span>
        </div>
        {bill.svc > 0 && (
          <div className="flex justify-between">
            <span>Service Charge ({bill.svcPct}%)</span>
            <span className="font-mono">{rs(bill.svc)}</span>
          </div>
        )}
        {!none && (
          <>
            <div className="flex justify-between">
              <span>CGST{half}</span>
              <span className="font-mono">{rs(bill.cgst)}</span>
            </div>
            <div className="flex justify-between">
              <span>SGST{half}</span>
              <span className="font-mono">{rs(bill.sgst)}</span>
            </div>
          </>
        )}
        {bill.round !== 0 && (
          <div className="flex justify-between text-[#6a7990]">
            <span>Round off</span>
            <span className="font-mono">
              {bill.round > 0 ? '+' : '–'} {rs(Math.abs(bill.round))}
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm font-extrabold pt-1.5 border-t border-[#e1e7ef]">
          <span>Grand Total</span>
          <span className="font-mono">{rs(bill.total)}</span>
        </div>
      </div>

      {upi && (
        <div className="flex items-center gap-3 mt-3 p-2.5 rounded-xl bg-[#f6f8fb] border border-[#e1e7ef]">
          <QRCodeSVG value={upi} size={86} />
          <div className="text-[11px]">
            <div className="font-bold">Scan &amp; Pay</div>
            <div>
              Pay <b>{rs(bill.total)}</b> via UPI
            </div>
            <div className="text-[#6a7990]">Works with any UPI app</div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-[#e1e7ef] text-[11px]">
        <span>
          Status:{' '}
          <span
            className={`px-1.5 py-0.5 rounded font-bold ${
              paid
                ? 'bg-[#e2f4ea] text-[#178452]'
                : 'bg-[#fce9e9] text-[#cc3d3d]'
            }`}
          >
            {paid
              ? bill.mode === 'Complimentary'
                ? 'COMPLIMENTARY'
                : 'PAID'
              : 'UNPAID'}
          </span>
        </span>
        {paid ? (
          bill.mode !== 'Complimentary' && (
            <span>
              Paid by: <b>{bill.mode}</b>
            </span>
          )
        ) : (
          <span>
            Due: <b className="text-[#cc3d3d]">{rs(bill.total)}</b>
          </span>
        )}
      </div>

      {bill.tender && (
        <div className="flex justify-between text-[11px] mt-1 text-[#3a4a62]">
          <span>
            Cash given: <b>{rs(bill.tender)}</b>
          </span>
          <span>
            Change: <b>{rs(bill.tender - bill.total)}</b>
          </span>
        </div>
      )}

      <div className="text-center mt-3 pt-2.5 border-t border-[#e1e7ef] text-[11px] text-[#6a7990]">
        <div className="font-bold text-[#15233a]">Thank You for Visiting!</div>
        <div>{st.footer}</div>
      </div>
    </div>
  );
}

export function GlobalReceiptModals({
  onRequestSettle,
}: {
  onRequestSettle?: () => void;
}) {
  const {
    data,
    can,
    receiptBillId,
    setReceiptBillId,
    draftBill,
    setDraftBill,
  } = useRestro();

  const bill = receiptBillId
    ? data.bills.find((b) => b.id === receiptBillId) ?? null
    : draftBill;

  const isDraft = !receiptBillId && Boolean(draftBill);

  const close = () => {
    setReceiptBillId(null);
    setDraftBill(null);
  };

  const shareWhatsApp = (b: Bill) => {
    const text = `${data.profile.rname}\nBill ${b.no} · ${fmtDate(
      b.at
    )}\n${b.items.map((i) => `${i.qty} x ${i.name}`).join('\n')}\nTotal: ₹${fix(
      b.total
    )}\n${data.settings.footer}`;
    window.open(
      `https://wa.me/91${b.phone}?text=${encodeURIComponent(text)}`,
      '_blank'
    );
  };

  return (
    <Modal
      open={Boolean(bill)}
      onClose={close}
      title={bill ? (isDraft ? 'Bill for the guest' : `Bill ${bill.no}`) : ''}
      width="sm"
      footer={
        bill && (
          <>
            {!isDraft && bill.phone && (
              <button
                type="button"
                onClick={() => shareWhatsApp(bill)}
                className="px-3.5 py-2 rounded-xl border border-line bg-surface text-ink-2 font-semibold text-xs inline-flex items-center gap-1.5 hover:bg-surface-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl border border-line bg-surface text-ink-2 font-semibold text-xs inline-flex items-center gap-1.5 hover:bg-surface-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            {isDraft && can('settle') && onRequestSettle ? (
              <button
                type="button"
                onClick={() => {
                  close();
                  onRequestSettle();
                }}
                className="px-4 py-2 rounded-xl bg-accent text-on-accent font-bold text-xs cursor-pointer"
              >
                Settle now
              </button>
            ) : (
              <button
                type="button"
                onClick={close}
                className="px-4 py-2 rounded-xl bg-accent text-on-accent font-bold text-xs cursor-pointer"
              >
                Done
              </button>
            )}
          </>
        )
      }
    >
      {bill && <ReceiptPreview bill={bill} />}
    </Modal>
  );
}
