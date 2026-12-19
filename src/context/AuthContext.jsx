import { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { getReturnPath, saveReturnPath } from "../utils/authRedirect.js";
import { validatePassword } from "../utils/passwordValidation.js";
import { fetchWithTimeout } from "../utils/fetchWithTimeout.js";

const serverUrl = (import.meta.env.VITE_SERVER_URL || "").trim().replace(/\/+$/, "");

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [checkoutItems, setCheckoutItems] = useState([]);
  const [theme, setTheme] = useState("light");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    saveReturnPath(location);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    const storedTheme = localStorage.getItem("theme") || "light";
    setTheme(storedTheme);

    if (storedTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  /* ---------------- THEME TOGGLE ---------------- */
  const updateTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);

    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const response = await fetchWithTimeout(`${serverUrl}/api/auth/current-user`, {
          method: "GET",
          credentials: "include",
        }, 10000);

        if (!response.ok) {
          setIsAuthenticated(false);
          setUser(null);
          return;
        }

        const data = await response.json();

        if (data?.user) {
          setIsAuthenticated(true);
          setUser(data.user);
          setCartItems(data.user.cart || []);
          setWishlistItems(data.user.wishlist || []);
        } else {
          setIsAuthenticated(false);
          setUser(null);
        }
      } catch {
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const login = async (email, password) => {
    try {
      const normalizedEmail = (email || "").trim().toLowerCase();
      const response = await fetchWithTimeout(`${serverUrl}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: normalizedEmail,
          password,
          AttemptMail: normalizedEmail,
        }),
        credentials: "include",
      }, 15000);
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.user) {
        return { ok: false, message: data?.message || "Invalid credentials" };
      }

      setCartItems(data.user.cart || []);
      setWishlistItems(data.user.wishlist || []);
      setIsAuthenticated(true);
      setUser(data.user);
      return { ok: true, message: data.message };
    } catch (err) {
      return {
        ok: false,
        message: err?.name === "AbortError" ? "Login request timed out. Please try again." : "An error occurred during login",
      };
    }
  };

  const handleGoogleLogin = async (credential, redirectTo) => {
    try {
      const response = await axios.post(
        `${serverUrl}/api/auth/google`,
        { credential },
        { withCredentials: true }
      );

      if (response.data?.ok && response.data?.user) {
        setUser(response.data.user);
        setIsAuthenticated(true);
        setCartItems(response.data.user.cart || []);
        setWishlistItems(response.data.user.wishlist || []);
        navigate(getReturnPath(redirectTo ?? location.state?.from), {
          replace: true,
          state: { showLumGreeting: true },
        });
      }
    } catch {
      // handled silently in UI toast
    }
  };

  const signup = async (name, email, password) => {
    try {
      const trimmedName = (name || "").trim();
      const normalizedEmail = (email || "").trim().toLowerCase();

      if (!trimmedName || !normalizedEmail || !password) {
        return { ok: false, message: "Please fill all fields" };
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        return { ok: false, message: "Please enter a valid email address" };
      }

      const pwResult = validatePassword(password);
      if (!pwResult.isValid) {
        return { ok: false, message: pwResult.message };
      }

      const response = await fetchWithTimeout(`${serverUrl}/api/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
          email: normalizedEmail,
          password,
        }),
        credentials: "include",
      }, 15000);

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.user) {
        return { ok: false, message: data?.message || "Signup failed" };
      }

      setIsAuthenticated(true);
      setUser(data.user);
      setCartItems(data.user.cart || []);
      setWishlistItems(data.user.wishlist || []);
      return { ok: true, message: "Signup successful" };
    } catch (err) {
      return {
        ok: false,
        message: err?.name === "AbortError" ? "Signup request timed out. Please try again." : "An error occurred during signup",
      };
    }
  };

  const logout = () => {
    try {
      fetch(`${serverUrl}/api/auth/logout`, {
        method: "GET",
        credentials: "include",
      }).catch(() => {});
      setIsAuthenticated(false);
      setUser(null);
      setCartItems([]);
      setWishlistItems([]);
      setCheckoutItems([]);
      setProducts([]);
    } catch {
      // ignore logout reset failure
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        products,
        setProducts,
        setUser,
        handleGoogleLogin,
        cartItems,
        setCartItems,
        wishlistItems,
        setWishlistItems,
        setIsAuthenticated,
        checkoutItems,
        setCheckoutItems,
        login,
        signup,
        logout,
        loading,
        serverUrl,
        theme,
        updateTheme,
        getReturnPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
