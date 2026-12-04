import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";

const initialForm = {
  shippingName: "",
  shippingAddress: "",
  shippingCity: "",
  shippingPostalCode: "",
  shippingPhone: "",
  paymentMethod: "card",
  cardHolderName: "",
  cardNumber: "",
  cardExpiry: "",
  cardCvc: "",
};

export default function Checkout() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/cart");
      setCart(response.data.cart);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }

      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to load cart"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const getTotal = () => {
    if (!cart) {
      return 0;
    }

    return cart.items.reduce((total, item) => {
      return total + Number(item.product.price) * item.quantity;
    }, 0);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");

      const payload = {
        shippingName: form.shippingName,
        shippingAddress: form.shippingAddress,
        shippingCity: form.shippingCity,
        shippingPostalCode: form.shippingPostalCode,
        shippingPhone: form.shippingPhone,
        paymentMethod: form.paymentMethod,
      };

      if (form.paymentMethod === "card") {
        payload.cardHolderName = form.cardHolderName;
        payload.cardNumber = form.cardNumber;
      }

      await api.post("/orders/checkout", payload);

      navigate("/orders");
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }

      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to place order"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-slate-600">Loading checkout...</p>
      </div>
    );
  }

  if (error && !cart) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <div className="rounded-xl bg-red-50 p-6 text-red-600">
          {error}
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-3xl font-bold text-slate-900">
          Nothing to checkout
        </h1>

        <p className="mt-2 text-slate-600">
          Add products to your cart before placing an order.
        </p>

        <Link
          to="/products"
          className="mt-6 rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-700"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  const total = getTotal();

  return (
    <div className="mx-auto max-w-6xl p-6">
      <h1 className="text-3xl font-bold text-slate-900">Checkout</h1>

      <p className="mt-2 text-slate-600">
        Enter shipping and payment details to place your order.
      </p>

      <p className="mt-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Demo payment only — no real charges. Card numbers are never stored;
        only the last 4 digits are saved.
      </p>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid gap-8 lg:grid-cols-3"
      >
        <div className="space-y-8 lg:col-span-2">
          {/* Shipping */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              Shipping Details
            </h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="shippingName"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Full name
                </label>
                <input
                  id="shippingName"
                  name="shippingName"
                  type="text"
                  required
                  value={form.shippingName}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="shippingAddress"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Address
                </label>
                <input
                  id="shippingAddress"
                  name="shippingAddress"
                  type="text"
                  required
                  value={form.shippingAddress}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="shippingCity"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  City
                </label>
                <input
                  id="shippingCity"
                  name="shippingCity"
                  type="text"
                  required
                  value={form.shippingCity}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                />
              </div>

              <div>
                <label
                  htmlFor="shippingPostalCode"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Postal code
                </label>
                <input
                  id="shippingPostalCode"
                  name="shippingPostalCode"
                  type="text"
                  required
                  value={form.shippingPostalCode}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="shippingPhone"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Phone
                </label>
                <input
                  id="shippingPhone"
                  name="shippingPhone"
                  type="tel"
                  required
                  value={form.shippingPhone}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                />
              </div>
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              Payment Details
            </h2>

            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap gap-4">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 py-3 has-[:checked]:border-sky-400 has-[:checked]:bg-sky-50">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    checked={form.paymentMethod === "card"}
                    onChange={handleChange}
                  />
                  <span className="font-medium text-slate-800">Card</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-4 py-3 has-[:checked]:border-sky-400 has-[:checked]:bg-sky-50">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash_on_delivery"
                    checked={form.paymentMethod === "cash_on_delivery"}
                    onChange={handleChange}
                  />
                  <span className="font-medium text-slate-800">
                    Cash on delivery
                  </span>
                </label>
              </div>

              {form.paymentMethod === "card" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="cardHolderName"
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Name on card
                    </label>
                    <input
                      id="cardHolderName"
                      name="cardHolderName"
                      type="text"
                      required
                      value={form.cardHolderName}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="cardNumber"
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Card number
                    </label>
                    <input
                      id="cardNumber"
                      name="cardNumber"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      required
                      placeholder="1234 5678 9012 3456"
                      value={form.cardNumber}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      Only the last 4 digits are stored. This is a simulated
                      payment for the shop project.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="cardExpiry"
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Expiry (MM/YY)
                    </label>
                    <input
                      id="cardExpiry"
                      name="cardExpiry"
                      type="text"
                      required
                      placeholder="12/28"
                      value={form.cardExpiry}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cardCvc"
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      CVC
                    </label>
                    <input
                      id="cardCvc"
                      name="cardCvc"
                      type="password"
                      inputMode="numeric"
                      required
                      maxLength={4}
                      value={form.cardCvc}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none transition focus:border-sky-400"
                    />
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Order Summary</h2>

          <ul className="mt-6 space-y-3">
            {cart.items.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 text-sm"
              >
                <span className="text-slate-700">
                  {item.product.name} × {item.quantity}
                </span>
                <span className="font-medium text-slate-900">
                  $
                  {(Number(item.product.price) * item.quantity).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>

          <div className="my-5 border-t border-slate-200" />

          <div className="flex items-center justify-between text-lg font-bold text-slate-900">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full rounded-lg bg-sky-300 px-4 py-3 font-semibold text-white transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Placing order..." : "Place Order"}
          </button>

          <Link
            to="/cart"
            className="mt-3 block text-center text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Back to Cart
          </Link>
        </aside>
      </form>
    </div>
  );
}
