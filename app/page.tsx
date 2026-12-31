"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "../lib/supabase";

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");

      const { data: staff } = await supabase
        .from("staff").select("full_name").eq("user_id", user.id).maybeSingle();

      if (!staff) {
        await supabase.auth.signOut();
        return router.replace("/login");
      }
      setName(staff.full_name);
    }
    load();
  }, [router]);

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (!name) return <p className="p-6">Loading...</p>;

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Welcome, {name}</h1>
      <Link href="/patients" className="mt-4 block underline">Patients</Link>
      <Link href="/medicines" className="mt-2 block underline">Medicines</Link>
      <Link href="/prescriptions" className="mt-2 block underline">Prescriptions</Link>
      <Link href="/alerts" className="mt-2 block underline">Alerts</Link>
      <button onClick={signOut} className="mt-4 rounded border px-4 py-2">
        Sign out
      </button>
    </main>
  );
}