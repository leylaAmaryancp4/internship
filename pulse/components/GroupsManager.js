"use client";

import { useEffect, useState } from "react";

async function request(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

export default function GroupsManager() {
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState({});
  const [lecturerDrafts, setLecturerDrafts] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [nextGroups, users] = await Promise.all([request("/api/groups"), request("/api/users")]);
      setGroups(nextGroups);
      setStudents(users.filter((user) => user.role === "STUDENT" && user.active));
      setStaff(users.filter((user) => user.role !== "STUDENT" && user.active));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createGroup(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await request("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.get("name"), description: form.get("description") || null })
      });
      formElement.reset();
      setSuccess("Group created.");
      await load();
    } catch (createError) {
      setError(createError.message);
    }
  }

  async function updateGroup(groupId, patch, message) {
    setError("");
    setSuccess("");
    try {
      await request(`/api/groups/${encodeURIComponent(groupId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      });
      setSuccess(message);
      await load();
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <form className="grid gap-4 rounded-2xl border border-line bg-card p-5 shadow-card sm:grid-cols-2" onSubmit={createGroup}>
        <h2 className="font-serif text-2xl sm:col-span-2">Create a group</h2>
        <label className="text-sm font-semibold">Group name
          <input className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal" name="name" required minLength={2} maxLength={120} />
        </label>
        <label className="text-sm font-semibold">Description <span className="font-normal text-ink/55">(optional)</span>
          <input className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal" name="description" maxLength={500} />
        </label>
        <div className="sm:col-span-2">
          <button className="rounded-lg bg-ink px-4 py-2.5 font-semibold text-white transition hover:bg-clay" type="submit">Create group</button>
        </div>
      </form>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      {success && <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900" role="status">{success}</p>}

      {loading ? <p className="text-sm text-ink/60">Loading groups…</p> : groups.length === 0 ? (
        <section className="rounded-2xl border border-line bg-card p-6 shadow-card">
          <p className="text-ink/60">No groups yet. Create one to organize student access.</p>
        </section>
      ) : (
        <ul className="space-y-4">
          {groups.map((group) => (
            <li className="rounded-2xl border border-line bg-card p-5 shadow-card" key={group.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl">{group.name}</h2>
                  {group.description && <p className="mt-1 text-sm text-ink/60">{group.description}</p>}
                </div>
                <button
                  className="rounded-lg border border-line px-3 py-2 text-sm font-semibold transition hover:border-clay hover:text-clay"
                  onClick={() => updateGroup(group.id, { archived: !group.archived }, group.archived ? "Group restored." : "Group archived.")}
                  type="button"
                >
                  {group.archived ? "Restore group" : "Archive group"}
                </button>
              </div>
              <div className="mt-5 border-t border-line pt-4">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-ink/55">Students ({group.members.length})</p>
                {group.members.length > 0 && (
                  <ul className="mt-3 divide-y divide-line">
                    {group.members.map(({ user }) => (
                      <li className="flex items-center justify-between gap-3 py-2 text-sm" key={user.id}>
                        <span>{user.name} <span className="text-ink/55">· {user.email}</span></span>
                        <button className="text-xs font-semibold text-clay hover:underline" onClick={() => updateGroup(group.id, { removeUserId: user.id }, "Student removed from group.")} type="button">Remove</button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <label className="sr-only" htmlFor={`student-${group.id}`}>Choose student to add to {group.name}</label>
                  <select
                    className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-sm"
                    id={`student-${group.id}`}
                    onChange={(event) => setSelectedStudents((current) => ({ ...current, [group.id]: event.target.value }))}
                    value={selectedStudents[group.id] || ""}
                  >
                    <option value="">Select a student to add</option>
                    {students.filter((student) => !group.members.some((member) => member.user.id === student.id)).map((student) => (
                      <option key={student.id} value={student.id}>{student.name} · {student.email}</option>
                    ))}
                  </select>
                  <button
                    className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-clay disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!selectedStudents[group.id] || group.archived}
                    onClick={() => updateGroup(group.id, { addUserId: selectedStudents[group.id] }, "Student added to group.")}
                    type="button"
                  >
                    Add student
                  </button>
                </div>
                <div className="mt-6 border-t border-line pt-4">
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-ink/55">Lecturers</p>
                  <ul className="mt-3 divide-y divide-line">
                    {(group.lecturers || []).map((link) => (
                      <li className="flex items-center justify-between gap-3 py-2 text-sm" key={link.lecturerId}>
                        <span>{link.lecturer.user.name} · {link.courseName}</span>
                        <button className="text-xs font-semibold text-clay hover:underline" onClick={() => updateGroup(group.id, { removeLecturerId: link.lecturerId }, "Lecturer removed.")} type="button">Remove</button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <label className="sr-only" htmlFor={`lecturer-${group.id}`}>Lecturer for {group.name}</label>
                    <select
                      className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
                      id={`lecturer-${group.id}`}
                      value={lecturerDrafts[group.id]?.userId || ""}
                      onChange={(event) => setLecturerDrafts((current) => ({ ...current, [group.id]: { ...current[group.id], userId: event.target.value } }))}
                    >
                      <option value="">Select a staff member</option>
                      {staff.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                    </select>
                    <label className="sr-only" htmlFor={`course-${group.id}`}>Course for {group.name}</label>
                    <input
                      className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
                      id={`course-${group.id}`}
                      placeholder="Course name"
                      value={lecturerDrafts[group.id]?.courseName || ""}
                      onChange={(event) => setLecturerDrafts((current) => ({ ...current, [group.id]: { ...current[group.id], courseName: event.target.value } }))}
                    />
                    <button
                      className="rounded-lg border border-line px-4 py-2 text-sm font-semibold disabled:opacity-50"
                      disabled={!lecturerDrafts[group.id]?.userId || (lecturerDrafts[group.id]?.courseName || "").trim().length < 2 || group.archived}
                      onClick={() => updateGroup(group.id, { addLecturer: { userId: lecturerDrafts[group.id].userId, courseName: lecturerDrafts[group.id].courseName.trim() } }, "Lecturer linked to this group.")}
                      type="button"
                    >
                      Link lecturer
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
