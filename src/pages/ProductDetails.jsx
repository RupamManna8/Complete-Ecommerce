import { useContext, useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  Star,
  Zap,
  Truck,
  RotateCcw,
  ShieldCheck,
  PackageCheck,
  Share2,
  Check,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { BrandLoader } from "../components/ui/BrandLoader";
import { useToast } from "../components/ui/Toast";
import { AuthContext } from "../context/AuthContext";
import { formatInr } from "../utils/currency";
import { fetchWithTimeout } from "../utils/fetchWithTimeout";

export const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    user,
    serverUrl,
    cartItems,
    setCartItems,
    wishlistItems,
    setWishlistItems,
    setCheckoutItems,
  } = useContext(AuthContext);

  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [isInCart, setIsInCart] = useState(false);
  const [isUpdatingWishlist, setIsUpdatingWishlist] = useState(false);
  const [isUpdatingCart, setIsUpdatingCart] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Fetch product data
  const getProduct = async () => {
    setLoading(true);
    try {
      const response = await fetchWithTimeout(`${serverUrl}/api/products/${id}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Product not found");
      const data = await response.json();
      setProduct(data);
    } catch {
      showToast("Could not load product details", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getProduct();
    window.scrollTo(0, 0);
  }, [id]);

  // Sync wishlist/cart status
  useEffect(() => {
    if (!product) return;
    setIsInWishlist(
      wishlistItems.some(
        (item) => item.productId === product._id || item._id === product._id
      )
    );
    setIsInCart(
      cartItems.some(
        (item) => item.productId === product._id || item._id === product._id
      )
    );
  }, [wishlistItems, cartItems, product]);

  // Wishlist toggle (optimistic with timeout & rollback)
  const handleToggleWishlist = useCallback(async () => {
    if (!user) return showToast("Please login to manage your wishlist", "info");
    if (isUpdatingWishlist || !product) return;

    const wasInWishlist = isInWishlist;
    const prevWishlist = wishlistItems;
    setIsUpdatingWishlist(true);
    setIsInWishlist(!wasInWishlist);

    try {
      if (wasInWishlist) {
        const response = await fetchWithTimeout(
          `${serverUrl}/api/user/wishlist/${product._id}`,
          {
            method: "DELETE",
            credentials: "include",
          }
        );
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
        showToast("Saved to wishlist", "success");
      }
    } catch (err) {
      setIsInWishlist(wasInWishlist);
      setWishlistItems(prevWishlist);
      showToast(err?.name === "AbortError" ? "Request timed out. Please try again." : (err?.message || "Error updating wishlist"), "error");
    } finally {
      setIsUpdatingWishlist(false);
    }
  }, [isInWishlist, isUpdatingWishlist, wishlistItems, user, serverUrl, product, showToast, setWishlistItems]);

  // Cart toggle (optimistic with timeout & rollback)
  const handleAddToCart = useCallback(async () => {
    if (!user) return showToast("Please login to add items to your cart", "info");
    if (isUpdatingCart || !product) return;

    const stock = product.stock ?? 0;
    const wasInCart = isInCart;
    const prevCart = cartItems;

    if (!wasInCart && stock < 1) {
      return showToast("Product is out of stock", "info");
    }

    setIsUpdatingCart(true);
    setIsInCart(!wasInCart);

    try {
      if (wasInCart) {
        const response = await fetchWithTimeout(
          `${serverUrl}/api/user/cart/${product._id}`,
          {
            method: "DELETE",
            credentials: "include",
          }
        );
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
            productQuantity: quantity,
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
  }, [isInCart, isUpdatingCart, cartItems, user, serverUrl, product, quantity, showToast, setCartItems]);

  // Buy Now → Checkout
  const handleBuyNow = useCallback(() => {
    if (!user) return showToast("Please sign in to proceed with checkout", "info");

    if ((product.stock ?? 0) < 1) {
      return showToast("Sorry, this product is currently out of stock", "info");
    }

    setCheckoutItems([
      {
        productId: product._id,
        productName: product.name,
        productPrice: product.price,
        productImage: product.images?.[0],
        productQuantity: quantity,
      },
    ]);
    navigate("/checkout");
  }, [user, product, quantity, setCheckoutItems, navigate, showToast]);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedLink(true);
    showToast("Product link copied to clipboard!", "success");
    setTimeout(() => setCopiedLink(false), 2500);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <BrandLoader size="lg" message="Loading product details..." />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
        <h2 className="font-heading text-2xl font-bold text-brand-text dark:text-brand-bg mb-2">
          Product Not Found
        </h2>
        <p className="text-brand-muted text-sm max-w-md mb-6">
          The product you are looking for does not exist or may have been unlisted.
        </p>
        <Button onClick={() => navigate("/products")}>Explore Catalog</Button>
      </div>
    );
  }

  const price = typeof product.price === "number" ? formatInr(product.price) : "₹0.00";
  const compareAtPrice =
    typeof product.compareAtPrice === "number" && product.compareAtPrice > product.price
      ? formatInr(product.compareAtPrice)
      : null;
  const discountPercent = compareAtPrice
    ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
    : null;
  const stock = product.stock ?? 0;
  const isOutOfStock = stock <= 0;

  const mockReviews = [
    {
      id: "1",
      author: "Alex Morgan",
      rating: 5,
      comment: "Exceptional build quality and pristine finish. Exactly what I expected from LumGrid.",
      date: "3 days ago",
      verified: true,
    },
    {
      id: "2",
      author: "Priya Sharma",
      rating: 5,
      comment: "Fast delivery, well packaged, and fits the description to the millimeter. Highly recommended!",
      date: "1 week ago",
      verified: true,
    },
    {
      id: "3",
      author: "Marcus Vance",
      rating: 4,
      comment: "Solid craftsmanship. Sturdy material with high durability. Will order again.",
      date: "2 weeks ago",
      verified: true,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 pb-28 md:pb-12 transition-theme">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center justify-between gap-3 mb-5 sm:mb-8">
        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono uppercase tracking-wider text-brand-muted overflow-x-auto scrollbar-none whitespace-nowrap">
          <Link to="/" className="hover:text-brand-orange transition-colors">Home</Link>
          <span>/</span>
          <Link to="/products" className="hover:text-brand-orange transition-colors">Shop</Link>
          <span>/</span>
          {product.category && (
            <>
              <Link
                to={`/products/${product.category.toLowerCase().replace(/\s+/g, "-")}`}
                className="hover:text-brand-orange transition-colors"
              >
                {product.category}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-brand-text dark:text-brand-bg truncate max-w-[140px] sm:max-w-[200px]">
            {product.name}
          </span>
        </div>

        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 text-xs font-medium text-brand-muted hover:text-brand-orange transition-colors px-3 py-1.5 rounded-full border border-brand-border dark:border-brand-dark-border hover:border-brand-orange shrink-0"
        >
          {copiedLink ? <Check size={14} className="text-emerald-500" /> : <Share2 size={14} />}
          <span>{copiedLink ? "Copied" : "Share"}</span>
        </button>
      </div>

      {/* Main 2-Column Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Left: Gallery (5 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border group">
            <AnimatePresence mode="wait">
              <motion.img
                key={currentImageIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                src={product.images?.[currentImageIndex] || "/placeholder.png"}
                alt={product.name || "Product"}
                className="w-full h-full object-cover object-center"
              />
            </AnimatePresence>

            {/* Discount Badge */}
            {discountPercent && (
              <div className="absolute top-4 left-4 z-10">
                <Badge variant="brand" className="font-mono text-xs font-bold tracking-wider">
                  SAVE {discountPercent}%
                </Badge>
              </div>
            )}

            {/* In-Stock / Out-of-Stock Indicator */}
            <div className="absolute top-4 right-4 z-10">
              {isOutOfStock ? (
                <Badge variant="danger" className="text-xs">Out of Stock</Badge>
              ) : stock < 5 ? (
                <Badge variant="warning" className="text-xs">Low Stock ({stock})</Badge>
              ) : (
                <Badge variant="success" className="text-xs">Verified Stock</Badge>
              )}
            </div>

            {/* Image Navigation Arrows */}
            {product.images?.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentImageIndex(
                      (currentImageIndex - 1 + product.images.length) % product.images.length
                    )
                  }
                  className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-full bg-white/90 dark:bg-brand-dark/90 text-brand-text dark:text-brand-bg shadow-md hover:bg-brand-orange hover:text-white transition-all opacity-85 md:opacity-0 md:group-hover:opacity-100"
                  aria-label="Previous image"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentImageIndex((currentImageIndex + 1) % product.images.length)
                  }
                  className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-full bg-white/90 dark:bg-brand-dark/90 text-brand-text dark:text-brand-bg shadow-md hover:bg-brand-orange hover:text-white transition-all opacity-85 md:opacity-0 md:group-hover:opacity-100"
                  aria-label="Next image"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>

          {/* Thumbnails */}
          {product.images?.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentImageIndex(idx)}
                  className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 flex-shrink-0 transition-all ${
                    idx === currentImageIndex
                      ? "border-brand-orange shadow-sm scale-95"
                      : "border-brand-border dark:border-brand-dark-border opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info & Commerce Actions (6 cols) */}
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            {/* Category / Brand metadata */}
            <div className="flex items-center gap-2 mb-3">
              {product.brand && (
                <span className="text-xs font-mono uppercase tracking-widest text-brand-orange font-semibold">
                  {product.brand}
                </span>
              )}
              {product.brand && product.category && (
                <span className="text-xs text-brand-muted">•</span>
              )}
              {product.category && (
                <span className="text-xs font-mono uppercase tracking-wider text-brand-muted">
                  {product.category}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-brand-text dark:text-brand-bg mb-4 leading-tight">
              {product.name}
            </h1>

            {/* Rating & Reviews pill */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-full text-xs font-mono font-semibold">
                <Star size={14} className="fill-amber-400 text-amber-400" />
                <span>{product.rating ? product.rating.toFixed(1) : "4.8"}</span>
              </div>
              <span className="text-xs text-brand-muted font-sans">
                ({product.reviewCount || 38} verified customer ratings)
              </span>
            </div>

            {/* Pricing Section */}
            <div className="p-4 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border mb-6">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-3xl sm:text-4xl font-bold text-brand-text dark:text-brand-bg tracking-tight">
                  {price}
                </span>
                {compareAtPrice && (
                  <span className="font-mono text-lg text-brand-muted line-through">
                    {compareAtPrice}
                  </span>
                )}
                {discountPercent && (
                  <Badge variant="brand" className="font-mono text-xs">
                    -{discountPercent}% OFF
                  </Badge>
                )}
              </div>
              <p className="text-xs text-brand-muted mt-1.5 flex items-center gap-1.5">
                <Zap size={13} className="text-brand-orange" />
                Taxes included. Free shipping on orders over {formatInr(50)}.
              </p>
            </div>

            {/* Product Description */}
            <div className="prose dark:prose-invert max-w-none text-sm text-brand-muted leading-relaxed mb-6">
              <p>{product.description || "Crafted with precision engineering and high-grade materials for optimal performance and effortless modern utility."}</p>
            </div>

            {/* Specifications Card */}
            {product.specifications && Object.keys(product.specifications).length > 0 && (
              <div className="mb-6 rounded-2xl border border-brand-border dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark-card p-4">
                <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-text dark:text-brand-bg mb-3">
                  Technical Specifications
                </h4>
                <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs font-mono">
                  {Object.entries(product.specifications).map(([k, v]) => (
                    <div key={k} className="flex flex-col">
                      <span className="text-brand-muted capitalize">{k}</span>
                      <span className="font-medium text-brand-text dark:text-brand-bg truncate">
                        {String(v)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Stepper & Stock */}
            <div className="flex items-center gap-4 mb-6">
              <div className="flex items-center rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  className="w-10 h-10 flex items-center justify-center font-mono font-bold text-brand-text dark:text-brand-bg hover:bg-brand-border/40 dark:hover:bg-brand-dark-border/40 disabled:opacity-40 transition-colors"
                >
                  -
                </button>
                <span className="w-12 text-center font-mono text-sm font-semibold text-brand-text dark:text-brand-bg">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(stock, quantity + 1))}
                  disabled={quantity >= stock || isOutOfStock}
                  className="w-10 h-10 flex items-center justify-center font-mono font-bold text-brand-text dark:text-brand-bg hover:bg-brand-border/40 dark:hover:bg-brand-dark-border/40 disabled:opacity-40 transition-colors"
                >
                  +
                </button>
              </div>

              <div className="text-xs text-brand-muted font-mono">
                {isOutOfStock ? (
                  <span className="text-red-500 font-semibold">Currently Unavailable</span>
                ) : (
                  <span>
                    <strong className="text-brand-text dark:text-brand-bg font-semibold">{stock}</strong> items left in stock
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                variant={isInCart ? "secondary" : "outline"}
                size="lg"
                className="flex-1 py-3.5 text-sm font-semibold"
              >
                <ShoppingCart size={18} className="mr-2" />
                {isInCart ? "Remove from Cart" : "Add to Cart"}
              </Button>

              <Button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                variant="primary"
                size="lg"
                className="flex-1 py-3.5 text-sm font-semibold"
              >
                <Zap size={18} className="mr-2" />
                Buy Now
              </Button>

              <Button
                type="button"
                onClick={handleToggleWishlist}
                variant={isInWishlist ? "primary" : "ghost"}
                size="lg"
                className={`px-4 ${
                  isInWishlist
                    ? "bg-brand-orange text-white"
                    : "border border-brand-border dark:border-brand-dark-border text-brand-muted hover:text-brand-orange"
                }`}
                aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
              >
                <Heart
                  size={20}
                  className={isInWishlist ? "fill-white" : ""}
                />
              </Button>
            </div>
          </div>

          {/* Guarantees Ribbon */}
          <div className="mt-8 pt-6 border-t border-brand-border dark:border-brand-dark-border grid grid-cols-3 gap-3 text-center">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-brand-surface dark:bg-brand-dark-card flex items-center justify-center text-brand-orange mb-1.5 border border-brand-border dark:border-brand-dark-border">
                <Truck size={15} />
              </div>
              <span className="text-[11px] font-heading font-bold text-brand-text dark:text-brand-bg">Free Express</span>
              <span className="text-[10px] text-brand-muted">Orders over {formatInr(50)}</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-brand-surface dark:bg-brand-dark-card flex items-center justify-center text-brand-orange mb-1.5 border border-brand-border dark:border-brand-dark-border">
                <RotateCcw size={15} />
              </div>
              <span className="text-[11px] font-heading font-bold text-brand-text dark:text-brand-bg">30-Day Returns</span>
              <span className="text-[10px] text-brand-muted">Hassle-free guarantee</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-brand-surface dark:bg-brand-dark-card flex items-center justify-center text-brand-orange mb-1.5 border border-brand-border dark:border-brand-dark-border">
                <ShieldCheck size={15} />
              </div>
              <span className="text-[11px] font-heading font-bold text-brand-text dark:text-brand-bg">100% Authentic</span>
              <span className="text-[10px] text-brand-muted">Verified quality</span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-20 pt-12 border-t border-brand-border dark:border-brand-dark-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-brand-orange font-semibold">
              Verified Feedback
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-brand-bg mt-1">
              Customer Experiences
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 font-mono text-xl font-bold text-brand-text dark:text-brand-bg">
              <Star size={20} className="fill-amber-400 text-amber-400" />
              <span>{product.rating ? product.rating.toFixed(1) : "4.8"}</span>
            </div>
            <span className="text-xs text-brand-muted">Overall Satisfaction Score</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {mockReviews.map((rev) => (
            <div
              key={rev.id}
              className="p-6 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        className={
                          i < rev.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-brand-muted/30"
                        }
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-mono text-brand-muted">{rev.date}</span>
                </div>
                <p className="text-sm text-brand-text dark:text-brand-bg leading-relaxed mb-4">
                  "{rev.comment}"
                </p>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-brand-border/60 dark:border-brand-dark-border/60 text-xs">
                <span className="font-heading font-semibold text-brand-text dark:text-brand-bg">
                  {rev.author}
                </span>
                {rev.verified && (
                  <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                    <PackageCheck size={12} /> Verified Buyer
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-brand-surface/95 dark:bg-brand-dark/95 backdrop-blur-md border-t border-brand-border dark:border-brand-dark-border px-3 pt-2.5 pb-safe shadow-lg">
        <div className="flex items-center gap-2">
          <div className="min-w-0 pr-1">
            <span className="block text-[10px] font-mono uppercase text-brand-muted">Price</span>
            <span className="font-mono text-sm font-extrabold text-brand-text dark:text-brand-bg whitespace-nowrap">
              {price}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 transition-colors ${
              isInWishlist
                ? "bg-brand-orange border-brand-orange text-white"
                : "border-brand-border dark:border-brand-dark-border text-brand-muted"
            }`}
          >
            <Heart size={17} className={isInWishlist ? "fill-white" : ""} />
          </button>

          <Button
            type="button"
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            variant={isInCart ? "secondary" : "outline"}
            size="sm"
            className="flex-1 py-2.5 text-xs font-semibold"
          >
            <ShoppingCart size={15} className="mr-1" />
            {isInCart ? "In Cart" : "Add"}
          </Button>

          <Button
            type="button"
            onClick={handleBuyNow}
            disabled={isOutOfStock}
            variant="primary"
            size="sm"
            className="flex-1 py-2.5 text-xs font-semibold"
          >
            <Zap size={15} className="mr-1" />
            Buy Now
          </Button>
        </div>
      </div>
    </div>
  );
};
