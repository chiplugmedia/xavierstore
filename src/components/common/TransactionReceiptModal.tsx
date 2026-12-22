import React, { useRef, useState, useEffect } from 'react';
import { useSiteName } from '../brand/BrandLogo';
import html2canvas from 'html2canvas';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { jsPDF } from 'jspdf';
import {
  X,
  FileText,
  Image as ImageIcon,
  Copy,
  Check,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Printer,
  Calendar,
  Hash,
  User,
  CreditCard,
  Sun,
  Moon
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
// Xavierstore wordmark: white "Log" for dark receipts, black for light ones
const darkLogo = '/brand/xavierstore-logo-dark.png';
const lightLogo = '/brand/xavierstore-logo-light.png';

export interface TransactionReceiptData {
  id?: number | string;
  type: string;
  amount: number | string;
  date?: string;
  reference?: string;
  description?: string;
  status?: string;
  username?: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  paymentMethod?: string;
}

interface TransactionReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: TransactionReceiptData | null;
  currentUser?: {
    username?: string;
    firstname?: string;
    lastname?: string;
    email?: string;
  } | null;
}

export const TransactionReceiptModal: React.FC<TransactionReceiptModalProps> = ({
  isOpen,
  onClose,
  transaction,
  currentUser
}) => {
  const site = useSiteName();
  const { isDark: globalDark } = useTheme();
  const receiptRef = useRef<HTMLDivElement>(null);

  // Local theme state for receipt (initialized to global theme, switchable on-the-fly)
  const [receiptTheme, setReceiptTheme] = useState<'light' | 'dark'>(() => (globalDark ? 'dark' : 'light'));
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync with global theme when modal opens
  useEffect(() => {
    if (isOpen) {
      setReceiptTheme(globalDark ? 'dark' : 'light');
    }
  }, [isOpen, globalDark]);

  if (!isOpen || !transaction) return null;

  const isDarkReceipt = receiptTheme === 'dark';

  const rawType = (transaction.type || 'Transaction').toLowerCase();
  const isCredit =
    rawType.includes('deposit') ||
    rawType.includes('roi') ||
    rawType.includes('credit') ||
    rawType.includes('fund') ||
    rawType.includes('bonus') ||
    rawType.includes('reward');

  const amountVal = Math.abs(Number(transaction.amount || 0));
  const amountFormatted = '₦' + amountVal.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const reference =
    transaction.reference ||
    (transaction.id ? `EMM-TX-${transaction.id}` : 'EMM-' + Math.floor(100000000 + Math.random() * 900000000));

  const safeDate = () => {
    if (!transaction.date) return new Date().toLocaleString();
    try {
      const d = new Date(transaction.date);
      if (isNaN(d.getTime())) return String(transaction.date);
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return String(transaction.date);
    }
  };

  const accountOwner =
    transaction.username ||
    currentUser?.username ||
    (currentUser?.firstname ? `${currentUser.firstname} ${currentUser.lastname || ''}`.trim() : 'Valued Customer');

  // Copy reference
  const handleCopyReference = () => {
    if (!reference) return;
    navigator.clipboard.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Download receipt as high-res PNG (respecting active receipt theme)
  const handleDownloadPng = async () => {
    if (!receiptRef.current) return;
    try {
      setDownloadingPng(true);
      const bgColor = isDarkReceipt ? '#09090b' : '#ffffff';
      const canvas = await html2canvas(receiptRef.current, {
        scale: 3, // Ultra-sharp 3x retina resolution
        useCORS: true,
        allowTaint: true,
        backgroundColor: bgColor,
        logging: false,
        onclone: (clonedDoc) => {
          const el = clonedDoc.getElementById('printable-receipt');
          if (el) {
            el.style.boxShadow = 'none';
            el.style.transform = 'none';
          }
        }
      } as any);

      const image = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.download = `${site.replace(/\W+/g, '_')}_Receipt_${reference}_${receiptTheme}.png`;
      link.href = image;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Error generating PNG receipt:', err);
      alert('Unable to generate PNG receipt. You can take a screenshot or try PDF.');
    } finally {
      setDownloadingPng(false);
    }
  };

  // Download receipt as professional PDF (respecting active receipt theme)
  const handleDownloadPdf = async () => {
    if (!receiptRef.current) return;
    try {
      setDownloadingPdf(true);
      const bgColor = isDarkReceipt ? '#09090b' : '#ffffff';
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: bgColor,
        logging: false
      } as any);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const margin = 20;
      const printWidth = pageWidth - margin * 2;
      const printHeight = (canvas.height * printWidth) / canvas.width;
      const yOffset = printHeight < pageHeight ? (pageHeight - printHeight) / 3 : margin;

      // Optional: fill background color on PDF page if in dark mode
      if (isDarkReceipt) {
        pdf.setFillColor(11, 18, 32);
        pdf.rect(0, 0, pageWidth, pageHeight, 'F');
      }

      pdf.addImage(imgData, 'PNG', margin, yOffset, printWidth, printHeight);
      pdf.save(`${site.replace(/\W+/g, '_')}_Receipt_${reference}_${receiptTheme}.pdf`);
    } catch (err) {
      console.error('Error generating PDF receipt:', err);
      alert('Unable to generate PDF receipt. Please try PNG download.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <DialogPrimitive.Root open onOpenChange={(o) => !o && onClose()}>
    <DialogPrimitive.Portal>
    {/* Radix: focus trap, Esc, scroll lock; the overlay is the scroll container for tall receipts */}
    <DialogPrimitive.Overlay asChild>
    <motion.div
      className="fixed inset-0 z-50 bg-zinc-950/80 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <DialogPrimitive.Content asChild aria-describedby={undefined}>
      <motion.div
        className="relative w-full max-w-lg my-auto outline-none"
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.8 }}
      >
        <DialogPrimitive.Title className="sr-only">Transaction receipt</DialogPrimitive.Title>
        {/* Floating Top Controls with Theme Switcher */}
        <div className="flex items-center justify-between pb-3.5 px-1 no-print">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">
              Transaction Receipt
            </span>
          </div>

          <div className="flex items-center gap-2">
           

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-white/10 text-white transition cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* THE UNIQUE PRINTABLE RECEIPT CARD                             */}
        {/* Adapts seamlessly to Light & Dark Mood                         */}
        {/* ============================================================== */}
        <div
          id="printable-receipt"
          ref={receiptRef}
          className={`relative rounded-3xl overflow-hidden transition-colors duration-300 shadow-2xl border ${
            isDarkReceipt
              ? 'bg-zinc-950 text-zinc-100 border-zinc-800/80 shadow-black/60'
              : 'bg-white text-zinc-800 border-zinc-200 shadow-xl'
          }`}
          style={{ fontFamily: "'Nunito', -apple-system, BlinkMacSystemFont, sans-serif" }}
        >
          {/* ============================================================== */}
          {/* HEADER SECTION: Brand Gradient with Logo & Direction Badge   */}
          {/* ============================================================== */}
          <div
            className={`relative px-6 sm:px-8 pt-7 pb-8 text-white overflow-hidden ${
              isDarkReceipt
                ? 'bg-gradient-to-br from-brand-700 via-brand-600 to-brand'
                : 'bg-gradient-to-br from-brand-600 via-brand to-brand-400'
            }`}
          >
            {/* Glow effects */}

            <div className="relative flex items-center justify-between gap-4">
              {/* Brand Logo & Name */}
              <div className="flex items-center gap-3">
                <div
                  className={`rounded-2xl p-2 shadow-lg border flex items-center justify-center ${
                    isDarkReceipt
                      ? 'bg-zinc-900/90 border-zinc-700/60 shadow-zinc-950/50 dark:shadow-white/18'
                      : 'bg-white/95 border-white/20'
                  }`}
                >
                  <img
                    src={isDarkReceipt ? darkLogo : lightLogo}
                    alt={`${site} logo`}
                    className="h-9 w-auto max-w-[130px] object-contain"
                    crossOrigin="anonymous"
                  />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base tracking-tight text-white leading-tight">
                    {site}
                  </h3>
                  <p className="text-[11px] text-zinc-200 dark:text-zinc-200 tracking-wider uppercase font-medium">
                    Official E-Receipt
                  </p>
                </div>
              </div>

              {/* Status Badge */}
              <div
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm border ${
                  isCredit
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                }`}
              >
                {isCredit ? (
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                ) : (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                )}
                <span>{isCredit ? 'Credited' : 'Debited'}</span>
              </div>
            </div>

            {/* HERO AMOUNT DISPLAY */}
            <div className="relative mt-7 text-center">
              <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-zinc-200/90 dark:text-white/90 block">
                {isCredit ? 'Total Amount Received' : 'Total Amount Paid'}
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-white mt-1 tracking-tight flex items-center justify-center gap-1">
                <span>{amountFormatted}</span>
              </div>
              <div className="mt-2.5 inline-flex items-center gap-1.5 bg-white/10 px-3.5 py-1 rounded-full text-xs text-zinc-100 dark:text-zinc-100 font-medium border border-white/10">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>Category: {transaction.type}</span>
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* TICKET PERFORATION / NOTCH EFFECT                              */}
          {/* ============================================================== */}
          <div
            className={`relative h-6 flex items-center justify-between transition-colors ${
              isDarkReceipt ? 'bg-zinc-950' : 'bg-white'
            }`}
          >
            {/* Left Notch */}
            <div
              className={`w-4 h-6 rounded-r-full -ml-2 transition-colors ${
                isDarkReceipt ? 'bg-zinc-950/80' : 'bg-zinc-950/80'
              }`}
            />
            {/* Dashed Line */}
            <div
              className={`flex-1 border-b-2 border-dashed mx-2 transition-colors ${
                isDarkReceipt ? 'border-zinc-800' : 'border-zinc-200'
              }`}
            />
            {/* Right Notch */}
            <div
              className={`w-4 h-6 rounded-l-full -mr-2 transition-colors ${
                isDarkReceipt ? 'bg-zinc-950/80' : 'bg-zinc-950/80'
              }`}
            />
          </div>

          {/* ============================================================== */}
          {/* RECEIPT DETAILS GRID                                           */}
          {/* ============================================================== */}
          <div
            className={`px-6 sm:px-8 py-5 space-y-4 transition-colors ${
              isDarkReceipt ? 'bg-zinc-950' : 'bg-white'
            }`}
          >
            <div
              className={`grid grid-cols-2 gap-4 pb-3 border-b ${
                isDarkReceipt ? 'border-zinc-800/80' : 'border-zinc-100'
              }`}
            >
              <div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isDarkReceipt ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  <User className="w-3 h-3" />
                  Account Holder
                </span>
                <p
                  className={`font-bold text-sm mt-0.5 truncate ${
                    isDarkReceipt ? 'text-white' : 'text-zinc-900'
                  }`}
                >
                  {accountOwner}
                </p>
              </div>

              <div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isDarkReceipt ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3 text-emerald-500" />
                  Status
                </span>
                <p className="font-bold text-emerald-500 text-sm mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Successful</span>
                </p>
              </div>
            </div>

            <div
              className={`grid grid-cols-2 gap-4 pb-3 border-b ${
                isDarkReceipt ? 'border-zinc-800/80' : 'border-zinc-100'
              }`}
            >
              <div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isDarkReceipt ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  <Calendar className="w-3 h-3" />
                  Date &amp; Time
                </span>
                <p
                  className={`font-semibold text-xs mt-0.5 ${
                    isDarkReceipt ? 'text-zinc-200' : 'text-zinc-800'
                  }`}
                >
                  {safeDate()}
                </p>
              </div>

              <div>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isDarkReceipt ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  <CreditCard className="w-3 h-3" />
                  Payment Channel
                </span>
                <p
                  className={`font-semibold text-xs mt-0.5 ${
                    isDarkReceipt ? 'text-zinc-200' : 'text-zinc-800'
                  }`}
                >
                  {transaction.paymentMethod || 'Wallet Account'}
                </p>
              </div>
            </div>

            {/* Reference Number with Copy Button */}
            <div
              className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                isDarkReceipt
                  ? 'bg-zinc-900/80 border-zinc-800 text-zinc-100'
                  : 'bg-zinc-50 border-zinc-100 text-zinc-800'
              }`}
            >
              <div className="min-w-0 flex-1">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isDarkReceipt ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  <Hash className="w-3 h-3" />
                  Transaction Reference
                </span>
                <p
                  className={`font-mono font-bold text-xs sm:text-sm truncate mt-0.5 ${
                    isDarkReceipt ? 'text-white' : 'text-zinc-900'
                  }`}
                >
                  {reference}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyReference}
                className={`shrink-0 p-2 rounded-xl border transition cursor-pointer flex items-center gap-1 text-xs font-semibold ${
                  isDarkReceipt
                    ? 'bg-zinc-800 text-zinc-200 border-zinc-700'
                    : 'bg-white text-zinc-600 border-zinc-200'
                }`}
                title="Copy Reference"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-500 text-[11px]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span className="text-[11px]">Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Narration / Note */}
            {transaction.description && (
              <div
                className={`p-3 rounded-2xl border ${
                  isDarkReceipt
                    ? 'bg-zinc-950/30 dark:bg-white/10 border-zinc-950/40 dark:border-white/24 text-zinc-200 dark:text-zinc-200'
                    : 'bg-zinc-100/50 dark:bg-white/18 border-zinc-100/60 dark:border-white/36 text-zinc-700'
                }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider block ${
                    isDarkReceipt ? 'text-zinc-300/80 dark:text-white/80' : 'text-zinc-400'
                  }`}
                >
                  Narration / Note
                </span>
                <p className="text-xs mt-0.5 leading-relaxed">
                  {transaction.description}
                </p>
              </div>
            )}

            {/* ============================================================== */}
            {/* AUTHENTICITY BARCODE & VERIFICATION SEAL                       */}
            {/* ============================================================== */}
            <div className="pt-2 text-center space-y-2">
              {/* Barcode Stripes */}
              <div className="flex items-center justify-center gap-[3px] py-1 opacity-75">
                {Array.from({ length: 42 }).map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-sm ${isDarkReceipt ? 'bg-zinc-300' : 'bg-zinc-900'}`}
                    style={{
                      width: i % 3 === 0 ? '3px' : i % 2 === 0 ? '1.5px' : '2px',
                      height: i % 4 === 0 ? '24px' : '20px'
                    }}
                  />
                ))}
              </div>
              <p
                className={`font-mono text-[9px] uppercase tracking-widest font-semibold ${
                  isDarkReceipt ? 'text-zinc-400' : 'text-zinc-500'
                }`}
              >
                * {reference} *
              </p>

              <div
                className={`border-t pt-3 ${
                  isDarkReceipt ? 'border-zinc-800' : 'border-zinc-100'
                }`}
              >
                <p
                  className={`text-[10px] font-medium ${
                    isDarkReceipt ? 'text-zinc-400' : 'text-zinc-500'
                  }`}
                >
                  Verified Electronic Transaction • {site}
                </p>
                <p
                  className={`text-[9px] mt-0.5 ${
                    isDarkReceipt ? 'text-zinc-500' : 'text-zinc-400'
                  }`}
                >
                  Need help? Open <span className="font-semibold text-zinc-500 dark:text-zinc-300">Support</span> in your {site} dashboard
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* ACTION BUTTONS (DOWNLOAD PNG / PDF / PRINT)                    */}
        {/* ============================================================== */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 no-print">
          {/* Download PNG Button */}
          <button
            type="button"
            disabled={downloadingPng || downloadingPdf}
            onClick={handleDownloadPng}
            className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white dark:bg-zinc-800 text-zinc-800 dark:text-white font-bold text-xs sm:text-sm border border-zinc-200 dark:border-zinc-700 shadow-md transition cursor-pointer disabled:opacity-50"
          >
            <ImageIcon className="w-4 h-4 text-zinc-950 dark:text-zinc-300 shrink-0" />
            <span>{downloadingPng ? 'Generating...' : `Save PNG (${receiptTheme})`}</span>
          </button>

          {/* Download PDF Button */}
          <button
            type="button"
            disabled={downloadingPng || downloadingPdf}
            onClick={handleDownloadPdf}
            className="flex items-center justify-center gap-2 py-3 px-3 rounded-2xl dx-accent text-white font-bold text-xs sm:text-sm shadow-md transition cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-4 h-4 text-white shrink-0" />
            <span>{downloadingPdf ? 'Exporting...' : `Save PDF (${receiptTheme})`}</span>
          </button>

          {/* Print Button */}
          <button
            type="button"
            onClick={handlePrint}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 py-3 px-3 rounded-2xl bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold text-xs sm:text-sm border border-zinc-200 dark:border-zinc-700 shadow-md transition cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
            <span>Print Receipt</span>
          </button>
        </div>
      </motion.div>
      </DialogPrimitive.Content>
    </motion.div>
    </DialogPrimitive.Overlay>
    </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
