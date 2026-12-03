import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Truck, RotateCcw, CreditCard } from "lucide-react";

export const Footer = () => {
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes("@")) return;
    setSubscribed(true);
    setNewsletterEmail("");
    setTimeout(() => setSubscribed(false), 5000);
  };

  return (
    <footer className="bg-brand-dark text-white border-t border-brand-dark-border mt-auto">
      {/* Top Value Assurance Ribbon */}
      <div className="border-b border-brand-dark-border py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-brand-orange">
                <Truck size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-tight">Express Shipping</p>
                <p className="text-xs text-brand-dark-muted">Dispatched in under 24 hours</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-brand-orange">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-tight">Secure Payments</p>
                <p className="text-xs text-brand-dark-muted">256-bit encrypted checkout</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-brand-orange">
                <RotateCcw size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-tight">Seamless Returns</p>
                <p className="text-xs text-brand-dark-muted">Hassle-free 14-day policy</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-brand-orange">
                <CreditCard size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-tight">Razorpay & COD</p>
                <p className="text-xs text-brand-dark-muted">Online cards, UPI & Cash on Delivery</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-8 sm:gap-10">
          {/* Brand Col */}
          <div className="col-span-2 md:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 group">
              <img
                src="/favicon.svg"
                alt="LumGrid logo"
                className="w-7 h-7 rounded-md shadow-sm group-hover:scale-105 transition-transform"
              />
              <span className="font-heading font-extrabold text-xl tracking-tight text-white">
                LUM<span className="text-brand-orange">GRID</span>
              </span>
            </Link>
            <p className="text-sm text-brand-dark-muted leading-relaxed max-w-sm">
              Engineered retail for the contemporary lifestyle. Delivering premium apparel, everyday streetwear, and high-performance electronics with uncompromising speed.
            </p>
            <div className="pt-2">
              <span className="font-mono text-xs text-brand-dark-muted uppercase tracking-wider">
                Storefront Edition 2.0 • Active
              </span>
            </div>
          </div>

          {/* Shop Links */}
          <div className="col-span-1 md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-brand-orange">
              Collections
            </h4>
            <ul className="space-y-2 text-sm text-brand-dark-muted">
              <li>
                <Link to="/products/tshirts" className="hover:text-white transition-colors">
                  T-Shirts & Tops
                </Link>
              </li>
              <li>
                <Link to="/products/pants" className="hover:text-white transition-colors">
                  Pants & Bottoms
                </Link>
              </li>
              <li>
                <Link to="/products/electronics" className="hover:text-white transition-colors">
                  Electronics & Tech
                </Link>
              </li>
              <li>
                <Link to="/products?sort=featured" className="hover:text-white transition-colors">
                  Featured Drops
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-white transition-colors">
                  Full Catalog
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Support */}
          <div className="col-span-1 md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-brand-orange">
              Support
            </h4>
            <ul className="space-y-2 text-sm text-brand-dark-muted">
              <li>
                <Link to="/history" className="hover:text-white transition-colors">
                  Order Tracking
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition-colors">
                  Delivery Addresses
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition-colors">
                  Saved Wishlist
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter Subscription */}
          <div className="col-span-2 md:col-span-4 space-y-3">
            <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-brand-orange">
              Newsletter
            </h4>
            <p className="text-sm text-brand-dark-muted">
              Subscribe for early access to curated product drops and private seasonal releases.
            </p>

            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="flex-1 min-w-0 px-3.5 py-2.5 sm:py-2 text-sm bg-white/[0.05] border border-brand-dark-border rounded-lg text-white placeholder:text-brand-dark-muted focus:outline-none focus:border-brand-orange"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 sm:py-2 bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>Join</span>
                  <ArrowRight size={14} />
                </button>
              </div>
              {subscribed && (
                <p className="text-xs text-emerald-400 font-medium">
                  ✓ Thank you for subscribing to LumGrid updates.
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Bottom Legal / Copyright */}
        <div className="border-t border-brand-dark-border mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-brand-dark-muted font-mono">
          <p>© {new Date().getFullYear()} LumGrid Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-white transition-colors cursor-pointer">Privacy Policy</span>
            <span className="hover:text-white transition-colors cursor-pointer">Terms of Service</span>
            <span className="hover:text-white transition-colors cursor-pointer">Security Audit</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
