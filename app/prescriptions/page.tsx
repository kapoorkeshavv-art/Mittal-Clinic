"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CancelButton from "./CancelButton";
import { supabase } from "../../lib/supabase";

type Option = { id: number; name: string; phone?: string; strength?: string };
type Rx = {
  id: number; created_at: string; notes: string | null;
  prescription_items: {
    id: number; dose: string; quantity: number; dispensed_here: boolean;
    medicines: { name: string; strength: string };
  }[];
};

const emptyRow = { medicine_id: "", dose: "", quantity: "", dispensed_here: true };

export default function Prescriptions() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [patients, setPatients] = useState<Option[]>([]);
  const [meds, setMeds] = useState<Option[]>([]);
  const [patientId, setPatientId] = useState("");
  const [rows, setRows] = useState([emptyRow]);
  const [notes, setNotes] = useState("");
  const [history, setHistory] = useState<Rx[]>([]);
  const [saved, setSaved] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) router.replace("/login");
    });
    supabase.from("medicines").select("id, name, strength").order("name")
      .then(({ data }) => setMeds(data ?? []));
  }, [router]);

  useEffect(() => {
    let query = supabase.from("patients").select("id, name, phone").order("name").limit(20);
    const term = search.replace(/[,()%]/g, "").trim();
    if (term) query = query.or(`name.ilike.%${term}%,phone.ilike.%${term}%`);
    query.then(({ data }) => setPatients(data ?? []));
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setHistory([]);
    if (patientId) {
      supabase.from("prescriptions")
        .select("id, created_at, notes, prescription_items(id, dose, quantity, dispensed_here, medicines(name, strength))")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .then(({ data, error }) => {
          if (cancelled) return;
          if (error) setMessage(error.message);
          else setHistory(data as unknown as Rx[]);
        });
    }
    return () => { cancelled = true; };
  }, [patientId, saved]);

  function choosePatient(id: string) {
    setPatientId(id);
    setRows([emptyRow]);
    setNotes("");
    setMessage("");
  }

  function change(index: number, values: Partial<typeof emptyRow>) {
    setRows(rows.map((r, i) => (i === index ? { ...r, ...values } : r)));
  }

  async function save(e: { preventDefault(): void }) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const { error } = await supabase.rpc("create_prescription", {
      p_patient_id: Number(patientId),
      p_notes: notes,
      p_items: rows.map((r) => ({
        ...r, medicine_id: Number(r.medicine_id), quantity: Number(r.quantity),
      })),
    });
    setBusy(false);
    if (error) return setMessage(error.message);
    setRows([emptyRow]);
    setNotes("");
    setSaved(saved + 1);
    setMessage("Prescription saved");
  }

  const input = "rounded border border-gray-400 p-2 bg-transparent";

  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/" className="underline">Home</Link>
      <h1 className="my-4 text-2xl font-bold">New prescription</h1>

      <form onSubmit={save} className="grid gap-3">
        <input className={input} placeholder="Search patient by name or phone" value={search}
          onChange={(e) => { setSearch(e.target.value); choosePatient(""); }} />
        <select className={input} required value={patientId}
          onChange={(e) => choosePatient(e.target.value)}>
          <option value="">Choose patient</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>{p.name} {p.phone}</option>
          ))}
        </select>

        {rows.map((r, i) => (
          <div key={i} className="grid gap-2 border-t border-gray-500 pt-3">
            <select className={input} required value={r.medicine_id}
              onChange={(e) => change(i, { medicine_id: e.target.value })}>
              <option value="">Choose medicine</option>
              {meds.map((m) => (
                <option key={m.id} value={m.id}>{m.name} {m.strength}</option>
              ))}
            </select>
            <input className={input} required placeholder="Dose, e.g. 1-0-1 for 5 days"
              value={r.dose} onChange={(e) => change(i, { dose: e.target.value })} />
            <input className={input} required type="number" min="1" placeholder="Total quantity"
              value={r.quantity} onChange={(e) => change(i, { quantity: e.target.value })} />
            <label>
              <input type="checkbox" checked={r.dispensed_here}
                onChange={(e) => change(i, { dispensed_here: e.target.checked })} /> Given from clinic
            </label>
          </div>
        ))}

        <button type="button" className="underline" onClick={() => setRows([...rows, emptyRow])}>
          Add another medicine
        </button>
        <textarea className={input} placeholder="Notes" value={notes}
          onChange={(e) => setNotes(e.target.value)} />
        <button disabled={busy} className="rounded bg-blue-600 p-2 text-white">
          {busy ? "Saving..." : "Save prescription"}
        </button>
      </form>
      {message && <p className="mt-3 font-bold">{message}</p>}

      <h2 className="mt-8 font-bold">Previous prescriptions</h2>
      {history.map((h) => (
        <div key={h.id} className="mt-3 border-t border-gray-500 pt-2">
          <p>{new Date(h.created_at).toLocaleDateString("en-IN")} {h.notes}</p>
          {h.prescription_items.map((it) => (
            <p key={it.id}>
              {it.medicines.name} {it.medicines.strength}: {it.dose}, qty {it.quantity}
              {!it.dispensed_here && " (bought outside)"}
            </p>
          ))}
        </div>
      ))}
    </main>
  );
}