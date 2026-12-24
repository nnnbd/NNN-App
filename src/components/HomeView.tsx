import {useMemo, useState} from 'react';
import {Check, Plus} from 'lucide-react';
import {BANNERS, formatMoney} from '../data/store';
import {Product} from '../types';
import {BannerCarousel} from './BannerCarousel';
import {ProductImage} from './ProductImage';

interface HomeViewProps {
  products: Product[];
  searchQuery: string;
  onAddToCart: (product: Product, quantity?: number) => void;
  onOpenProduct: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onJumpToTracking: () => void;
}

export function HomeView({
  products,
  searchQuery,
  onAddToCart,
  onOpenProduct,
  onBuyNow,
  onJumpToTracking,
}: HomeViewProps) {
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.variant.toLowerCase().includes(q),
    );
  }, [products, searchQuery]);

  const handleQuickAdd = (product: Product) => {
    onAddToCart(product, 1);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1400);
  };

  return (
    <div className="space-y-10">
      {/* Top 620x340 5-banner auto carousel + desktop companion panel */}
      <section aria-label="Featured promotions" className="grid grid-cols-1 lg:grid-cols-[620px_1fr] gap-6 items-stretch">
        <div className="flex justify-center lg:justify-start">
          <BannerCarousel
            slides={BANNERS}
            onSelectCategory={() => {
              document.getElementById('nnn-catalog')?.scrollIntoView({behavior: 'smooth'});
            }}
          />
        </div>

        <div className="hidden lg:flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-7">
          <div>
            <p className="text-xs font-medium text-neutral-500">NNN Storefront</p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight leading-[1.12] text-neutral-950 [text-wrap:balance]">
              Essential goods built for daily utility.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              Small-batch apparel, footwear, carry, watches, and wireless audio shipped straight from our central hub with end-to-end order tracking.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-neutral-200 flex items-center justify-between gap-4 text-xs text-neutral-600">
            <span>Free shipping over $100</span>
            <span aria-hidden="true" className="text-neutral-300">·</span>
            <span>COD available</span>
            <span aria-hidden="true" className="text-neutral-300">·</span>
            <button
              type="button"
              onClick={onJumpToTracking}
              className="font-semibold text-neutral-950 hover:underline whitespace-nowrap shrink-0"
            >
              Track order
            </button>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="nnn-catalog" aria-label="Product catalog" className="space-y-6">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-neutral-950">
            Collection
          </h2>
          <span className="font-mono text-xs tabular-nums text-neutral-500">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white px-6 py-14 text-center">
            <p className="text-sm font-medium text-neutral-900">No products match your search</p>
            <p className="mt-1 text-xs text-neutral-500">Try a different keyword or clear the search box.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredProducts.map((product) => {
              const isAdded = justAddedId === product.id;
              return (
                <article
                  key={product.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-neutral-200 bg-white transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-900"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                      <ProductImage
                        src={product.image}
                        alt={product.name}
                        objectPosition={product.objectPosition}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-3.5 sm:p-4">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500">
                        <span className="text-emerald-700 font-medium">{product.offerLabel}</span>
                        <span>{product.stockNote}</span>
                      </div>
                      <h3 className="mt-1 text-sm sm:text-base font-semibold leading-snug text-neutral-950 truncate">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-neutral-500 truncate">{product.variant}</p>
                    </div>
                  </button>

                  <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4 pt-1 space-y-2.5">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="font-mono text-sm sm:text-base font-medium tabular-nums text-neutral-950">
                        {formatMoney(product.price)}
                      </span>
                      {product.originalPrice > product.price ? (
                        <span className="font-mono text-xs tabular-nums text-neutral-400 line-through">
                          {formatMoney(product.originalPrice)}
                        </span>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className={`inline-flex h-9 items-center justify-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 ${
                          isAdded
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-50'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5 shrink-0" />
                            <span>Cart</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onBuyNow(product)}
                        className="inline-flex h-9 items-center justify-center rounded-md bg-neutral-950 px-2 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
                      >
                        Buy now
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
