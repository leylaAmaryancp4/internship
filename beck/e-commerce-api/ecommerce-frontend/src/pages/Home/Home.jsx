import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/products", {
          params: { pageSize: 6 },
        });

        setProducts(response.data.items);
      } catch (err) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Failed to load products"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  return (
    <section className="min-h-screen">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-100 via-pink-200 to-sky-200 px-6 py-16 sm:px-10">
        <div className="mx-auto max-w-6xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-700">
            E-Commerce
          </p>

          <h1 className="mt-4 max-w-2xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Tech that fits your everyday life
          </h1>

          <p className="mt-4 max-w-xl text-lg text-slate-700">
            Shop laptops, accessories, and electronics with secure checkout and
            fast order tracking.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/products"
              className="rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-700"
            >
              Shop products
            </Link>

            <Link
              to="/register"
              className="rounded-lg border border-slate-900/20 bg-white/70 px-6 py-3 font-semibold text-slate-900 transition hover:bg-white"
            >
              Create account
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-2 pb-12 pt-12 sm:px-0">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">
              Featured products
            </h2>
            <p className="mt-2 text-slate-600">
              Hand-picked items from our current catalog.
            </p>
          </div>

          <Link
            to="/products"
            className="text-sm font-semibold text-sky-700 hover:text-sky-800"
          >
            View all →
          </Link>
        </div>

        {loading && (
          <p className="mt-6 text-slate-600">Loading products...</p>
        )}

        {error && <p className="mt-6 text-red-600">{error}</p>}

        {!loading && !error && products.length === 0 && (
          <p className="mt-6 text-slate-600">No products found.</p>
        )}

        {!loading && !error && (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Link
                key={product.id}
                to={`/products/${product.id}`}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="aspect-[4/3] bg-slate-100">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                      No image
                    </div>
                  )}
                </div>

                <div className="p-5">
                  <h3 className="text-xl font-semibold text-slate-900">
                    {product.name}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                    {product.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-lg font-bold text-slate-900">
                      ${Number(product.price).toFixed(2)}
                    </span>

                    <span className="text-sm text-slate-500">
                      Stock: {product.stock}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
