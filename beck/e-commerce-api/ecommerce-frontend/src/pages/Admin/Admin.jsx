import { Link } from "react-router-dom";

export default function Admin() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-10">
      {/* Header */}
      <div>
        <p className="text-sm font-medium uppercase tracking-wide text-sky-500">
          Administration
        </p>

        <h1 className="mt-2 text-4xl font-bold text-slate-900">
          Admin Dashboard
        </h1>

        <p className="mt-3 max-w-2xl text-slate-600">
          Manage your products, categories, orders, and store reports.
        </p>
      </div>

      {/* Admin sections */}
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Products */}
        <Link
          to="/admin/products"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-sky-200 hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-2xl">
            📦
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Products
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Create, update, and delete products and manage stock.
          </p>

          <span className="mt-5 inline-block text-sm font-semibold text-sky-600 group-hover:text-sky-700">
            Manage Products →
          </span>
        </Link>

        {/* Categories */}
        <Link
          to="/admin/categories"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-pink-200 hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-100 text-2xl">
            🏷️
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Categories
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Create and manage product categories.
          </p>

          <span className="mt-5 inline-block text-sm font-semibold text-pink-600 group-hover:text-pink-700">
            Manage Categories →
          </span>
        </Link>

        {/* Orders */}
        <Link
          to="/admin/orders"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-2xl">
            🛒
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Orders
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            View customer orders and update order statuses.
          </p>

          <span className="mt-5 inline-block text-sm font-semibold text-violet-600 group-hover:text-violet-700">
            Manage Orders →
          </span>
        </Link>

        {/* Reports */}
        <Link
          to="/admin/reports"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-2xl">
            📊
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Reports
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            View best-selling products and store statistics.
          </p>

          <span className="mt-5 inline-block text-sm font-semibold text-emerald-600 group-hover:text-emerald-700">
            View Reports →
          </span>
        </Link>
      </div>

      {/* Quick information */}
      <div className="mt-10 rounded-2xl bg-gradient-to-r from-sky-50 to-pink-50 p-8">
        <h2 className="text-2xl font-bold text-slate-900">
          Store Management
        </h2>

        <p className="mt-2 text-slate-600">
          Use the sections above to manage your e-commerce platform.
        </p>
      </div>
    </section>
  );
}