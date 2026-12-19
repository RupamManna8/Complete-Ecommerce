import { motion } from "framer-motion";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, Zap } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { useToast } from "../components/ui/Toast";
import { useContext, useEffect, useRef, useCallback, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { formatInr } from "../utils/currency";
import { fetchWithTimeout } from "../utils/fetchWithTimeout";

/* Debounce Helper */
const debounce = (fn, delay) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};

export const Cart = () => {
  const {
    serverUrl,
    cartItems,
    setCartItems,
    setCheckoutItems,
  } = useContext(AuthContext);

  const navigate = useNavigate();
  const { showToast } = useToast();
  const [removingId, setRemovingId] = useState(null);

  /* Fetch Cart */
  useEffect(() => {
    const fetchCart = async () => {
      try {
        const res = await fetchWithTimeout(`${serverUrl}/api/user/cart`, {
          credentials: "include",
        });
        const data = await res.json();

        if (res.ok) {
          setCartItems(data || []);
        }
      } catch {
        // Ignore fetch cart error
      }
    };

    fetchCart();
  }, [serverUrl, setCartItems]);

  /* API: Update Quantity */
  const updateQuantityApi = useCallback(
    async (productId, quantity) => {
      try {
        await fetchWithTimeout(`${serverUrl}/api/user/cart`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ productId, productQuantity: quantity }),
        });
      } catch {
        showToast("Failed to update quantity", "error");
      }
    },
    [serverUrl, showToast]
  );

  /* Debounced API */
  const debouncedUpdateRef = useRef(null);

  useEffect(() => {
    debouncedUpdateRef.current = debounce(updateQuantityApi, 350);
  }, [updateQuantityApi]);

  /* Quantity Handler */
  const handleUpdateQuantity = (productId, newQty, stock) => {
    if (newQty < 1 || (stock !== undefined && stock !== null && newQty > stock)) return;

    // Optimistic UI
    setCartItems((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, productQuantity: newQty }
          : item
      )
    );

    debouncedUpdateRef.current(productId, newQty);
  };

  /* Remove Item (optimistic with timeout & rollback) */
  const handleRemove = async (productId) => {
    if (removingId === productId) return;
    const prev = cartItems;
    setRemovingId(productId);
    setCartItems((items) => items.filter((item) => item.productId !== productId));
    try {
      const res = await fetchWithTimeout(
        `${serverUrl}/api/user/cart/${productId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const data = await res.json().catch(() => ({}));

      if (!res.ok) throw new Error(data?.message || "Could not remove item");
      if (Array.isArray(data.cart)) setCartItems(data.cart);
      showToast("Item removed from cart", "info");
    } catch {
      setCartItems(prev);
      showToast("Could not remove item", "error");
    } finally {
      setRemovingId(null);
    }
  };

  /* Checkout */
  const handleCheckout = () => {
    if (!cartItems.length) {
      showToast("Your cart is empty", "info");
      return;
    }
    setCheckoutItems(cartItems);
    navigate("/checkout");
  };

  /* Calculations */
  const subtotal = cartItems.reduce(
    (sum, item) => sum + (item.productPrice || 0) * (item.productQuantity || 1),
    0
  );

  const freeShippingThreshold = 50;
  const shipping = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;
  const freeShippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

  /* Empty Cart */
  if (!cartItems.length) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 min-h-[65vh] flex flex-col items-center justify-center text-center transition-theme">
        <div className="w-20 h-20 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border flex items-center justify-center text-brand-muted mb-6">
          <ShoppingBag size={36} className="stroke-[1.5]" />
        </div>
        <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-brand-bg mb-2">
          Your Cart is Empty
        </h2>
        <p className="text-brand-muted text-sm max-w-sm mb-8 leading-relaxed">
          Looks like you haven't added anything to your cart yet. Discover high-grade gear and apparel today.
        </p>
        <Link to="/products">
          <Button variant="primary" size="lg" className="px-8 font-semibold">
            Explore Collection
          </Button>
        </Link>
      </div>
    );
  }

  /* Cart Layout */
  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28 lg:pb-10 transition-theme">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 pb-5 sm:pb-6 mb-6 sm:mb-8 border-b border-brand-border dark:border-brand-dark-border">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-orange font-semibold">
            LumGrid Bag
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight mt-1">
            Shopping Cart
          </h1>
        </div>
        <span className="text-xs font-mono text-brand-muted">
          {cartItems.length} {cartItems.length === 1 ? "distinct item" : "distinct items"}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Cart Items List (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {cartItems.map((item) => {
            const itemPrice = typeof item.productPrice === "number" ? item.productPrice : 0;
            const itemQty = item.productQuantity || 1;
            const lineTotal = itemPrice * itemQty;

            return (
              <motion.div
                layout
                key={item.productId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-4 sm:p-5 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between"
              >
                {/* Thumbnail & Title */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <Link
                    to={`/product/${item.productId}`}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-brand-border/20 flex-shrink-0 border border-brand-border dark:border-brand-dark-border hover:opacity-90 transition-opacity"
                  >
                    <img
                      src={item.productImage || "/placeholder.png"}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${item.productId}`}
                      className="font-heading font-bold text-sm sm:text-base text-brand-text dark:text-brand-bg hover:text-brand-orange transition-colors line-clamp-2"
                    >
                      {item.productName}
                    </Link>
                    <div className="font-mono text-xs text-brand-muted mt-1">
                      {formatInr(itemPrice)} each
                    </div>
                  </div>
                </div>

                {/* Stepper, Line Total, Remove */}
                <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-brand-border/60 dark:border-brand-dark-border/60">
                  {/* Stepper */}
                  <div className="flex items-center rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateQuantity(
                          item.productId,
                          itemQty - 1,
                          item.productStock
                        )
                      }
                      disabled={itemQty <= 1}
                      className="w-8 h-8 flex items-center justify-center font-mono font-bold text-brand-text dark:text-brand-bg hover:bg-brand-border/40 dark:hover:bg-brand-dark-border/40 disabled:opacity-30 transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-8 text-center font-mono text-xs font-semibold text-brand-text dark:text-brand-bg">
                      {itemQty}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateQuantity(
                          item.productId,
                          itemQty + 1,
                          item.productStock
                        )
                      }
                      disabled={item.productStock && itemQty >= item.productStock}
                      className="w-8 h-8 flex items-center justify-center font-mono font-bold text-brand-text dark:text-brand-bg hover:bg-brand-border/40 dark:hover:bg-brand-dark-border/40 disabled:opacity-30 transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  {/* Line Total */}
                  <div className="font-mono text-base font-bold text-brand-text dark:text-brand-bg min-w-[70px] text-right">
                    {formatInr(lineTotal)}
                  </div>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => handleRemove(item.productId)}
                    className="p-2 text-brand-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors"
                    aria-label="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </motion.div>
            );
          })}

          <div className="pt-2">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-brand-muted hover:text-brand-orange transition-colors"
            >
              ← Continue Shopping
            </Link>
          </div>
        </div>

        {/* Order Summary Sticky Card (5 cols) */}
        <div className="lg:col-span-5 sticky top-24">
          <div className="p-6 sm:p-7 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-sm">
            <h2 className="font-heading text-lg font-bold text-brand-text dark:text-brand-bg mb-4">
              Order Summary
            </h2>

            {/* Free Shipping Progress */}
            <div className="mb-6 p-4 rounded-xl bg-brand-bg dark:bg-brand-dark border border-brand-border dark:border-brand-dark-border">
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-brand-text dark:text-brand-bg font-semibold flex items-center gap-1.5">
                  <Zap size={14} className="text-brand-orange" />
                  {shipping === 0
                    ? "Unlocked Free Express Shipping!"
                    : `Add ${formatInr(freeShippingThreshold - subtotal)} for FREE Shipping`}
                </span>
                <span className="text-brand-muted">{freeShippingProgress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-brand-border dark:bg-brand-dark-border overflow-hidden">
                <div
                  className="h-full bg-brand-orange transition-all duration-300"
                  style={{ width: `${freeShippingProgress}%` }}
                />
              </div>
            </div>

            {/* Price breakdown */}
            <div className="space-y-3 text-sm pb-5 border-b border-brand-border dark:border-brand-dark-border">
              <div className="flex justify-between items-center">
                <span className="text-brand-muted">Subtotal</span>
                <span className="font-mono font-semibold text-brand-text dark:text-brand-bg">
                  {formatInr(subtotal)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-brand-muted">Estimated Shipping</span>
                <span className="font-mono font-semibold text-brand-text dark:text-brand-bg">
                  {shipping === 0 ? (
                    <span className="text-emerald-500 font-bold uppercase text-xs">FREE</span>
                  ) : (
                    formatInr(shipping)
                  )}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-brand-muted">Estimated Tax (8%)</span>
                <span className="font-mono font-semibold text-brand-text dark:text-brand-bg">
                  {formatInr(tax)}
                </span>
              </div>
            </div>

            {/* Total */}
            <div className="flex justify-between items-baseline pt-4 mb-6">
              <div>
                <span className="font-heading text-base font-bold text-brand-text dark:text-brand-bg block">
                  Total
                </span>
                <span className="text-[11px] text-brand-muted">Including local taxes & duties</span>
              </div>
              <span className="font-mono text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight">
                {formatInr(total)}
              </span>
            </div>

            <Button
              onClick={handleCheckout}
              variant="primary"
              size="lg"
              className="w-full py-4 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={16} />
            </Button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-brand-muted text-center">
              <ShieldCheck size={14} className="text-emerald-500 flex-shrink-0" />
              <span>Encrypted 256-bit SSL Checkout</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Checkout Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-brand-surface/95 dark:bg-brand-dark/95 backdrop-blur-md border-t border-brand-border dark:border-brand-dark-border px-4 pt-3 pb-safe shadow-lg">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-brand-muted">
              Total ({cartItems.length} {cartItems.length === 1 ? "item" : "items"})
            </span>
            <span className="font-mono text-lg font-extrabold text-brand-text dark:text-brand-bg">
              {formatInr(total)}
            </span>
          </div>
          <Button
            onClick={handleCheckout}
            variant="primary"
            size="md"
            className="px-6 py-3 text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <span>Checkout</span>
            <ArrowRight size={15} />
          </Button>
        </div>
      </div>
    </div>
  );
};
