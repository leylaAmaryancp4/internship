import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";

export default function Cart() {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    fetchCart();
  }, []);

  const fetchCart = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/cart");

      setCart(response.data.cart);
    } catch (error) {
      
      setError(
        error.response?.data?.error ||
          "Failed to load cart"
      );
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (productId, quantity) => {
    if (quantity < 1) {
      return;
    }

    try {
      setUpdatingId(productId);
      setError("");

      const response = await api.put(
        `/cart/items/${productId}`,
        {
          quantity,
        }
      );

      setCart((prevCart) => ({
        ...prevCart,
        items: prevCart.items.map((item) =>
          item.productId === productId
            ? response.data.cartItem
            : item
        ),
      }));
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to update quantity"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const removeItem = async (productId) => {
    try {
      setUpdatingId(productId);
      setError("");

      await api.delete(`/cart/items/${productId}`);

      setCart((prevCart) => ({
        ...prevCart,
        items: prevCart.items.filter(
          (item) => item.productId !== productId
        ),
      }));
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to remove item"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const getTotal = () => {
    if (!cart) {
      return 0;
    }

    return cart.items.reduce((total, item) => {
      return (
        total +
        Number(item.product.price) * item.quantity
      );
    }, 0);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-slate-600">Loading cart...</p>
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
        <div className="text-6xl">🛒</div>

        <h1 className="mt-4 text-3xl font-bold text-slate-900">
          Your Cart is Empty
        </h1>

        <p className="mt-2 text-slate-600">
          You haven't added any products yet.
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
      <h1 className="text-3xl font-bold text-slate-900">
        Shopping Cart
      </h1>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Cart items */}
        <div className="space-y-4 lg:col-span-2">
          {cart.items.map((item) => {
            const product = item.product;
            const itemTotal =
              Number(product.price) * item.quantity;

            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  {/* Product information */}
                  <div className="flex gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                          No image
                        </div>
                      )}
                    </div>

                    <div>
                      <Link
                        to={`/products/${product.id}`}
                        className="text-xl font-semibold text-slate-900 hover:underline"
                      >
                        {product.name}
                      </Link>

                      <p className="mt-2 text-slate-600">
                        ${Number(product.price).toFixed(2)}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Stock: {product.stock}
                      </p>
                    </div>
                  </div>

                  {/* Quantity */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={
                        item.quantity <= 1 ||
                        updatingId === product.id
                      }
                      onClick={() =>
                        updateQuantity(
                          product.id,
                          item.quantity - 1
                        )
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-lg 
                      border border-pink-200 bg-pink-50 text-lg font-semibold text-pink-700 
                      transition hover:bg-pink-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      −
                    </button>

                    <span className="min-w-[30px] text-center font-semibold">
                      {item.quantity}
                    </span>

                    <button
                      type="button"
                      disabled={
                        item.quantity >= product.stock ||
                        updatingId === product.id
                      }
                      onClick={() =>
                        updateQuantity(
                          product.id,
                          item.quantity + 1
                        )
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-lg 
                      border border-sky-200 bg-sky-50 text-lg font-semibold 
                      text-sky-700 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>

                  {/* Item total + remove */}
                  <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end">
                    <p className="font-bold text-slate-900">
                      ${itemTotal.toFixed(2)}
                    </p>

                    <button
                      type="button"
                      disabled={updatingId === product.id}
                      onClick={() =>
                        removeItem(product.id)
                      }
                      className="text-sm font-medium text-pink-400 transition hover:text-pink-500 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <div className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Order Summary
          </h2>

          <div className="mt-6 flex items-center justify-between text-slate-600">
            <span>Items</span>
            <span>
              {cart.items.reduce(
                (total, item) =>
                  total + item.quantity,
                0
              )}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between text-slate-600">
            <span>Subtotal</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <div className="my-5 border-t border-slate-200" />

          <div className="flex items-center justify-between text-lg font-bold text-slate-900">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>

          <Link
            to="/checkout"
            className="mt-6 block w-full rounded-lg bg-sky-300 px-4 py-3 text-center font-semibold text-white transition hover:bg-sky-400"
          >
            Proceed to Checkout
          </Link>

          <Link
            to="/products"
            className="mt-3 block text-center text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}