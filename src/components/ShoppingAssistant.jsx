import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronRight,
  Compass,
  Copy,
  ExternalLink,
  Heart,
  Layers,
  Maximize2,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatLocationPath, isAuthRoute } from "../utils/authRedirect.js";
import "./shopping-assistant.css";

const button =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark-card px-3 py-1.5 text-xs font-semibold text-brand-text dark:text-brand-bg hover:border-brand-orange/60 hover:text-brand-orange transition-colors disabled:opacity-45 disabled:pointer-events-none";
const primaryActionButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-orange px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e85a27] transition-colors disabled:opacity-45 disabled:pointer-events-none";
const field =
  "lum-pref-input w-full rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark px-3 py-2 text-xs text-brand-text dark:text-brand-bg placeholder:text-brand-muted focus:outline-none focus:border-brand-orange transition-colors";

const prompts = [
  { icon: Search, label: "Find white shirts", query: "Do you have white shirts?" },
  { icon: Layers, label: "Browse categories", query: "How many categories are there?" },
  { icon: Compass, label: "Page info directory", query: "Show me the page directory" },
  { icon: Package, label: "Track an order", query: "Where is my latest order?" },
];

const logo = "/lum-mark.png";
const fallbackLogo = "/favicon.svg";

const toolLabels = {
  search_products: "Searching the product catalog",
  get_categories: "Checking live product categories",
  get_store_guide: "Loading store guide & page directory",
  compare_products: "Comparing product specs",
  optimize_budget: "Optimizing your budget",
  build_shopping_bundle: "Checking bundle prices & availability",
  track_order: "Looking up your order status",
  search_policies: "Searching store policies",
};

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const price = (value) => (value == null ? "Unavailable" : inr.format(value));
const productLink = (item) => "/product/" + item._id;
const title = (value) => value.replaceAll("_", " ");

function BrandMark({ className, alt = "" }) {
  return (
    <img
      src={logo}
      alt={alt}
      className={className}
      onError={(event) => {
        if (event.currentTarget.dataset.fallbackApplied) return;
        event.currentTarget.dataset.fallbackApplied = "1";
        event.currentTarget.src = fallbackLogo;
      }}
    />
  );
}

function renderInlineFormatting(text, keyPrefix) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-brand-text dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="rounded bg-black/5 dark:bg-white/10 px-1 py-0.5 font-mono text-[0.78em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{token}</span>;
  });
}

function FormattedText({ text }) {
  const lines = String(text || "").split("\n");
  const blocks = [];
  let listItems = [];
  let listOrdered = false;

  const flushList = (keyBase) => {
    if (!listItems.length) return;
    const Tag = listOrdered ? "ol" : "ul";
    blocks.push(
      <Tag
        key={`list-${keyBase}`}
        className={`space-y-1 pl-4 ${listOrdered ? "list-decimal" : "list-disc"} marker:text-brand-orange`}
      >
        {listItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {renderInlineFormatting(item, `${keyBase}-${idx}`)}
          </li>
        ))}
      </Tag>
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);

    if (bulletMatch) {
      if (listItems.length && listOrdered) flushList(index);
      listOrdered = false;
      listItems.push(bulletMatch[1]);
    } else if (orderedMatch) {
      if (listItems.length && !listOrdered) flushList(index);
      listOrdered = true;
      listItems.push(orderedMatch[1]);
    } else {
      flushList(index);
      if (!trimmed) {
        if (blocks.length) {
          blocks.push(<div key={`gap-${index}`} className="h-1.5" />);
        }
      } else {
        blocks.push(
          <p key={`p-${index}`} className="leading-relaxed break-words">
            {renderInlineFormatting(rawLine, `p-${index}`)}
          </p>
        );
      }
    }
  });
  flushList("end");

  return <div className="space-y-1.5">{blocks}</div>;
}

async function request(base, path, options = {}) {
  const response = await fetch(base + path, {
    credentials: "include",
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!response.ok) {
    throw new Error((await response.json().catch(() => ({}))).message || "The request could not complete.");
  }
  return response;
}

async function readEvents(response, receive) {
  if (!response.body) throw new Error("Streaming is unavailable.");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let terminal = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      const frames = buffer.split("\n\n");
      buffer = frames.pop();
      for (const frame of frames) {
        const name = frame.match(/^event: (.+)$/m)?.[1];
        const data = frame.match(/^data: (.+)$/m)?.[1];
        if (!name || !data) continue;
        if (name === "run.completed" || name === "run.failed") terminal = true;
        receive(name, JSON.parse(data));
      }
    }
  } finally {
    reader.releaseLock();
  }
  if (!terminal) throw new Error("The connection ended before the request completed.");
}

function ProductRows({ items, showDescription = false }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item._id}
          className="group rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/50 dark:bg-brand-dark/60 p-2.5 hover:border-brand-orange/60 transition-colors"
        >
          <Link className="flex items-center gap-3" to={productLink(item)}>
            {item.images?.[0]?.match(/^https?:\/\//i) ? (
              <img
                alt=""
                src={item.images[0]}
                loading="lazy"
                className="h-12 w-12 shrink-0 rounded-lg object-cover border border-brand-border/60 dark:border-brand-dark-border"
              />
            ) : (
              <div className="h-12 w-12 shrink-0 rounded-lg bg-brand-border/40 dark:bg-brand-dark-card flex items-center justify-center text-brand-muted">
                <ShoppingBag size={16} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-xs sm:text-[13px] text-brand-text dark:text-brand-bg line-clamp-2 group-hover:text-brand-orange transition-colors">
                {item.name}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-brand-muted dark:text-brand-dark-muted">
                {item.brand && <span>{item.brand}</span>}
                {item.brand && <span>·</span>}
                <span
                  className={
                    item.stock > 0
                      ? "text-emerald-600 dark:text-emerald-400 font-medium"
                      : "text-red-500 dark:text-red-400 font-medium"
                  }
                >
                  {item.stock > 0 ? "In stock" : "Out of stock"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <strong className="font-mono text-xs sm:text-[13px] font-bold tabular-nums text-brand-text dark:text-brand-bg">
                {price(item.price)}
              </strong>
              <ChevronRight size={14} className="text-brand-muted group-hover:text-brand-orange transition-colors" />
            </div>
          </Link>
          {showDescription && item.description && (
            <p className="mt-2 text-xs text-brand-muted dark:text-brand-dark-muted leading-relaxed">
              {item.description.slice(0, 140)}
              {item.description.length > 140 && "…"}
            </p>
          )}
          {item.specifications && Object.keys(item.specifications).length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {Object.entries(item.specifications)
                .slice(0, 2)
                .map(([key, value]) => (
                  <span
                    key={key}
                    className="rounded-md bg-brand-surface dark:bg-brand-dark-card border border-brand-border/70 dark:border-brand-dark-border px-1.5 py-0.5 text-[10px] font-mono text-brand-muted dark:text-brand-dark-muted"
                  >
                    {key}: {value}
                  </span>
                ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function SavedAddresses({ count }) {
  const { serverUrl } = useAuth();
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    if (rows) {
      setRows(null);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await request(serverUrl, "/api/user/address");
      setRows(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/50 dark:bg-brand-dark/50 p-3 space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-brand-text dark:text-brand-bg">Saved addresses ({count})</h3>
        {count > 0 && (
          <button
            type="button"
            className={button}
            onClick={toggle}
            disabled={loading}
            aria-expanded={Boolean(rows)}
          >
            {rows ? "Hide" : loading ? "Loading…" : "View all"}
          </button>
        )}
      </div>
      {rows?.length === 0 && <p className="text-brand-muted">No saved addresses found.</p>}
      {rows?.map((address) => (
        <address
          key={address._id}
          className="not-italic rounded-lg border border-brand-border/70 dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark-card p-2.5 leading-relaxed"
        >
          <span className="font-semibold text-brand-text dark:text-brand-bg">{address.name}</span>
          <br />
          {address.street}
          <br />
          {[address.city, address.state, address.pincode].filter(Boolean).join(", ")}
        </address>
      ))}
      {error && (
        <p role="alert" className="text-red-500">
          {error}
        </p>
      )}
      <Link to="/profile" className="inline-flex items-center gap-1 font-semibold text-brand-orange hover:underline">
        Manage addresses in profile <ChevronRight size={13} />
      </Link>
    </div>
  );
}

function getOrderStatusStyle(status = "") {
  const s = status.toLowerCase();
  if (s.includes("deliver")) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
  if (s.includes("cancel")) return "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30";
  if (s.includes("ship")) return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
  return "bg-brand-orange/15 text-brand-orange border-brand-orange/30";
}

function Result({ component, selectPrompt }) {
  const { type, data } = component;

  if (type === "products") return <ProductRows items={data} />;

  if (type === "account") {
    return (
      <div className="rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/50 dark:bg-brand-dark/50 p-3 space-y-1 text-xs">
        <p className="font-semibold text-brand-text dark:text-brand-bg">{data.name}</p>
        <p className="text-brand-muted dark:text-brand-dark-muted">{data.email}</p>
        <Link to="/profile" className="inline-flex items-center gap-1 pt-1 font-semibold text-brand-orange hover:underline">
          Open your profile <ChevronRight size={13} />
        </Link>
      </div>
    );
  }

  if (type === "addresses") return <SavedAddresses count={data.count} />;

  if (type === "bundle") {
    return (
      <div className="rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/40 dark:bg-brand-dark/40 p-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-brand-text dark:text-brand-bg">
            Shopping bundle
          </h3>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-semibold ${
              data.compatibility === "verified"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "bg-black/5 dark:bg-white/10 text-brand-muted"
            }`}
          >
            {data.compatibility === "verified" ? "Verified match" : "Unverified match"}
          </span>
        </div>
        <ProductRows items={data.products} />
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div>
            <span className="text-brand-muted">Total </span>
            <strong className="font-mono font-bold tabular-nums">{price(data.total)}</strong>
            <span className="text-brand-muted"> · Remaining </span>
            <strong className="font-mono font-semibold tabular-nums">{price(data.remaining)}</strong>
          </div>
          <button
            type="button"
            className={primaryActionButton}
            onClick={() => selectPrompt("Add all the products in this bundle to my cart.")}
          >
            Add bundle to cart
          </button>
        </div>
      </div>
    );
  }

  if (type === "comparison") {
    const keys = [...new Set(data.flatMap((item) => Object.keys(item.specifications || {})))];
    return (
      <div className="overflow-x-auto rounded-xl border border-brand-border dark:border-brand-dark-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-brand-bg dark:bg-brand-dark">
            <tr>
              <th className="p-2.5 font-mono text-[11px] uppercase tracking-wider text-brand-muted">Spec</th>
              {data.map((item) => (
                <th className="p-2.5 font-semibold" key={item._id}>
                  <Link className="hover:text-brand-orange underline-offset-2 hover:underline" to={productLink(item)}>
                    {item.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border dark:divide-brand-dark-border">
            <tr>
              <th className="p-2.5 font-medium text-brand-muted">Price</th>
              {data.map((item) => (
                <td className="p-2.5 font-mono font-semibold tabular-nums" key={item._id}>
                  {price(item.price)}
                </td>
              ))}
            </tr>
            {keys.map((key) => (
              <tr key={key}>
                <th className="p-2.5 font-medium text-brand-muted">{key}</th>
                {data.map((item) => (
                  <td className="p-2.5" key={item._id}>
                    {item.specifications?.[key] || "Unavailable"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (type === "orders") {
    return (
      <div className="space-y-2.5">
        {data.length ? (
          data.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/50 dark:bg-brand-dark/50 p-3 text-xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-semibold uppercase ${getOrderStatusStyle(order.status)}`}>
                  {order.status}
                </span>
                <strong className="font-mono text-sm font-bold tabular-nums">{price(order.total)}</strong>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-brand-muted dark:text-brand-dark-muted">
                <p>
                  Order <span className="font-mono text-brand-text dark:text-brand-bg">#{String(order.id).slice(-8)}</span>
                </p>
                <p>Placed {new Date(order.createdAt).toLocaleDateString()}</p>
                {order.deliveryDate && <p>Delivery {new Date(order.deliveryDate).toLocaleDateString()}</p>}
                {order.carrier && <p>Carrier {order.carrier}</p>}
                {order.trackingId && <p className="sm:col-span-2 font-mono">Tracking: {order.trackingId}</p>}
              </div>
            </div>
          ))
        ) : (
          <p className="text-xs text-brand-muted">No matching orders found.</p>
        )}
        <Link to="/history" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange hover:underline">
          View order history <ChevronRight size={13} />
        </Link>
      </div>
    );
  }

  if (type === "policies") {
    return (
      <div className="space-y-2">
        {data.map((policy, index) => (
          <blockquote
            key={index}
            className="rounded-r-xl border-l-2 border-brand-orange bg-brand-bg/60 dark:bg-brand-dark/60 px-3 py-2 text-xs space-y-1"
          >
            <p className="leading-relaxed">{policy.excerpt}</p>
            <cite className="block not-italic text-[11px] font-mono text-brand-muted">
              {policy.source?.match(/^https?:\/\//i) ? (
                <a href={policy.source} className="text-brand-orange hover:underline" target="_blank" rel="noreferrer">
                  {policy.title}
                </a>
              ) : (
                policy.title
              )}{" "}
              · {policy.version}
            </cite>
          </blockquote>
        ))}
      </div>
    );
  }

  if (type === "cart" || type === "wishlist") {
    return (
      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-brand-text dark:text-brand-bg">
            {type === "cart" ? "Current cart" : "Your wishlist"}
          </h3>
          <Link className="inline-flex items-center gap-0.5 font-semibold text-brand-orange hover:underline" to={type === "cart" ? "/cart" : "/wishlist"}>
            Open {type} <ChevronRight size={13} />
          </Link>
        </div>
        {!data.items.length && <p className="text-brand-muted">Empty</p>}
        {data.items
          .filter((item) => !data.details?.some((product) => product._id === item.id) || type === "cart")
          .map((item) => (
            <p key={item.id} className="text-brand-muted dark:text-brand-dark-muted">
              {item.quantity} × <span className="text-brand-text dark:text-brand-bg font-medium">{item.name || "Saved product"}</span> ·{" "}
              <span className="font-mono tabular-nums">{price(item.price)}</span>
              {!item.available && " · Unavailable"}
            </p>
          ))}
        {Boolean(data.details?.length) && <ProductRows items={data.details} showDescription />}
        {type === "cart" && (
          <p className="pt-1 font-semibold">
            Cart total: <span className="font-mono tabular-nums">{price(data.total)}</span>
          </p>
        )}
      </div>
    );
  }

  if (type === "budget") {
    return (
      <div className="inline-flex flex-wrap items-center gap-3 rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/50 dark:bg-brand-dark/50 px-3 py-2 text-xs">
        <span>
          Total <strong className="font-mono tabular-nums">{price(data.total)}</strong>
        </span>
        <span className="text-brand-muted">·</span>
        <span>
          Remaining <strong className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{price(data.remaining)}</strong>
        </span>
      </div>
    );
  }

  if (type === "compatibility") {
    return (
      <ul className="space-y-1 text-xs">
        {data.checks.map((check, index) => (
          <li key={index} className="flex items-center justify-between gap-2 rounded-lg bg-brand-bg/50 dark:bg-brand-dark/50 px-2.5 py-1.5">
            <span>
              {check.leftSpec} / {check.rightSpec}
            </span>
            <span className="font-mono font-semibold text-brand-orange">{check.status}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (type === "categories") {
    return (
      <div className="rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/50 dark:bg-brand-dark/50 p-3 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-heading font-bold text-brand-text dark:text-brand-bg">
            {data.totalCategories} Product Categories
          </span>
          <span className="font-mono text-[11px] text-brand-muted">
            {data.totalProducts} total items
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {data.categories.map((cat) => (
            <Link
              key={cat.name}
              to={`/products?category=${encodeURIComponent(cat.name)}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark-card px-2.5 py-1.5 font-medium text-brand-text dark:text-brand-bg hover:border-brand-orange hover:text-brand-orange transition-colors"
            >
              <span>{cat.name}</span>
              <span className="rounded bg-brand-bg dark:bg-brand-dark px-1.5 py-0.5 font-mono text-[10px] text-brand-muted">
                {cat.count}
              </span>
            </Link>
          ))}
        </div>
        <Link to="/products" className="inline-flex items-center gap-1 font-semibold text-brand-orange hover:underline">
          Browse full catalog <ChevronRight size={13} />
        </Link>
      </div>
    );
  }

  if (type === "guide") {
    return (
      <div className="rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/50 dark:bg-brand-dark/50 p-3 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <Compass size={15} className="text-brand-orange shrink-0" />
          <h3 className="font-heading font-bold text-brand-text dark:text-brand-bg">{data.title}</h3>
        </div>

        {Boolean(data.highlights?.length) && (
          <ul className="space-y-1 text-brand-muted dark:text-brand-dark-muted">
            {data.highlights.map((item, idx) => (
              <li key={idx} className="flex items-start gap-1.5 leading-relaxed">
                <Check size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        {Boolean(data.steps?.length) && (
          <ol className="space-y-1 pl-4 list-decimal marker:text-brand-orange text-brand-text dark:text-brand-bg">
            {data.steps.map((stepText, idx) => (
              <li key={idx} className="leading-relaxed">
                {stepText}
              </li>
            ))}
          </ol>
        )}

        {Boolean(data.pages?.length) && (
          <div className="space-y-1.5 pt-1 border-t border-brand-border/70 dark:border-brand-dark-border">
            <p className="font-mono text-[10px] uppercase tracking-wider text-brand-muted">
              Page Info Directory
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {data.pages.map((pg) => (
                <Link
                  key={pg.id}
                  to={pg.path}
                  className="group rounded-lg border border-brand-border dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark-card p-2 hover:border-brand-orange transition-colors"
                >
                  <div className="flex items-center justify-between gap-1 font-semibold text-brand-text dark:text-brand-bg group-hover:text-brand-orange">
                    <span className="truncate">{pg.title}</span>
                    <ExternalLink size={11} className="shrink-0 opacity-70" />
                  </div>
                  <p className="mt-0.5 text-[10px] text-brand-muted dark:text-brand-dark-muted line-clamp-2">
                    {pg.summary}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

function Preferences({ api, onClose }) {
  const [brands, setBrands] = useState("");
  const [categories, setCategories] = useState("");
  const [rejected, setRejected] = useState("");
  const [budget, setBudget] = useState("");
  const [allowInference, setAllowInference] = useState(false);
  const [inferred, setInferred] = useState({});
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    api("/preferences")
      .then((res) => res.json())
      .then(({ explicit, inferred: suggestions }) => {
        if (!live) return;
        setBrands(explicit.preferredBrands?.join(", ") || "");
        setCategories(explicit.preferredCategories?.join(", ") || "");
        setRejected(explicit.rejectedBrands?.join(", ") || "");
        setBudget(explicit.typicalBudget ?? "");
        setAllowInference(explicit.allowInference === true);
        setInferred(suggestions || {});
      })
      .catch((error) => {
        if (live) setStatus(error.message);
      });
    return () => {
      live = false;
    };
  }, [api]);

  async function save(remove = false) {
    const split = (value) => value.split(",").map((item) => item.trim()).filter(Boolean);
    setStatus("");
    setSaving(true);
    try {
      const response = await api(
        "/preferences",
        remove
          ? { method: "DELETE" }
          : {
              method: "PATCH",
              body: JSON.stringify({
                preferredBrands: split(brands),
                preferredCategories: split(categories),
                rejectedBrands: split(rejected),
                typicalBudget: budget === "" ? null : Number(budget),
                allowInference,
              }),
            }
      );
      if (remove) {
        setBrands("");
        setCategories("");
        setRejected("");
        setBudget("");
        setAllowInference(false);
        setInferred({});
      } else {
        setInferred((await response.json()).inferred || {});
      }
      setStatus(remove ? "Preferences cleared." : "Preferences saved.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="rounded-2xl border border-brand-border dark:border-brand-dark-border bg-brand-surface dark:bg-brand-dark-card p-4 shadow-sm space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-brand-border dark:border-brand-dark-border">
        <div>
          <h3 className="font-heading text-sm font-bold text-brand-text dark:text-brand-bg">Shopping Preferences</h3>
          <p className="text-[11px] text-brand-muted">Personalize Lum recommendations</p>
        </div>
        <button type="button" onClick={onClose} className="lum-icon-control" aria-label="Close preferences">
          <X size={15} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label className="space-y-1 text-xs font-medium text-brand-text dark:text-brand-bg">
          <span>Preferred brands</span>
          <input className={field} value={brands} onChange={(event) => setBrands(event.target.value)} placeholder="e.g. LumGrid, Studio" />
        </label>
        <label className="space-y-1 text-xs font-medium text-brand-text dark:text-brand-bg">
          <span>Preferred categories</span>
          <input className={field} value={categories} onChange={(event) => setCategories(event.target.value)} placeholder="e.g. shirts, trousers" />
        </label>
        <label className="space-y-1 text-xs font-medium text-brand-text dark:text-brand-bg">
          <span>Brands to avoid</span>
          <input className={field} value={rejected} onChange={(event) => setRejected(event.target.value)} placeholder="Comma-separated" />
        </label>
        <label className="space-y-1 text-xs font-medium text-brand-text dark:text-brand-bg">
          <span>Typical budget (INR)</span>
          <input
            className={field}
            type="number"
            min="0"
            max="100000000"
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
            placeholder="e.g. 2500"
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-xs text-brand-text dark:text-brand-bg cursor-pointer">
        <input
          type="checkbox"
          className="accent-brand-orange rounded"
          checked={allowInference}
          onChange={(event) => setAllowInference(event.target.checked)}
        />
        <span>Learn preferences from confirmed additions</span>
      </label>

      {allowInference && Boolean(inferred.preferredBrands?.length || inferred.preferredCategories?.length) && (
        <p className="text-[11px] text-brand-muted font-mono">
          Learned: {[...(inferred.preferredBrands || []), ...(inferred.preferredCategories || [])].join(", ")}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button type="submit" disabled={saving} className={primaryActionButton}>
          {saving ? "Saving…" : "Save preferences"}
        </button>
        <button type="button" disabled={saving} className={button} onClick={() => save(true)}>
          Clear all
        </button>
        {status && (
          <p role="status" className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {status}
          </p>
        )}
      </div>
    </form>
  );
}

function Chat({ onClose }) {
  const { serverUrl, user, isAuthenticated, setCartItems, setWishlistItems } = useAuth();
  const location = useLocation();
  const api = useCallback((path, options) => request(serverUrl + "/api/ai", path, options), [serverUrl]);
  const [conversations, setConversations] = useState([]);
  const [moreConversations, setMoreConversations] = useState(false);
  const [conversation, setConversation] = useState("");
  const [messages, setMessages] = useState([]);
  const [moreMessages, setMoreMessages] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(isAuthenticated);
  const [activity, setActivity] = useState("");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(null);
  const [feedback, setFeedback] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [preferences, setPreferences] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState("");
  const [quota, setQuota] = useState(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const controller = useRef(null);
  const submitting = useRef(false);
  const run = useRef(null);
  const thread = useRef(null);
  const composer = useRef(null);
  const maxLength = quota?.maxLength ?? 50;
  const limitReached = quota?.remaining === 0;
  const firstName = user?.name?.trim().split(/\s+/)[0];

  const currentPath = formatLocationPath(location);
  const authReturnFrom = currentPath && !isAuthRoute(currentPath) ? currentPath : "/";

  const refresh = useCallback(async () => {
    const rows = await (await api("/conversations")).json();
    setConversations(rows);
    setMoreConversations(rows.length === 30);
  }, [api]);

  const refreshQuota = useCallback(async () => {
    setQuota(await (await api("/quota")).json());
  }, [api]);

  useEffect(() => {
    if (isAuthenticated) void refreshQuota().catch(() => {});
  }, [isAuthenticated, refreshQuota]);

  useEffect(() => {
    if (!quota?.resetAt) return;
    const timeout = setTimeout(
      () => void refreshQuota().catch(() => {}),
      Math.max(0, Date.parse(quota.resetAt) - Date.now()) + 250
    );
    return () => clearTimeout(timeout);
  }, [quota?.resetAt, refreshQuota]);

  useEffect(() => {
    let live = true;
    if (!isAuthenticated) return;
    api("/conversations")
      .then((res) => res.json())
      .then((rows) => {
        if (live) {
          setConversations(rows);
          setMoreConversations(rows.length === 30);
        }
      })
      .catch((err) => {
        if (live) setError(err.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [api, isAuthenticated]);

  useEffect(() => () => controller.current?.abort(), []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2600);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!confirmDelete) return;
    const timer = setTimeout(() => setConfirmDelete(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmDelete]);

  useEffect(() => {
    const el = composer.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [input]);

  useEffect(() => {
    if (thread.current && (messages.length || activity)) {
      thread.current.scrollTop = thread.current.scrollHeight;
      setShowScrollBottom(false);
    }
  }, [messages, activity]);

  const handleThreadScroll = () => {
    const el = thread.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 140);
  };

  async function select(id) {
    setError("");
    setRetry(null);
    setConfirmDelete(false);
    setConversation(id);
    setMessages([]);
    setMoreMessages(false);
    if (!id) return;
    setLoading(true);
    try {
      const rows = await (await api("/conversations/" + id + "/messages")).json();
      setMessages(rows);
      setMoreMessages(rows.length === 40);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadOlder(type) {
    setLoading(true);
    setError("");
    try {
      if (type === "conversations") {
        const rows = await (await api("/conversations?before=" + conversations.at(-1)._id)).json();
        setConversations((previous) => [...previous, ...rows]);
        setMoreConversations(rows.length === 30);
      } else {
        const rows = await (await api("/conversations/" + conversation + "/messages?before=" + messages[0]._id)).json();
        setMessages((previous) => [...rows, ...previous]);
        setMoreMessages(rows.length === 40);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function removeConversation() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setConfirmDelete(false);
    setLoading(true);
    try {
      await api("/conversations/" + conversation, { method: "DELETE" });
      await select("");
      await refresh();
      setNotice("Conversation deleted.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function upsertReply(id, change) {
    setMessages((previous) => {
      const found = previous.find((row) => row.runId === id && row.role === "assistant");
      if (!found) return [...previous, { runId: id, role: "assistant", body: change({ text: "", components: [] }) }];
      return previous.map((row) => (row === found ? { ...row, body: change(row.body) } : row));
    });
  }

  async function refreshAccount(changed) {
    if (!changed) return;
    try {
      const rows = await (await request(serverUrl, "/api/user/" + changed)).json();
      (changed === "cart" ? setCartItems : setWishlistItems)(rows);
    } catch {
      setNotice("Open your cart or wishlist to refresh it.");
    }
  }

  async function stream(path, payload, id) {
    const current = new AbortController();
    controller.current = current;
    run.current = id;
    setBusy(true);
    setError("");
    setNotice("");
    setActivity("Connecting to Lum");
    let changed;
    try {
      const response = await api(path, {
        method: "POST",
        headers: { Accept: "text/event-stream" },
        body: JSON.stringify(payload),
        signal: current.signal,
      });
      await readEvents(response, (event, data) => {
        if (event === "status.updated") setActivity(data.label);
        if (event === "tool.started") setActivity(toolLabels[data.name] || "Running " + title(data.name));
        if (event === "message.delta") upsertReply(id, (body) => ({ ...body, text: body.text + data.text }));
        if (event === "component.created") upsertReply(id, (body) => ({ ...body, components: [...body.components, data] }));
        if (event === "approval.required") upsertReply(id, (body) => ({ ...body, pending: data }));
        if (event === "run.completed") {
          if (data.reply || data.text != null) {
            upsertReply(id, () => ({ ...(data.reply || data), pending: data.pending }));
          } else if (["running", "applying"].includes(data.status)) {
            throw new Error("The original request is still running.");
          }
          changed = data.changed;
        }
        if (event === "run.failed") {
          changed = data.changed;
          throw new Error(data.message);
        }
      });
      await refresh().catch(() => {});
      return true;
    } catch (err) {
      if (!current.signal.aborted) setError(err.message);
      return false;
    } finally {
      void refreshAccount(changed);
      controller.current = null;
      run.current = null;
      setBusy(false);
      setActivity("");
    }
  }

  async function send(value, previous) {
    const trimmed = value.trim();
    if (!trimmed || value.length > maxLength || busy || loading || submitting.current || controller.current || (limitReached && !previous)) {
      return;
    }
    submitting.current = true;
    try {
      let id = conversation;
      setInput("");
      setRetry(null);
      setError("");
      if (!id) {
        setLoading(true);
        try {
          const row = await (await api("/conversations", { method: "POST", body: "{}" })).json();
          id = row._id;
          setConversation(id);
          setConversations((rows) => [row, ...rows]);
        } catch (err) {
          setError(err.message);
          setInput(value);
          return;
        } finally {
          setLoading(false);
        }
      }
      const requestId = previous?.id || crypto.randomUUID();
      if (!previous) setMessages((rows) => [...rows, { role: "user", runId: requestId, body: { text: trimmed } }]);
      const ok = await stream("/chat/stream", { conversationId: id, requestId, message: trimmed }, requestId);
      if (!ok) setRetry({ text: trimmed, id: requestId });
    } finally {
      submitting.current = false;
      void refreshQuota().catch(() => {});
    }
  }

  async function stop() {
    const id = run.current;
    controller.current?.abort();
    if (id) await api("/runs/" + id + "/cancel", { method: "POST", body: "{}" }).catch(() => {});
  }

  async function decide(id, approved) {
    const path = "/runs/" + id + (approved ? "/approve" : "/reject");
    if (approved) {
      upsertReply(id, (body) => ({ ...body, text: "", components: [], pending: null }));
      await stream(path, {}, id);
    } else {
      setBusy(true);
      try {
        upsertReply(id, () => ({}));
        const result = await (await api(path, { method: "POST", body: "{}" })).json();
        upsertReply(id, () => result);
      } catch (err) {
        setError(err.message);
        await select(conversation);
        setError(err.message);
      } finally {
        setBusy(false);
      }
    }
  }

  async function vote(id, rating) {
    try {
      await api("/feedback", { method: "POST", body: JSON.stringify({ runId: id, rating }) });
      setFeedback((previous) => ({ ...previous, [id]: rating }));
    } catch (err) {
      setError(err.message);
    }
  }

  function selectPrompt(prompt) {
    if (!busy && !loading && !limitReached && prompt.length <= maxLength) {
      void send(prompt);
      return;
    }
    setInput(prompt.slice(0, maxLength));
    composer.current?.focus();
  }

  if (!isAuthenticated) {
    return (
      <div className="lum-welcome lum-welcome--guest">
        <BrandMark className="lum-welcome-mark" />
        <h2>Your personal LumGrid stylist & helper.</h2>
        <p>Sign in to search menswear finds, compare styles, revisit your wishlist, and track orders in real time.</p>
        <Link to="/login" state={{ fromLum: true, from: authReturnFrom }} className="lum-primary" onClick={onClose}>
          Sign in to chat <ArrowRight size={17} />
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="lum-toolbar">
        <select
          aria-label="Conversation history"
          className="lum-history"
          value={conversation}
          disabled={busy || loading}
          onChange={(event) => select(event.target.value)}
        >
          <option value="">New conversation</option>
          {conversations.map((row) => (
            <option key={row._id} value={row._id}>
              {row.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="lum-icon-control"
          title="Start a new chat"
          disabled={busy || loading}
          onClick={() => select("")}
          aria-label="New conversation"
        >
          <Plus size={16} />
        </button>

        {conversation && (
          <button
            type="button"
            className={`lum-icon-control ${confirmDelete ? "lum-icon-control--danger" : ""}`}
            title={confirmDelete ? "Click again to confirm delete" : "Delete conversation"}
            disabled={busy || loading}
            onClick={removeConversation}
            aria-label={confirmDelete ? "Confirm delete conversation" : "Delete conversation"}
          >
            {confirmDelete ? (
              <>
                <Check size={14} />
                <span>Delete?</span>
              </>
            ) : (
              <Trash2 size={15} />
            )}
          </button>
        )}

        <button
          type="button"
          className={`lum-icon-control ${preferences ? "lum-icon-control--active" : ""}`}
          title="Shopping preferences"
          aria-label="Shopping preferences"
          onClick={() => setPreferences((value) => !value)}
          aria-expanded={preferences}
        >
          <SlidersHorizontal size={15} />
        </button>

        {moreConversations && (
          <button type="button" className={button} disabled={busy || loading} onClick={() => loadOlder("conversations")}>
            Older
          </button>
        )}
      </div>

      <div className="lum-thread-wrap">
        <div ref={thread} onScroll={handleThreadScroll} className="lum-thread" aria-label="Shopping conversation">
          {preferences && <Preferences api={api} onClose={() => setPreferences(false)} />}

          {loading && !messages.length && (
            <div role="status" className="lum-typing">
              <span aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              Loading conversations…
            </div>
          )}

          {moreMessages && (
            <div className="text-center">
              <button type="button" className={button} disabled={busy || loading} onClick={() => loadOlder("messages")}>
                Load older messages
              </button>
            </div>
          )}

          {!messages.length && !loading && (
            <div className="lum-welcome">
              <BrandMark className="lum-welcome-mark" />
              <h2>
                {conversations.length ? "Welcome back" : "Hey"}
                {firstName ? `, ${firstName}` : ""}.
              </h2>
              <p>Ask Lum for curated picks, order updates, price checks, or cart help.</p>
              <div className="lum-starters">
                {prompts.map(({ icon: Icon, label, query }) => (
                  <button
                    type="button"
                    key={label}
                    disabled={busy || loading || limitReached}
                    onClick={() => selectPrompt(query)}
                  >
                    <span className="lum-starter-icon">
                      <Icon size={16} />
                    </span>
                    <span className="lum-starter-text">
                      <span className="lum-starter-title">{label}</span>
                      <span className="lum-starter-query">{query}</span>
                    </span>
                    <ArrowRight size={15} className="text-brand-muted" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(({ runId, role, body }) => (
            <article
              key={role + runId}
              className={role === "user" ? "lum-message lum-message--user" : "lum-message lum-message--assistant"}
            >
              {role === "assistant" && (
                <div className="lum-message-meta">
                  <span className="lum-message-meta-dot" aria-hidden="true" />
                  <span>Lum</span>
                </div>
              )}

              {body.text && (role === "assistant" ? <FormattedText text={body.text} /> : <p className="whitespace-pre-wrap break-words">{body.text}</p>)}

              {body.components?.map((component, index) => (
                <Result key={index} component={component} selectPrompt={selectPrompt} />
              ))}

              {body.pending && (
                <div className="rounded-xl border border-brand-orange/40 bg-brand-orange/5 dark:bg-brand-orange/10 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-brand-text dark:text-brand-bg">
                    <ShieldCheck size={16} className="text-brand-orange shrink-0" />
                    <span>Confirm {title(body.pending.tool)}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    {body.pending.rows.map((row) => {
                      const item = body.pending.products.find((product) => product._id === row.id);
                      return (
                        <p key={row.id} className="flex items-center justify-between gap-2">
                          <span>
                            <strong>{row.quantity} ×</strong> {item?.name || row.id}
                          </span>
                          {!body.pending.tool.startsWith("remove") && item && (
                            <span className="font-mono text-brand-muted tabular-nums">{price(item.price)}</span>
                          )}
                        </p>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" disabled={busy} className={primaryActionButton} onClick={() => decide(runId, true)}>
                      Confirm change
                    </button>
                    <button type="button" disabled={busy} className={button} onClick={() => decide(runId, false)}>
                      Decline
                    </button>
                  </div>
                </div>
              )}

              {role === "assistant" && body.text && !busy && (
                <div className="lum-message-actions">
                  <button
                    type="button"
                    className="lum-action-pill"
                    aria-label="Copy response"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          [body.text, ...(body.components || []).map((component) => JSON.stringify(component.data, null, 2))].join(
                            "\n\n"
                          )
                        );
                        setCopiedId(runId);
                        setTimeout(() => setCopiedId((prev) => (prev === runId ? null : prev)), 1800);
                      } catch {
                        setNotice("Clipboard unavailable.");
                      }
                    }}
                  >
                    {copiedId === runId ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    <span>{copiedId === runId ? "Copied" : "Copy"}</span>
                  </button>
                  <button
                    type="button"
                    className="lum-action-pill"
                    aria-label="Helpful"
                    aria-pressed={feedback[runId] === 1}
                    onClick={() => vote(runId, 1)}
                  >
                    <ThumbsUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="lum-action-pill"
                    aria-label="Not helpful"
                    aria-pressed={feedback[runId] === -1}
                    onClick={() => vote(runId, -1)}
                  >
                    <ThumbsDown size={13} />
                  </button>
                </div>
              )}
            </article>
          ))}

          {activity && (
            <div role="status" className="lum-typing">
              <span aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {activity}…
            </div>
          )}

          {notice && (
            <p
              role="status"
              className="rounded-lg bg-emerald-500/10 border border-emerald-500/25 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
            >
              {notice}
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-700 dark:text-red-300 space-y-2"
            >
              <p>{error}</p>
              {retry && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={button} onClick={() => send(retry.text, retry)}>
                    Reconnect
                  </button>
                  <button type="button" className={primaryActionButton} disabled={limitReached} onClick={() => send(retry.text)}>
                    Retry request
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {showScrollBottom && (
          <button
            type="button"
            className="lum-scroll-bottom"
            onClick={() => {
              if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
            }}
          >
            <ArrowDown size={13} /> Latest
          </button>
        )}
      </div>

      <form
        className="lum-compose"
        onSubmit={(event) => {
          event.preventDefault();
          void send(input);
        }}
      >
        <div className="lum-compose-box">
          <textarea
            ref={composer}
            rows={1}
            maxLength={maxLength}
            aria-label={`Ask Lum, up to ${maxLength} characters`}
            placeholder={limitReached ? "Daily chat limit reached" : "Ask Lum anything about products or orders…"}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                event.preventDefault();
                void send(input);
              }
            }}
          />
          {busy ? (
            <button type="button" className="lum-send" aria-label="Stop generation" title="Stop" onClick={stop}>
              <Square size={15} />
            </button>
          ) : (
            <button
              type="submit"
              className="lum-send"
              aria-label="Send message"
              title="Send"
              disabled={!input.trim() || loading || limitReached}
            >
              <ArrowUp size={18} />
            </button>
          )}
        </div>
        <div className="lum-compose-meta">
          <span aria-live="polite" className={limitReached ? "lum-quota-empty" : ""}>
            {quota?.unlimited
              ? "Unlimited chats"
              : quota
              ? `${quota.remaining} of ${quota.limit} left today`
              : "Checking allowance…"}
            {limitReached &&
              quota.resetAt &&
              ` · Resets ${new Date(quota.resetAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`}
          </span>
          <span className={input.length >= maxLength ? "lum-quota-empty" : ""}>
            {input.length}/{maxLength}
          </span>
        </div>
      </form>
    </>
  );
}

export function ShoppingAssistant({ page = false }) {
  const [open, setOpen] = useState(false);
  const [dismissedGreeting, setDismissedGreeting] = useState(null);
  const { pathname, state, key } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const showGreeting = isAuthenticated && state?.showLumGreeting === true && dismissedGreeting !== key;
  const firstName = user?.name?.trim().split(/\s+/)[0];
  const raisedClass =
    pathname === "/cart" || pathname === "/checkout"
      ? "lum-launcher-area--raised-lg"
      : pathname.startsWith("/product/")
      ? "lum-launcher-area--raised-md"
      : "";

  useEffect(() => {
    if (page || !open || typeof window === "undefined" || window.innerWidth > 640) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [page, open]);

  function openAssistant() {
    setDismissedGreeting(key);
    setOpen(true);
  }

  if (!page && (pathname === "/assistant" || pathname.startsWith("/admin/ai"))) return null;

  if (!page && !open) {
    return (
      <div className={`lum-launcher-area ${raisedClass}`}>
        {showGreeting && (
          <aside className="lum-greeting" aria-label="Greeting from Lum">
            <button type="button" className="lum-greeting-text" onClick={openAssistant}>
              <strong>Hey{firstName ? ` ${firstName}` : ""}!</strong>
              <span>What can I help you find today?</span>
            </button>
            <button
              type="button"
              className="lum-greeting-dismiss lum-icon-control"
              aria-label="Dismiss Lum greeting"
              onClick={() => setDismissedGreeting(key)}
            >
              <X size={14} />
            </button>
          </aside>
        )}
        <button type="button" onClick={openAssistant} className="lum-launcher" aria-label="Open Lum shopping assistant">
          <span className="lum-launcher-badge">
            <BrandMark />
            <span className="lum-launcher-dot" aria-hidden="true" />
          </span>
          <span>Ask Lum</span>
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Lum shopping assistant"
      className={`lum-panel ${page ? "lum-panel--page" : "lum-panel--floating"}`}
      onKeyDown={(event) => {
        if (!page && event.key === "Escape") setOpen(false);
      }}
    >
      <header className="lum-header">
        <div className="lum-header-mark-wrap">
          <BrandMark className="lum-header-mark" />
        </div>
        <div className="flex-1 min-w-0">
          <h1>Lum</h1>
          <div className="lum-header-subtitle">
            <span className="lum-header-status-dot" aria-hidden="true" />
            <span>LumGrid Shopping Assistant</span>
          </div>
        </div>
        {!page && (
          <div className="flex items-center gap-1.5">
            <Link
              to="/assistant"
              className="lum-icon-control"
              aria-label="Open full-page assistant"
              title="Expand to full page"
              onClick={() => setOpen(false)}
            >
              <Maximize2 size={15} />
            </Link>
            <button
              type="button"
              className="lum-icon-control"
              aria-label="Close assistant"
              title="Close (Esc)"
              onClick={() => setOpen(false)}
            >
              <X size={17} />
            </button>
          </div>
        )}
      </header>
      <Chat key={isAuthenticated ? user?._id || user?.email || "signed-in" : "guest"} onClose={() => setOpen(false)} />
    </section>
  );
}

export function AiMonitoring() {
  const { serverUrl, isAuthenticated } = useAuth();
  const location = useLocation();
  const [metrics, setMetrics] = useState(null);
  const [inspection, setInspection] = useState(null);
  const [error, setError] = useState("");
  const api = useCallback((path) => request(serverUrl + "/api/ai/admin", path), [serverUrl]);

  const load = useCallback(async () => {
    try {
      setMetrics(await (await api("/metrics")).json());
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [api]);

  useEffect(() => {
    if (isAuthenticated) void load();
  }, [isAuthenticated, load]);

  async function inspect(row) {
    try {
      setInspection(await (await api("/runs/" + row.userId + "/" + row.runId)).json());
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="mx-auto max-w-6xl space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-heading text-2xl font-semibold">AI monitoring</h1>
        {metrics && (
          <button type="button" className={button} onClick={load}>
            Refresh
          </button>
        )}
      </div>
      {!isAuthenticated && (
        <Link className="underline text-brand-orange" to="/login" state={{ from: formatLocationPath(location) }}>
          Sign in
        </Link>
      )}
      {error && <p role="alert">{error}</p>}
      {!metrics && !error && isAuthenticated && <p role="status">Loading monitoring data…</p>}
      {metrics && (
        <>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries({
              Conversations: metrics.conversations,
              Runs: metrics.totalRuns,
              "Runs sampled": metrics.sampleSize,
              "Average latency": metrics.averageMs,
              "P50 latency (ms)": metrics.p50,
              "P95 latency (ms)": metrics.p95,
              "First text (ms)": metrics.firstTokenMs,
              "Agent iterations": metrics.iterations,
              "Input tokens": metrics.inputTokens,
              "Output tokens": metrics.outputTokens,
              "Estimated model cost (USD)": metrics.estimatedUsd,
              ...metrics.statuses,
            }).map(([key, value]) => (
              <div className="rounded-lg border border-black/15 p-3 dark:border-white/20" key={key}>
                <dt className="text-sm">{key}</dt>
                <dd className="font-semibold">{value ?? "Unavailable"}</dd>
              </div>
            ))}
          </dl>
          <h2 className="text-lg font-semibold">Tools in the last seven days</h2>
          <ul className="space-y-1 text-sm">
            {metrics.tools.map((tool) => (
              <li key={tool._id}>
                {title(tool._id)} · {tool.successes}/{tool.calls} succeeded · {Math.round(tool.averageMs)} ms average · {tool.cacheHits} cache hits
              </li>
            ))}
          </ul>
          <p>
            Feedback · {metrics.feedback.map((row) => (row._id === 1 ? "Helpful " : "Not helpful ") + row.count).join(" · ") || "No feedback"}
          </p>
          <h2 className="text-lg font-semibold">Recent runs</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {metrics.recent.map((row) => (
              <li key={row.userId + row.runId}>
                <button type="button" className={button + " w-full break-all text-left"} onClick={() => inspect(row)}>
                  {row.runId} · {row.status}
                </button>
              </li>
            ))}
          </ul>
          {inspection && (
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Run inspection</h2>
              <p>
                {inspection.runId} · {inspection.status}
              </p>
              <p>Intents {inspection.intents.join(", ") || "Unavailable"}</p>
              <p>{inspection.request}</p>
              <p>
                Latency {inspection.latency ?? "Unavailable"} ms · Iterations {inspection.iterations ?? "Unavailable"}
              </p>
              <ul className="space-y-1 text-sm">
                {inspection.timeline.map((event) => (
                  <li key={event._id}>
                    {title(event.name)} · {event.ok ? "Succeeded" : "Failed"} · {event.elapsed} ms
                    {event.productIds.length ? " · Products " + event.productIds.join(", ") : ""}
                  </li>
                ))}
              </ul>
              <ul className="space-y-1 text-sm">
                {inspection.verification?.map((event, index) => (
                  <li key={index}>
                    {title(event.tool)} · {event.complete ? "Result available" : "No verified result"}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
