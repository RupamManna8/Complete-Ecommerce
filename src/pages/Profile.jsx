import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  MapPin,
  Pencil,
  Trash2,
  Plus,
  Camera,
  Check,
  ShieldCheck,
  Mail,
  Phone,
  Building,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { Button } from "../components/ui/Button.jsx";
import { Input } from "../components/ui/Input.jsx";
import { Badge } from "../components/ui/Badge.jsx";
import { useToast } from "../components/ui/Toast.jsx";
import PinValidator from "../service/fetchAddress.js";
import axios from "axios";

export const Profile = () => {
  const { user, serverUrl, setUser } = useAuth();
  const { showToast } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [profileImage, setProfileImage] = useState(user?.picture || "");
  const [avatarError, setAvatarError] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  useEffect(() => {
    setProfileImage(user?.picture || "");
    setAvatarError(false);
  }, [user]);

  useEffect(() => {
    setAvatarError(false);
  }, [profileImage]);

  const avatarInitial = (
    user?.name?.trim()?.charAt(0) ||
    user?.email?.trim()?.charAt(0) ||
    "L"
  ).toUpperCase();

  const [addresses, setAddresses] = useState([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [fetchedAddressData, setFetchedAddressData] = useState(null);
  const [isLoadingPincode, setIsLoadingPincode] = useState(false);

  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });

  const [newAddress, setNewAddress] = useState({
    name: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
  });

  const debounce = (func, delay) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => func(...args), delay);
    };
  };

  const fetchAddressByPincode = async (pincode) => {
    if (!pincode || pincode.length !== 6) {
      setFetchedAddressData(null);
      setNewAddress((prev) => ({ ...prev, state: "", city: "", street: "" }));
      return;
    }

    setIsLoadingPincode(true);
    try {
      const res = await PinValidator(pincode);
      if (res && res.message === "Invalid Pin") {
        setFetchedAddressData(null);
        showToast("Invalid Indian pincode", "error");
        return;
      }
      if (res) {
        setFetchedAddressData({
          Blocks: res.Blocks || [],
          Street: res.Street || [],
          State: res.State || "",
        });

        if (res.State) {
          setNewAddress((prev) => ({ ...prev, state: res.State }));
        }

        showToast("Address data populated", "success");
      }
    } catch {
      showToast("Unable to fetch address for pincode", "error");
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
    setNewAddress({
      ...newAddress,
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

  // Fetch addresses
  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const res = await axios.get(`${serverUrl}/api/user/address`, {
          withCredentials: true,
        });
        setAddresses(res.data || []);
      } catch {
        // Ignore address fetch error
      }
    };
    fetchAddresses();
  }, [serverUrl]);

  // Upload profile picture
  const handleProfileImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("picture", file);

    setIsUploadingImage(true);
    try {
      const res = await axios.put(
        `${serverUrl}/api/user/update-picture`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          withCredentials: true,
        }
      );
      if (res.data && res.data.imageUrl) {
        setProfileImage(res.data.imageUrl);
        if (setUser && user) {
          setUser({ ...user, picture: res.data.imageUrl });
        }
        showToast("Profile image updated successfully", "success");
      }
    } catch {
      showToast("Failed to upload image", "error");
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Save profile info
  const handleSaveProfile = () => {
    setIsEditing(false);
    showToast("Profile info saved", "success");
  };

  // Verify phone number
  const handleVerifyPhone = async () => {
    const phoneRegex = /^[6-9]\d{9}$/;
    const phone = (newAddress.phone || "").trim();

    if (!phone) {
      showToast("Enter 10-digit phone number first", "error");
      return;
    }

    setIsVerifying(true);
    try {
      if (!phoneRegex.test(phone)) {
        showToast("Invalid Indian mobile number format", "error");
        setIsPhoneVerified(false);
        return;
      }

      const res = await axios.post(
        `${serverUrl}/api/auth/phone-check`,
        { number: phone },
        { withCredentials: true }
      );
      if (res.data?.isValid) {
        showToast("Phone number verified!", "success");
        setIsPhoneVerified(true);
      } else {
        showToast("Phone verification failed", "error");
        setIsPhoneVerified(false);
      }
    } catch {
      showToast("Phone verification error", "error");
    } finally {
      setIsVerifying(false);
    }
  };

  // Add Address
  const handleAddAddress = async () => {
    if (!isPhoneVerified) {
      showToast("Please verify phone number first", "error");
      return;
    }

    if (!newAddress.name || !newAddress.city || !newAddress.street || !newAddress.pincode) {
      showToast("Please complete all required fields", "error");
      return;
    }

    try {
      const res = await axios.post(
        `${serverUrl}/api/user/address`,
        newAddress,
        { withCredentials: true }
      );
      setAddresses(res.data.addresses || []);
      setIsAddingAddress(false);
      showToast("Delivery address added", "success");
      setNewAddress({
        name: "",
        phone: "",
        street: "",
        city: "",
        state: "",
        pincode: "",
      });
      setIsPhoneVerified(false);
      setFetchedAddressData(null);
    } catch {
      showToast("Failed to save address", "error");
    }
  };

  // Delete Address
  const handleDeleteAddress = async (addressId) => {
    try {
      await axios.delete(`${serverUrl}/api/user/address/${addressId}`, {
        withCredentials: true,
      });
      setAddresses((prev) => prev.filter((addr) => addr._id !== addressId));
      showToast("Address removed", "info");
    } catch {
      showToast("Failed to delete address", "error");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 transition-theme">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b border-brand-border dark:border-brand-dark-border">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-orange font-semibold">
            Account Center
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight mt-1">
            Personal Profile & Settings
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: User Identity Card (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 sm:p-7 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-sm text-center">
            {/* Avatar with Upload */}
            <div className="relative w-28 h-28 mx-auto mb-4 group">
              <div className="w-full h-full rounded-full overflow-hidden border-2 border-brand-border dark:border-brand-dark-border group-hover:border-brand-orange transition-colors bg-brand-orange/15 dark:bg-brand-orange/20 flex items-center justify-center">
                {profileImage?.trim() && !avatarError ? (
                  <img
                    src={profileImage}
                    alt={user?.name || "User Avatar"}
                    onError={() => setAvatarError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span
                    aria-label={user?.name ? `${user.name} avatar initial` : "Default user initial"}
                    className="font-heading text-4xl font-extrabold text-brand-orange select-none tracking-tight"
                  >
                    {avatarInitial}
                  </span>
                )}
              </div>

              {/* Upload Overlay */}
              <label className="absolute inset-0 rounded-full bg-brand-dark/50 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity backdrop-blur-[2px]">
                <Camera size={20} className="mb-1" />
                <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">Change</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProfileImageChange}
                  className="hidden"
                  disabled={isUploadingImage}
                />
              </label>

              {isUploadingImage && (
                <div className="absolute inset-0 rounded-full bg-brand-dark/70 flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-brand-orange border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>

            <h2 className="font-heading text-xl font-bold text-brand-text dark:text-brand-bg">
              {user?.name || "LumGrid Member"}
            </h2>
            <p className="font-mono text-xs text-brand-muted mt-1 truncate">
              {user?.email}
            </p>

            <div className="mt-4 pt-4 border-t border-brand-border/60 dark:border-brand-dark-border/60 flex items-center justify-center gap-2">
              <Badge variant="brand" className="text-[11px] font-mono">
                Verified Customer
              </Badge>
              <Badge variant="neutral" className="text-[11px] font-mono">
                Standard Tier
              </Badge>
            </div>
          </div>

          {/* Quick Account Summary */}
          <div className="p-6 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-sm">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-muted mb-4">
              Security & Identity
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-3 text-brand-text dark:text-brand-bg">
                <Mail size={16} className="text-brand-orange" />
                <span className="truncate">{user?.email || "No email on record"}</span>
              </div>
              <div className="flex items-center gap-3 text-brand-text dark:text-brand-bg">
                <ShieldCheck size={16} className="text-emerald-500" />
                <span>JWT HttpOnly Secure Auth</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Saved Addresses Management (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="p-4 sm:p-7 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b border-brand-border dark:border-brand-dark-border">
              <div>
                <h2 className="font-heading text-xl font-bold text-brand-text dark:text-brand-bg">
                  Saved Delivery Addresses
                </h2>
                <p className="text-xs text-brand-muted">Manage your default shipping destinations</p>
              </div>

              {!isAddingAddress && (
                <Button
                  onClick={() => {
                    setIsAddingAddress(true);
                    setNewAddress({
                      name: "",
                      phone: "",
                      street: "",
                      city: "",
                      state: "",
                      pincode: "",
                    });
                    setIsPhoneVerified(false);
                    setFetchedAddressData(null);
                  }}
                  variant="primary"
                  size="sm"
                  className="text-xs font-semibold"
                >
                  <Plus size={14} className="mr-1" /> Add Address
                </Button>
              )}
            </div>

            {/* Address Cards Grid */}
            {!isAddingAddress && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.length > 0 ? (
                  addresses.map((addr) => (
                    <div
                      key={addr._id}
                      className="p-5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between mb-2">
                          <span className="font-heading font-bold text-sm text-brand-text dark:text-brand-bg">
                            {addr.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr._id)}
                            className="p-1 text-brand-muted hover:text-red-500 transition-colors"
                            aria-label="Delete address"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <p className="text-xs text-brand-muted leading-relaxed mb-3">
                          {addr.street}, {addr.city}, {addr.state}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-brand-border/60 dark:border-brand-dark-border/60 flex items-center justify-between text-xs font-mono">
                        <span className="text-brand-muted">{addr.phone}</span>
                        <span className="font-semibold text-brand-text dark:text-brand-bg">
                          {addr.pincode}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="sm:col-span-2 text-center py-10 text-brand-muted text-xs">
                    No delivery addresses saved yet. Click "Add Address" to register your location.
                  </div>
                )}
              </div>
            )}

            {/* Add Address Accordion Form */}
            {isAddingAddress && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-brand-orange font-semibold">
                    New Shipping Destination
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingAddress(false)}
                    className="text-xs text-brand-muted hover:text-brand-text dark:hover:text-brand-bg"
                  >
                    Cancel
                  </button>
                </div>

                {/* Pincode Lookup */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                    Pincode *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={newAddress.pincode}
                      onChange={handlePincodeChange}
                      placeholder="6-digit Indian Postal Code"
                      maxLength={6}
                      className="w-full px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg font-mono text-sm focus:outline-none focus:border-brand-orange"
                    />
                    {isLoadingPincode && (
                      <div className="absolute right-3.5 top-3 w-4 h-4 border-2 border-brand-orange border-t-transparent rounded-full animate-spin" />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name *"
                    value={newAddress.name}
                    onChange={(e) => setNewAddress({ ...newAddress, name: e.target.value })}
                    placeholder="Recipient's Name"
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
                        value={newAddress.phone}
                        onChange={(e) => {
                          setNewAddress({ ...newAddress, phone: e.target.value });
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
                          newAddress.phone.length !== 10 ||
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

                  {/* State */}
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                      State
                    </label>
                    <input
                      type="text"
                      value={fetchedAddressData?.State || newAddress.state}
                      readOnly
                      placeholder="Auto-detected"
                      className="w-full px-4 py-2.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-border/20 text-brand-text dark:text-brand-bg text-sm cursor-not-allowed"
                    />
                  </div>

                  {/* City */}
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                      City / District *
                    </label>
                    <select
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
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

                  {/* Street */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted mb-1.5 font-semibold">
                      Street / Locality *
                    </label>
                    <select
                      value={newAddress.street}
                      onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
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
                    onClick={handleAddAddress}
                    variant="primary"
                    size="sm"
                  >
                    Save Address
                  </Button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
