import {useState} from 'react';
import {ArrowLeft, ArrowRight, Check, Minus, Plus} from 'lucide-react';
import {formatMoney} from '../data/store';
import {Product} from '../types';
import {ProductImage} from './ProductImage';

interface ChooseProductViewProps {
  product: Product;
  initialPhotoIdx: number;
  initialQuantity: number;
  onBack: () => void;
  onProceedToCheckout: (photoIdx: number, quantity: number) => void;
}

export function ChooseProductView({
  product,
  initialPhotoIdx,
  initialQuantity,
  onBack,
  onProceedToCheckout,
}: ChooseProductViewProps) {
  const gallery = product.gallery.length > 0
    ? product.gallery
    : [{image: product.image, label: 'Product photo', objectPosition: product.objectPosition, scale: 1}];

  const [photoIdx, setPhotoIdx] = useState(
    initialPhotoIdx >= 0 && initialPhotoIdx < gallery.length ? initialPhotoIdx : 0,
  );
  const [quantity, setQuantity] = useState(Math.max(1, Math.min(product.stockCount, initialQuantity)));

  const activePhoto = gallery[photoIdx] ?? gallery[0];
  const subtotal = product.price * quantity;
  const shipping = subtotal >= 100 ? 0 : 8;
  const total = subtotal + shipping;
  const isLowStock = product.stockCount <= 6;

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-20">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-neutral-950 transition-colors rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        <span className="font-mono text-xs tabular-nums text-neutral-500">Step 1 of 2</span>
      </div>

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
          Choose product
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Select your preferred photo and quantity before checkout.
        </p>
      </div>

      <section className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-6">
        {/* Selected Photo Preview */}
        <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-neutral-100">
          <ProductImage
            src={activePhoto.image}
            alt={`${product.name} — ${activePhoto.label}`}
            objectPosition={activePhoto.objectPosition}
            scale={activePhoto.scale}
            className="h-full w-full transition-transform duration-300"
          />
        </div>

        {/* Choose Product Photo Strip */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-neutral-900">Choose product photo</span>
            <span className="text-neutral-500">Selected: {activePhoto.label}</span>
          </div>

          <div
            className={`grid gap-2.5 ${gallery.length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}
            role="radiogroup"
            aria-label="Choose product photo"
          >
            {gallery.map((item, idx) => {
              const isSelected = idx === photoIdx;
              return (
                <button
                  key={`${product.id}_choose_${idx}`}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setPhotoIdx(idx)}
                  className={`relative overflow-hidden rounded-lg border bg-white text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                    isSelected
                      ? 'border-neutral-950 ring-1 ring-neutral-950'
                      : 'border-neutral-200 hover:border-neutral-400'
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
                  {isSelected ? (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-950 text-white"
                    >
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                  ) : null}
                  <div className="px-2 py-1.5 text-[11px] font-medium text-neutral-700 truncate">
                    {item.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Info & Price */}
        <div className="border-t border-neutral-100 pt-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-neutral-950">{product.name}</h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              <span>{product.variant}</span>
              <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
              <span className={isLowStock ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'}>
                {isLowStock ? `${product.stockCount} left` : `${product.stockCount} in stock`}
              </span>
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-lg font-semibold tabular-nums text-neutral-950">
              {formatMoney(product.price)}
            </div>
            {product.originalPrice > product.price ? (
              <div className="font-mono text-xs tabular-nums text-neutral-400 line-through">
                {formatMoney(product.originalPrice)}
              </div>
            ) : null}
          </div>
        </div>

        {/* Quantity (- / +) */}
        <div className="border-t border-neutral-100 pt-5 flex items-center justify-between">
          <div>
            <span className="text-sm font-semibold text-neutral-900">Quantity</span>
            <p className="text-xs text-neutral-500">Adjust before proceeding to checkout</p>
          </div>
          <div className="inline-flex items-center rounded-md border border-neutral-200">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-10 w-10 items-center justify-center text-neutral-800 hover:bg-neutral-50 transition-colors"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center font-mono text-base font-medium tabular-nums text-neutral-950">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((q) => Math.min(product.stockCount, q + 1))}
              className="flex h-10 w-10 items-center justify-center text-neutral-800 hover:bg-neutral-50 transition-colors"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Price Summary */}
        <div className="border-t border-neutral-100 pt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-neutral-600">
              Subtotal ({quantity} × {formatMoney(product.price)})
            </span>
            <span className="font-mono tabular-nums text-neutral-950">{formatMoney(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-600">Delivery charge</span>
            <span className="font-mono tabular-nums text-neutral-950">
              {shipping === 0 ? 'Free' : formatMoney(shipping)}
            </span>
          </div>
          <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold">
            <span className="text-neutral-950">Total</span>
            <span className="font-mono tabular-nums text-neutral-950">{formatMoney(total)}</span>
          </div>
        </div>
      </section>

      {/* Fixed Continue to Checkout button */}
      <div className="fixed bottom-16 left-0 right-0 z-30 border-t border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => onProceedToCheckout(photoIdx, quantity)}
            className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-md bg-neutral-950 px-5 text-sm font-semibold text-white hover:bg-neutral-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
          >
            <span>Continue to checkout · {formatMoney(total)}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
