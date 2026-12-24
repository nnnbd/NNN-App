import {Home, ShoppingBag, User} from 'lucide-react';
import {BottomTab} from '../types';

interface BottomNavProps {
  activeTab: BottomTab;
  cartCount: number;
  onSelectTab: (tab: BottomTab) => void;
}

export function BottomNav({activeTab, cartCount, onSelectTab}: BottomNavProps) {
  const items: {id: BottomTab; label: string; icon: typeof Home}[] = [
    {id: 'home', label: 'Home', icon: Home},
    {id: 'cart', label: 'Cart', icon: ShoppingBag},
    {id: 'account', label: 'Account', icon: User},
  ];

  return (
    <nav
      aria-label="Primary bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-neutral-200 bg-white/95 backdrop-blur-md"
    >
      <div className="mx-auto grid h-full max-w-[640px] grid-cols-3 items-center px-2">
        {items.map(({id, label, icon: Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-900 ${
                isActive ? 'text-neutral-950' : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                {id === 'cart' && cartCount > 0 ? (
                  <span
                    aria-label={`${cartCount} items in cart`}
                    className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-neutral-950 px-1 font-mono text-[10px] font-medium tabular-nums text-white"
                  >
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                ) : null}
              </span>
              <span className={`text-[11px] leading-none whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
