import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { Badge } from "../components/ui/Badge.jsx";
import { Button } from "../components/ui/Button.jsx";
import { BrandLoader } from "../components/ui/BrandLoader.jsx";
import { Modal } from "../components/ui/Modal.jsx";
import { useToast } from "../components/ui/Toast.jsx";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { formatInr } from "../utils/currency";

const CANCEL_REASONS = [
  "Changed my mind",
  "Ordered wrong item / size",
  "Delivery timeline too long",
  "Found a better alternative",
];

export const History = () => {
  const { serverUrl } = useAuth();
  const { showToast } = useToast();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [isCancelling, setIsCancelling] = useState(false);
  const navigate = useNavigate();

  // Fetch order history
  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${serverUrl}/api/user/history`, {
        withCredentials: true,
      });
      setHistory(res.data || []);
    } catch {
      // Ignore history fetch error
    } finally {
      setLoading(false);
    }
  };

  const calculateOrderStatus = (order) => {
    const explicit = (order.orderStatus || "").trim();
    if (
      explicit === "Cancelled" ||
      explicit === "Delivered" ||
      explicit === "Shipped"
    ) {
      return explicit;
    }

    if (!order.deliveryDate) return "Processing";
    const daysLeft = Math.floor(
      (new Date(order.deliveryDate) - new Date()) / (1000 * 60 * 60 * 24)
    );
    if (daysLeft < 0) {
      return "Delivered";
    } else if (daysLeft <= 3 && daysLeft >= 0) {
      return "Shipped";
    } else {
      return "Processing";
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Delivered":
        return <Badge variant="success">Delivered</Badge>;
      case "Shipped":
        return <Badge variant="brand">Shipped</Badge>;
      case "Cancelled":
        return <Badge variant="danger">Cancelled</Badge>;
      case "Processing":
      default:
        return <Badge variant="warning">Processing</Badge>;
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget?.orderId) return;

    setIsCancelling(true);
    try {
      const res = await axios.put(
        `${serverUrl}/api/orders/${cancelTarget.orderId}/cancel`,
        { reason: cancelReason.trim() || "Cancelled by customer" },
        { withCredentials: true }
      );

      if (res.data?.ok || res.status === 200) {
        setHistory((prev) =>
          prev.map((o) =>
            String(o.orderId) === String(cancelTarget.orderId)
              ? {
                  ...o,
                  orderStatus: "Cancelled",
                  cancelReason: cancelReason.trim() || "Cancelled by customer",
                  cancelAt: new Date().toISOString(),
                }
              : o
          )
        );
        showToast("Order cancelled successfully", "success");
        setCancelTarget(null);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message || "Unable to cancel this order";
      showToast(msg, "error");
    } finally {
      setIsCancelling(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [serverUrl]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <BrandLoader size="lg" message="Loading your order history..." />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 transition-theme">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4 pb-5 sm:pb-6 mb-6 sm:mb-8 border-b border-brand-border dark:border-brand-dark-border">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-brand-orange font-semibold">
            Past Transactions
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl font-extrabold text-brand-text dark:text-brand-bg tracking-tight mt-1">
            Order History
          </h1>
        </div>
        <span className="text-xs font-mono text-brand-muted">
          {history.length} {history.length === 1 ? "order recorded" : "orders recorded"}
        </span>
      </div>

      {history.length === 0 ? (
        <div className="max-w-md mx-auto text-center py-16">
          <div className="w-16 h-16 rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border flex items-center justify-center text-brand-muted mx-auto mb-4">
            <Package size={28} />
          </div>
          <h3 className="font-heading text-xl font-bold text-brand-text dark:text-brand-bg mb-2">
            No Orders Placed Yet
          </h3>
          <p className="text-xs text-brand-muted mb-6 leading-relaxed">
            When you purchase items on LumGrid, your delivery timelines and receipt details will appear here.
          </p>
          <Link to="/products">
            <Button variant="primary">Start Exploring</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {history.map((order, index) => {
            const status = calculateOrderStatus(order);
            const orderTotal = (order.products || []).reduce(
              (sum, p) => sum + (p.price || 0) * (p.quantity || 1),
              0
            );
            const canCancel = status === "Processing" || status === "Pending";

            return (
              <motion.div
                key={order.orderId || index}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="rounded-2xl bg-brand-surface dark:bg-brand-dark-card border border-brand-border dark:border-brand-dark-border p-4 sm:p-6 shadow-sm"
              >
                {/* Order Top Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-brand-border dark:border-brand-dark-border">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                    <span className="font-mono text-xs uppercase tracking-wider text-brand-muted">
                      Order ID:
                    </span>
                    <span className="font-mono font-bold text-xs sm:text-sm text-brand-text dark:text-brand-bg break-all sm:break-normal">
                      {order.orderId}
                    </span>
                    <span className="text-brand-muted text-xs">•</span>
                    <span className="text-xs font-mono text-brand-muted">
                      {order.orderDate ? new Date(order.orderDate).toLocaleDateString() : "Recent"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {getStatusBadge(status)}
                    <span className="font-mono text-lg font-bold text-brand-text dark:text-brand-bg">
                      {formatInr(orderTotal)}
                    </span>
                  </div>
                </div>

                {/* Products List */}
                <div className="py-4 space-y-3">
                  {(order.products || []).map((p, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-4 py-2 border-b border-brand-border/40 dark:border-brand-dark-border/40 last:border-b-0"
                    >
                      <img
                        src={p.picture || "/placeholder.png"}
                        alt={p.name}
                        onClick={() => p.product && navigate(`/product/${p.product}`)}
                        className="w-14 h-14 rounded-xl object-cover bg-brand-border/20 border border-brand-border dark:border-brand-dark-border cursor-pointer flex-shrink-0 hover:opacity-80 transition-opacity"
                      />
                      <div className="flex-1 min-w-0">
                        <h4
                          onClick={() => p.product && navigate(`/product/${p.product}`)}
                          className="font-heading text-sm font-bold text-brand-text dark:text-brand-bg truncate cursor-pointer hover:text-brand-orange transition-colors"
                        >
                          {p.name}
                        </h4>
                        <div className="font-mono text-xs text-brand-muted mt-0.5">
                          Qty: {p.quantity} × {formatInr(p.price)}
                        </div>
                      </div>
                      <div className="font-mono text-sm font-semibold text-brand-text dark:text-brand-bg text-right">
                        {formatInr((p.price || 0) * (p.quantity || 1))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order Footer Info (Address, Payment, Delivery) */}
                <div className="pt-4 border-t border-brand-border dark:border-brand-dark-border grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Delivery Timeline */}
                  <div>
                    <span className="font-mono uppercase tracking-wider text-brand-muted block mb-1">
                      {status === "Delivered"
                        ? "Delivered On"
                        : status === "Cancelled"
                        ? "Order Status"
                        : "Estimated Delivery"}
                    </span>
                    <p className="font-semibold text-brand-text dark:text-brand-bg">
                      {status === "Cancelled"
                        ? `Cancelled${order.cancelReason ? ` — ${order.cancelReason}` : ""}`
                        : order.deliveryDate
                        ? new Date(order.deliveryDate).toLocaleDateString(undefined, {
                            weekday: "short",
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })
                        : "Within 5-7 business days"}
                    </p>
                  </div>

                  {/* Payment Details */}
                  <div>
                    <span className="font-mono uppercase tracking-wider text-brand-muted block mb-1">
                      Payment Mode
                    </span>
                    <p className="font-semibold text-brand-text dark:text-brand-bg">
                      {order.paymentMode === "Online" ? "Razorpay Gateway" : "Cash on Delivery (COD)"}
                    </p>
                    {order.paymentId && order.paymentId.length > 10 && (
                      <span className="font-mono text-[11px] text-brand-muted block mt-0.5 break-all">
                        Ref: {order.paymentId}
                      </span>
                    )}
                  </div>

                  {/* Shipping Destination */}
                  {order.shippingAddress && (
                    <div>
                      <span className="font-mono uppercase tracking-wider text-brand-muted block mb-1">
                        Destination
                      </span>
                      <p className="text-brand-text dark:text-brand-bg break-words">
                        {order.shippingAddress.street}, {order.shippingAddress.city},{" "}
                        {order.shippingAddress.state} - {order.shippingAddress.pincode}
                      </p>
                    </div>
                  )}
                </div>

                {/* Order Action & Cancellation Rules Bar */}
                <div className="mt-4 pt-4 border-t border-brand-border/60 dark:border-brand-dark-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {canCancel && (
                    <>
                      <span className="text-xs text-brand-muted flex items-center gap-1.5">
                        <Info size={14} className="text-brand-orange shrink-0" />
                        <span>Eligible for cancellation until shipped.</span>
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setCancelReason(CANCEL_REASONS[0]);
                          setCancelTarget(order);
                        }}
                        className="w-full sm:w-auto text-xs font-semibold border-rose-300 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <XCircle size={14} className="mr-1.5" />
                        Cancel Order
                      </Button>
                    </>
                  )}

                  {status === "Shipped" && (
                    <div className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-brand-orange/10 border border-brand-orange/25 text-xs text-brand-text dark:text-brand-bg">
                      <Truck size={15} className="text-brand-orange shrink-0" />
                      <span>
                        <strong>In Transit:</strong> This order has already been shipped and{" "}
                        <strong>cannot be cancelled after shipping</strong>.
                      </span>
                    </div>
                  )}

                  {status === "Delivered" && (
                    <div className="w-full flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 size={15} className="shrink-0" />
                      <span>Package delivered successfully.</span>
                    </div>
                  )}

                  {status === "Cancelled" && (
                    <div className="w-full flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 font-medium">
                      <XCircle size={15} className="shrink-0" />
                      <span>
                        Order cancelled.{" "}
                        {order.paymentMode === "Online"
                          ? "Online payment refunds process within 5–7 business days."
                          : "No payment collected."}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Order Cancellation Confirmation Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => !isCancelling && setCancelTarget(null)}
        title="Cancel Order"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-300">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Cancel Order #{cancelTarget?.orderId}?
              </p>
              <p className="mt-0.5 opacity-90">
                This action is immediate and cannot be undone once confirmed.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase tracking-wider text-brand-muted font-semibold">
              Reason for Cancellation
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CANCEL_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setCancelReason(r)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors ${
                    cancelReason === r
                      ? "bg-brand-orange text-white border-brand-orange font-semibold"
                      : "bg-brand-bg dark:bg-brand-dark border-brand-border dark:border-brand-dark-border text-brand-text dark:text-brand-bg"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Or specify another reason..."
              className="w-full mt-2 px-3 py-2 text-xs rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg dark:bg-brand-dark text-brand-text dark:text-brand-bg focus:outline-none focus:border-brand-orange"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelTarget(null)}
              disabled={isCancelling}
              className="flex-1 text-xs"
            >
              Keep Order
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleConfirmCancel}
              disabled={isCancelling}
              className="flex-1 text-xs font-semibold"
            >
              {isCancelling ? "Cancelling..." : "Confirm Cancellation"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default History;
