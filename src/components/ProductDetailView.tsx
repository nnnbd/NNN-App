import {useEffect, useMemo, useState} from 'react';
import {ArrowLeft, Check, ChevronLeft, ChevronRight, Clock, ShoppingBag} from 'lucide-react';
import {formatMoney} from '../data/store';
import {Product} from '../types';
import {ProductImage} from './ProductImage';

interface ProductDetailViewProps {
  product: Product;
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number, photoIdx: number) => void;
}

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ProductDetailView({
  product,
  onBack,
  onAddToCart,
  onBuyNow,
}: ProductDetailViewProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const endTimestamp = useMemo(
    () => Date.now() + Math.round(product.offerEndHours * 3600 * 1000),
    [product.id, product.offerEndHours],
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setSelectedIdx(0);
    setAddedFeedback(false);
  }, [product.id]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const gallery = product.gallery.length > 0
    ? product.gallery
    : [{image: product.image, label: 'Product view', objectPosition: product.objectPosition, scale: 1}];

  const activePhoto = gallery[selectedIdx] ?? gallery[0];
  const remainingMs = Math.max(0, endTimestamp - nowMs);
  const offerEnded = remainingMs <= 0;
  const savings = Math.max(0, product.originalPrice - product.price);
  const isLowStock = product.stockCount <= 6;

  const endTimeText = useMemo(() => {
    const dt = new Date(endTimestamp);
    return dt.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }, [endTimestamp]);

  const handleCartNow = () => {
    onAddToCart(product, 1);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const prevPhoto = () => setSelectedIdx((i) => (i - 1 + gallery.length) % gallery.length);
  const nextPhoto = () => setSelectedIdx((i) => (i + 1) % gallery.length);

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-neutral-950 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 rounded-md px-1 py-1"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Home</span>
        </button>
        <span className="font-mono text-xs tabular-nums text-neutral-500">
          {product.category}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* 3-4 Picture Gallery */}
        <section aria-label="Product photos" className="lg:col-span-7 space-y-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
            <ProductImage
              src={activePhoto.image}
              alt={`${product.name} — ${activePhoto.label}`}
              objectPosition={activePhoto.objectPosition}
              scale={activePhoto.scale}
              className="h-full w-full transition-transform duration-300"
            />

            {gallery.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={prevPhoto}
                  aria-label="Previous product photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-900 hover:bg-white shadow-xs transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextPhoto}
                  aria-label="Next product photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-900 hover:bg-white shadow-xs transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            ) : null}

            <div className="absolute bottom-3 right-3 rounded bg-black/65 px-2.5 py-1 font-mono text-[11px] tabular-nums text-white">
              {selectedIdx + 1} / {gallery.length}
            </div>
          </div>

          <div
            className={`grid gap-2.5 ${gallery.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}
            role="tablist"
            aria-label="Select product image"
          >
            {gallery.map((item, idx) => {
              const isActive = idx === selectedIdx;
              return (
                <button
                  key={`${product.id}_img_${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedIdx(idx)}
                  className={`group overflow-hidden rounded-lg border bg-white text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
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
                  <div className="px-2 py-1.5 text-[11px] font-medium text-neutral-600 truncate">
                    {item.label}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Contiguous Purchase Module */}
        <section
          aria-label="Product details and purchase options"
          className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.variant}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold leading-tight tracking-tight text-neutral-950">
              {product.name}
            </h1>
          </div>

          {/* Price & Offer */}
          <div className="border-t border-b border-neutral-100 py-4 space-y-2.5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-3xl font-semibold tabular-nums text-neutral-950">
                {formatMoney(product.price)}
              </span>
              {product.originalPrice > product.price ? (
                <span className="font-mono text-base tabular-nums text-neutral-400 line-through">
                  {formatMoney(product.originalPrice)}
                </span>
              ) : null}
              {savings > 0 ? (
                <span className="text-xs font-semibold text-emerald-700">
                  {product.offerLabel} · Save {formatMoney(savings)}
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className={isLowStock ? 'font-semibold text-amber-700' : 'font-medium text-emerald-700'}>
                {isLowStock ? `Low stock · ${product.stockCount} left` : `${product.stockCount} in stock`}
              </span>

              <span className="inline-flex items-center gap-1.5 text-neutral-600">
                <Clock className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
                {offerEnded ? (
                  <span>Offer ended</span>
                ) : (
                  <span>
                    Ends in{' '}
                    <span className="font-mono font-semibold tabular-nums text-neutral-950">
                      {formatCountdown(remainingMs)}
                    </span>
                    <span className="hidden sm:inline text-neutral-400"> ({endTimeText})</span>
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-neutral-900">Description</h2>
            <p className="text-sm leading-relaxed text-neutral-600">{product.description}</p>
            <ul className="space-y-1.5 text-xs text-neutral-600 pt-1">
              {product.specs.map((spec) => (
                <li key={spec} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 rounded-full bg-neutral-400 shrink-0" aria-hidden="true" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          </div>

        </section>
      </div>

      {/* Fixed action bar: Buy now & Cart now stay locked in place */}
      <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-[1160px] grid-cols-2 gap-3 px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={handleCartNow}
            className={`h-11 inline-flex items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
              addedFeedback
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-neutral-950 bg-white text-neutral-950 hover:bg-neutral-50'
            }`}
          >
            {addedFeedback ? (
              <>
                <Check className="h-4 w-4 shrink-0" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4 shrink-0" />
                <span>Cart now</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onBuyNow(product, 1, selectedIdx)}
            className="h-11 rounded-md bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
          >
            Buy now · {formatMoney(product.price)}
          </button>
        </div>
      </div>
    </div>
  );
}
