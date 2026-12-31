"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Medicine = {
  id: number;
  name: string;
  strength: string;
  reorder_level: number;
  batches: { batch_no: string; expiry_date: string; quantity: number }[];
};

const newMed = { name: "", strength: "", reorder_level: "10" };
const newStock = { medicine_id: "", batch_no: "", expiry: "", qty: "" };

export default function Medicines() {
  const router = useRouter();
  const [meds, setMeds] = useState<Medicine[]>([]);
  const [med, setMed] = useState(newMed);
  const [stock, setStock] = useState(newStock);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.replace("/login");

    const { data, error } = await supabase
      .from("medicines")
      .select("id, name, strength, reorder_level, batches(batch_no, expiry_date, quantity)")
      .order("name");
    if (error) setError(error.message);
    else setMeds(data);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  async function addMedicine(e: { preventDefault(): void }) {
    e.preventDefault();
    setError("");
    const { error } = await supabase.from("medicines").insert({
      name: med.name.trim(),
      strength: med.strength.trim(),
      reorder_level: Number(med.reorder_level),
    });
    if (error) return setError(error.message);
    setMed(newMed);
    load();
  }

  async function addStock(e: { preventDefault(): void }) {
    e.preventDefault();
    setError("");
    const { error } = await supabase.rpc("add_stock", {
      p_medicine_id: Number(stock.medicine_id),
      p_batch_no: stock.batch_no.trim().toUpperCase(),
      p_expiry: stock.expiry,
      p_qty: Number(stock.qty),
    });
    if (error) return setError(error.message);
    setStock(newStock);
    load();
  }


  const input = "rounded border border-gray-400 p-2 bg-transparent";
  const button = "rounded bg-blue-600 p-2 text-white";

  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/" className="underline">Home</Link>
      <h1 className="my-4 text-2xl font-bold">Medicines and stock</h1>
      {error && <p className="mb-3 text-red-600">{error}</p>}

      <h2 className="font-bold">New medicine</h2>
      <form onSubmit={addMedicine} className="my-2 grid gap-3 sm:grid-cols-2">
        <input className={input} placeholder="Name" required value={med.name}
          onChange={(e) => setMed({ ...med, name: e.target.value })} />
        <input className={input} placeholder="Strength, e.g. 500 mg" value={med.strength}
          onChange={(e) => setMed({ ...med, strength: e.target.value })} />
        <label className="flex items-center gap-2">
          Low stock at
          <input className={input} type="number" min="0" required value={med.reorder_level}
            onChange={(e) => setMed({ ...med, reorder_level: e.target.value })} />
        </label>
        <button className={button}>Add medicine</button>
      </form>

      <h2 className="mt-6 font-bold">Add stock</h2>
      <form onSubmit={addStock} className="my-2 grid gap-3 sm:grid-cols-2">
        <select className={input} required value={stock.medicine_id}
          onChange={(e) => setStock({ ...stock, medicine_id: e.target.value })}>
          <option value="">Choose medicine</option>
          {meds.map((m) => (
            <option key={m.id} value={m.id}>{m.name} {m.strength}</option>
          ))}
        </select>
        <input className={input} placeholder="Batch number" required value={stock.batch_no}
          onChange={(e) => setStock({ ...stock, batch_no: e.target.value })} />
        <label className="flex items-center gap-2">
          Expiry
          <input className={input} type="date" required value={stock.expiry}
            onChange={(e) => setStock({ ...stock, expiry: e.target.value })} />
        </label>
        <input className={input} type="number" min="1" placeholder="Quantity (units)" required
          value={stock.qty} onChange={(e) => setStock({ ...stock, qty: e.target.value })} />
        <button className={`${button} sm:col-span-2`}>Add stock</button>
      </form>

      <table className="mt-8 w-full text-left">
        <thead>
          <tr><th>Medicine</th><th>Usable stock</th><th>Status</th></tr>
        </thead>
        <tbody>
          {meds.map((m) => {
              const today = new Date().toLocaleDateString("en-CA");
  
            const total = m.batches
              .filter((b) => b.expiry_date > today)
              .reduce((sum, b) => sum + b.quantity, 0);
            const expired = m.batches.some((b) => b.expiry_date <= today && b.quantity > 0);
            return (
              <tr key={m.id} className="border-t border-gray-500">
                <td className="py-2">{m.name} {m.strength}</td>
                <td>{total}</td>
                <td>
                  {total <= m.reorder_level ? "Low stock " : "OK "}
                  {expired && "(has expired stock)"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </main>
  );
}