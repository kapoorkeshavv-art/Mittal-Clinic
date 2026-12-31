"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Patient = {
  id: number;
  name: string;
  date_of_birth: string | null;
  gender: string | null;
  phone: string | null;
  residence: string | null;
};

const empty = { name: "", date_of_birth: "", gender: "", phone: "", residence: "" };

function age(dob: string | null) {
  if (!dob) return "-";
  const b = new Date(dob);
  const now = new Date();
  let years = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() ||
    (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) years--;
  return years;
}

export default function Patients() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace("/login");

    let query = supabase.from("patients").select("*").order("name").limit(100);
    const term = search.replace(/[,()%]/g, "").trim();
    if (term) {
      query = query.or(
        `name.ilike.%${term}%,phone.ilike.%${term}%,residence.ilike.%${term}%`
      );
    }

    const { data, error } = await query;
    if (error) setError(error.message);
    else setPatients(data);
  }, [router, search]);

  useEffect(() => { load(); }, [load]);

  async function addPatient(e: { preventDefault(): void }) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.from("patients").insert({
      name: form.name.trim(),
      date_of_birth: form.date_of_birth || null,
      gender: form.gender || null,
      phone: form.phone.trim() || null,
      residence: form.residence.trim() || null,
    });
    setBusy(false);
    if (error) return setError(error.message);
    setForm(empty);
    load();
  }

  const input = "rounded border border-gray-400 p-2 bg-transparent";

  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/" className="underline">Home</Link>
      <h1 className="my-4 text-2xl font-bold">Patients</h1>

      <form onSubmit={addPatient} className="grid gap-3 sm:grid-cols-2">
        <input className={input} placeholder="Full name" required
          value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={input} placeholder="Phone" type="tel"
          value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <label className="flex items-center gap-2">
          Date of birth
          <input className={input} type="date" value={form.date_of_birth}
            onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
        </label>
        <select className={input} value={form.gender}
          onChange={(e) => setForm({ ...form, gender: e.target.value })}>
          <option value="">Gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
        <input className={`${input} sm:col-span-2`} placeholder="Residence (village or area)"
          value={form.residence}
          onChange={(e) => setForm({ ...form, residence: e.target.value })} />
        <button disabled={busy} className="rounded bg-blue-600 p-2 text-white sm:col-span-2">
          {busy ? "Saving..." : "Add patient"}
        </button>
      </form>

      {error && <p className="mt-3 text-red-600">{error}</p>}

      <input className={`${input} mt-8 w-full`} placeholder="Search by name, phone or residence"
        value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-x-auto">
        <table className="mt-4 w-full text-left">
          <thead>
            <tr><th>Name</th><th>Age</th><th>Gender</th><th>Phone</th><th>Residence</th></tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id} className="border-t border-gray-500">
                <td className="py-2 pr-3">{p.name}</td>
                <td className="pr-3">{age(p.date_of_birth)}</td>
                <td className="pr-3">{p.gender ?? "-"}</td>
                <td className="pr-3">{p.phone ?? "-"}</td>
                <td>{p.residence ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {patients.length === 0 && <p className="mt-2">No patients found.</p>}
    </main>
  );
}