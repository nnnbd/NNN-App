import {FormEvent, useMemo, useState} from 'react';
import {Check, MapPin, Package, Search, Truck, User} from 'lucide-react';
import {formatMoney, getStatusColorClasses} from '../data/store';
import {AccountSection, Order, UserProfile} from '../types';
import {ProductImage} from './ProductImage';

interface AccountViewProps {
  activeSection: AccountSection;
  onSelectSection: (section: AccountSection) => void;
  profile: UserProfile;
  onSaveProfile: (next: UserProfile) => void;
  orders: Order[];
  onCancelOrder: (orderId: string) => void;
  onViewOrderTracking: (orderId: string) => void;
  focusOrderId: string | null;
}

type OrderFilter = 'All' | 'Active' | 'Delivered' | 'Canceled';

export function AccountView({
  activeSection,
  onSelectSection,
  profile,
  onSaveProfile,
  orders,
  onCancelOrder,
  onViewOrderTracking,
  focusOrderId,
}: AccountViewProps) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [profileSaved, setProfileSaved] = useState(false);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('All');
  const [trackingQuery, setTrackingQuery] = useState('');

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (orderFilter === 'Active') {
        return order.status !== 'Delivered' && order.status !== 'Canceled';
      }
      if (orderFilter === 'Delivered') return order.status === 'Delivered';
      if (orderFilter === 'Canceled') return order.status === 'Canceled';
      return true;
    });
  }, [orders, orderFilter]);

  const trackedOrders = useMemo(() => {
    const q = trackingQuery.trim().toLowerCase();
    const list = q
      ? orders.filter(
          (o) =>
            o.id.toLowerCase().includes(q) ||
            o.trackingNumber.toLowerCase().includes(q) ||
            o.status.toLowerCase().includes(q),
        )
      : orders;
    if (focusOrderId && !q) {
      return [...list].sort((a, b) => (a.id === focusOrderId ? -1 : b.id === focusOrderId ? 1 : 0));
    }
    return list;
  }, [orders, trackingQuery, focusOrderId]);

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveProfile(draft);
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2400);
  };

  const tabs: {id: AccountSection; label: string; icon: typeof User}[] = [
    {id: 'profile', label: 'Profile', icon: User},
    {id: 'orders', label: 'Order all view', icon: Package},
    {id: 'tracking', label: 'All order tracking', icon: Truck},
  ];

  const activeOrderCount = orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Canceled',
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-950">
            Account
          </h1>
          <p className="mt-1 text-sm text-neutral-500 tabular-nums">
            {profile.fullName}
            <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
            {orders.length} total orders
            <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
            {activeOrderCount} active
          </p>
        </div>
      </div>

      {/* Account sub-navigation: Profile, Order all view, All order tracking */}
      <div
        role="tablist"
        aria-label="Account sections"
        className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1 overflow-x-auto"
      >
        {tabs.map(({id, label, icon: Icon}) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectSection(id)}
              className={`flex flex-1 min-w-fit items-center justify-center gap-2 rounded-md px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                isActive
                  ? 'bg-neutral-950 text-white'
                  : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. PROFILE */}
      {activeSection === 'profile' ? (
        <section className="rounded-xl border border-neutral-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-neutral-100">
            <div>
              <h2 className="font-display text-lg font-semibold text-neutral-950">Profile details</h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Used automatically at checkout for delivery.
              </p>
            </div>
            {profileSaved ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                Saved
              </span>
            ) : null}
          </div>

          <form onSubmit={handleProfileSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700">Full name</span>
                <input
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => setDraft({...draft, fullName: e.target.value})}
                  required
                  className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700">Email address</span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({...draft, email: e.target.value})}
                  required
                  className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700">Phone number</span>
                <input
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => setDraft({...draft, phone: e.target.value})}
                  className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm font-mono tabular-nums text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700">City</span>
                <input
                  type="text"
                  value={draft.city}
                  onChange={(e) => setDraft({...draft, city: e.target.value})}
                  className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-neutral-700">Street address</span>
                <input
                  type="text"
                  value={draft.addressLine}
                  onChange={(e) => setDraft({...draft, addressLine: e.target.value})}
                  className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-neutral-700">Postal code</span>
                <input
                  type="text"
                  value={draft.postalCode}
                  onChange={(e) => setDraft({...draft, postalCode: e.target.value})}
                  className="w-full rounded-md border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm font-mono tabular-nums text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                />
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="rounded-md bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors"
              >
                Save profile
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* 2. ORDER ALL VIEW */}
      {activeSection === 'orders' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1 rounded-md bg-neutral-200/70 p-1">
              {(['All', 'Active', 'Delivered', 'Canceled'] as OrderFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOrderFilter(f)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    orderFilter === f
                      ? 'bg-white text-neutral-950 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs tabular-nums text-neutral-500">
              {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-neutral-200 bg-white px-6 py-14 text-center">
              <p className="text-sm font-medium text-neutral-900">No orders in this category</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-xl border border-neutral-200 bg-white overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-neutral-50/70 px-5 py-3.5 text-xs">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono font-semibold text-neutral-950">{order.id}</span>
                      <span className="text-neutral-300" aria-hidden="true">·</span>
                      <span className="text-neutral-600">{order.placedAt}</span>
                      <span className="text-neutral-300" aria-hidden="true">·</span>
                      <span className={`font-semibold ${getStatusColorClasses(order.status)}`}>
                        {order.status}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-neutral-950">
                      {formatMoney(order.total)}
                    </span>
                  </div>

                  <div className="divide-y divide-neutral-100 px-5">
                    {order.items.map((line) => (
                      <div key={`${order.id}_${line.productId}`} className="flex items-center gap-4 py-3.5">
                        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-md bg-neutral-100">
                          <ProductImage src={line.image} alt={line.name} className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-neutral-950 truncate">{line.name}</p>
                          <p className="text-xs text-neutral-500 truncate">
                            {line.variant} · Qty {line.quantity}
                          </p>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-neutral-700 whitespace-nowrap">
                          {formatMoney(line.price * line.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 px-5 py-3 text-xs">
                    <span className="text-neutral-500">
                      {order.paymentMethod}
                      <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{order.trackingNumber}</span>
                    </span>

                    <div className="flex items-center gap-3">
                      {order.status === 'Processing' ? (
                        <button
                          type="button"
                          onClick={() => onCancelOrder(order.id)}
                          className="font-medium text-red-700 hover:underline whitespace-nowrap"
                        >
                          Cancel order
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => onViewOrderTracking(order.id)}
                        className="font-semibold text-neutral-950 hover:underline whitespace-nowrap"
                      >
                        View tracking
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* 3. ALL ORDER TRACKING */}
      {activeSection === 'tracking' ? (
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={trackingQuery}
              onChange={(e) => setTrackingQuery(e.target.value)}
              placeholder="Search by order ID (NNN-1048), tracking number, or status..."
              aria-label="Search order tracking"
              className="w-full rounded-lg border border-neutral-200 bg-white pl-10 pr-4 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
            />
          </div>

          {trackedOrders.length === 0 ? (
            <div className="rounded-xl border border-neutral-200 bg-white px-6 py-14 text-center">
              <p className="text-sm font-medium text-neutral-900">No tracking records match your search</p>
            </div>
          ) : (
            <div className="space-y-4">
              {trackedOrders.map((order) => {
                const completedSteps = order.timeline.filter((s) => s.completed).length;
                const progressPct =
                  order.status === 'Canceled'
                    ? 0
                    : Math.round((completedSteps / Math.max(1, order.timeline.length)) * 100);

                return (
                  <article
                    key={order.id}
                    className={`rounded-xl border bg-white p-5 sm:p-6 space-y-5 ${
                      focusOrderId === order.id ? 'border-neutral-950' : 'border-neutral-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <h2 className="font-mono text-base font-semibold text-neutral-950">
                            {order.id}
                          </h2>
                          <span className="text-neutral-300" aria-hidden="true">·</span>
                          <span className={`text-xs font-semibold ${getStatusColorClasses(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">
                          {order.carrier}
                          <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{order.trackingNumber}</span>
                        </p>
                      </div>

                      <div className="text-left sm:text-right text-xs">
                        <p className="text-neutral-500">Estimated delivery</p>
                        <p className="mt-0.5 font-medium text-neutral-950">{order.estimatedDelivery}</p>
                      </div>
                    </div>

                    {order.status !== 'Canceled' ? (
                      <div className="space-y-1.5">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                          <div
                            className={`h-full transition-all duration-500 ${
                              order.status === 'Delivered' ? 'bg-emerald-600' : 'bg-neutral-950'
                            }`}
                            style={{width: `${progressPct}%`}}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] font-mono tabular-nums text-neutral-500">
                          <span>Step {completedSteps} of {order.timeline.length}</span>
                          <span>{progressPct}%</span>
                        </div>
                      </div>
                    ) : null}

                    <ol className="space-y-3 border-t border-neutral-100 pt-4">
                      {order.timeline.map((step, idx) => (
                        <li key={`${order.id}_step_${idx}`} className="flex items-start justify-between gap-4 text-sm">
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                order.status === 'Canceled' && step.current
                                  ? 'border-red-600 bg-red-600 text-white'
                                  : step.completed
                                  ? 'border-neutral-950 bg-neutral-950 text-white'
                                  : 'border-neutral-300 bg-white'
                              }`}
                              aria-hidden="true"
                            >
                              {step.completed ? <Check className="h-3 w-3 stroke-[2.5]" /> : null}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-medium ${
                                  step.completed ? 'text-neutral-950' : 'text-neutral-400'
                                }`}
                              >
                                {step.label}
                              </p>
                              <p className="text-xs text-neutral-500">{step.location}</p>
                            </div>
                          </div>
                          <span className="font-mono text-xs tabular-nums text-neutral-500 whitespace-nowrap shrink-0">
                            {step.timestamp}
                          </span>
                        </li>
                      ))}
                    </ol>

                    <div className="flex items-center gap-2 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{order.shippingAddress}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
