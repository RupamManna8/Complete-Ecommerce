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
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);

  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const observerRef = useRef(null);
  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);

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
    } catch {
      // Ignore fetch products error
    } finally {
      setLoading(false);
    }
  }, [serverUrl, page, sort, resolvedCategory]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Auto-focus search input when navigated with ?focusSearch=1
  useEffect(() => {
    if (searchParams.get("focusSearch") === "1") {
      searchInputRef.current?.focus();
    }
  }, [searchParams]);

  // Close suggestions dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ---------------- SEARCH SUGGESTIONS (DEBOUNCED) ---------------- */
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed || trimmed.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setActiveSuggestionIdx(-1);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${serverUrl}/api/products/suggestions?q=${encodeURIComponent(trimmed)}`
        );
        const data = await res.json();
        const cleanList = Array.isArray(data) ? data : [];
        setSuggestions(cleanList);
        setActiveSuggestionIdx(-1);
        setShowSuggestions(cleanList.length > 0);
      } catch {
        setSuggestions([]);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, serverUrl]);

  /* ---------------- SEARCH SUBMIT ---------------- */
  const handleSearch = async (query) => {
    const trimmed = query.trim();
    if (!trimmed) {
      handleClearSearch();
      return;
    }
    if (trimmed.length < 2) return;

    try {
      setLoading(true);
      setIsSearching(true);
      setShowSuggestions(false);
      const res = await fetch(
        `${serverUrl}/api/products/search?q=${encodeURIComponent(trimmed)}`
      );
      const json = await res.json();

      if (json.success) {
        setProducts(json.data || []);
        setTotalPages(1);
        setTotalProducts(json.data?.length || 0);
      }
    } catch {
      // Ignore search error
    } finally {
      setLoading(false);
      setShowSuggestions(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestionIdx(-1);
    setIsSearching(false);
    updateParams({ page: 1, focusSearch: null });
    fetchProducts();
  };

  const handleSearchInputChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (!val.trim() && isSearching) {
      setIsSearching(false);
      fetchProducts();
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Escape") {
      setShowSuggestions(false);
      setActiveSuggestionIdx(-1);
      return;
    }

    if (showSuggestions && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveSuggestionIdx((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveSuggestionIdx((prev) =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        return;
      }
      if (e.key === "Enter" && activeSuggestionIdx >= 0) {
        e.preventDefault();
        const chosen = suggestions[activeSuggestionIdx];
        setSearchQuery(chosen);
        handleSearch(chosen);
        return;
      }
    }

    if (e.key === "Enter") {
      handleSearch(searchQuery);
    }
  };

  const highlightMatch = (text, query) => {
    const trimmed = query.trim();
    if (!trimmed) return text;
    const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-brand-orange/20 text-brand-orange font-semibold rounded px-0.5">
          {text.slice(idx, idx + trimmed.length)}
        </mark>
        {text.slice(idx + trimmed.length)}
      </>
    );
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
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-6 sm:space-y-8">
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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          {/* Autocomplete Search Bar */}
          <div ref={searchContainerRef} className="relative flex-1 w-full md:max-w-md">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={handleSearchInputChange}
                onKeyDown={handleSearchKeyDown}
                onFocus={() => {
                  if (suggestions.length > 0 && searchQuery.trim().length >= 2) {
                    setShowSuggestions(true);
                  }
                }}
                placeholder="Search products, brands, materials..."
                className="w-full pl-9 pr-9 py-2.5 sm:py-2 text-sm bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-lg text-brand-text dark:text-brand-bg placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
                aria-label="Search products"
                aria-expanded={showSuggestions && suggestions.length > 0}
                aria-autocomplete="list"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-text dark:hover:text-brand-bg"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Floating Autocomplete Suggestions */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                role="listbox"
                className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-xl shadow-xl z-30 py-1.5 divide-y divide-brand-border/40 dark:divide-brand-dark-border/40 max-h-72 overflow-y-auto"
              >
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="option"
                    aria-selected={idx === activeSuggestionIdx}
                    title={item}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearchQuery(item);
                      handleSearch(item);
                    }}
                    onMouseEnter={() => setActiveSuggestionIdx(idx)}
                    className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center justify-between gap-3 transition-colors ${
                      idx === activeSuggestionIdx
                        ? "bg-brand-bg dark:bg-brand-dark text-brand-orange"
                        : "text-brand-text dark:text-brand-bg hover:bg-brand-bg dark:hover:bg-brand-dark"
                    }`}
                  >
                    <span className="truncate min-w-0 flex-1">
                      {highlightMatch(item, searchQuery)}
                    </span>
                    <span className="font-mono text-[10px] text-brand-orange shrink-0">
                      Search →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Controls: Sort & Mobile Filter Toggle */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 w-full md:w-auto">
            {/* Sorting Dropdown */}
            <div className="flex items-center gap-2 flex-1 md:flex-initial">
              <ArrowUpDown size={14} className="text-brand-muted hidden sm:block" />
              <select
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}
                className="w-full md:w-auto px-3 py-2.5 sm:py-2 text-xs font-medium bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-lg text-brand-text dark:text-brand-bg focus:outline-none focus:border-brand-orange cursor-pointer"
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
              className="md:hidden flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border border-brand-border dark:border-brand-dark-border rounded-lg bg-white dark:bg-brand-dark-card text-brand-text dark:text-brand-bg shrink-0"
              aria-expanded={showMobileFilters}
            >
              <SlidersHorizontal size={14} className="text-brand-orange" />
              <span>Filter</span>
            </button>
          </div>
        </div>

        {/* Mobile Expandable Filter & Sort Sheet */}
        <AnimatePresence>
          {showMobileFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden rounded-xl border border-brand-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider font-bold text-brand-text dark:text-brand-bg">
                  Departments
                </span>
                <button
                  type="button"
                  onClick={() => setShowMobileFilters(false)}
                  className="text-xs text-brand-muted hover:text-brand-text dark:hover:text-white"
                >
                  Done
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((cat) => {
                  const isActive = cat.slug
                    ? rawCategoryParam.toLowerCase() === cat.slug.toLowerCase() || resolvedCategory === cat.dbName
                    : !rawCategoryParam;
                  return (
                    <Link
                      key={cat.slug}
                      to={cat.slug ? `/products/${cat.slug}` : "/products"}
                      onClick={() => setShowMobileFilters(false)}
                      className={`px-3 py-2 text-xs font-medium rounded-lg text-center transition-colors ${
                        isActive
                          ? "bg-brand-orange text-white font-semibold"
                          : "bg-brand-bg dark:bg-brand-dark border border-brand-border dark:border-brand-dark-border text-brand-text dark:text-brand-bg"
                      }`}
                    >
                      {cat.label}
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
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
