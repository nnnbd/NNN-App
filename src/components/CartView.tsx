import {FormEvent, useMemo, useState} from 'react';
import {ArrowRight, CheckCircle2, Minus, Plus, Trash2} from 'lucide-react';
import {formatMoney} from '../data/store';
import {CartItem, Order, Product, UserProfile} from '../types';
import {OnlinePaymentFlow} from './OnlinePaymentFlow';
import {ProductImage} from './ProductImage';

interface CartViewProps {
  cart: CartItem[];
  products: Product[];
  profile: UserProfile;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onPlaceOrder: (payload: {
    discount: number;
    paymentMethod: string;
    shippingAddress: string;
  }) => Order;
  onContinueShopping: () => void;
  onViewOrderTracking: (orderId: string) => void;
  onBuyNow: (product: Product, quantity: number) => void;
}

export function CartView({
  cart,
  products,
  profile,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onContinueShopping,
  onViewOrderTracking,
  onBuyNow,
}: CartViewProps) {
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash on delivery' | 'Online payment'>('Cash on delivery');
  const [showOnlineFlow, setShowOnlineFlow] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const lines = useMemo(
    () =>
      cart
        .map((item) => {
          const product = products.find((p) => p.id === item.productId);
          if (!product) return null;
          return {...item, product};
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [cart, products],
  );

  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const discount = promoApplied ? subtotal * 0.1 : 0;
  const shipping = subtotal >= 100 || subtotal === 0 ? 0 : 8;
  const total = Math.max(0, subtotal - discount + shipping);

  const handleApplyPromo = (e: FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (code === 'NNN10') {
      setPromoApplied(true);
      setPromoError('');
    } else {
      setPromoApplied(false);
      setPromoError('Use code NNN10 for 10% off.');
    }
  };

  const handleCheckout = () => {
    if (lines.length === 0) return;
    if (paymentMethod === 'Online payment') {
      setShowOnlineFlow(true);
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }
    const address = `${profile.addressLine}, ${profile.city} ${profile.postalCode}`.trim();
    const order = onPlaceOrder({
      discount,
      paymentMethod: 'Cash on delivery',
      shippingAddress: address || 'Standard Delivery Address',
    });
    setConfirmedOrder(order);
    setPromoApplied(false);
    setPromoInput('');
  };

  if (showOnlineFlow && !confirmedOrder) {
    const address = `${profile.addressLine}, ${profile.city} ${profile.postalCode}`.trim();
    return (
      <OnlinePaymentFlow
        pendingOrder={{
          source: 'cart',
          items: lines.map(({product, quantity, selectedOption}) => ({
            productId: product.id,
            name: product.name,
            variant: selectedOption,
            image: product.image,
            price: product.price,
            quantity,
          })),
          subtotal,
          discount,
          shipping,
          total,
          customerName: profile.fullName,
          phone: profile.phone,
          email: profile.email || 'customer@nnn.local',
          location: address || 'Standard Delivery Address',
        }}
        onBackToCheckout={() => {
          setShowOnlineFlow(false);
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
      />
    );
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-neutral-200 bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-neutral-950">
          Order confirmed
        </h1>
        <p className="mt-1.5 text-sm text-neutral-600">
          Order <span className="font-mono font-medium text-neutral-950">{confirmedOrder.id}</span> has been placed and is preparing for dispatch.
        </p>

        <div className="mt-6 rounded-lg bg-neutral-50 p-4 text-left text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-neutral-500">Tracking number</span>
            <span className="font-mono tabular-nums font-medium text-neutral-950">
              {confirmedOrder.trackingNumber}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Payment</span>
            <span className="text-neutral-900">{confirmedOrder.paymentMethod}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Total</span>
            <span className="font-mono tabular-nums font-semibold text-neutral-950">
              {formatMoney(confirmedOrder.total)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onViewOrderTracking(confirmedOrder.id)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
          >
            <span>Track order</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onContinueShopping();
            }}
            className="w-full sm:w-auto rounded-md border border-neutral-200 px-5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
          >
            Continue shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-950">
          Cart
        </h1>
        <p className="mt-1 text-sm text-neutral-500 tabular-nums">
          {lines.reduce((s, l) => s + l.quantity, 0)} items · Free delivery on orders $100+
        </p>
      </div>

      {lines.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-white px-6 py-16 text-center">
          <p className="text-base font-medium text-neutral-900">Your cart is empty</p>
          <p className="mt-1 text-sm text-neutral-500">
            Browse the NNN collection and add items to place an order.
          </p>
          <button
            type="button"
            onClick={onContinueShopping}
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
          >
            <span>Browse products</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-100">
            {lines.map(({product, quantity, selectedOption}) => (
              <div key={product.id} className="flex gap-4 p-4 sm:p-5">
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                  <ProductImage
                    src={product.image}
                    alt={product.name}
                    objectPosition={product.objectPosition}
                    className="h-full w-full"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-neutral-950 truncate">
                        {product.name}
                      </h2>
                      <p className="text-xs text-neutral-500 mt-0.5 truncate">{selectedOption}</p>
                    </div>
                    <span className="font-mono text-sm font-medium tabular-nums text-neutral-950 whitespace-nowrap">
                      {formatMoney(product.price * quantity)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-md border border-neutral-200">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${product.name}`}
                        onClick={() => onUpdateQty(product.id, -1)}
                        className="flex h-8 w-8 items-center justify-center text-neutral-700 hover:bg-neutral-50"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs tabular-nums text-neutral-950">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${product.name}`}
                        onClick={() => onUpdateQty(product.id, 1)}
                        className="flex h-8 w-8 items-center justify-center text-neutral-700 hover:bg-neutral-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onBuyNow(product, quantity)}
                        className="text-xs font-semibold text-neutral-950 hover:underline whitespace-nowrap"
                      >
                        Buy now
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold text-neutral-950">Order summary</h2>

            <form onSubmit={handleApplyPromo} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code (try NNN10)"
                  aria-label="Promo code"
                  className="flex-1 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                />
                <button
                  type="submit"
                  className="rounded-md border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-900 hover:bg-neutral-50 whitespace-nowrap shrink-0"
                >
                  Apply
                </button>
              </div>
              {promoApplied ? (
                <p className="text-xs font-medium text-emerald-700">10% discount applied (NNN10).</p>
              ) : promoError ? (
                <p className="text-xs text-red-700">{promoError}</p>
              ) : null}
            </form>

            <div className="space-y-2 border-t border-neutral-100 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600">Subtotal</span>
                <span className="font-mono tabular-nums text-neutral-950">{formatMoney(subtotal)}</span>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">−{formatMoney(discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between">
                <span className="text-neutral-600">Shipping</span>
                <span className="font-mono tabular-nums text-neutral-950">
                  {shipping === 0 ? 'Free' : formatMoney(shipping)}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold">
                <span className="text-neutral-950">Total</span>
                <span className="font-mono tabular-nums text-neutral-950">{formatMoney(total)}</span>
              </div>
            </div>

            <div className="space-y-2 border-t border-neutral-100 pt-4">
              <p className="text-xs font-medium text-neutral-500">Payment method</p>
              <div className="grid grid-cols-2 gap-2">
                {(['Cash on delivery', 'Online payment'] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      paymentMethod === method
                        ? 'border-neutral-950 bg-neutral-950 text-white'
                        : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
              <p className="text-xs text-neutral-500 pt-1">
                Deliver to: {profile.fullName}, {profile.addressLine}, {profile.city}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full h-11 rounded-md bg-neutral-950 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
            >
              {paymentMethod === 'Online payment'
                ? `Continue to online payment · ${formatMoney(total)}`
                : `Place order · ${formatMoney(total)}`}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
