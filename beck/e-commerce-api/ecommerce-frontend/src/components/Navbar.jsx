import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const [search, setSearch] = useState("");

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const query = search.trim();

    if (!query) {
      navigate("/products");
      return;
    }

    navigate(`/products?search=${encodeURIComponent(query)}`);
  };

  return (
    <nav className="flex min-h-[76px] flex-wrap items-center gap-x-8 gap-y-3 border-b border-sky-100 bg-gradient-to-r from-rose-100 via-pink-300 to-sky-200 px-5 py-4 text-slate-800 shadow-[0_2px_12px_rgba(15,23,42,0.04)] sm:px-8">
      <Link
        to="/"
        className="flex shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 transition hover:text-sky-700 sm:text-2xl"
      >
        <span>E-Commerce</span>
      </Link>

      <form
        onSubmit={handleSearch}
        className="order-3 flex w-full items-center rounded-xl border border-sky-100 bg-white/80 px-3 transition focus-within:border-sky-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-400/15 sm:order-none sm:ml-auto sm:max-w-md sm:flex-1"
      >
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products..."
          aria-label="Search products"
          className="w-full bg-transparent py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />

        <button
          type="submit"
          className="ml-2 rounded-lg bg-sky-500 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-sky-600"
        >
          Search
        </button>
      </form>

      <div className="order-4 flex w-full items-center gap-1 overflow-x-auto whitespace-nowrap sm:order-none sm:ml-2 sm:w-auto sm:gap-2">
        <Link
          to="/"
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-white/70 hover:text-slate-950"
        >
          Home
        </Link>

        <Link
          to="/products"
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-white/70 hover:text-slate-950"
        >
          Products
        </Link>

        {user && (
          <>
            <Link
              to="/cart"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-white/70 hover:text-slate-950"
            >
              Cart
            </Link>

            <Link
              to="/orders"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-white/70 hover:text-slate-950"
            >
              Orders
            </Link>
          </>
        )}

        {isAdmin && (
          <Link
            to="/admin"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-white/70 hover:text-slate-950"
          >
            Admin
          </Link>
        )}

        {user ? (
          <>
            <span className="hidden px-2 text-sm text-slate-600 sm:inline">
              {user.name || user.email}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-white/70 hover:text-slate-950"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-white/70 hover:text-slate-950"
            >
              Login
            </Link>

            <Link
              to="/register"
              className="ml-1 rounded-lg bg-pink-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-600"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
