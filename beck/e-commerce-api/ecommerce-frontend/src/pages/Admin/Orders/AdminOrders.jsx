import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../services/api";

const statuses = [
  "pending",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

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
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to load orders"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (
    orderId,
    status
  ) => {
    try {
      setUpdatingId(orderId);
      setError("");
      setMessage("");

      const response = await api.patch(
        `/orders/${orderId}/status`,
        {
          status,
        }
      );

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? response.data.order
            : order
        )
      );

      if (
        selectedOrder &&
        selectedOrder.id === orderId
      ) {
        setSelectedOrder(response.data.order);
      }

      setMessage(
        "Order status updated successfully."
      );
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to update order status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleViewOrder = async (orderId) => {
    try {
      setError("");

      const response = await api.get(
        `/orders/${orderId}`
      );

      setSelectedOrder(response.data.order);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to load order"
      );
    }
  };

  const closeOrderDetails = () => {
    setSelectedOrder(null);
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
    return new Date(date).toLocaleDateString(
      "en-GB",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }
    );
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
      <section className="mx-auto max-w-7xl px-6 py-10">
        <p className="text-slate-600">
          Loading orders...
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-10">
      {/* Header */}

      <div>
        <Link
          to="/admin"
          className="text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          ← Back to Admin Dashboard
        </Link>

        <h1 className="mt-3 text-4xl font-bold text-slate-900">
          Manage Orders
        </h1>

        <p className="mt-2 text-slate-600">
          View customer orders and update their status.
        </p>
      </div>

      {/* Messages */}

      {message && (
        <div className="mt-6 rounded-xl bg-green-50 p-4 text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-xl bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      {/* Orders */}

      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {orders.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-5xl">🛒</div>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              No Orders
            </h2>

            <p className="mt-2 text-slate-500">
              There are no customer orders yet.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px]">
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Order
                  </th>

                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Customer
                  </th>

                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Items
                  </th>

                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Total
                  </th>

                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Payment
                  </th>

                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Date
                  </th>

                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Status
                  </th>

                  <th className="px-6 py-4 text-right text-sm font-semibold text-slate-700">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    {/* Order */}

                    <td className="px-6 py-5">
                      <p className="font-bold text-slate-900">
                        #{order.id}
                      </p>
                    </td>

                    {/* Customer */}

                    <td className="px-6 py-5">
                      <p className="text-sm text-slate-700">
                        User #{order.userId}
                      </p>
                    </td>

                    {/* Items */}

                    <td className="px-6 py-5">
                      <p className="font-medium text-slate-900">
                        {order.items?.reduce(
                          (total, item) =>
                            total + item.quantity,
                          0
                        )}
                      </p>

                      <p className="text-xs text-slate-500">
                        item
                        {order.items?.length !== 1
                          ? "s"
                          : ""}
                      </p>
                    </td>

                    {/* Total */}

                    <td className="px-6 py-5">
                      <p className="font-bold text-slate-900">
                        $
                        {Number(order.total).toFixed(
                          2
                        )}
                      </p>
                    </td>

                    {/* Payment */}

                    <td className="px-6 py-5">
                      <p className="text-sm font-medium text-slate-900">
                        {formatPaymentMethod(
                          order.paymentMethod
                        )}
                      </p>

                      {order.cardLast4 && (
                        <p className="text-xs text-slate-500">
                          •••• {order.cardLast4}
                        </p>
                      )}
                    </td>

                    {/* Date */}

                    <td className="px-6 py-5 text-sm text-slate-600">
                      {formatDate(order.createdAt)}
                    </td>

                    {/* Status */}

                    <td className="px-6 py-5">
                      <select
                        value={order.status}
                        disabled={
                          updatingId === order.id
                        }
                        onChange={(event) =>
                          handleStatusChange(
                            order.id,
                            event.target.value
                          )
                        }
                        className={`rounded-full border-0 px-3 py-2 text-sm font-semibold outline-none ${getStatusClass(
                          order.status
                        )}`}
                      >
                        {statuses.map((status) => (
                          <option
                            key={status}
                            value={status}
                          >
                            {status
                              .charAt(0)
                              .toUpperCase() +
                              status.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Action */}

                    <td className="px-6 py-5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleViewOrder(order.id)
                        }
                        className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details */}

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
              onClick={closeOrderDetails}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Close
            </button>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Customer
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                User #{selectedOrder.userId}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Status
              </p>

              <span
                className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${getStatusClass(
                  selectedOrder.status
                )}`}
              >
                {selectedOrder.status}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Total
              </p>

              <p className="mt-1 font-bold text-slate-900">
                $
                {Number(selectedOrder.total).toFixed(
                  2
                )}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Payment
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {formatPaymentMethod(
                  selectedOrder.paymentMethod
                )}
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
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Shipping
              </h3>

              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-slate-700">
                <p className="font-semibold text-slate-900">
                  {selectedOrder.shippingName}
                </p>
                <p className="mt-1">
                  {selectedOrder.shippingAddress}
                </p>
                <p>
                  {selectedOrder.shippingPostalCode}{" "}
                  {selectedOrder.shippingCity}
                </p>
                <p className="mt-1">
                  {selectedOrder.shippingPhone}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Order Items
              </h3>

              <div className="mt-4 space-y-3">
                {selectedOrder.items?.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {item.product?.name ||
                          "Product"}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="font-semibold text-slate-900">
                        $
                        {Number(
                          item.priceAtPurchase
                        ).toFixed(2)}
                      </p>

                      <p className="text-sm text-slate-500">
                        per item
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}