import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { ProductCard } from "../components/ProductCard";
import { ProductLoader } from "../components/ui/ProductLoader";

export const Home = () => {
  const { serverUrl } = useContext(AuthContext);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchFeaturedProducts = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${serverUrl}/api/products?featured=true`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          signal: controller.signal,
        });

        const data = await response.json();
        if (response.ok && data.success) {
          setFeaturedProducts(data.data || []);
        }
      } catch {
        // Ignore featured fetch error
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedProducts();
    return () => controller.abort();
  }, [serverUrl]);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes("@")) return;
    setSubscribed(true);
    setNewsletterEmail("");
    setTimeout(() => setSubscribed(false), 5000);
  };

  return (
    <div className="space-y-12 sm:space-y-24 pb-12 sm:pb-16">
      {/* ================= SECTION 1: SPLIT HERO ================= */}
      <section className="border-b border-brand-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card transition-theme">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
            {/* Left Column: Editorial Copy */}
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-[11px] sm:text-xs font-mono uppercase tracking-widest text-brand-muted dark:text-brand-dark-muted">
                <span className="w-2 h-2 rounded-full bg-brand-orange animate-pulse" />
                LumGrid Autumn / Winter Collection
              </div>

              <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-brand-text dark:text-brand-bg leading-[1.08]">
                Precision Crafted.
                <br />
                <span className="text-brand-orange">Engineered</span> For Life.
              </h1>

              <p className="text-sm sm:text-lg text-brand-muted dark:text-brand-dark-muted max-w-xl leading-relaxed">
                Contemporary men's streetwear, tailored apparel, and high-performance electronic accessories. Built with durable materials and refined aesthetics for the modern city.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1 sm:pt-2">
                <Link
                  to="/products"
                  className="px-6 py-3.5 bg-brand-orange hover:bg-brand-orange-hover active:bg-brand-orange text-white text-sm font-semibold tracking-wide uppercase rounded-lg shadow-sm transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Explore Collection</span>
                  <ArrowRight size={16} />
                </Link>

                <a
                  href="#categories"
                  className="px-6 py-3.5 border border-brand-border dark:border-brand-dark-border text-brand-text dark:text-brand-bg hover:bg-black/[0.04] dark:hover:bg-white/[0.04] text-sm font-semibold tracking-wide uppercase rounded-lg transition-colors text-center"
                >
                  Shop Categories
                </a>
              </div>

              {/* Quick Spec Metrics */}
              <div className="pt-5 sm:pt-6 border-t border-brand-border dark:border-brand-dark-border grid grid-cols-3 gap-3 sm:gap-6 max-w-md">
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-brand-text dark:text-brand-bg">50+</p>
                  <p className="text-xs text-brand-muted dark:text-brand-dark-muted uppercase font-mono">Curated Drops</p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-brand-text dark:text-brand-bg">100%</p>
                  <p className="text-xs text-brand-muted dark:text-brand-dark-muted uppercase font-mono">Authentic</p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-brand-text dark:text-brand-bg">24h</p>
                  <p className="text-xs text-brand-muted dark:text-brand-dark-muted uppercase font-mono">Dispatch</p>
                </div>
              </div>
            </div>

            {/* Right Column: Editorial Visual Art Direction */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Main Hero Showcase Card */}
                <div className="relative rounded-2xl overflow-hidden border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark shadow-xl">
                  <div className="aspect-[4/5] overflow-hidden">
                    <img
                      src="https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?w=900&auto=format&fit=crop&q=80"
                      alt="LumGrid Campaign Showcase"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>

                  {/* Contextual Pill Overlay */}
                  <div className="absolute bottom-4 left-4 right-4 bg-white/95 dark:bg-brand-dark-card/95 backdrop-blur-md border border-brand-border dark:border-brand-dark-border p-3.5 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-brand-orange font-bold tracking-wider">
                        Signature Drop
                      </p>
                      <p className="font-heading font-bold text-sm text-brand-text dark:text-brand-bg">
                        Flannel Zip-Up & Tech Cargo
                      </p>
                    </div>
                    <Link
                      to="/products/tshirts"
                      className="px-3 py-1.5 bg-brand-dark text-white dark:bg-brand-surface dark:text-brand-dark text-xs font-semibold rounded-lg hover:bg-brand-orange transition-colors shrink-0"
                    >
                      Shop
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 2: CATEGORY SHOWCASE ================= */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-brand-border dark:border-brand-dark-border gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-brand-orange font-bold">
              Departments
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-brand-bg">
              Shop By Category
            </h2>
          </div>
          <Link
            to="/products"
            className="text-xs font-mono uppercase tracking-wider text-brand-muted hover:text-brand-orange transition-colors inline-flex items-center gap-1.5"
          >
            <span>All Categories</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Asymmetrical 3-Card Category Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6">
          {/* Card 1: T-Shirts (Span 4) */}
          <Link
            to="/products/tshirts"
            className="group relative md:col-span-4 rounded-xl overflow-hidden border border-brand-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card aspect-[4/3] sm:aspect-[16/10] md:aspect-[3/4] flex flex-col justify-end p-5 sm:p-6"
          >
            <img
              src="https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800&auto=format&fit=crop&q=80"
              alt="T-Shirts & Tops"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="relative z-10 text-white space-y-1.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-brand-orange font-bold">
                Apparel
              </span>
              <h3 className="font-heading text-xl font-bold">T-Shirts & Tops</h3>
              <p className="text-xs text-white/80 line-clamp-2">
                Heavyweight cotton tees, graphic prints, and zip flannels.
              </p>
              <div className="pt-2 text-xs font-semibold uppercase tracking-wider flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>Shop Tees</span>
                <ArrowRight size={14} />
              </div>
            </div>
          </Link>

          {/* Card 2: Pants & Denim (Span 4) */}
          <Link
            to="/products/pants"
            className="group relative md:col-span-4 rounded-xl overflow-hidden border border-brand-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card aspect-[4/3] sm:aspect-[16/10] md:aspect-[3/4] flex flex-col justify-end p-5 sm:p-6"
          >
            <img
              src="https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&auto=format&fit=crop&q=80"
              alt="Pants & Trousers"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="relative z-10 text-white space-y-1.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-brand-orange font-bold">
                Bottoms
              </span>
              <h3 className="font-heading text-xl font-bold">Pants & Belts</h3>
              <p className="text-xs text-white/80 line-clamp-2">
                Straight leg denim, genuine leather belts, and active wear.
              </p>
              <div className="pt-2 text-xs font-semibold uppercase tracking-wider flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>Shop Pants</span>
                <ArrowRight size={14} />
              </div>
            </div>
          </Link>

          {/* Card 3: Electronics (Span 4) */}
          <Link
            to="/products/electronics"
            className="group relative md:col-span-4 rounded-xl overflow-hidden border border-brand-border dark:border-brand-dark-border bg-white dark:bg-brand-dark-card aspect-[4/3] sm:aspect-[16/10] md:aspect-[3/4] flex flex-col justify-end p-5 sm:p-6"
          >
            <img
              src="https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800&auto=format&fit=crop&q=80"
              alt="Electronics & Tech"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="relative z-10 text-white space-y-1.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-brand-orange font-bold">
                Hardware
              </span>
              <h3 className="font-heading text-xl font-bold">Electronics & Tech</h3>
              <p className="text-xs text-white/80 line-clamp-2">
                Smart watches, laptops, projectors, cables, and home gadgets.
              </p>
              <div className="pt-2 text-xs font-semibold uppercase tracking-wider flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                <span>Shop Tech</span>
                <ArrowRight size={14} />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ================= SECTION 3: FEATURED PRODUCTS ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 pb-4 border-b border-brand-border dark:border-brand-dark-border gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-brand-orange font-bold">
              Featured Edition
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-brand-bg">
              Selected Drops
            </h2>
          </div>
          <Link
            to="/products?sort=featured"
            className="text-xs font-mono uppercase tracking-wider text-brand-muted hover:text-brand-orange transition-colors inline-flex items-center gap-1.5"
          >
            <span>View All ({featuredProducts.length})</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <ProductLoader count={8} />
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {featuredProducts.slice(0, 8).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <div className="py-16 text-center border border-dashed border-brand-border dark:border-brand-dark-border rounded-xl">
            <p className="text-sm text-brand-muted">No featured items currently displayed.</p>
          </div>
        )}
      </section>

      {/* ================= SECTION 4: VALUE PROPOSITION ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-2xl p-6 sm:p-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 divide-y md:divide-y-0 md:divide-x divide-brand-border dark:divide-brand-dark-border">
            <div className="space-y-3 pt-6 md:pt-0">
              <div className="w-10 h-10 rounded-lg bg-brand-orange/10 text-brand-orange flex items-center justify-center">
                <Truck size={22} />
              </div>
              <h4 className="font-heading font-bold text-base text-brand-text dark:text-brand-bg">
                Express Domestic Dispatch
              </h4>
              <p className="text-sm text-brand-muted dark:text-brand-dark-muted leading-relaxed">
                Orders placed before 2 PM are processed and dispatched the same day via verified regional courier partners.
              </p>
            </div>

            <div className="space-y-3 pt-6 md:pt-0 md:pl-8">
              <div className="w-10 h-10 rounded-lg bg-brand-orange/10 text-brand-orange flex items-center justify-center">
                <ShieldCheck size={22} />
              </div>
              <h4 className="font-heading font-bold text-base text-brand-text dark:text-brand-bg">
                Secure Transactions
              </h4>
              <p className="text-sm text-brand-muted dark:text-brand-dark-muted leading-relaxed">
                PCI-DSS compliant payments through Razorpay, supporting credit/debit cards, UPI, and Cash on Delivery.
              </p>
            </div>

            <div className="space-y-3 pt-6 md:pt-0 md:pl-8">
              <div className="w-10 h-10 rounded-lg bg-brand-orange/10 text-brand-orange flex items-center justify-center">
                <Sparkles size={22} />
              </div>
              <h4 className="font-heading font-bold text-base text-brand-text dark:text-brand-bg">
                Guaranteed Authenticity
              </h4>
              <p className="text-sm text-brand-muted dark:text-brand-dark-muted leading-relaxed">
                Every drop passes our 10-point physical verification protocol before listing in the catalog.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 5: BRAND STATEMENT ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-2xl overflow-hidden bg-brand-dark text-white p-6 sm:p-14 border border-brand-dark-border">
          <div className="max-w-2xl space-y-4 relative z-10">
            <span className="font-mono text-xs uppercase tracking-widest text-brand-orange font-bold">
              The LumGrid Philosophy
            </span>
            <h3 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Designed for speed, durability, and contemporary living.
            </h3>
            <p className="text-sm sm:text-base text-brand-dark-muted leading-relaxed">
              We bridge the gap between technical utilitarian goods and modern street fashion. Clean silhouettes, robust fabrics, and dependable hardware that survive daily city commutes.
            </p>
            <div className="pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-orange hover:text-white transition-colors"
              >
                <span>Read the Manifesto</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECTION 6: NEWSLETTER ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto space-y-4">
          <span className="font-mono text-xs uppercase tracking-widest text-brand-orange font-bold">
            Stay Connected
          </span>
          <h3 className="font-heading text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-brand-bg">
            Subscribe to Private Drops
          </h3>
          <p className="text-sm text-brand-muted dark:text-brand-dark-muted">
            Be the first to receive notifications on seasonal arrivals, limited restocks, and private customer discounts.
          </p>

          <form onSubmit={handleSubscribe} className="pt-2 max-w-md mx-auto">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                required
                className="flex-1 min-w-0 px-4 py-3 sm:py-2.5 text-sm bg-white dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-lg text-brand-text dark:text-brand-bg focus:outline-none focus:border-brand-orange"
              />
              <button
                type="submit"
                className="px-5 py-3 sm:py-2.5 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors shrink-0"
              >
                Subscribe
              </button>
            </div>
            {subscribed && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-2">
                ✓ You're signed up for exclusive LumGrid drops.
              </p>
            )}
          </form>
        </div>
      </section>
    </div>
  );
};
