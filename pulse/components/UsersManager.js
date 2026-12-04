"use client";

import { useEffect, useState } from "react";

const roles = ["ADMIN", "EDU_LEAD", "ADMIN_LEAD", "DIRECTOR", "STUDENT"];
const roleLabels = {
  ADMIN: "Administrator",
  EDU_LEAD: "Education lead",
  ADMIN_LEAD: "Admin lead",
  DIRECTOR: "Director",
  STUDENT: "Student"
};

async function request(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

export default function UsersManager({ viewerId }) {
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [nextUsers, nextGroups] = await Promise.all([
        request("/api/users"),
        request("/api/groups")
      ]);
      setUsers(nextUsers);
      setGroups(nextGroups);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createUser(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await request("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
          role: form.get("role"),
          groupIds: form.getAll("groupIds")
        })
      });
      formElement.reset();
      setSuccess("Account created.");
      await load();
    } catch (createError) {
      setError(createError.message);
    }
  }

  async function updateUser(userId, patch) {
    setError("");
    setSuccess("");
    try {
      await request(`/api/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      });
      setSuccess("Account updated.");
      await load();
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <form className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-card sm:grid-cols-2 lg:grid-cols-3" onSubmit={createUser}>
        <h2 className="font-serif text-2xl sm:col-span-2 lg:col-span-3">Create an account</h2>
        <label className="text-sm font-semibold">Full name
          <input className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal" name="name" required minLength={2} maxLength={120} />
        </label>
        <label className="text-sm font-semibold">Email
          <input className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal" name="email" type="email" required maxLength={180} />
        </label>
        <label className="text-sm font-semibold">Temporary password
          <input className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal" name="password" type="password" required minLength={8} maxLength={100} autoComplete="new-password" />
        </label>
        <label className="text-sm font-semibold">Role
          <select className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal" name="role" defaultValue="STUDENT">
            {roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold sm:col-span-2">Student groups <span className="font-normal text-ink/55">(applies to student accounts)</span>
          <select className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal" name="groupIds" multiple size={Math.min(Math.max(groups.length, 2), 5)}>
            {groups.filter((group) => !group.archived).map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
          </select>
        </label>
        <div className="flex items-end">
          <button className="w-full rounded-lg bg-ink px-4 py-2.5 font-semibold text-white transition hover:bg-clay" type="submit">Create account</button>
        </div>
      </form>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      {success && <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900" role="status">{success}</p>}

      <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-serif text-2xl">Accounts</h2>
        </div>
        {loading ? <p className="px-5 py-6 text-sm text-ink/60">Loading accounts…</p> : users.length === 0 ? (
          <p className="px-5 py-6 text-sm text-ink/60">No accounts found.</p>
        ) : (
          <ul className="divide-y divide-line">
            {users.map((user) => (
              <li className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between" key={user.id}>
                <div>
                  <p className="font-semibold">{user.name}</p>
                  <p className="mt-1 text-sm text-ink/60">{user.email}</p>
                  {user.memberships.length > 0 && <p className="mt-1 text-xs text-ink/55">{user.memberships.map((membership) => membership.group.name).join(", ")}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="sr-only" htmlFor={`role-${user.id}`}>Role for {user.name}</label>
                  <select
                    className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
                    disabled={user.id === viewerId}
                    id={`role-${user.id}`}
                    onChange={(event) => updateUser(user.id, { role: event.target.value })}
                    value={user.role}
                  >
                    {roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
                  </select>
                  <span className={`text-xs font-bold uppercase tracking-wide ${user.active ? "text-moss" : "text-ink/45"}`}>{user.active ? "Active" : "Inactive"}</span>
                  <button
                    className="rounded-lg border border-line px-3 py-2 text-sm font-semibold transition hover:border-clay hover:text-clay disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={user.id === viewerId}
                    onClick={() => updateUser(user.id, { active: !user.active })}
                    type="button"
                  >
                    {user.active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
