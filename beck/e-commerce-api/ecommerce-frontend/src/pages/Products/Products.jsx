import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../services/api";

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchFromUrl = searchParams.get("search") || "";

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState(searchFromUrl);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSearch(searchFromUrl);
  }, [searchFromUrl]);

  useEffect(() => {
    api
      .get("/categories")
      .then((response) =>
        setCategories(
          Array.isArray(response.data)
            ? response.data
            : response.data.categories || []
        )
      )
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/products", {
          params: {
            search: searchFromUrl || undefined,
            category: category || undefined,
            pageSize: 24,
          },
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
  }, [searchFromUrl, category]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    const next = new URLSearchParams(searchParams);

    if (search.trim()) {
      next.set("search", search.trim());
    } else {
      next.delete("search");
    }

    setSearchParams(next);
  };

  return (
    <section className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold text-slate-900">Products</h1>
      <p className="mt-2 text-slate-600">
        Browse the full catalog or filter by category and search.
      </p>

      <form
        onSubmit={handleSearchSubmit}
        className="mt-6 flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products..."
          className="w-full rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-sky-400"
        />

        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="rounded-lg border border-slate-300 px-4 py-2.5 outline-none focus:border-sky-400"
        >
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-5 py-2.5 font-semibold text-white transition hover:bg-slate-700"
        >
          Search
        </button>
      </form>

      {loading && <p className="mt-6 text-slate-600">Loading products...</p>}

      {error && <p className="mt-6 text-red-500">{error}</p>}

      {!loading && !error && products.length === 0 && (
        <p className="mt-6 text-slate-600">No products found.</p>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Link
              to={`/products/${product.id}`}
              key={product.id}
              className="block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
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
                <h2 className="text-xl font-semibold text-slate-900">
                  {product.name}
                </h2>

                <p className="mt-3 text-lg font-bold">
                  ${Number(product.price).toFixed(2)}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Stock: {product.stock}
                </p>

                <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                  {product.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
