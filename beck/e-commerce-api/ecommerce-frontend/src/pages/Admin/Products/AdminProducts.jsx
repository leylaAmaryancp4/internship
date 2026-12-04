import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../services/api";

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    categoryIds: [],
    image: null,
  });

  const [imagePreview, setImagePreview] = useState("");

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/products", {
        params: {
          page: 1,
          pageSize: 100,
        },
      });

      setProducts(response.data.items);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to load products"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.get("/categories");

      setCategories(
        response.data.categories || response.data
      );
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to load categories"
      );
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files[0];

    if (!file) {
      setForm((prev) => ({
        ...prev,
        image: null,
      }));

      setImagePreview("");
      return;
    }

    setForm((prev) => ({
      ...prev,
      image: file,
    }));

    setImagePreview(URL.createObjectURL(file));
  };

  const handleCategoryChange = (event) => {
    const selectedOptions = Array.from(
      event.target.selectedOptions
    );

    const categoryIds = selectedOptions.map((option) =>
      Number(option.value)
    );

    setForm((prev) => ({
      ...prev,
      categoryIds,
    }));
  };

  const resetForm = () => {
    setForm({
      name: "",
      description: "",
      price: "",
      stock: "",
      categoryIds: [],
      image: null,
    });

    setImagePreview("");
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setError("");
      setMessage("");

      // CREATE PRODUCT
      if (!editingId) {
        const formData = new FormData();

        formData.append("name", form.name);
        formData.append("description", form.description);
        formData.append("price", form.price);
        formData.append("stock", form.stock);

        // Send each category ID separately
        form.categoryIds.forEach((categoryId) => {
          formData.append("categoryIds", categoryId);
        });

        // Add image
        if (form.image) {
          formData.append("image", form.image);
        }

        const response = await api.post(
          "/products",
          formData
        );

        setProducts((prev) => [
          response.data,
          ...prev,
        ]);

        setMessage("Product created successfully.");

        resetForm();

        return;
      }

      // UPDATE PRODUCT (including optional new image)
      const formData = new FormData();

      formData.append("name", form.name);
      formData.append("description", form.description);
      formData.append("price", form.price);
      formData.append("stock", form.stock);

      form.categoryIds.forEach((categoryId) => {
        formData.append("categoryIds", categoryId);
      });

      if (form.image) {
        formData.append("image", form.image);
      }

      const response = await api.put(
        `/products/${editingId}`,
        formData
      );

      setProducts((prev) =>
        prev.map((product) =>
          product.id === editingId
            ? response.data
            : product
        )
      );

      setMessage("Product updated successfully.");

      resetForm();
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to save product"
      );
    }
  };

  const handleEdit = (product) => {
    setEditingId(product.id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price || "",
      stock: product.stock ?? "",
      categoryIds:
        product.categories?.map(
          (item) => item.categoryId
        ) || [],
      image: null,
    });

    // Show existing product image
    setImagePreview(product.imageUrl || "");

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (productId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setMessage("");

      await api.delete(`/products/${productId}`);

      setProducts((prev) =>
        prev.filter(
          (product) => product.id !== productId
        )
      );

      setMessage("Product deleted successfully.");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to delete product"
      );
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-10">
      {/* Header */}

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <Link
            to="/admin"
            className="text-sm font-medium text-slate-500 transition hover:text-slate-900"
          >
            ← Back to Admin Dashboard
          </Link>

          <h1 className="mt-3 text-4xl font-bold text-slate-900">
            Manage Products
          </h1>

          <p className="mt-2 text-slate-600">
            Create, update, and delete products.
          </p>
        </div>
      </div>

      {/* Success Message */}

      {message && (
        <div className="mt-6 rounded-xl bg-green-50 p-4 text-green-700">
          {message}
        </div>
      )}

      {/* Error Message */}

      {error && (
        <div className="mt-6 rounded-xl bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      {/* Product Form */}

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {editingId
                ? "Edit Product"
                : "Create Product"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {editingId
                ? "Update the product information below."
                : "Add a new product to your store."}
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 grid gap-5 md:grid-cols-2"
        >
          {/* Product Name */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Product Name
            </label>

            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              placeholder="Enter product name"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
          </div>

          {/* Price */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Price
            </label>

            <input
              type="number"
              name="price"
              value={form.price}
              onChange={handleChange}
              min="0"
              step="0.01"
              required
              placeholder="0.00"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
          </div>

          {/* Stock */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Stock
            </label>

            <input
              type="number"
              name="stock"
              value={form.stock}
              onChange={handleChange}
              min="0"
              required
              placeholder="0"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
          </div>

          {/* Categories */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Categories
            </label>

            <select
              multiple
              value={form.categoryIds.map(String)}
              onChange={handleCategoryChange}
              className="min-h-[120px] w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            >
              {categories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>
              ))}
            </select>

            <p className="mt-2 text-xs text-slate-500">
              Hold Ctrl to select multiple categories.
            </p>
          </div>

          {/* Product Image */}

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Product Image
            </label>

            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />

            {form.image && (
              <p className="mt-2 text-sm text-slate-500">
                Selected: {form.image.name}
              </p>
            )}

            {/* Image Preview */}

            {imagePreview && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-medium text-slate-700">
                  Image Preview
                </p>

                <img
                  src={imagePreview}
                  alt="Product preview"
                  className="h-48 w-48 rounded-xl border border-slate-200 object-cover"
                />
              </div>
            )}
          </div>

          {/* Description */}

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Description
            </label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows="4"
              placeholder="Enter product description"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
          </div>

          {/* Submit */}

          <div className="md:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-gradient-to-r from-sky-400 to-pink-400 px-6 py-3 font-semibold text-white shadow-md transition hover:from-sky-500 hover:to-pink-500 hover:shadow-lg active:scale-95"
            >
              {editingId
                ? "Update Product"
                : "Create Product"}
            </button>
          </div>
        </form>
      </div>

      {/* Products List */}

      <div className="mt-10">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Products
            </h2>

            <p className="mt-1 text-slate-500">
              {products.length} product
              {products.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-slate-600">
              Loading products...
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-slate-500">
              No products found.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200">
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                      Product
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                      Image
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                      Price
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                      Stock
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                      Categories
                    </th>

                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                      Rating
                    </th>

                    <th className="px-6 py-4 text-right text-sm font-semibold text-slate-700">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      {/* Product */}

                      <td className="px-6 py-5">
                        <div>
                          <Link
                            to={`/products/${product.id}`}
                            className="font-semibold text-slate-900 hover:text-sky-600"
                          >
                            {product.name}
                          </Link>

                          <p className="mt-1 max-w-xs truncate text-sm text-slate-500">
                            {product.description ||
                              "No description"}
                          </p>
                        </div>
                      </td>

                      {/* Image */}

                      <td className="px-6 py-5">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-16 w-16 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                            No image
                          </div>
                        )}
                      </td>

                      {/* Price */}

                      <td className="px-6 py-5 font-semibold text-slate-900">
                        $
                        {Number(product.price).toFixed(2)}
                      </td>

                      {/* Stock */}

                      <td className="px-6 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-sm font-medium ${
                            product.stock === 0
                              ? "bg-red-100 text-red-700"
                              : product.stock <= 5
                              ? "bg-amber-100 text-amber-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>

                      {/* Categories */}

                      <td className="px-6 py-5">
                        <div className="flex flex-wrap gap-2">
                          {product.categories?.map(
                            (item) => (
                              <span
                                key={item.categoryId}
                                className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                              >
                                {item.category.name}
                              </span>
                            )
                          )}
                        </div>
                      </td>

                      {/* Rating */}

                      <td className="px-6 py-5">
                        <div className="text-sm">
                          <p className="font-semibold text-slate-900">
                            ⭐{" "}
                            {Number(
                              product.averageRating
                            ).toFixed(1)}
                          </p>

                          <p className="text-slate-500">
                            {product.reviewCount} reviews
                          </p>
                        </div>
                      </td>

                      {/* Actions */}

                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(product)
                            }
                            className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(product.id)
                            }
                            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}