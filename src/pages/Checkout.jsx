import { useContext, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  MapPin,
  Wallet,
  Plus,
  ShieldCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  RefreshCw,
  X,
  CreditCard,
  Banknote,
  Sparkles,
} from "lucide-react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Badge } from "../components/ui/Badge";
import { BrandLoader } from "../components/ui/BrandLoader";
import { useToast } from "../components/ui/Toast";
import { AuthContext } from "../context/AuthContext";
import PinValidator from "../service/fetchAddress";
import { convertUsdToInr, formatInr } from "../utils/currency";

const razorpay_key = import.meta.env.VITE_RAZORPAY_KEY;

export const Checkout = () => {
  const { serverUrl, checkoutItems, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState("cod");
  const [isSaving, setIsSaving] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [fetchedAddressData, setFetchedAddressData] = useState(null);
  const [isLoadingPincode, setIsLoadingPincode] = useState(false);
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  const [shippingInfo, setShippingInfo] = useState({
    name: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
  });

  // BOT VERIFICATION POPUP
  const [showBotPopup, setShowBotPopup] = useState(false);
  const [botCode, setBotCode] = useState("");
  const [userBotInput, setUserBotInput] = useState("");
  const [isVerifyingBot, setIsVerifyingBot] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [placingOrderMessage, setPlacingOrderMessage] = useState("Finalizing your order...");

  const subtotal = (checkoutItems || []).reduce(
    (sum, item) => sum + (item.productPrice || 0) * (item.productQuantity || 1),
    0
  );
  const shipping = subtotal > 50 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  // Redirect if cart is empty
  useEffect(() => {
    if (!checkoutItems || checkoutItems.length === 0) {
      navigate("/cart");
    }
  }, [checkoutItems, navigate]);

  // Load saved addresses
  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const res = await axios.get(`${serverUrl}/api/user/address`, {
          withCredentials: true,
        });
        const fetched = res.data || [];
        setAddresses(fetched);
        if (fetched.length > 0) setSelectedAddressId(fetched[0]._id);
      } catch {
        showToast("Unable to load saved addresses", "error");
      }
    };
    fetchAddresses();
  }, [serverUrl, showToast]);

  // Sync selected address into shippingInfo
  useEffect(() => {
    if (!isAddingNew && selectedAddressId) {
      const selected = addresses.find((a) => a._id === selectedAddressId);
      if (selected) {
        setShippingInfo({
          name: selected.name || "",
          phone: selected.phone || "",
          street: selected.street || "",
          city: selected.city || "",
          state: selected.state || "",
          pincode: selected.pincode || "",
          country: selected.country || "India",
        });
        setIsPhoneVerified(true);
      }
    }
  }, [selectedAddressId, isAddingNew, addresses]);

  // Debounce helper
  const debounce = (func, delay) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => func(...args), delay);
    };
  };

  // Fetch address by pincode
  const fetchAddressByPincode = async (pincode) => {
    if (!pincode || pincode.length !== 6) {
      setFetchedAddressData(null);
      setShippingInfo((prev) => ({
        ...prev,
        state: "",
        city: "",
        street: "",
      }));
      return;
    }

    setIsLoadingPincode(true);
    try {
      const res = await PinValidator(pincode);
      if (res && res.message === "Invalid Pin") {
        setFetchedAddressData(null);
        showToast("Invalid pincode or unable to locate address", "error");
        return;
      }
      if (res) {
        setFetchedAddressData({
          Blocks: res.Blocks || [],
          Street: res.Street || [],
          State: res.State || "",
        });

        if (res.State) {
          setShippingInfo((prev) => ({ ...prev, state: res.State }));
        }

        showToast("Address details fetched for pincode", "success");
      }
    } catch {
      showToast("Invalid pincode or unable to fetch address", "error");
      setFetchedAddressData(null);
    } finally {
      setIsLoadingPincode(false);
    }
  };

  const debouncedFetchAddress = useCallback(
    debounce((pincode) => {
      fetchAddressByPincode(pincode);
    }, 500),
    []
  );

  const handlePincodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setShippingInfo({
      ...shippingInfo,
      pincode: value,
      state: "",
      city: "",
      street: "",
    });

    if (value.length !== 6) {
      setFetchedAddressData(null);
    } else {
      debouncedFetchAddress(value);
    }
  };

  // Phone verification
  const handleVerifyPhone = async () => {
    const phone = (shippingInfo.phone || "").trim();
    const phoneRegex = /^[6-9]\d{9}$/;

    if (!phone) {
      showToast("Please enter phone number first", "error");
      return;
    }

    setIsVerifying(true);
    setIsPhoneVerified(false);

    try {
      if (!phoneRegex.test(phone)) {
        showToast("Invalid Indian phone number format (must start with 6-9 and be 10 digits)", "error");
        return;
      }

      const res = await axios.post(
        `${serverUrl}/api/auth/phone-check`,
        { number: phone },
        { withCredentials: true }
      );
      if (res?.data?.isValid) {
        setIsPhoneVerified(true);
        showToast("Phone number verified successfully!", "success");
      } else {
        showToast("Phone verification failed", "error");
      }
    } catch {
      showToast("Error verifying phone number", "error");
    } finally {
      setIsVerifying(false);
    }
  };

  // Bot Verification Code
  const generateBotCode = useCallback(() => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setBotCode(code);
    setUserBotInput("");
  }, []);

  const handleOpenBotPopup = () => {
    if (isAddingNew && (!fetchedAddressData || !isPhoneVerified)) {
      showToast("Please complete and verify the delivery address first", "error");
      return;
    }

    if (!isAddingNew && !selectedAddressId) {
      showToast("Please select or add a delivery address", "error");
      return;
    }

    generateBotCode();
    setShowBotPopup(true);
  };

  const handleVerifyBotCode = async () => {
    if (!userBotInput.trim()) {
      showToast("Please enter the verification code", "error");
      return;
    }

    setIsVerifyingBot(true);
    try {
      if (userBotInput.trim().toUpperCase() === botCode.trim().toUpperCase()) {
        showToast("Human verification confirmed!", "success");
        setShowBotPopup(false);

        if (selectedPayment !== "razorpay") {
          setPlacingOrderMessage("Confirming your Cash on Delivery order...");
          setIsPlacingOrder(true);
        }

        setTimeout(() => {
          handleSubmit(null, true);
        }, 300);
      } else {
        showToast("Incorrect code. A new code has been generated.", "error");
        generateBotCode();
      }
    } catch {
      showToast("Error verifying code", "error");
    } finally {
      setIsVerifyingBot(false);
    }
  };

  // Save Address
  const handleSaveAddress = async () => {
    if (
      !shippingInfo.name ||
      !shippingInfo.phone ||
      !shippingInfo.street ||
      !shippingInfo.city ||
      !shippingInfo.state ||
      !shippingInfo.pincode
    ) {
      showToast("Please fill all required address fields", "error");
      return;
    }

    if (!isPhoneVerified) {
      showToast("Please verify your phone number first", "error");
      return;
    }

    if (!fetchedAddressData) {
      showToast("Please enter a valid pincode first", "error");
      return;
    }

    setIsSaving(true);
    try {
      const res = await axios.post(
        `${serverUrl}/api/user/address`,
        shippingInfo,
        { withCredentials: true }
      );

      const newAddress = res.data.addresses || [];
      setAddresses(newAddress);

      const savedAddr = newAddress.find(
        (addr) =>
          addr.pincode === shippingInfo.pincode &&
          addr.name === shippingInfo.name
      );
      if (savedAddr) {
        setSelectedAddressId(savedAddr._id);
      }
      setIsAddingNew(false);
      showToast("Address saved successfully", "success");
      setFetchedAddressData(null);
    } catch {
      showToast("Error saving address", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // Razorpay Gateway Script Loader
  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  useEffect(() => {
    loadRazorpayScript();
  }, [serverUrl]);

  const handleRazorpay = async () => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      showToast("Unable to load payment gateway. Try again later.", "error");
      return;
    }

    const payload = {
      products: checkoutItems.map((item) => ({
        product: item.productId,
        quantity: item.productQuantity,
        price: item.productPrice,
        name: item.productName,
        picture: item.productImage,
      })),
      shippingAddress: shippingInfo,
      paymentMode: "Online",
      totalPrice: total,
    };

    const today = new Date();
    const dateAfter7Days = new Date(today);
    dateAfter7Days.setDate(today.getDate() + 7);

    try {
      const options = {
        key: razorpay_key,
        amount: Math.round(convertUsdToInr(total) * 100),
        currency: "INR",
        name: "LumGrid",
        description: "Order Checkout Payment",
        handler: async function (response) {
          setPlacingOrderMessage("Payment verified! Placing your order...");
          setIsPlacingOrder(true);
          try {
            const updatedPayload = {
              ...payload,
              paymentStatus: true,
              paymentId: response.razorpay_payment_id,
              paymentDate: new Date(),
              deliveryDate: dateAfter7Days,
            };

            const res = await axios.post(`${serverUrl}/api/orders`, updatedPayload, {
              withCredentials: true,
            });

            if (res.data?.ok || res.status === 201) {
              await new Promise((resolve) => setTimeout(resolve, 650));
              setIsPlacingOrder(false);
              showToast("Payment verified! Order placed successfully.", "success");
              setShowSuccessModal(true);
              setTimeout(() => navigate("/history"), 1500);
            } else {
              setIsPlacingOrder(false);
              showToast("Order creation failed after payment", "error");
            }
          } catch {
            setIsPlacingOrder(false);
            showToast("Order creation failed after payment", "error");
          }
        },
        prefill: {
          name: shippingInfo.name,
          email: user?.email || "",
          contact: shippingInfo.phone,
        },
        theme: { color: "#FF6B35" },
        modal: {
          ondismiss: function () {
            showToast("Payment cancelled by user", "info");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response) {
        showToast(response.error?.description || "Payment failed", "error");
      });
      rzp.open();
    } catch {
      showToast("Payment failed to initialize", "error");
    }
  };

  // Submit Order
  const handleSubmit = async (e, isVerified = false) => {
    if (e && typeof e.preventDefault === "function") e.preventDefault();

    if (!isVerified) {
      handleOpenBotPopup();
      return;
    }

    if (isVerifying || isSaving || isVerifyingBot) return;

    if (isAddingNew) {
      if (!fetchedAddressData || !isPhoneVerified) {
        showToast("Please complete and verify the new address first", "error");
        return;
      }
    } else {
      if (!selectedAddressId) {
        showToast("Please select a delivery address", "error");
        return;
      }
    }

    if (selectedPayment === "razorpay") {
      handleRazorpay();
      return;
    }

    const today = new Date();
    const dateAfter7Days = new Date(today);
    dateAfter7Days.setDate(today.getDate() + 7);

    setPlacingOrderMessage("Confirming your Cash on Delivery order...");
    setIsPlacingOrder(true);

    try {
      const payload = {
        products: checkoutItems.map((item) => ({
          product: item.productId,
          quantity: item.productQuantity,
          price: item.productPrice,
          name: item.productName,
          picture: item.productImage,
        })),
        shippingAddress: shippingInfo,
        paymentMode: "COD",
        totalPrice: total,
        paymentStatus: false,
        paymentId: "not paid",
        paymentDate: new Date(),
        deliveryDate: dateAfter7Days,
      };

      const res = await axios.post(`${serverUrl}/api/orders`, payload, {
        withCredentials: true,
      });

      if (res.status === 201 || res.data?.ok) {
        await new Promise((resolve) => setTimeout(resolve, 650));
        setIsPlacingOrder(false);
        showToast("Order placed successfully!", "success");
        setShowSuccessModal(true);
        setTimeout(() => navigate("/history"), 1500);
      } else {
        setIsPlacingOrder(false);
        showToast("Failed to place order. Please try again.", "error");
      }
    } catch {
      setIsPlacingOrder(false);
      showToast("Error placing order. Please try later.", "error");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28 lg:pb-10 transition-theme">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 pb-5 sm:pb-6 mb-6 sm:mb-8 border-b border-brand-border dark:border-brand-dark-border">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-orange font-semibold">
            Secure Checkout
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight mt-1">
            Complete Your Order
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400">
          <Lock size={14} />
          <span>256-bit Encrypted Checkout</span>
        </div>
      </div>

      {/* Mobile Collapsible Order Summary Accordion */}
      <div className="lg:hidden mb-6 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border overflow-hidden shadow-sm">
        <button
          type="button"
          onClick={() => setShowMobileSummary(!showMobileSummary)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-2">
            <span className="font-heading text-sm font-bold text-brand-text dark:text-brand-bg">
              Order Summary ({checkoutItems.length})
            </span>
            <span className="text-xs font-mono text-brand-orange">
              {showMobileSummary ? "Hide" : "Show"}
            </span>
          </div>
          <span className="font-mono text-base font-extrabold text-brand-text dark:text-brand-bg">
            {formatInr(total)}
          </span>
        </button>
        {showMobileSummary && (
          <div className="px-4 pb-4 pt-2 border-t border-brand-border dark:border-brand-dark-border space-y-3">
            {checkoutItems.map((item) => (
              <div key={item.productId} className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate text-brand-text dark:text-brand-bg flex-1">
                  {item.productQuantity}× {item.productName}
                </span>
                <span className="font-mono font-semibold text-brand-text dark:text-brand-bg shrink-0">
                  {formatInr((item.productPrice || 0) * (item.productQuantity || 1))}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-brand-border/60 dark:border-brand-dark-border/60 space-y-1 text-xs font-mono text-brand-muted">
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{shipping === 0 ? "FREE" : formatInr(shipping)}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Tax (8%)</span>
                <span>{formatInr(tax)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
        {/* Left Column: Delivery & Payment Details (7 cols) */}
        <div className="lg:col-span-7 space-y-6 sm:space-y-8">
          {/* Step 1: Shipping Address */}
          <div className="p-4 sm:p-7 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-orange text-white flex items-center justify-center font-mono text-sm font-bold">
                  1
                </div>
                <div>
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-brand-text dark:text-brand-bg">
                    Delivery Address
                  </h2>
                  <p className="text-xs text-brand-muted">Select where you want your order delivered</p>
                </div>
              </div>

              {!isAddingNew && (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingNew(true);
                    setSelectedAddressId(null);
                    setShippingInfo({
                      name: "",
                      phone: "",
                      street: "",
                      city: "",
                      state: "",
                      pincode: "",
                      country: "India",
                    });
                    setIsPhoneVerified(false);
                    setFetchedAddressData(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-brand-orange hover:underline font-semibold"
                >
                  <Plus size={14} /> Add New
                </button>
              )}
            </div>

            {/* Saved Addresses List */}
            {addresses.length > 0 && !isAddingNew && (
              <div className="space-y-3 mb-2">
                {addresses.map((addr) => {
                  const isSelected = selectedAddressId === addr._id;
                  return (
                    <label
                      key={addr._id}
                      className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? "border-brand-orange bg-brand-orange/5 dark:bg-brand-orange/10 shadow-sm"
                          : "border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark hover:border-brand-muted/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={isSelected}
                        onChange={() => {
                          setSelectedAddressId(addr._id);
                          setIsAddingNew(false);
                        }}
                        className="accent-brand-orange mt-1"
                      />
                      <div className="flex-1 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-heading font-bold text-brand-text dark:text-brand-bg">
                            {addr.name}
                          </span>
                          <span className="font-mono text-xs text-brand-muted">
                            {addr.phone}
                          </span>
                        </div>
                        <p className="text-xs text-brand-muted mt-1 leading-relaxed">
                          {addr.street}, {addr.city}, {addr.state} -{" "}
                          <span className="font-mono font-semibold text-brand-text dark:text-brand-bg">
                            {addr.pincode}
                          </span>
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Empty state when no addresses exist */}
            {addresses.length === 0 && !isAddingNew && (
              <div className="text-center py-6">
                <p className="text-xs text-brand-muted mb-4">No saved delivery addresses found.</p>
                <Button
                  type="button"
                  onClick={() => setIsAddingNew(true)}
                  variant="outline"
                  size="sm"
                >
                  <Plus size={14} className="mr-1" /> Add Shipping Address
                </Button>
              </div>
            )}

            {/* Add New Address Accordion Form */}
            {isAddingNew && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-4 border-t border-brand-border dark:border-brand-dark-border space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-brand-orange font-semibold">
                    New Address Details
                  </span>
                  {addresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsAddingNew(false)}
                      className="text-xs text-brand-muted hover:text-brand-text dark:hover:text-brand-bg"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {/* Pincode Lookup Field */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                    Indian Pincode *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={shippingInfo.pincode}
                      onChange={handlePincodeChange}
                      placeholder="e.g. 110001"
                      maxLength={6}
                      className="w-full px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg font-mono text-sm focus:outline-none focus:border-brand-orange"
                    />
                    {isLoadingPincode && (
                      <div className="absolute right-3.5 top-3 w-4 h-4 border-2 border-brand-orange border-t-transparent rounded-full animate-spin" />
                    )}
                  </div>
                  <p className="text-[11px] text-brand-muted mt-1 font-mono">
                    Type 6 digits to automatically auto-fill city, state, and street
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name *"
                    value={shippingInfo.name}
                    onChange={(e) =>
                      setShippingInfo({ ...shippingInfo, name: e.target.value })
                    }
                    placeholder="Recipient's name"
                    disabled={!fetchedAddressData}
                  />

                  {/* Phone + Verify */}
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                      Phone Number *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        value={shippingInfo.phone}
                        onChange={(e) => {
                          setShippingInfo({ ...shippingInfo, phone: e.target.value });
                          setIsPhoneVerified(false);
                        }}
                        placeholder="10-digit mobile"
                        maxLength={10}
                        disabled={!fetchedAddressData}
                        className="flex-1 min-w-0 px-3.5 sm:px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg font-mono text-sm focus:outline-none focus:border-brand-orange disabled:opacity-50"
                      />
                      <Button
                        type="button"
                        onClick={handleVerifyPhone}
                        disabled={
                          isVerifying ||
                          !fetchedAddressData ||
                          shippingInfo.phone.length !== 10 ||
                          isPhoneVerified
                        }
                        size="sm"
                        variant={isPhoneVerified ? "secondary" : "outline"}
                        className="px-3 text-xs"
                      >
                        {isVerifying ? (
                          "..."
                        ) : isPhoneVerified ? (
                          <span className="text-emerald-500 font-bold">Verified</span>
                        ) : (
                          "Verify"
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* State (Read only) */}
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                      State
                    </label>
                    <input
                      type="text"
                      value={fetchedAddressData?.State || shippingInfo.state}
                      readOnly
                      placeholder="Auto-detected from Pincode"
                      className="w-full px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-border/20 text-brand-text dark:text-brand-bg text-sm cursor-not-allowed"
                    />
                  </div>

                  {/* City dropdown */}
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                      City / District *
                    </label>
                    <select
                      value={shippingInfo.city}
                      onChange={(e) =>
                        setShippingInfo({ ...shippingInfo, city: e.target.value })
                      }
                      disabled={!fetchedAddressData}
                      className="w-full px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg text-sm focus:outline-none focus:border-brand-orange disabled:opacity-50"
                    >
                      <option value="">Select City / District</option>
                      {fetchedAddressData?.Blocks?.map((b, i) => (
                        <option key={i} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Street dropdown */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                      Street / Locality *
                    </label>
                    <select
                      value={shippingInfo.street}
                      onChange={(e) =>
                        setShippingInfo({ ...shippingInfo, street: e.target.value })
                      }
                      disabled={!fetchedAddressData}
                      className="w-full px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg text-sm focus:outline-none focus:border-brand-orange disabled:opacity-50"
                    >
                      <option value="">Select Street / Locality</option>
                      {fetchedAddressData?.Street?.map((s, i) => (
                        <option key={i} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3">
                  <Button
                    type="button"
                    onClick={handleSaveAddress}
                    disabled={isSaving}
                    variant="primary"
                    size="sm"
                  >
                    {isSaving ? "Saving..." : "Save Delivery Address"}
                  </Button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Step 2: Payment Method */}
          <div className="p-6 sm:p-7 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-full bg-brand-orange text-white flex items-center justify-center font-mono text-sm font-bold">
                2
              </div>
              <div>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-brand-text dark:text-brand-bg">
                  Payment Method
                </h2>
                <p className="text-xs text-brand-muted">Choose your preferred transaction mode</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* COD Option */}
              <label
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedPayment === "cod"
                    ? "border-brand-orange bg-brand-orange/5 dark:bg-brand-orange/10"
                    : "border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark hover:border-brand-muted/40"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="cod"
                  checked={selectedPayment === "cod"}
                  onChange={() => setSelectedPayment("cod")}
                  className="accent-brand-orange mt-1"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Banknote size={16} className="text-brand-orange" />
                    <span className="font-heading font-bold text-sm text-brand-text dark:text-brand-bg">
                      Cash on Delivery (COD)
                    </span>
                  </div>
                  <p className="text-xs text-brand-muted mt-1 leading-relaxed">
                    Pay in cash or UPI directly when your package arrives at your doorstep.
                  </p>
                </div>
              </label>

              {/* Razorpay Option */}
              <label
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedPayment === "razorpay"
                    ? "border-brand-orange bg-brand-orange/5 dark:bg-brand-orange/10"
                    : "border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark hover:border-brand-muted/40"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="razorpay"
                  checked={selectedPayment === "razorpay"}
                  onChange={() => setSelectedPayment("razorpay")}
                  className="accent-brand-orange mt-1"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <CreditCard size={16} className="text-brand-orange" />
                    <span className="font-heading font-bold text-sm text-brand-text dark:text-brand-bg">
                      Razorpay Gateway
                    </span>
                  </div>
                  <p className="text-xs text-brand-muted mt-1 leading-relaxed">
                    Pay instantly via Credit/Debit Cards, UPI, NetBanking, or Digital Wallets.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary & Review (5 cols) */}
        <div className="lg:col-span-5 sticky top-24">
          <div className="p-6 sm:p-7 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-sm">
            <h2 className="font-heading text-lg font-bold text-brand-text dark:text-brand-bg mb-4">
              Order Summary
            </h2>

            {/* Items scrollable list */}
            <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1 mb-6 scrollbar-none">
              {checkoutItems.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center gap-3.5 pb-3 border-b border-brand-border/60 dark:border-brand-dark-border/60 last:border-b-0"
                >
                  <img
                    src={item.productImage || "/placeholder.png"}
                    alt={item.productName}
                    className="w-14 h-14 rounded-xl object-cover bg-brand-border/20 border border-brand-border dark:border-brand-dark-border flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-heading text-xs font-bold text-brand-text dark:text-brand-bg truncate">
                      {item.productName}
                    </p>
                    <p className="text-[11px] font-mono text-brand-muted">
                      Qty: {item.productQuantity} × {formatInr(item.productPrice)}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-brand-text dark:text-brand-bg">
                    {formatInr((item.productPrice || 0) * (item.productQuantity || 1))}
                  </span>
                </div>
              ))}
            </div>

            {/* Calculations breakdown */}
            <div className="space-y-2.5 text-xs pb-5 border-b border-brand-border dark:border-brand-dark-border">
              <div className="flex justify-between items-center text-brand-muted">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-brand-text dark:text-brand-bg">
                  {formatInr(subtotal)}
                </span>
              </div>
              <div className="flex justify-between items-center text-brand-muted">
                <span>Shipping</span>
                <span className="font-mono font-semibold text-brand-text dark:text-brand-bg">
                  {shipping === 0 ? (
                    <span className="text-emerald-500 font-bold uppercase">FREE</span>
                  ) : (
                    formatInr(shipping)
                  )}
                </span>
              </div>
              <div className="flex justify-between items-center text-brand-muted">
                <span>Estimated Tax (8%)</span>
                <span className="font-mono font-semibold text-brand-text dark:text-brand-bg">
                  {formatInr(tax)}
                </span>
              </div>
            </div>

            {/* Total */}
            <div className="flex justify-between items-baseline pt-4 mb-6">
              <span className="font-heading text-base font-bold text-brand-text dark:text-brand-bg">
                Grand Total
              </span>
              <span className="font-mono text-2xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight">
                {formatInr(total)}
              </span>
            </div>

            <Button
              type="button"
              onClick={handleOpenBotPopup}
              variant="primary"
              size="lg"
              className="w-full py-4 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm"
            >
              <Sparkles size={16} />
              <span>Place Order ({formatInr(total)})</span>
            </Button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-brand-muted text-center">
              <ShieldCheck size={14} className="text-emerald-500 flex-shrink-0" />
              <span>Guaranteed safe checkout & fraud protection</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Place Order Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-brand-surface/95 dark:bg-brand-dark/95 backdrop-blur-md border-t border-brand-border dark:border-brand-dark-border px-4 pt-3 pb-safe shadow-lg">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-brand-muted">
              Grand Total
            </span>
            <span className="font-mono text-lg font-extrabold text-brand-text dark:text-brand-bg">
              {formatInr(total)}
            </span>
          </div>
          <Button
            type="button"
            onClick={handleOpenBotPopup}
            variant="primary"
            size="md"
            className="px-5 py-3 text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <Sparkles size={14} />
            <span>Place Order</span>
          </Button>
        </div>
      </div>

      {/* Human Bot Verification Modal */}
      <AnimatePresence>
        {showBotPopup && (
          <div className="fixed inset-0 bg-brand-dark/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-2xl p-6 sm:p-8 max-w-sm w-full text-center relative shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setShowBotPopup(false)}
                className="absolute top-4 right-4 p-1 rounded-full text-brand-muted hover:text-brand-text dark:hover:text-brand-bg"
                aria-label="Close"
              >
                <X size={18} />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center mx-auto mb-4 border border-brand-orange/20">
                <ShieldCheck size={26} />
              </div>

              <h3 className="font-heading text-xl font-bold text-brand-text dark:text-brand-bg mb-1">
                Security Verification
              </h3>
              <p className="text-xs text-brand-muted mb-5 leading-relaxed">
                Type the verification code below to confirm this transaction.
              </p>

              {/* Bot Code Display */}
              <div className="select-none font-mono text-2xl font-black tracking-widest text-brand-orange bg-brand-bg dark:bg-brand-dark border border-brand-border dark:border-brand-dark-border py-3 rounded-xl mb-4">
                {botCode}
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Enter code here"
                  value={userBotInput}
                  onChange={(e) => setUserBotInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleVerifyBotCode();
                    }
                  }}
                  autoFocus
                  className="w-full text-center font-mono uppercase tracking-widest text-lg px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg focus:outline-none focus:border-brand-orange"
                />

                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={handleVerifyBotCode}
                    disabled={isVerifyingBot}
                    variant="primary"
                    className="flex-1 py-3 text-xs font-semibold"
                  >
                    {isVerifyingBot ? "Verifying..." : "Verify & Place Order"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => generateBotCode()}
                    className="px-3"
                    aria-label="Regenerate code"
                  >
                    <RefreshCw size={15} />
                  </Button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Order Placing Loader Overlay */}
      <AnimatePresence>
        {isPlacingOrder && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 bg-brand-dark/80 backdrop-blur-md flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-2xl p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl"
            >
              <BrandLoader size="lg" message={placingOrderMessage} />
              <p className="text-xs text-brand-muted mt-1 leading-relaxed">
                Please keep this window open while we confirm your order details.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Order Success Overlay */}
      <AnimatePresence>
        {showSuccessModal && (
          <div className="fixed inset-0 bg-brand-dark/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
                <CheckCircle2 size={36} />
              </div>
              <h3 className="font-heading text-2xl font-extrabold text-brand-text dark:text-brand-bg mb-2">
                Order Confirmed!
              </h3>
              <p className="text-xs text-brand-muted leading-relaxed mb-6">
                Thank you for your purchase. We are preparing your shipment now. Redirecting you to your order history...
              </p>
              <Button
                onClick={() => {
                  setShowSuccessModal(false);
                  navigate("/history");
                }}
                variant="primary"
                className="w-full text-xs font-semibold py-3"
              >
                View Order History
              </Button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Checkout;
