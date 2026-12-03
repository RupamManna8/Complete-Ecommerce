import axios from "axios";
import React, { useContext, useState, useEffect } from "react";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../components/ui/Toast";
import { Link, useLocation, useNavigate, matchPath } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { BrandLoader } from "../components/ui/BrandLoader";

export const ForgetPassword = () => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const { serverUrl } = useContext(AuthContext);
  const { showToast } = useToast();

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handlePopState = () => {
      if (matchPath(location.pathname, "/auth/forget_password")) {
        navigate("/login", { replace: true });
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [location, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = (e.target.email.value || "").trim().toLowerCase();

    try {
      setLoading(true);
      const response = await axios.post(
        `${serverUrl}/api/user/initiate-reset-password`,
        { email }
      );

      showToast(response?.data?.message || "Reset link dispatched", "success");
      setIsSubmitted(true);
    } catch (error) {
      showToast(
        error?.response?.data?.message || "Failed to dispatch reset link",
        "error"
      );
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
              <BrandLoader size="md" message="Dispatching reset link..." />
            </div>
          )}

          {/* Back button */}
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-brand-muted hover:text-brand-orange transition-colors mb-6"
          >
            <ArrowLeft size={14} />
            <span>Back to Sign In</span>
          </Link>

          {/* Icon & Heading */}
          <div className="text-center mb-8">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center mb-4 border border-brand-orange/20">
              {isSubmitted ? <CheckCircle2 size={24} /> : <Mail size={24} />}
            </div>

            <h1 className="font-heading text-2xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight">
              {isSubmitted ? "Check Your Inbox" : "Reset Password"}
            </h1>

            <p className="text-xs text-brand-muted mt-2 leading-relaxed">
              {isSubmitted
                ? "We’ve sent secure password reset instructions to your registered email address."
                : "Enter your registered email address and we'll dispatch a single-use recovery link."}
            </p>
          </div>

          {!isSubmitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Registered Email"
                name="email"
                type="email"
                placeholder="name@example.com"
                required
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={loading}
                  className="py-3 text-xs font-semibold uppercase tracking-wider font-mono"
                >
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 pt-2">
              <Link to="/login" className="block">
                <Button variant="primary" fullWidth size="lg" className="py-3 text-xs font-semibold uppercase tracking-wider font-mono">
                  Return to Sign In
                </Button>
              </Link>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default ForgetPassword;
