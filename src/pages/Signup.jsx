import { useContext, useState } from "react";
import { motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { AuthContext } from "../context/AuthContext.jsx";
import { Button } from "../components/ui/Button.jsx";
import { Input } from "../components/ui/Input.jsx";
import { BrandLoader } from "../components/ui/BrandLoader.jsx";
import { PasswordRequirements } from "../components/ui/PasswordRequirements.jsx";
import { validatePassword } from "../utils/passwordValidation.js";
import { useToast } from "../components/ui/Toast.jsx";
import { GoogleLogin } from "@react-oauth/google";

export const Signup = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signup, handleGoogleLogin, getReturnPath } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const fromLum = location.state?.fromLum === true;
  const returnTo = getReturnPath(location.state?.from);
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }

    const pwCheck = validatePassword(password);
    if (!pwCheck.isValid) {
      showToast(pwCheck.message, "error");
      return;
    }

    setLoading(true);

    try {
      const data = await signup(fullName, email, password);
      if (data?.ok) {
        showToast("Account created successfully! Welcome to LumGrid.", "success");
        navigate(returnTo, { replace: true, state: { showLumGreeting: true } });
      } else {
        showToast(data?.message || "Failed to create account", "error");
      }
    } catch (error) {
      showToast("Signup failed. Please try again.", "error");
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
              <BrandLoader size="md" message="Setting up your account..." />
            </div>
          )}

          {/* Back to previous page */}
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
              {fromLum ? "Meet your new shopping sidekick." : "Join LumGrid"}
            </h1>
            <p className="text-xs text-brand-muted mt-1.5">
              {fromLum ? "Create your account and start chatting with Lum." : "Create an account for personalized tracking and fast checkouts"}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              placeholder="e.g. Alex Morgan"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />

            <Input
              label="Email Address"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="Min 8 chars, A-Z, a-z, 0-9, symbol"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-[33px] text-brand-muted hover:text-brand-text dark:hover:text-brand-bg transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <Input
              label="Confirm Password"
              type={showPassword ? "text" : "password"}
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={confirmPassword && password !== confirmPassword ? "Passwords do not match" : ""}
              required
            />

            <PasswordRequirements password={password} confirmPassword={confirmPassword} />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={loading}
                className="py-3 text-xs font-semibold uppercase tracking-wider font-mono"
              >
                {loading ? "Creating Account..." : "Create Account"}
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
                    showToast("Google signup failed", "error");
                  } finally {
                    setLoading(false);
                  }
                }}
                onError={() => showToast("Google signup failed", "error")}
                shape="rectangular"
                theme="outline"
                text="signup_with"
                width="260"
              />
            </div>
          </form>

          {/* Login Link */}
          <div className="mt-8 pt-5 border-t border-brand-border/60 dark:border-brand-dark-border/60 text-center text-xs text-brand-muted">
            Already have an account?{" "}
            <Link
              to="/login"
              state={location.state || (fromLum ? { fromLum: true } : undefined)}
              className="font-semibold text-brand-orange hover:underline ml-1"
            >
              Sign In
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Signup;
