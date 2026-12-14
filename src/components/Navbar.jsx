import { useState, useRef, useContext, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { formatLocationPath, isAuthRoute } from "../utils/authRedirect.js";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  ChevronDown,
  ShoppingBag,
  Package,
  LogOut,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext.jsx";
import { useToast } from "./ui/Toast.jsx";

export const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const { user, logout, cartItems, wishlistItems, theme, updateTheme } =
    useContext(AuthContext);

  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const hoverTimeout = useRef(null);
  const userMenuTimeout = useRef(null);

  // Close menus on route change
  useEffect(() => {
    setIsMenuOpen(false);
    setShowCategories(false);
    setShowUserMenu(false);
  }, [location.pathname]);

  const categories = [
    { name: "T-Shirts & Tops", slug: "tshirts", description: "Everyday essentials & graphic tees" },
    { name: "Pants & Trousers", slug: "pants", description: "Tailored chinos, denim & bottoms" },
    { name: "Electronics & Tech", slug: "electronics", description: "Gadgets, audio & power essentials" },
  ];

  const currentPath = formatLocationPath(location);
  const authRedirectState =
    currentPath && !isAuthRoute(currentPath) ? { from: currentPath } : undefined;

  const handleCartClick = () => {
    if (user) {
      navigate("/cart");
    } else {
      showToast("Please login to view your cart.", "info");
      navigate("/login", { state: { from: "/cart" } });
    }
  };

  const handleWishlistClick = () => {
    if (user) {
      navigate("/wishlist");
    } else {
      showToast("Please login to view your wishlist.", "info");
      navigate("/login", { state: { from: "/wishlist" } });
    }
  };

  const totalCartCount = cartItems.reduce(
    (total, item) => total + (item.productQuantity || 1),
    0
  );

  return (
    <header className="sticky top-0 z-40 w-full bg-brand-surface/90 dark:bg-brand-dark/90 backdrop-blur-md border-b border-brand-border dark:border-brand-dark-border transition-theme">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16">
          {/* ================= LEFT: BRAND WORDMARK ================= */}
          <div className="flex items-center gap-4 lg:gap-8 min-w-0">
            <Link
              to="/"
              className="flex items-center gap-2 sm:gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange rounded shrink-0"
            >
              <img
                src="/favicon.svg"
                alt="LumGrid logo"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg shadow-sm group-hover:scale-105 transition-transform"
              />
              <span className="font-heading font-extrabold text-lg sm:text-xl tracking-tight text-brand-text dark:text-brand-bg">
                LUM<span className="text-brand-orange">GRID</span>
              </span>
            </Link>

            {/* ================= DESKTOP NAVIGATION ================= */}
            <nav className="hidden md:flex items-center gap-1" aria-label="Main Navigation">
              <Link
                to="/"
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${location.pathname === "/"
                    ? "text-brand-orange font-semibold"
                    : "text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  }`}
              >
                Home
              </Link>

              <Link
                to="/products"
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${location.pathname === "/products" && !location.search
                    ? "text-brand-orange font-semibold"
                    : "text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  }`}
              >
                Catalog
              </Link>

              {/* Categories Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => {
                  clearTimeout(hoverTimeout.current);
                  setShowCategories(true);
                }}
                onMouseLeave={() => {
                  hoverTimeout.current = setTimeout(() => setShowCategories(false), 180);
                }}
              >
                <button
                  type="button"
                  className={`flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${location.pathname.startsWith("/products/")
                      ? "text-brand-orange font-semibold"
                      : "text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                    }`}
                  aria-expanded={showCategories}
                >
                  <span>Categories</span>
                  <ChevronDown size={14} className={`transition-transform duration-200 ${showCategories ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {showCategories && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute top-full left-0 mt-1.5 w-64 bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-xl shadow-xl p-2 z-50"
                    >
                      {categories.map((cat) => (
                        <Link
                          key={cat.slug}
                          to={`/products/${cat.slug}`}
                          className="block px-3 py-2.5 rounded-lg hover:bg-brand-bg dark:hover:bg-brand-dark transition-colors group"
                        >
                          <div className="text-sm font-medium text-brand-text dark:text-brand-bg group-hover:text-brand-orange transition-colors">
                            {cat.name}
                          </div>
                          <div className="text-xs text-brand-muted dark:text-brand-dark-muted">
                            {cat.description}
                          </div>
                        </Link>
                      ))}
                      <div className="border-t border-brand-border dark:border-brand-dark-border my-1.5 pt-1.5">
                        <Link
                          to="/products"
                          className="block px-3 py-1.5 text-xs font-semibold text-brand-orange hover:underline"
                        >
                          View Full Catalog →
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                to="/products?sort=featured"
                className="px-3 py-1.5 text-sm font-medium text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg hover:bg-black/[0.03] dark:hover:bg-white/[0.04] rounded-md transition-colors"
              >
                Featured
              </Link>
            </nav>
          </div>

          {/* ================= RIGHT: ACTIONS & ACCOUNT ================= */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            {/* Search Button */}
            <Link
              to="/products?focusSearch=1"
              className="p-2 text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors"
              title="Search catalog"
              aria-label="Search catalog"
            >
              <Search size={19} />
            </Link>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={updateTheme}
              className="p-2 text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors"
              title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              aria-label="Toggle color theme"
            >
              {theme === "light" ? <Moon size={19} /> : <Sun size={19} className="text-amber-400" />}
            </button>

            {/* Wishlist Button with Badge */}
            <button
              type="button"
              onClick={handleWishlistClick}
              className="relative p-2 text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors"
              title="Saved items"
              aria-label={`Wishlist (${wishlistItems.length} items)`}
            >
              <Heart size={19} />
              {wishlistItems.length > 0 && (
                <span className="absolute top-1 right-1 font-mono text-[10px] font-bold bg-brand-orange text-white rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center leading-none">
                  {wishlistItems.length}
                </span>
              )}
            </button>

            {/* Shopping Cart Button with Badge */}
            <button
              type="button"
              onClick={handleCartClick}
              className="relative p-2 text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors"
              title="Shopping Cart"
              aria-label={`Shopping cart (${totalCartCount} items)`}
            >
              <ShoppingBag size={19} />
              {totalCartCount > 0 && (
                <span className="absolute top-1 right-1 font-mono text-[10px] font-bold bg-brand-dark text-white dark:bg-brand-orange rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center leading-none">
                  {totalCartCount}
                </span>
              )}
            </button>

            <div className="h-4 w-px bg-brand-border dark:bg-brand-dark-border mx-1 hidden sm:block" />

            {/* User Account / Profile Dropdown */}
            {user ? (
              <div
                className="relative hidden sm:block"
                onMouseEnter={() => {
                  clearTimeout(userMenuTimeout.current);
                  setShowUserMenu(true);
                }}
                onMouseLeave={() => {
                  userMenuTimeout.current = setTimeout(() => setShowUserMenu(false), 200);
                }}
              >
                <button
                  type="button"
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors focus:outline-none"
                  aria-expanded={showUserMenu}
                  aria-label="User menu"
                >
                  {user.picture ? (
                    <img
                      src={user.picture}
                      alt={user.name || "User"}
                      className="w-7 h-7 rounded-full object-cover border border-brand-border dark:border-brand-dark-border"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-brand-orange/10 text-brand-orange flex items-center justify-center font-semibold text-xs">
                      {user.name ? user.name.charAt(0).toUpperCase() : <User size={14} />}
                    </div>
                  )}
                  <span className="text-xs font-medium text-brand-text dark:text-brand-bg max-w-[100px] truncate">
                    {user.name?.split(" ")[0] || "Account"}
                  </span>
                  <ChevronDown size={12} className="text-brand-muted" />
                </button>

                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute top-full right-0 mt-1.5 w-52 bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-xl shadow-xl py-1.5 z-50 text-sm"
                    >
                      <div className="px-3.5 py-2 border-b border-brand-border dark:border-brand-dark-border">
                        <p className="text-xs font-semibold text-brand-text dark:text-brand-bg truncate">
                          {user.name}
                        </p>
                        <p className="text-[11px] text-brand-muted dark:text-brand-dark-muted truncate">
                          {user.email}
                        </p>
                      </div>

                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 px-3.5 py-2 text-brand-text dark:text-brand-bg hover:bg-brand-bg dark:hover:bg-brand-dark transition-colors"
                      >
                        <User size={15} className="text-brand-muted" />
                        <span>Profile & Addresses</span>
                      </Link>

                      <Link
                        to="/history"
                        className="flex items-center gap-2.5 px-3.5 py-2 text-brand-text dark:text-brand-bg hover:bg-brand-bg dark:hover:bg-brand-dark transition-colors"
                      >
                        <Package size={15} className="text-brand-muted" />
                        <span>Orders & Purchases</span>
                      </Link>

                      <div className="border-t border-brand-border dark:border-brand-dark-border my-1" />

                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          navigate("/");
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                      >
                        <LogOut size={15} />
                        <span>Sign Out</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  state={authRedirectState}
                  className="px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand-text dark:text-brand-bg hover:text-brand-orange transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  state={authRedirectState}
                  className="px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider bg-brand-dark text-white dark:bg-brand-surface dark:text-brand-dark rounded-md hover:bg-brand-orange dark:hover:bg-brand-orange dark:hover:text-white transition-colors"
                >
                  Join
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-brand-text dark:text-brand-bg md:hidden rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
              aria-label="Toggle navigation drawer"
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* ================= MOBILE NAVIGATION DRAWER ================= */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="md:hidden border-t border-brand-border dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark-card overflow-hidden"
          >
            <div className="px-4 py-4 space-y-4 max-h-[calc(100vh-3.5rem)] overflow-y-auto">
              <nav className="flex flex-col gap-1 text-sm font-medium">
                <Link
                  to="/"
                  className="px-3 py-2.5 rounded-xl hover:bg-brand-bg dark:hover:bg-brand-dark text-brand-text dark:text-brand-bg"
                >
                  Home
                </Link>
                <Link
                  to="/products"
                  className="px-3 py-2.5 rounded-xl hover:bg-brand-bg dark:hover:bg-brand-dark text-brand-text dark:text-brand-bg"
                >
                  All Products
                </Link>
                <Link
                  to="/products?sort=featured"
                  className="px-3 py-2.5 rounded-xl hover:bg-brand-bg dark:hover:bg-brand-dark text-brand-text dark:text-brand-bg"
                >
                  Featured Drops
                </Link>

                <div className="pt-3 pb-1 px-3 text-[11px] font-mono uppercase tracking-wider text-brand-muted">
                  Categories
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      to={`/products/${cat.slug}`}
                      className="px-3 py-2.5 text-sm rounded-xl hover:bg-brand-bg dark:hover:bg-brand-dark text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg flex items-center justify-between"
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs font-mono text-brand-orange">→</span>
                    </Link>
                  ))}
                </div>
              </nav>

              <div className="border-t border-brand-border dark:border-brand-dark-border pt-4">
                {user ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3 px-3 py-2.5 bg-brand-bg dark:bg-brand-dark rounded-xl">
                      {user.picture ? (
                        <img
                          src={user.picture}
                          alt={user.name || "User"}
                          className="w-9 h-9 rounded-full object-cover border border-brand-border dark:border-brand-dark-border shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-brand-orange/20 text-brand-orange flex items-center justify-center font-bold text-xs shrink-0">
                          {user.name?.charAt(0).toUpperCase() || "U"}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-brand-text dark:text-brand-bg truncate">
                          {user.name}
                        </div>
                        <div className="text-xs text-brand-muted truncate">{user.email}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link
                        to="/profile"
                        className="text-center px-3 py-2.5 text-xs font-semibold rounded-xl border border-brand-border dark:border-brand-dark-border text-brand-text dark:text-brand-bg"
                      >
                        Profile
                      </Link>
                      <Link
                        to="/history"
                        className="text-center px-3 py-2.5 text-xs font-semibold rounded-xl border border-brand-border dark:border-brand-dark-border text-brand-text dark:text-brand-bg"
                      >
                        Orders
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsMenuOpen(false);
                        navigate("/");
                      }}
                      className="w-full text-center px-3 py-2.5 text-xs font-semibold rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      state={authRedirectState}
                      className="text-center py-2.5 text-xs font-bold uppercase tracking-wider bg-brand-orange text-white rounded-xl"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/signup"
                      state={authRedirectState}
                      className="text-center py-2.5 text-xs font-semibold uppercase tracking-wider text-brand-text dark:text-brand-bg border border-brand-border dark:border-brand-dark-border rounded-xl"
                    >
                      Create Account
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
