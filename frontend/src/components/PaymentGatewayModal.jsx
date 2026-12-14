import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  Loader2,
  Lock,
  Smartphone,
  Tag,
  X,
} from 'lucide-react';
import { bookEventTickets } from '../api/bookings';
import { useAuth } from '../context/AuthContext';
import { formatEventDate } from './EventCard';
import { downloadTicketPdf } from '../utils/downloadTicketPdf';

export const BANK_OFFERS = [
  {
    code: 'HDFC250',
    title: 'HDFC Bank Credit Cards',
    description: 'Flat ₹250 off on min booking of ₹2,000',
    minAmount: 2000,
    computeDiscount: () => 250,
  },
  {
    code: 'ICICI10',
    title: 'ICICI Bank Cards',
    description: '10% instant discount up to ₹300 on min ₹1,500',
    minAmount: 1500,
    computeDiscount: (subtotal) => Math.min(300, Math.round(subtotal * 0.1)),
  },
  {
    code: 'SBI150',
    title: 'SBI Cards & Net Banking',
    description: 'Flat ₹150 off on min booking of ₹1,000',
    minAmount: 1000,
    computeDiscount: () => 150,
  },
  {
    code: 'UPI100',
    title: 'UPI Instant Cashback',
    description: 'Flat ₹100 off on min ₹999 via GPay, PhonePe or Paytm',
    minAmount: 999,
    computeDiscount: () => 100,
  },
];

const POPULAR_BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'SBI',
  'Axis Bank',
  'Kotak Mahindra Bank',
];

const OTHER_BANKS = [
  'Punjab National Bank',
  'Bank of Baroda',
  'IDFC FIRST Bank',
  'Yes Bank',
  'IndusInd Bank',
];

export default function PaymentGatewayModal({
  isOpen,
  event,
  tickets,
  onClose,
  onBookingConfirmed,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('upi');
  const [appliedOfferCode, setAppliedOfferCode] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoError, setPromoError] = useState('');

  // UPI state
  const [upiApp, setUpiApp] = useState('Google Pay');
  const [upiId, setUpiId] = useState('');
  const [upiVerified, setUpiVerified] = useState(false);

  // Card state
  const [cardType, setCardType] = useState('Credit Card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Net Banking state
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  // Payment processing & confirmation state
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [txnId, setTxnId] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const subtotal = event ? Number(event.ticket_price) * tickets : 0;
  const activeOffer = BANK_OFFERS.find((o) => o.code === appliedOfferCode) || null;

  useEffect(() => {
    if (activeOffer && subtotal < activeOffer.minAmount) {
      setAppliedOfferCode('');
    }
  }, [activeOffer, subtotal]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmedBooking(null);
      setPaymentError('');
      setPromoError('');
      setVerifyingPayment(false);
      setQrDataUrl('');
    }
  }, [isOpen]);

  if (!isOpen || !event) return null;

  const discount = activeOffer ? activeOffer.computeDiscount(subtotal) : 0;
  const finalTotal = Math.max(0, subtotal - discount);

  const handleApplyCode = (codeToApply) => {
    setPromoError('');
    const normalized = String(codeToApply || '').trim().toUpperCase();
    const offer = BANK_OFFERS.find((o) => o.code === normalized);
    if (!offer) {
      setPromoError('Invalid promo code.');
      return;
    }
    if (subtotal < offer.minAmount) {
      setPromoError(
        `Add ₹${(offer.minAmount - subtotal).toFixed(0)} more to unlock ${offer.code}.`
      );
      return;
    }
    setAppliedOfferCode(offer.code);
    setPromoInput(offer.code);
  };

  const getPaymentMethodLabel = () => {
    if (activeTab === 'upi') {
      return upiId.trim() ? `UPI (${upiId.trim()})` : `UPI (${upiApp})`;
    }
    if (activeTab === 'cards') {
      const last4 = cardNumber.replace(/\s+/g, '').slice(-4) || '4242';
      return `${cardType} •••• ${last4}`;
    }
    return `Net Banking (${selectedBank})`;
  };

  const handlePay = async () => {
    setPaymentError('');
    setVerifyingPayment(true);
    try {
      const delayMs = import.meta.env.MODE === 'test' ? 20 : 1200;
      await new Promise((resolve) => setTimeout(resolve, delayMs));

      const booking = await bookEventTickets(event.id, tickets);
      const generatedTxn = `TXN${Date.now().toString().slice(-8)}`;
      const qrPayload = JSON.stringify({
        app: 'Evently',
        bookingId: booking.id,
        event: event.name,
        tickets,
        holder: user?.email || 'Guest',
      });
      const qrUrl = await QRCode.toDataURL(qrPayload, {
        width: 240,
        margin: 1,
        color: { dark: '#0E0F12', light: '#FFFFFF' },
      });

      setTxnId(generatedTxn);
      setQrDataUrl(qrUrl);
      setConfirmedBooking(booking);
      onBookingConfirmed?.(booking);
    } catch (err) {
      setPaymentError(err.message || 'Payment failed. Please try again.');
    } finally {
      setVerifyingPayment(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!confirmedBooking) return;
    setDownloadingPdf(true);
    try {
      await downloadTicketPdf({
        booking: confirmedBooking,
        event,
        user,
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-gateway-title"
        className="relative my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-[#16181D] text-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-[#111215] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-[#F59E0B]" />
            <h2 id="payment-gateway-title" className="text-base font-bold text-white">
              Evently Secure Checkout
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close payment gateway"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-3 rounded-2xl border border-[#10B981]/30 bg-[#10B981]/15 p-4 text-[#10B981]">
              <CheckCircle2 className="h-6 w-6 shrink-0" />
              <div>
                <h3 className="text-lg font-bold">Ticket Booked!</h3>
                <p className="text-xs text-emerald-200">
                  Your seats are confirmed and your digital QR pass is ready.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-5">
              <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0E0F12] p-5 md:col-span-3">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Booking ID</span>
                  <span className="font-mono font-bold text-amber-400">
                    #EVT-{confirmedBooking.id}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Transaction ID</span>
                  <span className="font-mono text-slate-200">{txnId}</span>
                </div>
                <div className="border-t border-white/10 pt-3">
                  <p className="text-base font-bold text-white">{event.name}</p>
                  <p className="mt-1 text-xs text-slate-400">{event.venue}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {formatEventDate(event.date_time)}
                  </p>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-3 text-xs">
                  <span className="text-slate-400">Quantity</span>
                  <span className="font-semibold text-white">
                    {tickets} Ticket(s)
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Payment Method</span>
                  <span className="font-semibold text-slate-200">
                    {getPaymentMethodLabel()}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-3 text-sm">
                  <span className="font-semibold text-slate-300">Amount Paid</span>
                  <span className="font-bold text-[#10B981]">
                    ₹{finalTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E0F12] p-5 text-center md:col-span-2">
                {qrDataUrl && (
                  <div className="rounded-xl bg-white p-2.5">
                    <img
                      src={qrDataUrl}
                      alt="Booking entry QR code"
                      className="h-36 w-36"
                    />
                  </div>
                )}
                <p className="mt-3 text-xs font-semibold text-slate-300">
                  Scan at venue entrance
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#F59E0B] px-5 py-3 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>
                  {downloadingPdf ? 'Generating PDF...' : 'Download PDF Ticket'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/bookings');
                }}
                className="flex-1 rounded-full border border-white/10 bg-[#1F222A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#272B35]"
              >
                View My Bookings
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 p-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="flex gap-2 rounded-full border border-white/10 bg-[#0E0F12] p-1">
                {[
                  { id: 'upi', label: 'UPI', Icon: Smartphone },
                  { id: 'cards', label: 'Cards', Icon: CreditCard },
                  { id: 'netbanking', label: 'Net Banking', Icon: Building2 },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition ${
                      activeTab === id
                        ? 'bg-[#F59E0B] text-[#0E0F12]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {activeTab === 'upi' && (
                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0E0F12] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Choose UPI App
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { name: 'Google Pay', short: 'GPay', color: '#4285F4' },
                      { name: 'PhonePe', short: 'Pe', color: '#5F259F' },
                      { name: 'Paytm', short: 'Paytm', color: '#00BAF2' },
                    ].map((app) => (
                      <button
                        key={app.name}
                        type="button"
                        onClick={() => setUpiApp(app.name)}
                        className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                          upiApp === app.name
                            ? 'border-[#F59E0B] bg-amber-500/10 text-white'
                            : 'border-white/10 bg-[#1F222A] text-slate-300 hover:bg-[#272B35]'
                        }`}
                      >
                        <svg viewBox="0 0 32 32" className="h-7 w-7">
                          <circle cx="16" cy="16" r="15" fill={app.color} />
                          <text
                            x="16"
                            y="20"
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="9"
                            fontWeight="700"
                          >
                            {app.short}
                          </text>
                        </svg>
                        <span>{app.name}</span>
                      </button>
                    ))}
                  </div>

                  <div>
                    <label
                      htmlFor="upi-id-input"
                      className="block text-xs font-semibold text-slate-300"
                    >
                      Or pay using UPI ID
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        id="upi-id-input"
                        type="text"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          setUpiVerified(false);
                        }}
                        placeholder="yourname@okaxis"
                        className="flex-1 rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (upiId.includes('@')) setUpiVerified(true);
                        }}
                        className="rounded-xl border border-white/10 bg-[#1F222A] px-4 py-2 text-xs font-semibold text-amber-400 hover:bg-[#272B35]"
                      >
                        Verify
                      </button>
                    </div>
                    {upiVerified && (
                      <p className="mt-1.5 text-xs font-semibold text-[#10B981]">
                        Verified ✓
                      </p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'cards' && (
                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0E0F12] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      {['Credit Card', 'Debit Card'].map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setCardType(type)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            cardType === type
                              ? 'bg-[#F59E0B] text-[#0E0F12]'
                              : 'bg-[#1F222A] text-slate-300'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-300">
                      <span className="rounded bg-[#1F222A] px-2 py-0.5">VISA</span>
                      <span className="rounded bg-[#1F222A] px-2 py-0.5">
                        Mastercard
                      </span>
                      <span className="rounded bg-[#1F222A] px-2 py-0.5">
                        RuPay
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="card-number"
                        className="block text-xs text-slate-400"
                      >
                        Card Number
                      </label>
                      <input
                        id="card-number"
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="XXXX XXXX XXXX XXXX"
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="card-holder"
                        className="block text-xs text-slate-400"
                      >
                        Cardholder Name
                      </label>
                      <input
                        id="card-holder"
                        type="text"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Alice Smith"
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="card-expiry"
                          className="block text-xs text-slate-400"
                        >
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="card-expiry"
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="08/29"
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="card-cvv"
                          className="block text-xs text-slate-400"
                        >
                          CVV
                        </label>
                        <input
                          id="card-cvv"
                          type="password"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="123"
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCardNumber('4532 8910 2234 4242');
                        setCardHolder(user?.name || 'Demo User');
                        setCardExpiry('09/29');
                        setCardCvv('842');
                      }}
                      className="rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-1.5 text-xs font-semibold text-amber-400 hover:bg-[#272B35]"
                    >
                      Fill Demo Card
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'netbanking' && (
                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0E0F12] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Popular Indian Banks
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {POPULAR_BANKS.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => setSelectedBank(bank)}
                        className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          selectedBank === bank
                            ? 'border-[#F59E0B] bg-amber-500/10 text-amber-400'
                            : 'border-white/10 bg-[#1F222A] text-slate-300 hover:bg-[#272B35]'
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>

                  <div>
                    <label
                      htmlFor="other-banks-select"
                      className="block text-xs font-semibold text-slate-400"
                    >
                      Other Indian Banks
                    </label>
                    <select
                      id="other-banks-select"
                      value={
                        OTHER_BANKS.includes(selectedBank) ? selectedBank : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) setSelectedBank(e.target.value);
                      }}
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
                    >
                      <option value="">Select another bank...</option>
                      {OTHER_BANKS.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-white/10 bg-[#0E0F12] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Order Summary
                </p>
                <h3 className="mt-1.5 text-sm font-bold text-white">
                  {event.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {event.venue} • {formatEventDate(event.date_time)}
                </p>

                <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">
                      Tickets ({tickets} × ₹{Number(event.ticket_price).toFixed(2)})
                    </span>
                    <span className="font-semibold text-white">
                      ₹{subtotal.toFixed(2)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#10B981]">
                      <span>Bank Offer ({activeOffer.code})</span>
                      <span>-₹{discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold">
                    <span className="text-slate-200">Payable Total</span>
                    <span className="text-white">₹{finalTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0E0F12] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Tag className="h-3.5 w-3.5 text-amber-400" />
                  <span>Bank &amp; UPI Offers</span>
                </div>

                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    aria-label="Promo code"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code"
                    className="flex-1 rounded-xl border border-white/10 bg-[#1F222A] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCode(promoInput)}
                    className="rounded-xl bg-[#1F222A] px-3 py-1.5 text-xs font-semibold text-amber-400 hover:bg-[#272B35]"
                  >
                    Apply Code
                  </button>
                </div>
                {promoError && (
                  <p className="mt-1.5 text-[11px] text-rose-300">{promoError}</p>
                )}

                <div className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
                  {BANK_OFFERS.map((offer) => {
                    const unlocked = subtotal >= offer.minAmount;
                    const isApplied = appliedOfferCode === offer.code;
                    const diff = Math.ceil(offer.minAmount - subtotal);

                    return (
                      <div
                        key={offer.code}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#16181D] p-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">
                            {offer.title}{' '}
                            <span className="font-mono text-[11px] text-amber-400">
                              ({offer.code})
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {offer.description}
                          </p>
                        </div>

                        {unlocked ? (
                          <button
                            type="button"
                            onClick={() =>
                              setAppliedOfferCode(isApplied ? '' : offer.code)
                            }
                            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                              isApplied
                                ? 'bg-[#10B981]/20 text-[#10B981]'
                                : 'bg-[#F59E0B] text-[#0E0F12] hover:bg-[#D97706]'
                            }`}
                          >
                            {isApplied ? 'Applied ✓' : 'Apply'}
                          </button>
                        ) : (
                          <span className="shrink-0 text-[10px] font-medium text-amber-400">
                            Add ₹{diff} more to unlock
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {paymentError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
                >
                  {paymentError}
                </div>
              )}

              <button
                type="button"
                disabled={verifyingPayment}
                onClick={handlePay}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#F59E0B] px-5 py-3 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
              >
                {verifyingPayment ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying payment with bank gateway...</span>
                  </>
                ) : (
                  <span>{`Pay ₹${finalTotal.toFixed(2)} Securely`}</span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
