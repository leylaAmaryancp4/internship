import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";

export default function Orders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/orders");
      setOrders(response.data.orders);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }

      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to load orders"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleViewOrder = async (orderId) => {
    try {
      setError("");

      const response = await api.get(`/orders/${orderId}`);
      setSelectedOrder(response.data.order);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to load order"
      );
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "paid":
        return "bg-sky-100 text-sky-700";
      case "shipped":
        return "bg-violet-100 text-violet-700";
      case "delivered":
        return "bg-green-100 text-green-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatPaymentMethod = (method) => {
    if (method === "cash_on_delivery") {
      return "Cash on delivery";
    }

    if (method === "card") {
      return "Card";
    }

    return method || "—";
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-slate-600">Loading orders...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl p-6">
      <h1 className="text-3xl font-bold text-slate-900">Your Orders</h1>

      <p className="mt-2 text-slate-600">
        Track your purchases and payment details.
      </p>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">No orders yet</h2>

          <p className="mt-2 text-slate-600">
            When you complete checkout, your orders will show up here.
          </p>

          <Link
            to="/products"
            className="mt-6 rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-700"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    Order #{order.id}
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    {formatDate(order.createdAt)}
                  </p>

                  <p className="mt-2 text-sm text-slate-600">
                    {formatPaymentMethod(order.paymentMethod)}
                    {order.cardLast4 ? ` •••• ${order.cardLast4}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${getStatusClass(
                      order.status
                    )}`}
                  >
                    {order.status}
                  </span>

                  <p className="font-bold text-slate-900">
                    ${Number(order.total).toFixed(2)}
                  </p>

                  <button
                    type="button"
                    onClick={() => handleViewOrder(order.id)}
                    className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
                  >
                    View details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedOrder && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
                Order Details
              </p>

              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                Order #{selectedOrder.id}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Close
            </button>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Status</p>
              <span
                className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${getStatusClass(
                  selectedOrder.status
                )}`}
              >
                {selectedOrder.status}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Total</p>
              <p className="mt-1 font-bold text-slate-900">
                ${Number(selectedOrder.total).toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Payment</p>
              <p className="mt-1 font-semibold text-slate-900">
                {formatPaymentMethod(selectedOrder.paymentMethod)}
              </p>
              {selectedOrder.cardLast4 && (
                <p className="mt-1 text-sm text-slate-500">
                  •••• {selectedOrder.cardLast4}
                  {selectedOrder.cardHolderName
                    ? ` · ${selectedOrder.cardHolderName}`
                    : ""}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Date</p>
              <p className="mt-1 font-semibold text-slate-900">
                {formatDate(selectedOrder.createdAt)}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Shipping</h3>

              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-slate-700">
                <p className="font-semibold text-slate-900">
                  {selectedOrder.shippingName}
                </p>
                <p className="mt-1">{selectedOrder.shippingAddress}</p>
                <p>
                  {selectedOrder.shippingPostalCode}{" "}
                  {selectedOrder.shippingCity}
                </p>
                <p className="mt-1">{selectedOrder.shippingPhone}</p>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-900">Items</h3>

              <div className="mt-4 space-y-3">
                {selectedOrder.items?.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {item.product?.name || "Product"}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <p className="font-semibold text-slate-900">
                      ${Number(item.priceAtPurchase).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
