import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Flame,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import {
  CAFETERIA_CATEGORIES,
  CAFETERIA_MENU,
  type CafeteriaCategory,
  type CafeteriaMenuItem,
} from '../../data/cafeteriaMenuData';

export interface CafeteriaViewProps {
  studentId?: string;
  studentName?: string;
  studentGroup?: string;
  onBack?: () => void;
}

interface CartEntry {
  key: string;
  item: CafeteriaMenuItem;
  variant?: string;
  qty: number;
}

interface StudentCafeteriaOrder {
  id: string;
  pickupCode: string;
  createdAt: string;
  pickupSlot: string;
  paymentMethod: 'Cash at Counter' | 'InstaPay / Card';
  status: 'Preparing' | 'Ready';
  total: number;
  items: Array<{
    name: string;
    variant?: string;
    qty: number;
    price: number;
  }>;
}

const ORDERS_STORAGE_KEY = 'uec_student_cafeteria_orders_v1';
const PICKUP_SLOTS = ['ASAP (10 min)', 'Next Break', '12:30 PM', '02:00 PM'] as const;

function loadSavedOrders(): StudentCafeteriaOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CafeteriaView({
  studentId = '26100477',
  studentName = 'Shady Walid Taha Ahmed',
  studentGroup = 'C2',
  onBack,
}: CafeteriaViewProps) {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<'menu' | 'orders'>('menu');
  const [category, setCategory] = useState<CafeteriaCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [showCheckout, setShowCheckout] = useState(false);
  const [pickupSlot, setPickupSlot] = useState<(typeof PICKUP_SLOTS)[number]>('ASAP (10 min)');
  const [paymentMethod, setPaymentMethod] = useState<'Cash at Counter' | 'InstaPay / Card'>(
    'Cash at Counter'
  );
  const [orders, setOrders] = useState<StudentCafeteriaOrder[]>(loadSavedOrders);
  const [orderBanner, setOrderBanner] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota issues cleanly
    }
  }, [orders]);

  useEffect(() => {
    if (!orderBanner) return;
    const t = window.setTimeout(() => setOrderBanner(null), 3200);
    return () => window.clearTimeout(t);
  }, [orderBanner]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAFETERIA_MENU.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.variants?.some((v) => v.toLowerCase().includes(q)) ?? false)
      );
    });
  }, [category, searchQuery]);

  const cartList = useMemo(() => Object.values(cart), [cart]);
  const totalItems = useMemo(
    () => cartList.reduce((acc, entry) => acc + entry.qty, 0),
    [cartList]
  );
  const totalPrice = useMemo(
    () => cartList.reduce((acc, entry) => acc + entry.item.price * entry.qty, 0),
    [cartList]
  );

  const getActiveVariant = (item: CafeteriaMenuItem): string | undefined => {
    if (!item.variants || item.variants.length === 0) return undefined;
    return selectedVariants[item.id] ?? item.variants[0];
  };

  const getCartKey = (item: CafeteriaMenuItem, variant?: string) =>
    variant ? `${item.id}::${variant}` : item.id;

  const incrementItem = (item: CafeteriaMenuItem, forcedVariant?: string) => {
    const variant = forcedVariant ?? getActiveVariant(item);
    const key = getCartKey(item, variant);
    setCart((prev) => {
      const existing = prev[key];
      return {
        ...prev,
        [key]: {
          key,
          item,
          variant,
          qty: existing ? existing.qty + 1 : 1,
        },
      };
    });
  };

  const decrementKey = (key: string) => {
    setCart((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      if (existing.qty <= 1) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return {
        ...prev,
        [key]: { ...existing, qty: existing.qty - 1 },
      };
    });
  };

  const handlePlaceOrder = () => {
    if (cartList.length === 0) return;
    const codeNum = Math.floor(100 + Math.random() * 899);
    const pickupCode = `UEC-${codeNum}`;
    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newOrder: StudentCafeteriaOrder = {
      id: `ord-${Date.now()}`,
      pickupCode,
      createdAt: `Today · ${timeLabel}`,
      pickupSlot,
      paymentMethod,
      status: 'Preparing',
      total: totalPrice,
      items: cartList.map((e) => ({
        name: e.item.name,
        variant: e.variant,
        qty: e.qty,
        price: e.item.price,
      })),
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart({});
    setShowCheckout(false);
    setActiveTab('orders');
    setOrderBanner(`Order #${pickupCode} confirmed`);
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-36 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
            Campus Cafeteria
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab((prev) => (prev === 'menu' ? 'orders' : 'menu'))}
          className="h-9 px-3 rounded-xl flex items-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer shrink-0 transition-opacity hover:opacity-85"
          style={{
            backgroundColor: activeTab === 'orders' ? 'var(--pill-active-bg)' : 'var(--bg-card)',
            color: activeTab === 'orders' ? 'var(--pill-active-text)' : 'var(--text-accent)',
            border: '1px solid var(--border-color)',
          }}
        >
          {activeTab === 'orders' ? (
            <>
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>Menu</span>
            </>
          ) : (
            <>
              <Receipt className="w-3.5 h-3.5" />
              <span>Orders{orders.length > 0 ? ` (${orders.length})` : ''}</span>
            </>
          )}
        </button>
      </div>

      {/* Confirmation Toast */}
      {orderBanner && (
        <div className="px-4 mb-3">
          <div
            className="rounded-[14px] px-3.5 py-2.5 flex items-center gap-2 text-[12.5px] font-sans font-bold"
            style={{
              backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#DCFCE7',
              color: isDark ? '#6EE7B7' : '#166534',
              border: isDark ? '1px solid rgba(110, 231, 183, 0.3)' : '1px solid #BBF7D0',
            }}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{orderBanner}</span>
          </div>
        </div>
      )}

      {activeTab === 'menu' ? (
        <div className="px-4 space-y-3.5">
          {/* Search Bar */}
          <div
            className="h-[44px] rounded-[14px] px-3.5 flex items-center gap-2.5"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          >
            <Search className="w-4 h-4 text-[var(--text-accent-muted)] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search crepe, fries, coffee, snacks..."
              aria-label="Search cafeteria menu"
              className="flex-1 min-w-0 bg-transparent text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {CAFETERIA_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className="h-[34px] px-3.5 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--pill-active-bg)',
                          color: 'var(--pill-active-text)',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Menu Cards Grid */}
          {filteredItems.length === 0 ? (
            <div
              className="rounded-[18px] p-6 text-center space-y-2"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <UtensilsCrossed className="w-6 h-6 mx-auto text-[var(--text-accent-muted)]" />
              <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)]">
                No matching items
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredItems.map((item) => {
                const activeVariant = getActiveVariant(item);
                const key = getCartKey(item, activeVariant);
                const currentQty = cart[key]?.qty ?? 0;

                return (
                  <article
                    key={item.id}
                    className="rounded-[18px] p-3 flex gap-3 items-center"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      border: currentQty > 0
                        ? '1.5px solid var(--border-tan)'
                        : '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div
                      className="w-[78px] h-[78px] rounded-[14px] overflow-hidden shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] leading-snug truncate">
                          {item.name}
                        </h2>
                        <span className="text-[13px] font-sans font-extrabold text-[var(--text-accent)] whitespace-nowrap tabular-nums">
                          {item.price} EGP
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[10.5px] font-sans font-semibold text-[var(--text-secondary)]">
                        <span>{item.category}</span>
                        {item.calories > 0 && (
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            <Flame className="w-3 h-3 text-amber-500" />
                            {item.calories} kcal
                          </span>
                        )}
                      </div>

                      {item.variants && item.variants.length > 0 && (
                        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-0.5">
                          {item.variants.map((variant) => {
                            const selected = activeVariant === variant;
                            return (
                              <button
                                key={variant}
                                type="button"
                                onClick={() =>
                                  setSelectedVariants((prev) => ({ ...prev, [item.id]: variant }))
                                }
                                className="px-2 py-0.5 rounded-md text-[10px] font-sans font-bold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
                                style={
                                  selected
                                    ? {
                                        backgroundColor: 'var(--pill-active-bg)',
                                        color: 'var(--pill-active-text)',
                                      }
                                    : {
                                        backgroundColor: 'var(--bg-subcard)',
                                        color: 'var(--text-secondary)',
                                        border: '1px solid var(--border-color)',
                                      }
                                }
                              >
                                {variant}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="pt-0.5 flex items-center justify-end">
                        {currentQty > 0 ? (
                          <div
                            className="inline-flex items-center gap-2 rounded-full px-1.5 py-1"
                            style={{
                              backgroundColor: 'var(--bg-subcard)',
                              border: '1px solid var(--border-tan)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => decrementKey(key)}
                              aria-label={`Remove one ${item.name}`}
                              className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                              style={{
                                backgroundColor: 'var(--bg-card)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="min-w-[18px] text-center text-[12px] font-sans font-extrabold tabular-nums text-[var(--text-primary)]">
                              {currentQty}
                            </span>
                            <button
                              type="button"
                              onClick={() => incrementItem(item, activeVariant)}
                              aria-label={`Add one ${item.name}`}
                              className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                              style={{
                                backgroundColor: 'var(--btn-primary-bg)',
                                color: 'var(--btn-primary-text)',
                              }}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => incrementItem(item, activeVariant)}
                            className="h-[30px] px-3 rounded-full text-[11.5px] font-sans font-bold inline-flex items-center gap-1 cursor-pointer transition-opacity hover:opacity-90"
                            style={{
                              backgroundColor: 'var(--btn-primary-bg)',
                              color: 'var(--btn-primary-text)',
                            }}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* My Orders Tab */
        <div className="px-4 space-y-3">
          {orders.length === 0 ? (
            <div
              className="rounded-[18px] p-8 text-center space-y-2.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Receipt className="w-7 h-7 mx-auto text-[var(--text-accent-muted)]" />
              <p className="text-[14px] font-sans font-bold text-[var(--text-primary)]">
                No orders yet
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('menu')}
                className="mt-1 h-9 px-4 rounded-xl text-[12px] font-sans font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                Browse Menu
              </button>
            </div>
          ) : (
            orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-[18px] p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums">
                      #{ord.pickupCode}
                    </p>
                    <p className="text-[11px] font-sans text-[var(--text-secondary)]">
                      {ord.createdAt} · {ord.pickupSlot}
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-bold"
                    style={{
                      backgroundColor: isDark ? 'rgba(245, 226, 172, 0.16)' : '#FEF3C7',
                      color: isDark ? '#F5E2AC' : '#92400E',
                    }}
                  >
                    {ord.status}
                  </span>
                </div>

                <div
                  className="rounded-[12px] p-2.5 space-y-1.5"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {ord.items.map((line, i) => (
                    <div
                      key={`${ord.id}-${i}`}
                      className="flex items-center justify-between text-[12px] font-sans"
                    >
                      <span className="text-[var(--text-primary)] font-medium truncate pr-2">
                        {line.qty}× {line.name}
                        {line.variant ? ` (${line.variant})` : ''}
                      </span>
                      <span className="font-bold text-[var(--text-secondary)] tabular-nums shrink-0">
                        {line.qty * line.price} EGP
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between text-[12px] font-sans">
                  <span className="text-[var(--text-secondary)] font-medium">
                    {ord.paymentMethod}
                  </span>
                  <span className="text-[14px] font-extrabold text-[var(--text-accent)] tabular-nums">
                    {ord.total} EGP
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Floating Cart Bar */}
      {totalItems > 0 && activeTab === 'menu' && (
        <div className="fixed bottom-[82px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-4 z-30">
          <button
            type="button"
            onClick={() => setShowCheckout(true)}
            className="w-full h-[52px] rounded-[16px] px-4 flex items-center justify-between shadow-lg cursor-pointer transition-transform active:scale-[0.99]"
            style={{
              backgroundColor: 'var(--btn-primary-bg)',
              color: 'var(--btn-primary-text)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center text-[12px] font-extrabold tabular-nums">
                {totalItems}
              </span>
              <span className="text-[13.5px] font-sans font-bold">View Order</span>
            </div>
            <div className="flex items-center gap-1.5 text-[14px] font-sans font-extrabold tabular-nums">
              <ShoppingBag className="w-4 h-4" />
              <span>{totalPrice} EGP</span>
            </div>
          </button>
        </div>
      )}

      {/* Checkout Bottom Sheet */}
      {showCheckout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Order Checkout"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center"
          onClick={() => setShowCheckout(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] max-h-[85dvh] overflow-y-auto rounded-t-[26px] p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-card-solid)',
              borderTop: '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif font-bold text-[18px] text-[var(--text-primary)]">
                Order Summary
              </h2>
              <button
                type="button"
                onClick={() => setShowCheckout(false)}
                aria-label="Close checkout"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  color: 'var(--text-primary)',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)]">
              {studentName} · ID {studentId} · Group {studentGroup}
            </div>

            {/* Cart Items */}
            <div className="space-y-2">
              {cartList.map((entry) => (
                <div
                  key={entry.key}
                  className="rounded-[14px] px-3 py-2.5 flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                      {entry.item.name}
                      {entry.variant ? ` · ${entry.variant}` : ''}
                    </p>
                    <p className="text-[11.5px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                      {entry.item.price * entry.qty} EGP
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => decrementKey(entry.key)}
                      aria-label="Decrease quantity"
                      className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {entry.qty === 1 ? (
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span className="min-w-[18px] text-center text-[12.5px] font-bold tabular-nums text-[var(--text-primary)]">
                      {entry.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => incrementItem(entry.item, entry.variant)}
                      aria-label="Increase quantity"
                      className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pickup Time */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Pickup Time</span>
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {PICKUP_SLOTS.map((slot) => {
                  const active = pickupSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setPickupSlot(slot)}
                      className="h-9 rounded-[11px] text-[12px] font-sans font-bold cursor-pointer transition-all"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--pill-active-bg)',
                              color: 'var(--pill-active-text)',
                            }
                          : {
                              backgroundColor: 'var(--bg-subcard)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Payment
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { label: 'Cash at Counter', icon: Wallet },
                    { label: 'InstaPay / Card', icon: CreditCard },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setPaymentMethod(opt.label)}
                      className="h-10 rounded-[11px] px-2.5 flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-bold cursor-pointer transition-all"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--pill-active-bg)',
                              color: 'var(--pill-active-text)',
                            }
                          : {
                              backgroundColor: 'var(--bg-subcard)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-secondary)',
                            }
                      }
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              className="w-full h-[48px] rounded-[14px] text-[14px] font-sans font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              <span>Confirm Order · {totalPrice} EGP</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
