import {FormEvent, useState} from 'react';
import {ArrowLeft, ArrowRight, CheckCircle2, Minus, Plus} from 'lucide-react';
import {formatMoney} from '../data/store';
import {Order, Product, UserProfile} from '../types';
import {OnlinePaymentFlow} from './OnlinePaymentFlow';
import {ProductImage} from './ProductImage';

interface CheckoutViewProps {
  product: Product;
  initialPhotoIdx: number;
  initialQuantity: number;
  profile: UserProfile;
  onBack: () => void;
  onConfirmOrder: (payload: {
    product: Product;
    photoIdx: number;
    quantity: number;
    customerName: string;
    phone: string;
    location: string;
    paymentMethod: string;
  }) => Order;
  onContinueShopping: () => void;
  onViewOrderTracking: (orderId: string) => void;
}

type PaymentMode = 'Cash on delivery' | 'Online payment';

export function CheckoutView({
  product,
  initialPhotoIdx,
  initialQuantity,
  profile,
  onBack,
  onConfirmOrder,
  onContinueShopping,
  onViewOrderTracking,
}: CheckoutViewProps) {
  const gallery = product.gallery.length > 0
    ? product.gallery
    : [{image: product.image, label: 'Product photo', objectPosition: product.objectPosition, scale: 1}];

  const [photoIdx, setPhotoIdx] = useState(
    initialPhotoIdx >= 0 && initialPhotoIdx < gallery.length ? initialPhotoIdx : 0,
  );
  const [quantity, setQuantity] = useState(Math.max(1, Math.min(product.stockCount, initialQuantity)));
  const [name, setName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [location, setLocation] = useState(
    [profile.addressLine, profile.city, profile.postalCode].filter(Boolean).join(', '),
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash on delivery');
  const [showOnlineFlow, setShowOnlineFlow] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const activePhoto = gallery[photoIdx] ?? gallery[0];
  const subtotal = product.price * quantity;
  const shipping = subtotal >= 100 ? 0 : 8;
  const total = subtotal + shipping;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedLocation = location.trim();

    if (!trimmedName || !trimmedPhone || !trimmedLocation) {
      setFormError('Please enter your name, phone number, and delivery location.');
      return;
    }

    setFormError('');
    if (paymentMode === 'Online payment') {
      setShowOnlineFlow(true);
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }

    const order = onConfirmOrder({
      product,
      photoIdx,
      quantity,
      customerName: trimmedName,
      phone: trimmedPhone,
      location: trimmedLocation,
      paymentMethod: 'Cash on delivery',
    });
    setConfirmedOrder(order);
  };

  if (showOnlineFlow && !confirmedOrder) {
    const chosenPhoto = gallery[photoIdx] ?? {image: product.image, label: product.variant};
    return (
      <OnlinePaymentFlow
        pendingOrder={{
          source: 'buynow',
          items: [
            {
              productId: product.id,
              name: product.name,
              variant: `${product.variant} (${chosenPhoto.label})`,
              image: chosenPhoto.image,
              price: product.price,
              quantity,
            },
          ],
          subtotal,
          discount: 0,
          shipping,
          total,
          customerName: name.trim(),
          phone: phone.trim(),
          email: profile.email || 'customer@nnn.local',
          location: location.trim(),
        }}
        onBackToCheckout={() => {
          setShowOnlineFlow(false);
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
      />
    );
  }

  if (confirmedOrder) {
    const firstItem = confirmedOrder.items[0];
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 text-center space-y-5">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
        <div>
          <h1 className="font-display text-2xl font-semibold text-neutral-950">Order confirmed</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Order <span className="font-mono font-semibold text-neutral-950">{confirmedOrder.id}</span> is placed and preparing for delivery.
          </p>
        </div>

        {firstItem ? (
          <div className="flex items-center gap-4 rounded-lg border border-neutral-100 bg-neutral-50 p-3.5 text-left">
            <div className="h-16 w-20 shrink-0 overflow-hidden rounded-md bg-neutral-200">
              <ProductImage src={firstItem.image} alt={firstItem.name} className="h-full w-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-neutral-950 truncate">{firstItem.name}</p>
              <p className="text-xs text-neutral-500 truncate">
                {firstItem.variant} · Qty {firstItem.quantity}
              </p>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums text-neutral-950 whitespace-nowrap">
              {formatMoney(confirmedOrder.total)}
            </span>
          </div>
        ) : null}

        <div className="rounded-lg bg-neutral-50 p-4 text-left text-xs sm:text-sm space-y-2">
          <div className="flex justify-between gap-4">
            <span className="text-neutral-500">Tracking ID</span>
            <span className="font-mono font-medium tabular-nums text-neutral-950">
              {confirmedOrder.trackingNumber}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-neutral-500">Payment</span>
            <span className="text-neutral-900 text-right">{confirmedOrder.paymentMethod}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-neutral-500">Location</span>
            <span className="text-neutral-900 text-right truncate max-w-[260px]">
              {confirmedOrder.shippingAddress}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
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
            onClick={onContinueShopping}
            className="w-full sm:w-auto rounded-md border border-neutral-200 px-5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-neutral-950 transition-colors rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Edit photo & quantity</span>
        </button>
        <span className="font-mono text-xs tabular-nums text-neutral-500">Step 2 of 2</span>
      </div>

      <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-950">
        Checkout
      </h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Choose product photo, quantity (-+), price */}
        <section
          aria-label="Selected product"
          className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white p-5 space-y-5"
        >
          <div className="space-y-3">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-neutral-100">
              <ProductImage
                src={activePhoto.image}
                alt={`${product.name} — ${activePhoto.label}`}
                objectPosition={activePhoto.objectPosition}
                scale={activePhoto.scale}
                className="h-full w-full"
              />
            </div>

            <div>
              <p className="text-xs font-medium text-neutral-500 mb-2">Choose product photo</p>
              <div className={`grid gap-2 ${gallery.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
                {gallery.map((item, idx) => {
                  const isActive = idx === photoIdx;
                  return (
                    <button
                      key={`${product.id}_chk_${idx}`}
                      type="button"
                      onClick={() => setPhotoIdx(idx)}
                      aria-label={`Select photo ${idx + 1}: ${item.label}`}
                      aria-pressed={isActive}
                      className={`overflow-hidden rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                        isActive ? 'border-neutral-950 ring-1 ring-neutral-950' : 'border-neutral-200 hover:border-neutral-400'
                      }`}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                        <ProductImage
                          src={item.image}
                          alt={item.label}
                          objectPosition={item.objectPosition}
                          scale={item.scale}
                          className="h-full w-full"
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[11px] text-neutral-500">
                Selected: <span className="font-medium text-neutral-800">{activePhoto.label}</span>
              </p>
            </div>
          </div>

          <div className="border-t border-neutral-100 pt-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-neutral-950">{product.name}</h2>
                <p className="text-xs text-neutral-500 mt-0.5">{product.variant}</p>
              </div>
              <span className="font-mono text-sm font-medium tabular-nums text-neutral-950 whitespace-nowrap">
                {formatMoney(product.price)}
              </span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-neutral-700">Quantity</span>
              <div className="inline-flex items-center rounded-md border border-neutral-200">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center text-neutral-700 hover:bg-neutral-50"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-9 text-center font-mono text-sm tabular-nums text-neutral-950">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(product.stockCount, q + 1))}
                  className="flex h-9 w-9 items-center justify-center text-neutral-700 hover:bg-neutral-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-neutral-100 pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-600">Price ({quantity} × {formatMoney(product.price)})</span>
              <span className="font-mono tabular-nums text-neutral-950">{formatMoney(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-600">Delivery charge</span>
              <span className="font-mono tabular-nums text-neutral-950">
                {shipping === 0 ? 'Free' : formatMoney(shipping)}
              </span>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold">
              <span className="text-neutral-950">Total price</span>
              <span className="font-mono tabular-nums text-neutral-950">{formatMoney(total)}</span>
            </div>
          </div>
        </section>

        {/* Right: Name, Number, Location, Cash on delivery, Online payment */}
        <section
          aria-label="Customer and payment details"
          className="lg:col-span-7 rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-semibold text-neutral-950">
            Delivery details
          </h2>

          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-700">Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-700">Phone number</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
                className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm font-mono tabular-nums text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-neutral-700">Location / address</span>
              <textarea
                required
                rows={3}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="House, road, area, city"
                className="w-full resize-none rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
              />
            </label>
          </div>

          <div className="border-t border-neutral-100 pt-5 space-y-3">
            <p className="text-xs font-semibold text-neutral-900">Payment method</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(['Cash on delivery', 'Online payment'] as PaymentMode[]).map((mode) => {
                const isSelected = paymentMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    aria-pressed={isSelected}
                    className={`rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                      isSelected
                        ? 'border-neutral-950 bg-neutral-950 text-white'
                        : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
                    }`}
                  >
                    <div className="text-sm font-semibold">{mode}</div>
                    <div className={`mt-0.5 text-xs ${isSelected ? 'text-white/75' : 'text-neutral-500'}`}>
                      {mode === 'Cash on delivery'
                        ? 'Pay when order arrives'
                        : 'bKash, Nagad, Rocket, Upay, Card'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {formError ? <p className="text-xs font-medium text-red-700">{formError}</p> : null}

          <button
            type="submit"
            className="w-full h-12 rounded-md bg-neutral-950 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors"
          >
            {paymentMode === 'Online payment'
              ? `Continue to online payment · ${formatMoney(total)}`
              : `Confirm order · ${formatMoney(total)}`}
          </button>
        </section>
      </form>
    </div>
  );
}
