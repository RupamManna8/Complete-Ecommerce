import { useContext, useState } from "react";
import { motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { AuthContext } from "../context/AuthContext.jsx";
import { Button } from "../components/ui/Button.jsx";
import { Input } from "../components/ui/Input.jsx";
import { BrandLoader } from "../components/ui/BrandLoader.jsx";
import { useToast } from "../components/ui/Toast.jsx";
import { GoogleLogin } from "@react-oauth/google";

export const Login = () => {
  const { login, handleGoogleLogin, getReturnPath } = useContext(AuthContext);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromLum = location.state?.fromLum === true;
  const returnTo = getReturnPath(location.state?.from);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await login(email, password);

      if (res?.ok) {
        showToast(res.message || "Welcome back!", "success");
        navigate(returnTo, { replace: true, state: { showLumGreeting: true } });
      } else {
        showToast(res?.message || "Login failed. Please check your credentials.", "error");
      }
    } catch (error) {
      showToast("Login failed. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 transition-theme">
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        <div className="bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-2xl shadow-sm p-5 sm:p-8 relative overflow-hidden">
          {loading && (
            <div className="absolute inset-0 bg-brand-surface/80 dark:bg-brand-dark-card/80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
              <BrandLoader size="md" message="Authenticating credentials..." />
            </div>
          )}

          {/* Back Button */}
          <button
            type="button"
            onClick={() => navigate(returnTo, { replace: true })}
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-brand-muted hover:text-brand-orange transition-colors mb-6"
          >
            <ArrowLeft size={14} />
            <span>Storefront</span>
          </button>

          {/* Wordmark & Header */}
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-4 group">
              <img
                src="/favicon.svg"
                alt="LumGrid logo"
                className="w-8 h-8 rounded-lg shadow-sm"
              />
              <span className="font-heading font-extrabold text-2xl tracking-tight text-brand-text dark:text-brand-bg">
                Lum<span className="text-brand-orange">Grid</span>
              </span>
            </Link>

            <h1 className="font-heading text-2xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight">
              {fromLum ? "Good finds are one chat away." : "Welcome back"}
            </h1>
            <p className="text-xs text-brand-muted mt-1.5">
              {fromLum ? "Sign in to pick up with Lum." : "Sign in to manage orders, wishlist, and profile"}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted font-semibold">
                  Password
                </label>
                <Link
                  to="/auth/forget_password"
                  className="text-xs font-mono text-brand-orange hover:underline"
                >
                  Forgot?
                </Link>
              </div>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg text-sm focus:outline-none focus:border-brand-orange transition-colors"
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={loading}
                className="py-3 text-xs font-semibold uppercase tracking-wider font-mono"
              >
                {loading ? "Authenticating..." : "Sign In"}
              </Button>
            </div>

            {/* Divider */}
            <div className="relative flex items-center justify-center my-6">
              <div className="w-full border-t border-brand-border dark:border-brand-dark-border"></div>
              <span className="absolute bg-brand-surface dark:bg-brand-dark-card px-3 text-[11px] font-mono uppercase tracking-widest text-brand-muted">
                or continue with
              </span>
            </div>

            {/* Google OAuth Button */}
            <div className="flex justify-center overflow-hidden max-w-full">
              <GoogleLogin
                onSuccess={async (res) => {
                  setLoading(true);
                  try {
                    await handleGoogleLogin(res.credential);
                  } catch (err) {
                    showToast("Google authentication failed", "error");
                  } finally {
                    setLoading(false);
                  }
                }}
                onError={() => showToast("Google authentication failed", "error")}
                shape="rectangular"
                theme="outline"
                text="signin_with"
                width="260"
              />
            </div>
          </form>

          {/* Sign up Link */}
          <div className="mt-8 pt-5 border-t border-brand-border/60 dark:border-brand-dark-border/60 text-center text-xs text-brand-muted">
            Don’t have a LumGrid account?{" "}
            <Link
              to="/signup"
              state={location.state || (fromLum ? { fromLum: true } : undefined)}
              className="font-semibold text-brand-orange hover:underline ml-1"
            >
              Create Account
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
export default Login;
