import {
  useState,
  useEffect,
  useContext,
  useCallback,
  useRef,
} from "react";
import { useSearchParams, useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search, SlidersHorizontal, X, ArrowUpDown, ChevronRight, RotateCcw } from "lucide-react";
import { ProductCard } from "../components/ProductCard";
import { ProductLoader } from "../components/ui/ProductLoader";
import { AuthContext } from "../context/AuthContext";

const CATEGORY_SLUG_MAP = {
  tshirts: "T-Shirts",
  pants: "Pants",
  electronics: "Electronics",
  "wiring-cables": "Wiring & Cables",
  accessories: "Accessories",
  apparel: "Apparel",
};

const CATEGORIES = [
  { label: "All Items", slug: "" },
  { label: "T-Shirts & Tops", slug: "tshirts", dbName: "T-Shirts" },
  { label: "Pants & Belts", slug: "pants", dbName: "Pants" },
  { label: "Electronics & Tech", slug: "electronics", dbName: "Electronics" },
  { label: "Wiring & Power", slug: "wiring-cables", dbName: "Wiring & Cables" },
  { label: "Accessories", slug: "accessories", dbName: "Accessories" },
];

export const ProductListing = () => {
  const { serverUrl } = useContext(AuthContext);
  const { category: pathCategory } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  // Resolve category from either path param (/products/:category) or searchParam (?category=...)
  const rawCategoryParam = pathCategory || searchParams.get("category") || "";
  const resolvedCategory = CATEGORY_SLUG_MAP[rawCategoryParam.toLowerCase()] || rawCategoryParam;

  const sort = searchParams.get("sort") || "latest";
  const page = Number(searchParams.get("page")) || 1;

  const [products, setProducts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(true);

  // Search autocomplete state
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const observerRef = useRef(null);

  /* ---------------- URL PARAM UPDATER ---------------- */
  const updateParams = useCallback((params) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(params).forEach(([key, value]) => {
        if (!value || value === "latest") next.delete(key);
        else next.set(key, value);
      });
      return next;
    });
  }, [setSearchParams]);

  /* ---------------- FETCH PRODUCTS ---------------- */
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "12");
      if (sort && sort !== "latest") params.set("sort", sort);
      if (resolvedCategory) params.set("category", resolvedCategory);

      const res = await fetch(`${serverUrl}/api/products?${params.toString()}`);
      const json = await res.json();

      if (!json.success) return;

      setProducts((prev) =>
        page === 1 ? json.data : [...prev, ...json.data]
      );

      if (json.meta) {
        setTotalPages(json.meta.pages || 1);
        setTotalProducts(json.meta.total || json.data.length);
      } else {
        setTotalProducts(json.data.length);
      }
    } catch (err) {
      console.error("Fetch products error:", err);
    } finally {
      setLoading(false);
    }
  }, [serverUrl, page, sort, resolvedCategory]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  /* ---------------- SEARCH SUGGESTIONS (DEBOUNCED) ---------------- */
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${serverUrl}/api/products/suggestions?q=${encodeURIComponent(searchQuery)}`
        );
        const data = await res.json();
        setSuggestions(Array.isArray(data) ? data : []);
        setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, serverUrl]);

  /* ---------------- SEARCH SUBMIT ---------------- */
  const handleSearch = async (query) => {
    if (!query.trim()) return;

    try {
      setLoading(true);
      setIsSearching(true);
      const res = await fetch(
        `${serverUrl}/api/products/search?q=${encodeURIComponent(query)}`
      );
      const json = await res.json();

      if (json.success) {
        setProducts(json.data || []);
        setTotalPages(1);
        setTotalProducts(json.data?.length || 0);
      }
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setLoading(false);
      setShowSuggestions(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setIsSearching(false);
    updateParams({ page: 1 });
    fetchProducts();
  };

  /* ---------------- INFINITE SCROLL ---------------- */
  useEffect(() => {
    if (!observerRef.current || isSearching) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !loading && page < totalPages) {
          updateParams({ page: page + 1 });
        }
      },
      { threshold: 0.8 }
    );

    observer.observe(observerRef.current);
    return () => observer.disconnect();
  }, [page, totalPages, loading, isSearching, updateParams]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* ================= BREADCRUMBS & PAGE HEADER ================= */}
      <div className="space-y-3 pb-6 border-b border-brand-border dark:border-brand-dark-border">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-1.5 text-xs font-mono text-brand-muted dark:text-brand-dark-muted">
          <Link to="/" className="hover:text-brand-text dark:hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight size={12} />
          <Link to="/products" className="hover:text-brand-text dark:hover:text-white transition-colors">
            Catalog
          </Link>
          {resolvedCategory && (
            <>
              <ChevronRight size={12} />
              <span className="text-brand-orange uppercase font-bold">{resolvedCategory}</span>
            </>
          )}
        </nav>

        {/* Dynamic Category Title & Count */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight">
            {resolvedCategory ? resolvedCategory : "Complete Collection"}
          </h1>
          <div className="font-mono text-xs text-brand-muted dark:text-brand-dark-muted uppercase tracking-wider">
            Showing <span className="font-bold text-brand-text dark:text-brand-bg">{products.length}</span> of {totalProducts} Products
          </div>
        </div>
      </div>

      {/* ================= CONTROLS TOOLBAR (SEARCH + FILTERS + SORT) ================= */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Autocomplete Search Bar */}
          <div className="relative flex-1 max-w-md">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch(searchQuery)}
                placeholder="Search products, brands, materials..."
                className="w-full pl-9 pr-9 py-2 text-sm bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-lg text-brand-text dark:text-brand-bg placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-text"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Floating Autocomplete Suggestions */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-xl shadow-xl z-30 py-1.5 divide-y divide-brand-border/40 dark:divide-brand-dark-border/40">
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onMouseDown={() => {
                      setSearchQuery(item);
                      handleSearch(item);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-brand-text dark:text-brand-bg hover:bg-brand-bg dark:hover:bg-brand-dark flex items-center justify-between"
                  >
                    <span>{item}</span>
                    <span className="font-mono text-[10px] text-brand-orange">Search →</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Controls: Sort & Mobile Filter Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Sorting Dropdown */}
            <div className="flex items-center gap-2">
              <ArrowUpDown size={14} className="text-brand-muted hidden sm:block" />
              <select
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}
                className="px-3 py-2 text-xs font-medium bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-lg text-brand-text dark:text-brand-bg focus:outline-none focus:border-brand-orange cursor-pointer"
              >
                <option value="latest">Sort: Latest Drops</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="featured">Featured First</option>
              </select>
            </div>

            {/* Mobile Filter Toggle */}
            <button
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className="md:hidden flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-brand-border dark:border-brand-dark-border rounded-lg bg-white dark:bg-brand-dark-card"
            >
              <SlidersHorizontal size={14} />
              <span>Filter</span>
            </button>
          </div>
        </div>

        {/* Category Horizontal Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map((cat) => {
            const isActive = cat.slug
              ? rawCategoryParam.toLowerCase() === cat.slug.toLowerCase() || resolvedCategory === cat.dbName
              : !rawCategoryParam;

            return (
              <Link
                key={cat.slug}
                to={cat.slug ? `/products/${cat.slug}` : "/products"}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-brand-dark text-white dark:bg-brand-orange dark:text-white font-semibold shadow-sm"
                    : "bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border text-brand-muted hover:text-brand-text dark:text-brand-dark-muted dark:hover:text-brand-bg"
                }`}
              >
                {cat.label}
              </Link>
            );
          })}

          {(resolvedCategory || isSearching || sort !== "latest") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setIsSearching(false);
                setSearchParams({});
              }}
              className="px-3 py-1.5 text-xs font-mono text-brand-orange hover:underline inline-flex items-center gap-1 shrink-0 ml-2"
            >
              <RotateCcw size={12} />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* ================= PRODUCT GRID ================= */}
      {loading && page === 1 ? (
        <ProductLoader count={12} />
      ) : products.length > 0 ? (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          {/* Infinite Scroll Sentinel / Loading More */}
          <div ref={observerRef} className="py-6 flex justify-center">
            {loading && page > 1 && (
              <div className="flex items-center gap-2 font-mono text-xs text-brand-muted">
                <span className="w-2 h-2 rounded-full bg-brand-orange animate-ping" />
                Loading additional products...
              </div>
            )}
            {!loading && page >= totalPages && totalProducts > 0 && (
              <span className="font-mono text-xs text-brand-muted uppercase tracking-widest">
                — You've reached the end of the collection —
              </span>
            )}
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="text-center py-20 bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-xl p-8 space-y-4">
          <p className="font-mono text-xs uppercase tracking-widest text-brand-orange font-bold">
            0 Matching Items
          </p>
          <h3 className="font-heading text-xl font-bold text-brand-text dark:text-brand-bg">
            No products found matching your criteria.
          </h3>
          <p className="text-sm text-brand-muted dark:text-brand-dark-muted max-w-sm mx-auto">
            Try adjusting your search terms or reset the active category filters to browse all inventory.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setIsSearching(false);
              setSearchParams({});
            }}
            className="px-5 py-2.5 bg-brand-dark text-white dark:bg-brand-surface dark:text-brand-dark text-xs font-semibold uppercase tracking-wider rounded-lg hover:bg-brand-orange transition-colors inline-flex items-center gap-2"
          >
            <RotateCcw size={14} />
            <span>Reset All Filters</span>
          </button>
        </div>
      )}
    </div>
  );
};
