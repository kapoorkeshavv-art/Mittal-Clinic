"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function CancelButton({ id }: { id: number }) {
  const [cancelled, setCancelled] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.from("prescriptions").select("cancelled_at").eq("id", id).single()
      .then(({ data }) => data && setCancelled(data.cancelled_at !== null));
  }, [id]);

  async function cancel() {
    if (!window.confirm("Cancel this prescription and return the stock?")) return;
    const { error } = await supabase.rpc("cancel_prescription", { p_id: id });
    if (error) return window.alert(error.message);
    setCancelled(true);
  }

  if (cancelled === null) return null;
  if (cancelled) return <p className="font-bold text-red-600">CANCELLED</p>;
  return <button type="button" onClick={cancel} className="underline">Cancel prescription</button>;
}