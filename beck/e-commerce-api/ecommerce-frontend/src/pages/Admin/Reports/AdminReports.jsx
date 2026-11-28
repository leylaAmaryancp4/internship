import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../services/api";

export default function AdminReports() {
  const [bestSellers, setBestSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/admin/reports/best-sellers");
        setBestSellers(response.data);
      } catch (err) {
        setError(
          err.response?.data?.error ||
            err.response?.data?.message ||
            "Failed to load reports"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-6 py-10">
      <Link
        to="/admin"
        className="text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        ← Back to Admin Dashboard
      </Link>

      <h1 className="mt-3 text-4xl font-bold text-slate-900">Reports</h1>
      <p className="mt-2 text-slate-600">
        Top products by quantity sold from delivered orders.
      </p>

      {loading && <p className="mt-6 text-slate-600">Loading reports...</p>}

      {error && (
        <div className="mt-6 rounded-xl bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {bestSellers.length === 0 ? (
            <div className="p-10 text-center text-slate-500">
              No delivered sales yet. Mark orders as delivered to see
              best-sellers.
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Rank
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">
                    Product
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-slate-700">
                    Units sold
                  </th>
                </tr>
              </thead>
              <tbody>
                {bestSellers.map((product, index) => (
                  <tr
                    key={product.id}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="px-6 py-4 text-slate-600">#{index + 1}</td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {product.name}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-slate-900">
                      {product.totalQuantitySold}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
