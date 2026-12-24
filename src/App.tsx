import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AlertCircle, CheckCircle2, Search, X} from 'lucide-react';
import {AccountView} from './components/AccountView';
import {BottomNav} from './components/BottomNav';
import {CartView} from './components/CartView';
import {CheckoutView} from './components/CheckoutView';
import {ChooseProductView} from './components/ChooseProductView';
import {HomeView} from './components/HomeView';
import {PENDING_DESHIPAY_ORDER_KEY, PendingRedirectOrder} from './components/OnlinePaymentFlow';
import {ProductDetailView} from './components/ProductDetailView';
import {loadStoreState, PRODUCTS, saveStoreState} from './data/store';
import {AccountSection, BottomTab, Order, Product, StoreState, UserProfile} from './types';

export default function App() {
  const [store, setStore] = useState<StoreState>(() => loadStoreState());
  const [activeTab, setActiveTab] = useState<BottomTab>('home');
  const [accountSection, setAccountSection] = useState<AccountSection>('profile');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [focusOrderId, setFocusOrderId] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [checkoutDraft, setCheckoutDraft] = useState<{
    productId: string;
    photoIdx: number;
    quantity: number;
    step: 'choose' | 'checkout';
  } | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const handledPaymentReturnRef = useRef(false);

  const selectedProduct = useMemo(
    () => PRODUCTS.find((p) => p.id === selectedProductId) ?? null,
    [selectedProductId],
  );

  const checkoutProduct = useMemo(
    () => (checkoutDraft ? PRODUCTS.find((p) => p.id === checkoutDraft.productId) ?? null : null),
    [checkoutDraft],
  );

  useEffect(() => {
    saveStoreState(store);
  }, [store]);

  useEffect(() => {
    if (handledPaymentReturnRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment_status');
    const tranId = params.get('tran_id')?.trim() || '';
    if (!paymentStatus) return;

    handledPaymentReturnRef.current = true;
    window.history.replaceState({}, '', window.location.pathname);

    if (paymentStatus === 'canceled') {
      try {
        window.sessionStorage.removeItem(PENDING_DESHIPAY_ORDER_KEY);
      } catch {
        // Ignore storage errors
      }
      setPaymentNotice({
        tone: 'error',
        text: 'Payment was canceled. You can try again from checkout.',
      });
      return;
    }

    if ((paymentStatus !== 'success' && paymentStatus !== 'pending') || !tranId) {
      try {
        window.sessionStorage.removeItem(PENDING_DESHIPAY_ORDER_KEY);
      } catch {
        // Ignore storage errors
      }
      setPaymentNotice({
        tone: 'error',
        text: 'Payment failed or could not be verified. Please try again.',
      });
      return;
    }

    let cancelled = false;
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    const finalizeVerifiedPayment = async () => {
      try {
        let verifiedData: {
          ok?: boolean;
          status?: string;
          method?: string;
          tranId?: string;
        } = {};

        for (let attempt = 0; attempt < 4; attempt += 1) {
          const res = await fetch(`/api/payments/deshipay/status/${encodeURIComponent(tranId)}`);
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            status?: string;
            method?: string;
            tranId?: string;
          };
          if (cancelled) return;
          verifiedData = res.ok ? data : {};
          if (verifiedData.status === 'verified' || verifiedData.status === 'failed' || verifiedData.status === 'canceled') {
            break;
          }
          if (attempt < 3) {
            await sleep(1500);
            if (cancelled) return;
          }
        }

        let pendingRaw: string | null = null;
        try {
          pendingRaw = window.sessionStorage.getItem(PENDING_DESHIPAY_ORDER_KEY);
          if (verifiedData.status !== 'pending') {
            window.sessionStorage.removeItem(PENDING_DESHIPAY_ORDER_KEY);
          }
        } catch {
          pendingRaw = null;
        }

        if (verifiedData.status === 'pending') {
          setPaymentNotice({
            tone: 'error',
            text: `Payment verification is still pending for ${tranId}. Please check back shortly.`,
          });
          return;
        }

        if (!verifiedData.ok || verifiedData.status !== 'verified') {
          setPaymentNotice({
            tone: 'error',
            text: 'Payment could not be auto-verified by Deshi Pay. No order was placed.',
          });
          return;
        }

        let parsed: {tranId?: string; order?: PendingRedirectOrder} | null = null;
        if (pendingRaw) {
          try {
            parsed = JSON.parse(pendingRaw) as {tranId?: string; order?: PendingRedirectOrder};
          } catch {
            parsed = null;
          }
        }

        if (!parsed || parsed.tranId !== tranId || !parsed.order) {
          setPaymentNotice({
            tone: 'success',
            text: `Deshi Pay payment verified (${tranId}). Check Account for order details.`,
          });
          return;
        }

        const pendingOrder = parsed.order;
        const todayLabel = new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        const etaDate = new Date(Date.now() + 4 * 24 * 3600 * 1000).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        const shortDate = new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
        const timeNow = new Date().toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});
        const paymentMethod = verifiedData.method
          ? `Deshi Pay (${verifiedData.method.toUpperCase()} · Auto-verified)`
          : 'Deshi Pay (Auto-verified)';

        const existingIds = new Set(loadStoreState().orders.map((o) => o.id));
        let orderNum = 1049 + existingIds.size;
        while (existingIds.has(`NNN-${orderNum}`)) {
          orderNum += 1;
        }
        const createdOrderId = `NNN-${orderNum}`;
        const shippingAddress =
          pendingOrder.source === 'buynow'
            ? `${pendingOrder.customerName} · ${pendingOrder.phone} · ${pendingOrder.location}`
            : pendingOrder.location;
        const newOrder: Order = {
          id: createdOrderId,
          trackingNumber: `TRK-${Math.floor(885000000 + Math.random() * 999999)}`,
          carrier: 'NNN Express Courier',
          placedAt: todayLabel,
          estimatedDelivery: etaDate,
          status: 'Processing',
          shippingAddress,
          items: pendingOrder.items,
          subtotal: pendingOrder.subtotal,
          discount: pendingOrder.discount,
          shipping: pendingOrder.shipping,
          total: pendingOrder.total,
          paymentMethod,
          timeline: [
            {
              label: 'Order placed',
              location: pendingOrder.source === 'buynow' ? 'Direct checkout' : 'Online store',
              timestamp: `${shortDate} · ${timeNow}`,
              completed: true,
              current: true,
            },
            {
              label: 'Packed at warehouse',
              location: 'Central Hub',
              timestamp: 'Scheduled',
              completed: false,
              current: false,
            },
            {
              label: 'In transit',
              location: 'Regional Sorting Center',
              timestamp: 'Pending',
              completed: false,
              current: false,
            },
            {
              label: 'Out for delivery',
              location: 'Local Dispatch Hub',
              timestamp: `Expected ${etaDate}`,
              completed: false,
              current: false,
            },
            {
              label: 'Delivered',
              location: pendingOrder.location,
              timestamp: 'Pending',
              completed: false,
              current: false,
            },
          ],
        };

        setStore((prev) => ({
          ...prev,
          cart: pendingOrder.source === 'cart' ? [] : prev.cart,
          orders: [newOrder, ...prev.orders],
          profile:
            pendingOrder.source === 'buynow'
              ? {
                  ...prev.profile,
                  fullName: pendingOrder.customerName,
                  phone: pendingOrder.phone,
                  addressLine: pendingOrder.location,
                  city: '',
                  postalCode: '',
                }
              : prev.profile,
        }));

        setCheckoutDraft(null);
        setSelectedProductId(null);
        setFocusOrderId(createdOrderId);
        setAccountSection('tracking');
        setActiveTab('account');
        setPaymentNotice({
          tone: 'success',
          text: `Payment verified and order ${createdOrderId} is confirmed.`,
        });
      } catch {
        if (!cancelled) {
          setPaymentNotice({
            tone: 'error',
            text: 'Unable to confirm payment status right now. Please try again.',
          });
        }
      }
    };

    void finalizeVerifiedPayment();
    return () => {
      cancelled = true;
    };
  }, []);

  const cartCount = useMemo(
    () => store.cart.reduce((sum, item) => sum + item.quantity, 0),
    [store.cart],
  );

  const handleAddToCart = useCallback((product: Product, quantity = 1) => {
    setStore((prev) => {
      const existing = prev.cart.find((c) => c.productId === product.id);
      if (existing) {
        return {
          ...prev,
          cart: prev.cart.map((c) =>
            c.productId === product.id ? {...c, quantity: c.quantity + quantity} : c,
          ),
        };
      }
      return {
        ...prev,
        cart: [
          ...prev.cart,
          {productId: product.id, quantity, selectedOption: product.variant},
        ],
      };
    });
  }, []);

  const handleUpdateQty = useCallback((productId: string, delta: number) => {
    setStore((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.productId === productId ? {...c, quantity: c.quantity + delta} : c))
        .filter((c) => c.quantity > 0),
    }));
  }, []);

  const handleRemoveItem = useCallback((productId: string) => {
    setStore((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.productId !== productId),
    }));
  }, []);

  const handlePlaceOrder = useCallback(
    (payload: {discount: number; paymentMethod: string; shippingAddress: string}): Order => {
      const lines = store.cart
        .map((item) => {
          const p = PRODUCTS.find((prod) => prod.id === item.productId);
          if (!p) return null;
          return {
            productId: p.id,
            name: p.name,
            variant: item.selectedOption,
            image: p.image,
            price: p.price,
            quantity: item.quantity,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
      const shipping = subtotal >= 100 || subtotal === 0 ? 0 : 8;
      const total = Math.max(0, subtotal - payload.discount + shipping);
      const orderNum = 1049 + store.orders.length;
      const todayLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const etaDate = new Date(Date.now() + 4 * 24 * 3600 * 1000).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const shortDate = new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      const timeNow = new Date().toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});

      const newOrder: Order = {
        id: `NNN-${orderNum}`,
        trackingNumber: `TRK-${Math.floor(885000000 + Math.random() * 999999)}`,
        carrier: 'NNN Express Courier',
        placedAt: todayLabel,
        estimatedDelivery: etaDate,
        status: 'Processing',
        shippingAddress: payload.shippingAddress,
        items: lines,
        subtotal,
        discount: payload.discount,
        shipping,
        total,
        paymentMethod: payload.paymentMethod,
        timeline: [
          {
            label: 'Order placed',
            location: 'Online store',
            timestamp: `${shortDate} · ${timeNow}`,
            completed: true,
            current: true,
          },
          {
            label: 'Packed at warehouse',
            location: 'Central Hub',
            timestamp: 'Scheduled',
            completed: false,
            current: false,
          },
          {
            label: 'In transit',
            location: 'Regional Sorting Center',
            timestamp: 'Pending',
            completed: false,
            current: false,
          },
          {
            label: 'Out for delivery',
            location: 'Local Dispatch Hub',
            timestamp: `Expected ${etaDate}`,
            completed: false,
            current: false,
          },
          {
            label: 'Delivered',
            location: payload.shippingAddress,
            timestamp: 'Pending',
            completed: false,
            current: false,
          },
        ],
      };

      setStore((prev) => ({
        ...prev,
        cart: [],
        orders: [newOrder, ...prev.orders],
      }));
      return newOrder;
    },
    [store.cart, store.orders.length],
  );

  const handleSaveProfile = useCallback((next: UserProfile) => {
    setStore((prev) => ({
      ...prev,
      profile: next,
    }));
  }, []);

  const handleCancelOrder = useCallback((orderId: string) => {
    const stamp = `${new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })} · ${new Date().toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'})}`;

    setStore((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          status: 'Canceled',
          estimatedDelivery: 'Canceled',
          timeline: [
            order.timeline[0],
            {
              label: 'Canceled by customer',
              location: 'Before dispatch',
              timestamp: stamp,
              completed: true,
              current: true,
            },
          ],
        };
      }),
    }));
  }, []);

  const openTrackingForOrder = (orderId: string) => {
    setFocusOrderId(orderId);
    setAccountSection('tracking');
    setActiveTab('account');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleBuyNow = useCallback((product: Product, quantity = 1, photoIdx = 0) => {
    setCheckoutDraft({productId: product.id, photoIdx, quantity, step: 'choose'});
    setActiveTab('home');
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleConfirmBuyNowOrder = useCallback(
    (payload: {
      product: Product;
      photoIdx: number;
      quantity: number;
      customerName: string;
      phone: string;
      location: string;
      paymentMethod: string;
    }): Order => {
      const chosenPhoto =
        payload.product.gallery[payload.photoIdx] ?? {
          image: payload.product.image,
          label: payload.product.variant,
        };
      const subtotal = payload.product.price * payload.quantity;
      const shipping = subtotal >= 100 ? 0 : 8;
      const total = subtotal + shipping;
      const orderNum = 1049 + store.orders.length;
      const todayLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const etaDate = new Date(Date.now() + 4 * 24 * 3600 * 1000).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const shortDate = new Date().toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      const timeNow = new Date().toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});

      const newOrder: Order = {
        id: `NNN-${orderNum}`,
        trackingNumber: `TRK-${Math.floor(885000000 + Math.random() * 999999)}`,
        carrier: 'NNN Express Courier',
        placedAt: todayLabel,
        estimatedDelivery: etaDate,
        status: 'Processing',
        shippingAddress: `${payload.customerName} · ${payload.phone} · ${payload.location}`,
        items: [
          {
            productId: payload.product.id,
            name: payload.product.name,
            variant: `${payload.product.variant} (${chosenPhoto.label})`,
            image: chosenPhoto.image,
            price: payload.product.price,
            quantity: payload.quantity,
          },
        ],
        subtotal,
        discount: 0,
        shipping,
        total,
        paymentMethod: payload.paymentMethod,
        timeline: [
          {
            label: 'Order placed',
            location: 'Direct checkout',
            timestamp: `${shortDate} · ${timeNow}`,
            completed: true,
            current: true,
          },
          {
            label: 'Packed at warehouse',
            location: 'Central Hub',
            timestamp: 'Scheduled',
            completed: false,
            current: false,
          },
          {
            label: 'In transit',
            location: 'Regional Sorting Center',
            timestamp: 'Pending',
            completed: false,
            current: false,
          },
          {
            label: 'Out for delivery',
            location: 'Local Dispatch Hub',
            timestamp: `Expected ${etaDate}`,
            completed: false,
            current: false,
          },
          {
            label: 'Delivered',
            location: payload.location,
            timestamp: 'Pending',
            completed: false,
            current: false,
          },
        ],
      };

      setStore((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        profile: {
          ...prev.profile,
          fullName: payload.customerName,
          phone: payload.phone,
          addressLine: payload.location,
          city: '',
          postalCode: '',
        },
      }));
      return newOrder;
    },
    [store.orders.length],
  );

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111111] pb-24">
      <header className="sticky top-0 z-30 h-14 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setCheckoutDraft(null);
              setSelectedProductId(null);
              setActiveTab('home');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className="font-display text-2xl font-bold tracking-[0.14em] text-neutral-950 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 rounded-sm"
          >
            NNN
          </button>

          <div className="flex items-center gap-2 min-w-0">
            {activeTab === 'home' && !selectedProduct && !checkoutProduct ? (
              searchOpen ? (
                <div className="flex items-center rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1.5">
                  <Search className="h-4 w-4 text-neutral-400 shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search NNN..."
                    aria-label="Search products"
                    className="ml-2 w-36 sm:w-52 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Close search"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="ml-1 text-neutral-400 hover:text-neutral-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Open product search"
                  className="flex h-10 w-10 items-center justify-center rounded-md text-neutral-700 hover:bg-neutral-100 transition-colors"
                >
                  <Search className="h-5 w-5" />
                </button>
              )
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1160px] px-4 sm:px-6 py-6 sm:py-8">
        {paymentNotice ? (
          <div
            role="status"
            className={`mb-5 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              paymentNotice.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {paymentNotice.tone === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              )}
              <p className="font-medium leading-snug">{paymentNotice.text}</p>
            </div>
            <button
              type="button"
              onClick={() => setPaymentNotice(null)}
              aria-label="Dismiss payment notice"
              className="rounded-md p-0.5 opacity-70 hover:opacity-100 transition-opacity"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {activeTab === 'home' ? (
          checkoutProduct && checkoutDraft ? (
            checkoutDraft.step === 'choose' ? (
              <ChooseProductView
                product={checkoutProduct}
                initialPhotoIdx={checkoutDraft.photoIdx}
                initialQuantity={checkoutDraft.quantity}
                onBack={() => {
                  setCheckoutDraft(null);
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                onProceedToCheckout={(photoIdx, quantity) => {
                  setCheckoutDraft({
                    productId: checkoutProduct.id,
                    photoIdx,
                    quantity,
                    step: 'checkout',
                  });
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
              />
            ) : (
              <CheckoutView
                product={checkoutProduct}
                initialPhotoIdx={checkoutDraft.photoIdx}
                initialQuantity={checkoutDraft.quantity}
                profile={store.profile}
                onBack={() => {
                  setCheckoutDraft((prev) => (prev ? {...prev, step: 'choose'} : null));
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                onConfirmOrder={handleConfirmBuyNowOrder}
                onContinueShopping={() => {
                  setCheckoutDraft(null);
                  setSelectedProductId(null);
                  setActiveTab('home');
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                onViewOrderTracking={(orderId) => {
                  setCheckoutDraft(null);
                  setSelectedProductId(null);
                  openTrackingForOrder(orderId);
                }}
              />
            )
          ) : selectedProduct ? (
            <ProductDetailView
              product={selectedProduct}
              onBack={() => {
                setSelectedProductId(null);
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />
          ) : (
            <HomeView
              products={PRODUCTS}
              searchQuery={searchQuery}
              onAddToCart={handleAddToCart}
              onOpenProduct={(product) => {
                setSelectedProductId(product.id);
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
              onBuyNow={(product) => handleBuyNow(product, 1, 0)}
              onJumpToTracking={() => {
                setAccountSection('tracking');
                setActiveTab('account');
                window.scrollTo({top: 0, behavior: 'smooth'});
              }}
            />
          )
        ) : null}

        {activeTab === 'cart' ? (
          <CartView
            cart={store.cart}
            products={PRODUCTS}
            profile={store.profile}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onPlaceOrder={handlePlaceOrder}
            onContinueShopping={() => {
              setActiveTab('home');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            onViewOrderTracking={openTrackingForOrder}
            onBuyNow={(product, quantity) => handleBuyNow(product, quantity, 0)}
          />
        ) : null}

        {activeTab === 'account' ? (
          <AccountView
            activeSection={accountSection}
            onSelectSection={(sec) => {
              setAccountSection(sec);
              if (sec !== 'tracking') setFocusOrderId(null);
            }}
            profile={store.profile}
            onSaveProfile={handleSaveProfile}
            orders={store.orders}
            onCancelOrder={handleCancelOrder}
            onViewOrderTracking={openTrackingForOrder}
            focusOrderId={focusOrderId}
          />
        ) : null}
      </main>

      <BottomNav
        activeTab={activeTab}
        cartCount={cartCount}
        onSelectTab={(tab) => {
          setCheckoutDraft(null);
          setSelectedProductId(null);
          setActiveTab(tab);
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
      />
    </div>
  );
}
