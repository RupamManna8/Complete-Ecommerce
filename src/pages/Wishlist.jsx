import { motion } from "framer-motion";
import { Heart, ShoppingCart, Trash2, ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { useToast } from "../components/ui/Toast";
import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { formatInr } from "../utils/currency";
import { fetchWithTimeout } from "../utils/fetchWithTimeout";

export const Wishlist = () => {
  const { serverUrl, wishlistItems, setWishlistItems, cartItems, setCartItems } =
    useContext(AuthContext);

  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);

  // Fetch wishlist from API
  useEffect(() => {
    const fetchWishlist = async () => {
      try {
        const res = await fetchWithTimeout(`${serverUrl}/api/user/wishlist`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });
        const data = await res.json();
        if (res.ok) setWishlistItems(data || []);
      } catch {
        // Ignore fetch wishlist error
      }
    };
    fetchWishlist();
  }, [serverUrl, setWishlistItems]);

  // Check if item is in cart
  const isItemInCart = (itemId) => {
    return cartItems.some((item) => item.productId === itemId);
  };

  // Remove item from wishlist (API)
  const handleRemove = async (productId) => {
    if (busyId === productId) return;
    const prev = wishlistItems;
    setBusyId(productId);
    setWishlistItems((items) => items.filter((item) => item.productId !== productId));
    try {
      const res = await fetchWithTimeout(`${serverUrl}/api/user/wishlist/${productId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to remove item");
      if (Array.isArray(data.wishlist)) setWishlistItems(data.wishlist);
      showToast("Removed from wishlist", "info");
    } catch (err) {
      setWishlistItems(prev);
      showToast(err?.name === "AbortError" ? "Request timed out. Please try again." : "Failed to remove item", "error");
    } finally {
      setBusyId(null);
    }
  };

  // Move item to cart (API)
  const handleMoveToCart = async (item) => {
    if (busyId === item.productId) return;
    setBusyId(item.productId);
    try {
      const cartRes = await fetchWithTimeout(`${serverUrl}/api/user/cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          productId: item.productId,
          productName: item.productName,
          productPrice: item.productPrice,
          productImage: item.productImage,
          productQuantity: 1,
        }),
      });

      const cartData = await cartRes.json().catch(() => ({}));
      if (cartRes.ok || cartRes.status === 409) {
        if (Array.isArray(cartData?.cart)) setCartItems(cartData.cart);
        const removeRes = await fetchWithTimeout(`${serverUrl}/api/user/wishlist/${item.productId}`, {
          method: "DELETE",
          credentials: "include",
        });
        const removeData = await removeRes.json().catch(() => ({}));
        if (removeRes.ok && Array.isArray(removeData?.wishlist)) {
          setWishlistItems(removeData.wishlist);
        }
        showToast(cartRes.status === 409 ? "Item is already in your cart" : "Moved item to cart", cartRes.status === 409 ? "info" : "success");
      } else {
        showToast(cartData?.message || "Failed to add to cart", "error");
      }
    } catch (err) {
      showToast(err?.name === "AbortError" ? "Request timed out. Please try again." : "Failed to add to cart", "error");
    } finally {
      setBusyId(null);
    }
  };

  // Empty state
  if (!wishlistItems || wishlistItems.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 min-h-[65vh] flex flex-col items-center justify-center text-center transition-theme">
        <div className="w-20 h-20 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border flex items-center justify-center text-brand-muted mb-6">
          <Heart size={36} className="stroke-[1.5]" />
        </div>
        <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-brand-bg mb-2">
          Your Wishlist is Empty
        </h2>
        <p className="text-brand-muted text-sm max-w-sm mb-8 leading-relaxed">
          Save your favorite products here so you can review and purchase them whenever you're ready.
        </p>
        <Link to="/products">
          <Button variant="primary" size="lg" className="px-8 font-semibold">
            Discover Products
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 transition-theme">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 pb-5 sm:pb-6 mb-6 sm:mb-8 border-b border-brand-border dark:border-brand-dark-border">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-orange font-semibold">
            Saved Favorites
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight mt-1">
            My Wishlist
          </h1>
        </div>
        <span className="text-xs font-mono text-brand-muted">
          {wishlistItems.length} {wishlistItems.length === 1 ? "saved item" : "saved items"}
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {wishlistItems.map((item, index) => {
          const inCart = isItemInCart(item.productId);
          const formattedPrice =
            typeof item.productPrice === "number" ? formatInr(item.productPrice) : "₹0.00";

          return (
            <motion.div
              key={item._id || item.productId || index}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: index * 0.05 }}
              className="group flex flex-col rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border overflow-hidden hover:border-brand-orange/40 transition-all shadow-sm"
            >
              {/* Image Container */}
              <div
                onClick={() => navigate(`/product/${item.productId}`)}
                className="relative aspect-square cursor-pointer overflow-hidden bg-brand-border/10"
              >
                <img
                  src={item.productImage || "/placeholder.png"}
                  alt={item.productName}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(item.productId);
                  }}
                  className="absolute top-2 right-2 sm:top-3 sm:right-3 w-8 h-8 flex items-center justify-center rounded-full bg-white/95 dark:bg-brand-dark/90 text-brand-muted hover:text-red-500 shadow-sm transition-colors"
                  aria-label="Remove from wishlist"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              {/* Product Info & Action */}
              <div className="p-3 sm:p-5 flex flex-col flex-1 justify-between">
                <div>
                  <h3
                    onClick={() => navigate(`/product/${item.productId}`)}
                    className="font-heading font-bold text-xs sm:text-sm text-brand-text dark:text-brand-bg hover:text-brand-orange cursor-pointer transition-colors line-clamp-1 mb-1.5 sm:mb-2"
                  >
                    {item.productName}
                  </h3>
                  <div className="font-mono text-sm sm:text-lg font-bold text-brand-text dark:text-brand-bg mb-3 sm:mb-4">
                    {formattedPrice}
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    onClick={() => {
                      if (inCart) {
                        showToast("Item is already in your cart", "info");
                        navigate("/cart");
                      } else {
                        handleMoveToCart(item);
                      }
                    }}
                    variant={inCart ? "secondary" : "primary"}
                    size="sm"
                    className="w-full text-xs font-semibold py-2.5 flex items-center justify-center gap-2"
                  >
                    {inCart ? (
                      <>
                        <span>View in Cart</span>
                        <ArrowRight size={14} />
                      </>
                    ) : (
                      <>
                        <ShoppingCart size={14} />
                        <span>Move to Cart</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
