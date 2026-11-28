import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/products/${id}`);
        setProduct(response.data);
        setQuantity(1);
      } catch {
        setError("Failed to load product.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    try {
      setAddingToCart(true);
      setMessage("");

      const response = await api.post("/cart/items", {
        productId: product.id,
        quantity,
      });

      setMessage(response.data.message || "Added to cart");
      navigate("/cart");
    } catch (err) {
      setMessage(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to add product to cart"
      );
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) {
    return <p className="p-6">Loading product...</p>;
  }

  if (error) {
    return <p className="p-6 text-red-500">{error}</p>;
  }

  if (!product) {
    return <p className="p-6">Product not found.</p>;
  }

  return (
    <section className="mx-auto max-w-5xl py-10">
      <Link
        to="/products"
        className="mb-6 inline-block text-slate-600 hover:text-slate-900"
      >
        ← Back to Products
      </Link>

      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-lg md:grid-cols-2">
        <div className="overflow-hidden rounded-xl bg-slate-100">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full min-h-[280px] w-full object-cover"
            />
          ) : (
            <div className="flex min-h-[280px] items-center justify-center text-slate-400">
              No image
            </div>
          )}
        </div>

        <div>
          <p className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-500">
            Product
          </p>

          <h1 className="text-4xl font-bold text-slate-900">{product.name}</h1>

          <p className="mt-6 text-lg leading-8 text-slate-600">
            {product.description}
          </p>

          <p className="mt-8 text-4xl font-bold text-slate-900">
            ${Number(product.price).toFixed(2)}
          </p>

          <p className="mt-4 text-slate-600">
            Stock:{" "}
            <span className="font-semibold text-slate-900">{product.stock}</span>
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {product.categories?.map((item) => (
              <span
                key={item.categoryId}
                className="rounded-full bg-sky-200 px-3 py-1 text-sm text-slate-700"
              >
                {item.category.name}
              </span>
            ))}
          </div>

          <p className="mt-4 text-sm text-slate-500">
            ⭐ {product.averageRating} · {product.reviewCount} reviews
          </p>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-sm font-medium text-slate-700">Quantity</span>

            <button
              type="button"
              disabled={quantity <= 1}
              onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
            >
              −
            </button>

            <span className="min-w-[2rem] text-center font-semibold">
              {quantity}
            </span>

            <button
              type="button"
              disabled={quantity >= product.stock}
              onClick={() =>
                setQuantity((prev) => Math.min(product.stock, prev + 1))
              }
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 font-semibold disabled:opacity-40"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={product.stock === 0 || addingToCart}
            className="mt-8 rounded-lg bg-gradient-to-r from-sky-300 to-pink-300 px-8 py-3 font-semibold text-white shadow-md transition-all hover:opacity-70 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {product.stock === 0
              ? "Out of Stock"
              : addingToCart
                ? "Adding..."
                : "Add to Cart"}
          </button>

          {message && (
            <p className="mt-3 text-sm text-slate-600">{message}</p>
          )}
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-bold text-slate-900">Reviews</h2>

        {product.reviews?.length === 0 ? (
          <p className="mt-4 text-slate-500">No reviews yet.</p>
        ) : (
          <div className="mt-6 space-y-4">
            {product.reviews.map((review) => (
              <div key={review.id} className="rounded-lg bg-slate-50 p-5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">
                    {review.user?.name || "Anonymous"}
                  </p>

                  <p className="font-semibold">⭐ {review.rating}/5</p>
                </div>

                <p className="mt-2 text-sm text-slate-500">
                  {new Date(review.createdAt).toLocaleDateString("en-GB")}
                </p>

                <p className="mt-3 text-slate-600">{review.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
