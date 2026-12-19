import { useState, useEffect, useCallback, useContext } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { motion } from "framer-motion";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "./ui/Toast";
import { formatInr } from "../utils/currency";
import { fetchWithTimeout } from "../utils/fetchWithTimeout";

export const ProductCard = ({ product }) => {
  const { showToast } = useToast();
  const {
    user,
    serverUrl,
    cartItems,
    setCartItems,
    wishlistItems,
    setWishlistItems,
  } = useContext(AuthContext);

  const [isInWishlist, setIsInWishlist] = useState(false);
  const [isInCart, setIsInCart] = useState(false);
  const [isUpdatingWishlist, setIsUpdatingWishlist] = useState(false);
  const [isUpdatingCart, setIsUpdatingCart] = useState(false);

  useEffect(() => {
    const inWishlist = wishlistItems.some(
      (item) => item.productId === product._id || item._id === product._id
    );
    const inCart = cartItems.some(
      (item) => item.productId === product._id || item._id === product._id
    );
    setIsInWishlist(inWishlist);
    setIsInCart(inCart);
  }, [wishlistItems, cartItems, product._id]);

  // Toggle wishlist (optimistic with timeout & rollback)
  const handleToggleWishlist = useCallback(
    async (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (!user) {
        showToast("Please login to manage wishlist", "info");
        return;
      }
      if (isUpdatingWishlist) return;

      const wasInWishlist = isInWishlist;
      const prevWishlist = wishlistItems;
      setIsUpdatingWishlist(true);
      setIsInWishlist(!wasInWishlist);

      try {
        if (wasInWishlist) {
          const response = await fetchWithTimeout(`${serverUrl}/api/user/wishlist/${product._id}`, {
            method: "DELETE",
            credentials: "include",
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data?.message || "Failed to update wishlist");
          setWishlistItems(Array.isArray(data?.wishlist) ? data.wishlist : prevWishlist.filter((item) => item.productId !== product._id && item._id !== product._id));
          showToast("Removed from wishlist", "info");
        } else {
          const response = await fetchWithTimeout(`${serverUrl}/api/user/wishlist`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId: product._id,
              productName: product.name,
              productPrice: product.price,
              productImage: product.images?.[0],
            }),
            credentials: "include",
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data?.message || "Failed to update wishlist");
          setWishlistItems(Array.isArray(data?.wishlist) ? data.wishlist : prevWishlist);
          showToast("Added to wishlist", "success");
        }
      } catch (err) {
        setIsInWishlist(wasInWishlist);
        setWishlistItems(prevWishlist);
        showToast(err?.name === "AbortError" ? "Request timed out. Please try again." : (err?.message || "Error updating wishlist"), "error");
      } finally {
        setIsUpdatingWishlist(false);
      }
    },
    [isInWishlist, isUpdatingWishlist, wishlistItems, product, user, serverUrl, showToast, setWishlistItems]
  );

  // Toggle cart (optimistic with timeout & rollback)
  const handleToggleCart = useCallback(
    async (e) => {
      e.preventDefault();
      e.stopPropagation();

      if (!user) {
        showToast("Please login to add items to cart", "info");
        return;
      }
      if (isUpdatingCart) return;

      const wasInCart = isInCart;
      const prevCart = cartItems;
      if (!wasInCart && product.stock < 1) {
        showToast("Product is out of stock", "info");
        return;
      }

      setIsUpdatingCart(true);
      setIsInCart(!wasInCart);

      try {
        if (wasInCart) {
          const response = await fetchWithTimeout(`${serverUrl}/api/user/cart/${product._id}`, {
            method: "DELETE",
            credentials: "include",
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data?.message || "Failed to update cart");
          setCartItems(Array.isArray(data?.cart) ? data.cart : prevCart.filter((item) => item.productId !== product._id && item._id !== product._id));
          showToast("Removed from cart", "info");
        } else {
          const response = await fetchWithTimeout(`${serverUrl}/api/user/cart`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId: product._id,
              productName: product.name,
              productPrice: product.price,
              productImage: product.images?.[0],
              productQuantity: 1,
            }),
            credentials: "include",
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data?.message || "Failed to update cart");
          setCartItems(Array.isArray(data?.cart) ? data.cart : prevCart);
          showToast("Added to cart", "success");
        }
      } catch (err) {
        setIsInCart(wasInCart);
        setCartItems(prevCart);
        showToast(err?.name === "AbortError" ? "Request timed out. Please try again." : (err?.message || "Error updating cart"), "error");
      } finally {
        setIsUpdatingCart(false);
      }
    },
    [isInCart, isUpdatingCart, cartItems, product, user, serverUrl, showToast, setCartItems]
  );

  const hasDiscount =
    product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(
      ((product.compareAtPrice - product.price) / product.compareAtPrice) * 100
    )
    : 0;

  return (
    <Link
      to={`/product/${product._id}`}
      className="group block bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-xl overflow-hidden hover:border-brand-text/30 dark:hover:border-white/30 transition-all duration-200"
    >
      {/* Product Image Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-brand-bg dark:bg-brand-dark">
        <img
          src={product.images?.[0] || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
        />

        {/* Discount Badge */}
        {hasDiscount && (
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 bg-brand-orange text-white text-[9px] sm:text-[10px] font-mono font-bold px-1.5 sm:px-2 py-0.5 rounded tracking-wide shadow-sm">
            SAVE {discountPercent}%
          </div>
        )}

        {/* Action Controls Overlay: Always visible on touch/mobile, hover-revealed on desktop */}
        <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 flex flex-col gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
          {/* Wishlist Button */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={handleToggleWishlist}
            className={`w-9 h-9 md:w-8 md:h-8 rounded-full flex items-center justify-center backdrop-blur-md shadow-sm transition-colors ${isInWishlist
              ? "bg-rose-500 text-white"
              : "bg-white/95 text-brand-text dark:bg-brand-dark/90 dark:text-brand-bg hover:bg-rose-500 hover:text-white"
              }`}
            title={isInWishlist ? "Remove from wishlist" : "Save to wishlist"}
            aria-label="Wishlist"
          >
            <Heart size={14} className={isInWishlist ? "fill-white" : ""} />
          </motion.button>

          {/* Quick Cart Button */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={handleToggleCart}
            disabled={product.stock < 1}
            className={`w-9 h-9 md:w-8 md:h-8 rounded-full flex items-center justify-center backdrop-blur-md shadow-sm transition-colors ${isInCart
              ? "bg-brand-dark text-white dark:bg-brand-orange"
              : "bg-white/95 text-brand-text dark:bg-brand-dark/90 dark:text-brand-bg hover:bg-brand-orange hover:text-white"
              } ${product.stock < 1 ? "opacity-40 cursor-not-allowed" : ""}`}
            title={isInCart ? "Remove from cart" : "Quick Add to cart"}
            aria-label="Add to cart"
          >
            <ShoppingBag size={14} />
          </motion.button>
        </div>

        {/* Out of Stock Overlay */}
        {product.stock < 1 && (
          <div className="absolute inset-0 bg-white/70 dark:bg-black/70 flex items-center justify-center">
            <span className="font-mono text-xs font-bold text-red-600 uppercase tracking-widest bg-white dark:bg-black px-2.5 py-1 rounded border border-red-200">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Product Information */}
      <div className="p-2.5 sm:p-3.5 space-y-1 sm:space-y-1.5">
        {/* Brand & Category */}
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-brand-muted dark:text-brand-dark-muted">
          <span className="truncate">{product.brand || "LumGrid"}</span>
          <span className="truncate ml-2">{product.category}</span>
        </div>

        {/* Product Title */}
        <h3
          title={product.name}
          className="font-heading font-semibold text-xs sm:text-sm text-brand-text dark:text-brand-bg line-clamp-1 group-hover:text-brand-orange transition-colors"
        >
          {product.name}
        </h3>

        {/* Rating & Review Count */}
        <div className="flex items-center gap-1.5 text-xs text-brand-muted dark:text-brand-dark-muted">
          <div className="flex items-center text-amber-500">
            <Star size={12} className="fill-amber-400 text-amber-400" />
            <span className="ml-1 font-mono font-medium text-xs text-brand-text dark:text-brand-bg">
              {Number(product.rating || 0).toFixed(1)}
            </span>
          </div>
          <span className="text-[11px] font-mono">({product.reviewCount || 0})</span>
        </div>

        {/* Price & Savings */}
        <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2 pt-0.5 sm:pt-1">
          <span className="font-mono font-bold text-sm sm:text-base text-brand-text dark:text-brand-bg">
            {formatInr(product.price)}
          </span>
          {hasDiscount && (
            <span className="font-mono text-[11px] sm:text-xs text-brand-muted dark:text-brand-dark-muted line-through">
              {formatInr(product.compareAtPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};
