import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, RefObject } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  CaretDown,
  Check,
  MagnifyingGlass,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from "@phosphor-icons/react";
import {
  CART_KEY,
  COUNT_BY_CATEGORY,
  MAX_QTY,
  PRODUCTS,
  SHIPPING_FLAT,
  formatIDR,
} from "./data";
import type { CartLine, Category, Product } from "./data";

type CartFilter = "All" | Category;

type FieldKey =
  | "name"
  | "email"
  | "phone"
  | "address"
  | "city"
  | "province"
  | "postal";

type FormState = Record<FieldKey, string>;
type FormErrors = Partial<Record<FieldKey, string>>;

interface Order {
  id: string;
  total: number;
  count: number;
  name: string;
  email: string;
  city: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const PROVINCES = [
  "DKI Jakarta",
  "Banten",
  "Jawa Barat",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Sumatera Utara",
  "Sulawesi Selatan",
];

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  province: "",
  postal: "",
};

const STEP_TITLES = ["Contact", "Shipping", "Review"];

function useDialog(
  open: boolean,
  panelRef: RefObject<HTMLElement | null>,
  onClose: () => void,
) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const focusables = () =>
      Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) =>
          element.getClientRects().length > 0 &&
          element.getAttribute("aria-hidden") !== "true",
      );

    const first =
      panel.querySelector<HTMLElement>("[data-autofocus]") ??
      focusables()[0] ??
      panel;
    first.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      const active = document.activeElement;

      if (
        !event.shiftKey &&
        (active === lastItem || !panel.contains(active))
      ) {
        event.preventDefault();
        firstItem.focus();
      } else if (
        event.shiftKey &&
        (active === firstItem || active === panel || !panel.contains(active))
      ) {
        event.preventDefault();
        lastItem.focus();
      }
    };

    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      if (previous?.isConnected) previous.focus();
    };
  }, [open, panelRef]);
}

function loadCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const merged = new Map<string, number>();
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const { id, qty } = entry as { id?: unknown; qty?: unknown };
      if (
        typeof id !== "string" ||
        !PRODUCTS.some((product) => product.id === id) ||
        typeof qty !== "number" ||
        !Number.isFinite(qty) ||
        qty < 1
      ) {
        continue;
      }
      merged.set(
        id,
        Math.min(MAX_QTY, (merged.get(id) ?? 0) + Math.floor(qty)),
      );
    }
    return Array.from(merged, ([id, qty]) => ({ id, qty }));
  } catch {
    return [];
  }
}

function Poster({
  product,
  thumb = false,
}: {
  product: Product;
  thumb?: boolean;
}) {
  return (
    <div
      className={`poster poster--${product.theme}${
        thumb ? " poster--thumb" : ""
      }`}
      aria-hidden="true"
    >
      <span className="poster__micro">{product.micro}</span>
      <span className="poster__mark">{product.mark}</span>
      <span className="poster__meta">
        <span>KIOS EDITIONS</span>
        <span>{product.edition.toUpperCase()}</span>
      </span>
    </div>
  );
}

function Totals({
  subtotal,
  shipping,
  total,
}: {
  subtotal: number;
  shipping: number;
  total: number;
}) {
  return (
    <dl className="totals">
      <div>
        <dt>Subtotal</dt>
        <dd>{formatIDR(subtotal)}</dd>
      </div>
      <div>
        <dt>
          Shipping <span>flat, Indonesia</span>
        </dt>
        <dd>{formatIDR(shipping)}</dd>
      </div>
      <div className="totals__grand">
        <dt>Total</dt>
        <dd>{formatIDR(total)}</dd>
      </div>
    </dl>
  );
}

interface InputFieldProps {
  id: FieldKey;
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  register: (element: HTMLInputElement | null) => void;
  type?: "text" | "email" | "tel";
  inputMode?: "text" | "email" | "tel" | "numeric";
  autoComplete?: string;
  placeholder?: string;
  full?: boolean;
  initialFocus?: boolean;
}

function InputField({
  id,
  label,
  value,
  error,
  onChange,
  register,
  type = "text",
  inputMode,
  autoComplete,
  placeholder,
  full = false,
  initialFocus = false,
}: InputFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className={`field${full ? " field--full" : ""}`}>
      <label className="field__label" htmlFor={id}>
        {label} <span aria-hidden="true">*</span>
      </label>
      <input
        id={id}
        name={id}
        className="field__input"
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        ref={register}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        data-autofocus={initialFocus ? "" : undefined}
      />
      {error ? (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface CartDrawerProps {
  lines: { product: Product; qty: number }[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
  onClose: () => void;
  onChangeQty: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  onCheckout: () => void;
}

function CartDrawer({
  lines,
  count,
  subtotal,
  shipping,
  total,
  onClose,
  onChangeQty,
  onRemove,
  onCheckout,
}: CartDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const emptyActionRef = useRef<HTMLButtonElement>(null);
  const wasFilled = useRef(lines.length > 0);
  useDialog(true, panelRef, onClose);

  useEffect(() => {
    if (lines.length === 0 && wasFilled.current) {
      emptyActionRef.current?.focus();
    }
    wasFilled.current = lines.length > 0;
  }, [lines.length]);

  return (
    <div
      className="overlay overlay--cart"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        ref={panelRef}
        tabIndex={-1}
      >
        <header className="drawer__head">
          <div>
            <p className="overline">Your selection</p>
            <h2 id="cart-title">
              Cart <span className="drawer__count">({count})</span>
            </h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close cart"
            data-autofocus
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="drawer__empty">
            <div className="empty-frame" aria-hidden="true">
              <span />
              <span />
            </div>
            <h3>Nothing set aside yet.</h3>
            <p>
              The catalogue is open. Prints ship flat, objects ship boxed, and
              all prices here are samples.
            </p>
            <button
              type="button"
              className="button button--ink"
              onClick={onClose}
              ref={emptyActionRef}
            >
              Browse the catalogue
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <div className="drawer__body">
              <ul className="cart-list">
                {lines.map(({ product, qty }) => (
                  <li className="cart-item" key={product.id}>
                    <div className="cart-item__thumb">
                      <Poster product={product} thumb />
                    </div>
                    <div className="cart-item__info">
                      <div className="cart-item__top">
                        <h3>{product.name}</h3>
                        <span className="cart-item__line">
                          {formatIDR(product.price * qty)}
                        </span>
                      </div>
                      <p className="cart-item__meta">
                        {product.edition} · {formatIDR(product.price)} each
                      </p>
                      <div className="cart-item__bottom">
                        <div
                          className="qty"
                          role="group"
                          aria-label={`Quantity for ${product.name}`}
                        >
                          <button
                            type="button"
                            onClick={() => onChangeQty(product.id, -1)}
                            aria-label={`Decrease quantity of ${product.name}`}
                            aria-disabled={qty <= 1}
                          >
                            <Minus size={12} weight="bold" aria-hidden="true" />
                          </button>
                          <span aria-live="polite" aria-atomic="true">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onChangeQty(product.id, 1)}
                            aria-label={`Increase quantity of ${product.name}`}
                            aria-disabled={qty >= MAX_QTY}
                          >
                            <Plus size={12} weight="bold" aria-hidden="true" />
                          </button>
                        </div>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => onRemove(product.id)}
                          aria-label={`Remove ${product.name} from cart`}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="drawer__demo">
                Demo store — sample prices, no payment, nothing ships.
              </p>
            </div>

            <footer className="drawer__foot">
              <Totals
                subtotal={subtotal}
                shipping={shipping}
                total={total}
              />
              <button
                type="button"
                className="button button--primary button--full"
                onClick={onCheckout}
              >
                Checkout
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="text-button drawer__continue"
                onClick={onClose}
              >
                Continue browsing
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

interface CheckoutProps {
  lines: { product: Product; qty: number }[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
  onClose: () => void;
  onPlaced: () => void;
}

function Checkout({
  lines,
  count,
  subtotal,
  shipping,
  total,
  onClose,
  onPlaced,
}: CheckoutProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const stepTitleRef = useRef<HTMLHeadingElement>(null);
  const confirmRef = useRef<HTMLHeadingElement>(null);
  const fields = useRef<
    Partial<Record<FieldKey, HTMLInputElement | HTMLSelectElement | null>>
  >({});
  const lastStep = useRef(0);

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [order, setOrder] = useState<Order | null>(null);

  useDialog(true, panelRef, onClose);

  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    stepTitleRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (order) confirmRef.current?.focus();
  }, [order]);

  const update = (key: FieldKey, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const register = (key: FieldKey) => (element: HTMLInputElement | null) => {
    fields.current[key] = element;
  };

  const validateContact = (): FormErrors => {
    const next: FormErrors = {};
    if (form.name.trim().length < 2) {
      next.name = "Enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
      next.phone = "Enter a phone number with 8–15 digits.";
    }
    return next;
  };

  const validateShipping = (): FormErrors => {
    const next: FormErrors = {};
    if (form.address.trim().length < 5) {
      next.address = "Enter your street address.";
    }
    if (form.city.trim().length < 2) {
      next.city = "Enter your city.";
    }
    if (!form.province) {
      next.province = "Select a province.";
    }
    if (!/^\d{5}$/.test(form.postal.trim())) {
      next.postal = "Enter a 5-digit postal code.";
    }
    return next;
  };

  const goNext = () => {
    const nextErrors = step === 0 ? validateContact() : validateShipping();
    const keys = Object.keys(nextErrors) as FieldKey[];
    if (keys.length > 0) {
      setErrors(nextErrors);
      fields.current[keys[0]]?.focus();
      return;
    }
    setErrors({});
    setStep((current) => Math.min(2, current + 1));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (order) return;
    if (step < 2) {
      goNext();
      return;
    }
    const snapshot: Order = {
      id: `KIO-${new Date().getFullYear()}-${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`,
      total,
      count,
      name: form.name.trim(),
      email: form.email.trim(),
      city: form.city.trim(),
    };
    setOrder(snapshot);
    onPlaced();
  };

  return (
    <div
      className="overlay overlay--checkout"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="checkout"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        ref={panelRef}
        tabIndex={-1}
      >
        <header className="checkout__head">
          <div className="checkout__headline">
            <p className="overline">Kios Editions</p>
            <h2 id="checkout-title">Checkout</h2>
          </div>
          <span className="checkout__demo">Demo · no payment</span>
          <button
            type="button"
            className="icon-button icon-button--ink"
            onClick={onClose}
            aria-label="Close checkout"
          >
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </header>

        {order ? (
          <div className="confirm" aria-live="polite">
            <span className="confirm__icon" aria-hidden="true">
              <Check size={26} weight="bold" />
            </span>
            <p className="overline">Demo order placed</p>
            <h3 ref={confirmRef} tabIndex={-1}>
              Thank you, {order.name.split(" ")[0] || "friend"}.
            </h3>
            <p className="confirm__copy">
              Your order was recorded in this browser only. No email was sent,
              no payment was taken, and nothing will ship.
            </p>
            <dl className="confirm__box">
              <div>
                <dt>Order ID</dt>
                <dd>{order.id}</dd>
              </div>
              <div>
                <dt>Items</dt>
                <dd>
                  {order.count} {order.count === 1 ? "piece" : "pieces"}
                </dd>
              </div>
              <div>
                <dt>Demo total</dt>
                <dd>{formatIDR(order.total)}</dd>
              </div>
              <div>
                <dt>Delivery to</dt>
                <dd>{order.city}</dd>
              </div>
            </dl>
            <p className="confirm__note">
              A confirmation would normally go to {order.email}. This is a
              demonstration checkout.
            </p>
            <button type="button" className="button button--ink" onClick={onClose}>
              Return to the catalogue
              <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <ol className="steps" aria-label="Checkout progress">
              {STEP_TITLES.map((label, index) => (
                <li
                  key={label}
                  className={
                    index === step
                      ? "is-current"
                      : index < step
                        ? "is-done"
                        : ""
                  }
                  aria-current={index === step ? "step" : undefined}
                >
                  <span className="steps__num">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ol>

            <form className="checkout__grid" onSubmit={handleSubmit} noValidate>
              <div className="checkout__main">
                <h3 className="step-title" ref={stepTitleRef} tabIndex={-1}>
                  {step === 0
                    ? "How do we reach you?"
                    : step === 1
                      ? "Where should it go?"
                      : "Review your order"}
                </h3>

                {step === 0 ? (
                  <div className="fields">
                    <InputField
                      id="name"
                      label="Full name"
                      value={form.name}
                      error={errors.name}
                      onChange={(value) => update("name", value)}
                      register={register("name")}
                      autoComplete="name"
                      placeholder="Ari Wibowo"
                      full
                      initialFocus
                    />
                    <InputField
                      id="email"
                      label="Email"
                      value={form.email}
                      error={errors.email}
                      onChange={(value) => update("email", value)}
                      register={register("email")}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="ari@example.com"
                    />
                    <InputField
                      id="phone"
                      label="Phone"
                      value={form.phone}
                      error={errors.phone}
                      onChange={(value) => update("phone", value)}
                      register={register("phone")}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+62 812 0000 0000"
                    />
                  </div>
                ) : null}

                {step === 1 ? (
                  <div className="fields">
                    <InputField
                      id="address"
                      label="Street address"
                      value={form.address}
                      error={errors.address}
                      onChange={(value) => update("address", value)}
                      register={register("address")}
                      autoComplete="street-address"
                      placeholder="Jl. Senopati No. 8"
                      full
                    />
                    <InputField
                      id="city"
                      label="City"
                      value={form.city}
                      error={errors.city}
                      onChange={(value) => update("city", value)}
                      register={register("city")}
                      autoComplete="address-level2"
                      placeholder="Jakarta Selatan"
                    />
                    <div className="field">
                      <label className="field__label" htmlFor="province">
                        Province <span aria-hidden="true">*</span>
                      </label>
                      <div className="field__select">
                        <select
                          id="province"
                          name="province"
                          value={form.province}
                          onChange={(event) =>
                            update("province", event.target.value)
                          }
                          ref={(element) => {
                            fields.current.province = element;
                          }}
                          required
                          aria-invalid={errors.province ? true : undefined}
                          aria-describedby={
                            errors.province ? "province-error" : undefined
                          }
                        >
                          <option value="">Select province</option>
                          {PROVINCES.map((province) => (
                            <option key={province} value={province}>
                              {province}
                            </option>
                          ))}
                        </select>
                        <CaretDown
                          size={14}
                          weight="bold"
                          aria-hidden="true"
                        />
                      </div>
                      {errors.province ? (
                        <p className="field__error" id="province-error">
                          {errors.province}
                        </p>
                      ) : null}
                    </div>
                    <InputField
                      id="postal"
                      label="Postal code"
                      value={form.postal}
                      error={errors.postal}
                      onChange={(value) => update("postal", value)}
                      register={register("postal")}
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="12140"
                    />
                  </div>
                ) : null}

                {step === 2 ? (
                  <div className="review">
                    <div className="review-block">
                      <div className="review-block__head">
                        <h4>Contact</h4>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => setStep(0)}
                          aria-label="Edit contact details"
                        >
                          Edit
                        </button>
                      </div>
                      <dl className="review-list">
                        <div>
                          <dt>Name</dt>
                          <dd>{form.name}</dd>
                        </div>
                        <div>
                          <dt>Email</dt>
                          <dd>{form.email}</dd>
                        </div>
                        <div>
                          <dt>Phone</dt>
                          <dd>{form.phone}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="review-block">
                      <div className="review-block__head">
                        <h4>Shipping</h4>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => setStep(1)}
                          aria-label="Edit shipping address"
                        >
                          Edit
                        </button>
                      </div>
                      <dl className="review-list">
                        <div>
                          <dt>Address</dt>
                          <dd>{form.address}</dd>
                        </div>
                        <div>
                          <dt>City</dt>
                          <dd>{form.city}</dd>
                        </div>
                        <div>
                          <dt>Province</dt>
                          <dd>{form.province}</dd>
                        </div>
                        <div>
                          <dt>Postal code</dt>
                          <dd>{form.postal}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="review-total">
                      <span>Demo total</span>
                      <strong>{formatIDR(total)}</strong>
                    </div>
                  </div>
                ) : null}

                <div className="checkout__actions">
                  <button
                    type="button"
                    className="button button--ghost"
                    onClick={() => {
                      setErrors({});
                      setStep((current) => Math.max(0, current - 1));
                    }}
                    disabled={step === 0}
                  >
                    <ArrowLeft size={14} weight="bold" aria-hidden="true" />
                    Back
                  </button>
                  {step < 2 ? (
                    <button type="submit" className="button button--ink">
                      Continue
                      <ArrowRight size={14} weight="bold" aria-hidden="true" />
                    </button>
                  ) : (
                    <button type="submit" className="button button--primary">
                      Place order · {formatIDR(total)}
                    </button>
                  )}
                </div>

                <p className="checkout__note">
                  Demo checkout. No payment details are collected, no payment is
                  taken, and no order leaves this browser. Prices are samples in
                  IDR; shipping is a flat {formatIDR(SHIPPING_FLAT)}.
                </p>
              </div>

              <aside className="summary" aria-labelledby="summary-title">
                <div className="summary__head">
                  <h3 id="summary-title">Order summary</h3>
                  <span>
                    {count} {count === 1 ? "piece" : "pieces"}
                  </span>
                </div>
                <ul className="summary__list">
                  {lines.map(({ product, qty }) => (
                    <li key={product.id}>
                      <div className="summary__thumb">
                        <Poster product={product} thumb />
                      </div>
                      <div className="summary__info">
                        <span>{product.name}</span>
                        <span>
                          {qty} × {formatIDR(product.price)}
                        </span>
                      </div>
                      <span className="summary__price">
                        {formatIDR(product.price * qty)}
                      </span>
                    </li>
                  ))}
                </ul>
                <Totals
                  subtotal={subtotal}
                  shipping={shipping}
                  total={total}
                />
                <p className="summary__note">
                  Flat shipping across Indonesia. Sample checkout only.
                </p>
              </aside>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function App() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CartFilter>("All");
  const [cart, setCart] = useState<CartLine[]>(loadCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Storage can be unavailable; the demo still works for this session.
    }
  }, [cart]);

  const overlayOpen = cartOpen || checkoutOpen;

  useEffect(() => {
    if (!overlayOpen) return;
    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingRight;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPadding;
    };
  }, [overlayOpen]);

  const lines = useMemo(
    () =>
      cart.flatMap((line) => {
        const product = PRODUCTS.find((item) => item.id === line.id);
        return product ? [{ product, qty: line.qty }] : [];
      }),
    [cart],
  );

  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce(
    (sum, line) => sum + line.product.price * line.qty,
    0,
  );
  const shipping = lines.length > 0 ? SHIPPING_FLAT : 0;
  const total = subtotal + shipping;

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      if (filter !== "All" && product.category !== filter) return false;
      if (!needle) return true;
      return [
        product.name,
        product.category,
        product.edition,
        product.description,
        product.medium,
        product.code,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [query, filter]);

  const addToCart = (product: Product) => {
    setCart((current) => {
      const existing = current.find((line) => line.id === product.id);
      if (existing) {
        return current.map((line) =>
          line.id === product.id
            ? { ...line, qty: Math.min(MAX_QTY, line.qty + 1) }
            : line,
        );
      }
      return [...current, { id: product.id, qty: 1 }];
    });
    const itemCount = count + 1;
    setAnnouncement(
      `${product.name} added to cart. ${itemCount} ${
        itemCount === 1 ? "piece" : "pieces"
      } selected.`,
    );
  };

  const changeQty = (id: string, delta: number) => {
    setCart((current) =>
      current.map((line) =>
        line.id === id
          ? {
              ...line,
              qty: Math.min(MAX_QTY, Math.max(1, line.qty + delta)),
            }
          : line,
      ),
    );
  };

  const removeFromCart = (id: string) => {
    setCart((current) => current.filter((line) => line.id !== id));
  };

  const filterOptions: { value: CartFilter; label: string }[] = [
    { value: "All", label: "All works" },
    { value: "Print", label: "Prints" },
    { value: "Object", label: "Objects" },
  ];

  return (
    <div className="page" id="top">
      <a className="skip-link" href="#catalogue">
        Skip to the catalogue
      </a>

      <div className="topbar">
        <p>Demo catalogue — sample prices, no payment taken</p>
      </div>

      <header className="site-header">
        <div className="site-header__inner">
          <a className="brand" href="#top" aria-label="Kios — back to top">
            <span className="brand__mark">KIOS</span>
            <span className="brand__tag">Editions &amp; small objects</span>
          </a>
          <nav className="nav" aria-label="Primary">
            <a className="nav__link" href="#catalogue">
              Catalogue
            </a>
            <a className="nav__link nav__link--visit" href="#visit">
              Visit
            </a>
            <button
              type="button"
              className="cart-button"
              onClick={() => setCartOpen(true)}
              aria-haspopup="dialog"
              aria-label={`Open cart, ${count} ${
                count === 1 ? "item" : "items"
              }`}
            >
              <ShoppingBag size={16} weight="regular" aria-hidden="true" />
              <span>Cart</span>
              <span className="cart-button__count" aria-hidden="true">
                {count}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__eyebrow">
            <span>Catalogue 08</span>
            <span>Autumn 2026</span>
            <span>Jakarta</span>
          </div>
          <h1 className="hero__title" id="hero-title">
            Objects for{" "}
            <br />
            the quiet wall<span className="hero__dot">.</span>
          </h1>
          <div className="hero__bottom">
            <p className="hero__intro">
              Eight works on paper and in metal, editioned in small numbers and
              photographed in flat afternoon light. Sample prices, plainly
              labelled.
            </p>
            <dl className="hero__stats">
              <div>
                <dt>Works</dt>
                <dd>08</dd>
              </div>
              <div>
                <dt>Editions</dt>
                <dd>12–50</dd>
              </div>
              <div>
                <dt>Ships</dt>
                <dd>Jakarta</dd>
              </div>
            </dl>
            <a className="hero__cta" href="#catalogue">
              View the catalogue
              <ArrowDown size={15} weight="bold" aria-hidden="true" />
            </a>
          </div>
        </section>

        <section
          className="catalogue"
          id="catalogue"
          aria-labelledby="catalogue-title"
        >
          <div className="catalogue__head">
            <div>
              <p className="overline">Now showing</p>
              <h2 id="catalogue-title">The catalogue</h2>
            </div>
            <p className="catalogue__note">
              {COUNT_BY_CATEGORY.Print} prints and {COUNT_BY_CATEGORY.Object}{" "}
              objects. Prices in IDR, shipping flat across Indonesia. Every
              price here is a sample.
            </p>
          </div>

          <div className="toolbar">
            <div className="search">
              <MagnifyingGlass
                size={17}
                aria-hidden="true"
                className="search__icon"
              />
              <label className="sr-only" htmlFor="search">
                Search the catalogue
              </label>
              <input
                id="search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search works, editions, materials"
                autoComplete="off"
              />
              {query ? (
                <button
                  type="button"
                  className="search__clear"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                >
                  <X size={14} weight="bold" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="filters" role="group" aria-label="Filter by category">
              {filterOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className="filter"
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="catalogue__status">
            <p role="status" aria-live="polite">
              {String(results.length).padStart(2, "0")} of{" "}
              {String(PRODUCTS.length).padStart(2, "0")} works
              {query.trim() ? ` matching “${query.trim()}”` : ""}
            </p>
            <p className="catalogue__status-right">Prices in IDR · incl. VAT</p>
          </div>

          {results.length > 0 ? (
            <div className="grid">
              {results.map((product) => (
                <article className="card" key={product.id}>
                  <div className="card__visual">
                    <Poster product={product} />
                  </div>
                  <div className="card__topline">
                    <span>{product.code}</span>
                    <span>
                      {product.category} · {product.year}
                    </span>
                  </div>
                  <h3 className="card__title">{product.name}</h3>
                  <p className="card__desc">{product.description}</p>
                  <div className="card__meta">
                    <span>{product.edition}</span>
                    <span className="card__price">
                      {formatIDR(product.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="card__add"
                    onClick={() => addToCart(product)}
                    aria-label={`Add ${product.name} to cart`}
                  >
                    <span>Add to cart</span>
                    <Plus size={14} weight="bold" aria-hidden="true" />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="no-results">
              <p className="overline">Nothing on this wall</p>
              <h3>No works match that search.</h3>
              <p>Try another name, material, or clear the filters.</p>
              <button
                type="button"
                className="button button--ink"
                onClick={() => {
                  setQuery("");
                  setFilter("All");
                }}
              >
                Clear search and filters
              </button>
            </div>
          )}

          <p className="catalogue__disclaimer">
            Sample catalogue — prices are illustrative, stock is not real, and
            checkout is a demonstration. No payment is processed.
          </p>
        </section>
      </main>

      <footer className="footer" id="visit">
        <div className="footer__grid">
          <div>
            <p className="overline">Visit</p>
            <p className="footer__text">
              Kios Editions
              <br />
              Jl. Senopati No. 8
              <br />
              Jakarta 12140
            </p>
          </div>
          <div>
            <p className="overline">Hours</p>
            <p className="footer__text">
              Wednesday–Sunday
              <br />
              11.00–18.00
              <br />
              By appointment
            </p>
          </div>
          <div>
            <p className="overline">Enquiries</p>
            <p className="footer__text">
              <a href="mailto:studio@kios.example">studio@kios.example</a>
              <br />
              +62 21 0000 0000
            </p>
            <p className="footer__small">
              Demo address and contact details — not a real shop.
            </p>
          </div>
        </div>

        <div className="footer__mark" aria-hidden="true">
          KIOS
        </div>

        <div className="footer__base">
          <p>© 2026 Kios Editions — demo storefront</p>
          <p>No payment · no backend · no shipping</p>
        </div>
      </footer>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {cartOpen ? (
        <CartDrawer
          lines={lines}
          count={count}
          subtotal={subtotal}
          shipping={shipping}
          total={total}
          onClose={() => setCartOpen(false)}
          onChangeQty={changeQty}
          onRemove={removeFromCart}
          onCheckout={() => {
            setCartOpen(false);
            setCheckoutOpen(true);
          }}
        />
      ) : null}

      {checkoutOpen ? (
        <Checkout
          lines={lines}
          count={count}
          subtotal={subtotal}
          shipping={shipping}
          total={total}
          onClose={() => setCheckoutOpen(false)}
          onPlaced={() => setCart([])}
        />
      ) : null}
    </div>
  );
}
