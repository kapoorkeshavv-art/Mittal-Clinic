"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type Medicine = {
  id: number; name: string; strength: string; reorder_level: number;
  batches: { batch_no: string; expiry_date: string; quantity: number }[];
};

export default function Alerts() {
  const router = useRouter();
  const [meds, setMeds] = useState<Medicine[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      const { data, error } = await supabase.from("medicines")
        .select("id, name, strength, reorder_level, batches(batch_no, expiry_date, quantity)")
        .order("name");
      if (error) setError(error.message);
      else setMeds(data);
    }
    load();
  }, [router]);

  if (error) return <p className="p-6 text-red-600">{error}</p>;
  if (!meds) return <p className="p-6">Loading...</p>;

  const day = (d: Date) => d.toLocaleDateString("en-CA");
  const today = day(new Date());
  const soon = day(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000));

  const low = meds.filter((m) =>
    m.batches.filter((b) => b.expiry_date > today)
      .reduce((sum, b) => sum + b.quantity, 0) <= m.reorder_level);

  const expiring = meds.flatMap((m) =>
    m.batches.filter((b) => b.quantity > 0 && b.expiry_date <= soon)
      .map((b) => ({ ...b, medicine: `${m.name} ${m.strength}` })))
    .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));

  return (
    <main className="mx-auto max-w-3xl p-6">
      <Link href="/" className="underline">Home</Link>
      <h1 className="my-4 text-2xl font-bold">Alerts</h1>

      <h2 className="font-bold">Low stock</h2>
      {low.length === 0 && <p>None</p>}
      {low.map((m) => <p key={m.id}>{m.name} {m.strength}</p>)}

      <h2 className="mt-6 font-bold">Expired or expiring within 90 days</h2>
      {expiring.length === 0 && <p>None</p>}
      {expiring.map((b) => (
        <p key={b.medicine + b.batch_no}>
          {b.medicine}, batch {b.batch_no}, qty {b.quantity}, expiry {b.expiry_date}
          {b.expiry_date <= today && " (EXPIRED)"}
        </p>
      ))}
    </main>
  );
}