import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../services/api";

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/categories");

      setCategories(response.data);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to load categories"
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

  const resetForm = () => {
    setForm({
      name: "",
      description: "",
    });

    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setError("");
      setMessage("");

      const data = {
        name: form.name,
        description: form.description,
      };

      if (editingId) {
        const response = await api.put(
          `/categories/${editingId}`,
          data
        );

        setCategories((prev) =>
          prev.map((category) =>
            category.id === editingId
              ? response.data
              : category
          )
        );

        setMessage("Category updated successfully.");
      } else {
        const response = await api.post(
          "/categories",
          data
        );

        setCategories((prev) => [
          ...prev,
          response.data,
        ]);

        setMessage("Category created successfully.");
      }

      resetForm();
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to save category"
      );
    }
  };

  const handleEdit = (category) => {
    setEditingId(category.id);

    setForm({
      name: category.name || "",
      description: category.description || "",
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (categoryId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this category?"
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setMessage("");

      await api.delete(
        `/categories/${categoryId}`
      );

      setCategories((prev) =>
        prev.filter(
          (category) => category.id !== categoryId
        )
      );

      if (editingId === categoryId) {
        resetForm();
      }

      setMessage("Category deleted successfully.");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to delete category"
      );
    }
  };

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
          Manage Categories
        </h1>

        <p className="mt-2 text-slate-600">
          Create, update, and delete product categories.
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

      {/* Form */}

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {editingId
                ? "Edit Category"
                : "Create Category"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {editingId
                ? "Update the category information."
                : "Add a new category to your store."}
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
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Category Name
            </label>

            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              placeholder="Enter category name"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Description
            </label>

            <input
              type="text"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter category description"
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-gradient-to-r from-sky-400 to-pink-400 px-6 py-3 font-semibold text-white shadow-md transition hover:from-sky-500 hover:to-pink-500 hover:shadow-lg active:scale-95"
            >
              {editingId
                ? "Update Category"
                : "Create Category"}
            </button>
          </div>
        </form>
      </div>

      {/* Categories */}

      <div className="mt-10">
        <div className="mb-5">
          <h2 className="text-2xl font-bold text-slate-900">
            Categories
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {categories.length} categor
            {categories.length === 1 ? "y" : "ies"}
          </p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-slate-600">
              Loading categories...
            </p>
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-slate-500">
              No categories found.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <div
                key={category.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-pink-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-100 text-2xl">
                    🏷️
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                    #{category.id}
                  </span>
                </div>

                <h3 className="mt-5 text-xl font-bold text-slate-900">
                  {category.name}
                </h3>

                <p className="mt-2 min-h-[48px] text-sm leading-6 text-slate-600">
                  {category.description ||
                    "No description"}
                </p>

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleEdit(category)
                    }
                    className="flex-1 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleDelete(category.id)
                    }
                    className="flex-1 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
