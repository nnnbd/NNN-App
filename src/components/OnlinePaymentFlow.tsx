import {useEffect, useState} from 'react';
import {ArrowLeft, ExternalLink, Loader2, Lock} from 'lucide-react';
import {formatMoney} from '../data/store';
import {OrderItemLine} from '../types';

export interface OnlinePaymentMethod {
  id: 'bkash' | 'nagad' | 'rocket' | 'upay' | 'card';
  name: string;
  subtitle: string;
}

export const ONLINE_PAYMENT_METHODS: OnlinePaymentMethod[] = [
  {id: 'bkash', name: 'bKash', subtitle: 'Automated mobile wallet redirect'},
  {id: 'nagad', name: 'Nagad', subtitle: 'Automated mobile wallet redirect'},
  {id: 'rocket', name: 'Rocket', subtitle: 'DBBL mobile banking redirect'},
  {id: 'upay', name: 'Upay', subtitle: 'UCB mobile wallet redirect'},
  {id: 'card', name: 'Visa / Mastercard', subtitle: 'Secure bank card checkout'},
];

export interface PendingRedirectOrder {
  source: 'buynow' | 'cart';
  items: OrderItemLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  customerName: string;
  phone: string;
  email: string;
  location: string;
}

export const PENDING_DESHIPAY_ORDER_KEY = 'nnn_pending_deshipay_order';

export function PaymentLogo({methodId, size = 'md'}: {methodId: OnlinePaymentMethod['id']; size?: 'sm' | 'md' | 'lg'}) {
  const dim = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11';

  if (methodId === 'bkash') {
    return (
      <div className={`${dim} shrink-0 rounded-lg bg-[#E2136E] flex items-center justify-center`} aria-hidden="true">
        <svg viewBox="0 0 40 40" className="h-[68%] w-[68%]" fill="none">
          <path d="M10 21L21 9l4 9-15 3z" fill="#ffffff" />
          <path d="M21 9l9 13-5 8-4-21z" fill="#ffffff" fillOpacity="0.82" />
          <path d="M10 21l15 9-6 2-9-11z" fill="#ffffff" fillOpacity="0.65" />
          <circle cx="29" cy="14" r="2.2" fill="#ffffff" />
        </svg>
      </div>
    );
  }

  if (methodId === 'nagad') {
    return (
      <div className={`${dim} shrink-0 rounded-lg bg-[#F7941D] flex items-center justify-center`} aria-hidden="true">
        <svg viewBox="0 0 40 40" className="h-[68%] w-[68%]" fill="none">
          <circle cx="20" cy="20" r="13" fill="#EC1C24" />
          <path d="M14 25c0-6 5-10 12-10-1 6-6 10-12 10z" fill="#ffffff" />
          <circle cx="19" cy="17" r="2.2" fill="#F7941D" />
        </svg>
      </div>
    );
  }

  if (methodId === 'rocket') {
    return (
      <div className={`${dim} shrink-0 rounded-lg bg-[#8C3494] flex items-center justify-center`} aria-hidden="true">
        <svg viewBox="0 0 40 40" className="h-[68%] w-[68%]" fill="none">
          <path d="M20 7c5 4 7 9 7 15l-7 5-7-5c0-6 2-11 7-15z" fill="#ffffff" />
          <circle cx="20" cy="17" r="2.6" fill="#8C3494" />
          <path d="M13 22l-4 5 6-2M27 22l4 5-6-2" fill="#ffffff" fillOpacity="0.85" />
          <path d="M17 28l3 5 3-5h-6z" fill="#FDE047" />
        </svg>
      </div>
    );
  }

  if (methodId === 'upay') {
    return (
      <div className={`${dim} shrink-0 rounded-lg bg-[#FFCC00] flex items-center justify-center`} aria-hidden="true">
        <svg viewBox="0 0 40 40" className="h-[68%] w-[68%]" fill="none">
          <path d="M12 11v11a8 8 0 0 0 16 0V11" stroke="#0057A8" strokeWidth="5.2" strokeLinecap="round" />
          <circle cx="28" cy="11" r="2.5" fill="#0057A8" />
        </svg>
      </div>
    );
  }

  return (
    <div className={`${dim} shrink-0 rounded-lg bg-neutral-900 flex items-center justify-center`} aria-hidden="true">
      <svg viewBox="0 0 40 40" className="h-[68%] w-[68%]" fill="none">
        <rect x="6" y="11" width="28" height="18" rx="3" stroke="#ffffff" strokeWidth="2.4" />
        <path d="M6 16.5h28" stroke="#ffffff" strokeWidth="2.4" />
        <circle cx="25" cy="23.5" r="2.6" fill="#EF4444" />
        <circle cx="28.5" cy="23.5" r="2.6" fill="#F59E0B" fillOpacity="0.9" />
      </svg>
    </div>
  );
}

interface OnlinePaymentFlowProps {
  pendingOrder: PendingRedirectOrder;
  onBackToCheckout: () => void;
}

export function OnlinePaymentFlow({
  pendingOrder,
  onBackToCheckout,
}: OnlinePaymentFlowProps) {
  const [selectedId, setSelectedId] = useState<OnlinePaymentMethod['id']>('bkash');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: {configured?: boolean} | null) => {
        if (active && data) {
          setConfigured(Boolean(data.configured));
        }
      })
      .catch(() => {
        if (active) setConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleStartRedirect = async (methodId: OnlinePaymentMethod['id']) => {
    if (loading) return;
    setSelectedId(methodId);
    setError('');
    setPaymentUrl(null);
    setLoading(true);

    try {
      const productName =
        pendingOrder.items.length === 1
          ? pendingOrder.items[0].name
          : `NNN Order (${pendingOrder.items.length} items)`;

      const res = await fetch('/api/payments/deshipay/create', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          amount: pendingOrder.total,
          currency: 'BDT',
          customerName: pendingOrder.customerName,
          customerEmail: pendingOrder.email || 'customer@nnn.local',
          customerPhone: pendingOrder.phone,
          customerAddress: pendingOrder.location,
          productName,
          preferredMethod: methodId,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        tranId?: string;
        paymentUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.paymentUrl || !data.tranId) {
        setError(data.error || 'Could not start Deshi Pay checkout session.');
        return;
      }

      if (!data.paymentUrl.startsWith('https://')) {
        setError('Deshi Pay returned an invalid redirect URL.');
        return;
      }

      // Persist order snapshot until callback returns and server confirms auto-verification
      try {
        window.sessionStorage.setItem(
          PENDING_DESHIPAY_ORDER_KEY,
          JSON.stringify({tranId: data.tranId, order: pendingOrder}),
        );
      } catch {
        // Ignore storage errors silently
      }

      setPaymentUrl(data.paymentUrl);
      window.location.assign(data.paymentUrl);
    } catch {
      setError('Unable to reach the payment server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToCheckout}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-neutral-950 transition-colors rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to checkout</span>
        </button>
        <span className="text-xs font-medium text-neutral-500">Deshi Pay Auto Verify</span>
      </div>

      {/* Prominent Amount at top */}
      <section className="rounded-xl border border-neutral-200 bg-neutral-950 p-6 text-center text-white space-y-2">
        <p className="text-xs font-medium text-white/75">Total amount to pay</p>
        <p className="font-mono text-4xl font-semibold tabular-nums">
          {formatMoney(pendingOrder.total)}
        </p>
        <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-white/70 pt-1">
          <Lock className="h-3 w-3" />
          <span>Automatic payment verification via Deshi Pay</span>
        </p>
      </section>

      {configured === false ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          Deshi Pay auto-verification requires <span className="font-mono font-semibold">DESHIPAY_API_KEY</span> and{' '}
          <span className="font-mono font-semibold">DESHIPAY_API_BASE_URL</span> in AI Studio{' '}
          <span className="font-semibold">Secrets</span>.
        </div>
      ) : null}

      <section className="space-y-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-neutral-950">
            Choose payment method
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Select a method below to pay on Deshi Pay. Your payment is verified automatically once completed.
          </p>
        </div>

        <div className="space-y-2.5">
          {ONLINE_PAYMENT_METHODS.map((method) => {
            const isSelected = selectedId === method.id;
            return (
              <button
                key={method.id}
                type="button"
                disabled={loading}
                onClick={() => handleStartRedirect(method.id)}
                className={`flex w-full items-center justify-between gap-4 rounded-xl border bg-white p-4 text-left transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                  isSelected ? 'border-neutral-950' : 'border-neutral-200 hover:border-neutral-400'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <PaymentLogo methodId={method.id} size="md" />
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-neutral-950 truncate">{method.name}</p>
                    <p className="text-xs text-neutral-500 truncate">{method.subtitle}</p>
                  </div>
                </div>
                {loading && isSelected ? (
                  <Loader2 className="h-5 w-5 animate-spin text-neutral-900 shrink-0" />
                ) : (
                  <ExternalLink className="h-4 w-4 text-neutral-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            {error}
          </div>
        ) : null}

        {paymentUrl ? (
          <div className="rounded-lg border border-neutral-200 bg-white p-4 text-center space-y-2">
            <p className="text-xs text-neutral-600">
              Redirecting to Deshi Pay checkout. If it does not open automatically:
            </p>
            <a
              href={paymentUrl}
              target="_top"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-neutral-950 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors"
            >
              <span>Open Deshi Pay checkout</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : null}
      </section>
    </div>
  );
}
