import axios from "axios";
import React, { useContext, useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, Lock, Clock, CheckCircle2 } from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../components/ui/Toast";
import { motion } from "framer-motion";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { BrandLoader } from "../components/ui/BrandLoader";
import { PasswordRequirements } from "../components/ui/PasswordRequirements";
import { validatePassword } from "../utils/passwordValidation";

export const ResetPassword = () => {
  const { id: token } = useParams();
  const navigate = useNavigate();
  const { serverUrl } = useContext(AuthContext);
  const { showToast } = useToast();

  const [checkingToken, setCheckingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [invalidToken, setInvalidToken] = useState(false);

  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [redirectTime, setRedirectTime] = useState(5);

  const [passwords, setPasswords] = useState({
    newPass: "",
    confirmPass: "",
  });

  useEffect(() => {
    const verifyToken = async () => {
      try {
        const res = await axios.get(
          `${serverUrl}/api/user/verify-reset-token/${token}`
        );

        setTokenValid(true);
        const expiresAt = res.data.expiresAt;
        const expiresAtMs = new Date(expiresAt).getTime();
        const remainingSeconds = Math.max(
          Math.floor((expiresAtMs - Date.now()) / 1000),
          0
        );

        setTimeLeft(remainingSeconds);
      } catch (error) {
        setInvalidToken(true);
      } finally {
        setCheckingToken(false);
      }
    };

    verifyToken();
  }, [token, serverUrl]);

  useEffect(() => {
    if (!invalidToken) return;
    showToast("Invalid or expired reset token", "error");
    navigate("/login", { replace: true });
  }, [invalidToken, navigate, showToast]);

  useEffect(() => {
    if (timeLeft <= 0 || isSubmitted) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          showToast("Reset link expired", "error");
          navigate("/login", { replace: true });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, isSubmitted, navigate, showToast]);

  useEffect(() => {
    if (!isSubmitted) return;

    const timer = setInterval(() => {
      setRedirectTime((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate("/login", { replace: true });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isSubmitted, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (passwords.newPass !== passwords.confirmPass) {
      showToast("Passwords do not match", "error");
      return;
    }

    const pwCheck = validatePassword(passwords.newPass);
    if (!pwCheck.isValid) {
      showToast(pwCheck.message, "error");
      return;
    }

    try {
      setLoading(true);
      const res = await axios.put(
        `${serverUrl}/api/user/reset-password`,
        { token, newPassword: passwords.newPass }
      );

      showToast(res.data?.message || "Password updated successfully!", "success");
      setIsSubmitted(true);
    } catch (error) {
      showToast(
        error.response?.data?.message || "Failed to reset password. Try again.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? "0" : ""}${s}`;
  };

  if (checkingToken) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <BrandLoader size="lg" message="Validating recovery token..." />
      </div>
    );
  }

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
              <BrandLoader size="md" message="Updating your security key..." />
            </div>
          )}

          {/* Header */}
          <div className="text-center mb-6">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center mb-4 border border-brand-orange/20">
              {isSubmitted ? <CheckCircle2 size={24} /> : <Lock size={24} />}
            </div>

            <h1 className="font-heading text-2xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight">
              {isSubmitted ? "Password Reset Complete" : "Create New Password"}
            </h1>

            <p className="text-xs text-brand-muted mt-2">
              {isSubmitted
                ? `Redirecting to login in ${redirectTime}s...`
                : "Choose a secure password for your account"}
            </p>

            {!isSubmitted && timeLeft > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mt-3 rounded-full bg-brand-bg dark:bg-brand-dark border border-brand-border dark:border-brand-dark-border text-xs font-mono text-brand-orange">
                <Clock size={13} />
                <span>Link expires in {formatTime(timeLeft)}</span>
              </div>
            )}
          </div>

          {!isSubmitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={passwords.newPass}
                    onChange={(e) =>
                      setPasswords({ ...passwords, newPass: e.target.value })
                    }
                    required
                    className="w-full px-4 py-2.5 pr-10 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg text-sm focus:outline-none focus:border-brand-orange"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3.5 top-3 text-brand-muted hover:text-brand-text dark:hover:text-brand-bg"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={passwords.confirmPass}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirmPass: e.target.value })
                  }
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg text-sm focus:outline-none focus:border-brand-orange"
                />
              </div>

              <PasswordRequirements
                password={passwords.newPass}
                confirmPassword={passwords.confirmPass}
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
                  {loading ? "Updating..." : "Set New Password"}
                </Button>
              </div>
            </form>
          ) : (
            <div className="pt-2">
              <Link to="/login" className="block">
                <Button variant="primary" fullWidth size="lg">
                  Log In Now
                </Button>
              </Link>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
