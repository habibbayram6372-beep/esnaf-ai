"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Customer = {
  id: string;
  company_name: string | null;
  contact_name: string;
  phone: string | null;
  email: string | null;
  country: string | null;
  city: string | null;
  language: string;
  customer_type: string;
  total_purchases: number;
  balance_due: number;
  notes: string | null;
};

export default function CustomerDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadCustomer() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        setMessage("Önce giriş yapmalısınız.");
        setLoading(false);
        return;
      }

      const { data: membership, error: membershipError } = await supabase
        .from("tenant_memberships")
        .select("tenant_id")
        .eq("user_id", authData.user.id)
        .eq("is_active", true)
        .single();

      if (membershipError || !membership) {
        setMessage("İşletme bilgisi bulunamadı.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("id", id)
        .eq("tenant_id", membership.tenant_id)
        .single();

      if (error || !data) {
        setMessage("Müşteri bulunamadı veya görüntüleme yetkiniz yok.");
      } else {
        setCustomer(data as Customer);
      }

      setLoading(false);
    }

    if (id) loadCustomer();
  }, [id]);

  if (loading) {
    return <main className="min-h-screen bg-slate-950 p-6 text-white">Yükleniyor...</main>;
  }

  if (!customer) {
    return (
      <main className="min-h-screen bg-slate-950 p-6 text-white">
        {message || "Müşteri bulunamadı."}
        <p className="mt-4">
          <a href="/customers" className="text-amber-400 underline">
            Müşteri listesine dön
          </a>
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white md:p-8">
      <div className="mx-auto max-w-4xl">
        <a href="/customers" className="text-amber-400 underline">
          ← Müşteri listesine dön
        </a>

        <h1 className="mt-6 text-3xl font-bold text-amber-400">
          {customer.company_name || customer.contact_name}
        </h1>
        <a
          href={`/customers/${id}/edit`}
          className="mt-4 inline-block rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950"
        >
          Müşteriyi Düzenle
        </a>
        <p className="mt-2 text-slate-400">
          {customer.customer_type === "international" ? "Yurtdışı müşteri" : "Yurtiçi müşteri"}
        </p>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Toplam alışveriş</p>
            <p className="mt-2 text-2xl font-bold text-amber-300">
              {Number(customer.total_purchases).toLocaleString("tr-TR")} TL
            </p>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Borç bakiyesi</p>
            <p className="mt-2 text-2xl font-bold text-red-400">
              {Number(customer.balance_due).toLocaleString("tr-TR")} TL
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="mb-4 text-xl font-semibold">İletişim Bilgileri</h2>
          <div className="space-y-3 text-slate-300">
            <p>Yetkili kişi: {customer.contact_name}</p>
            <p>Telefon: {customer.phone || "-"}</p>
            <p>E-posta: {customer.email || "-"}</p>
            <p>Ülke: {customer.country || "-"}</p>
            <p>Şehir: {customer.city || "-"}</p>
            <p>Dil: {customer.language}</p>
          </div>
        </section>

        <section className="mt-6 rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="mb-4 text-xl font-semibold">Müşteri Notları</h2>
          <p className="whitespace-pre-wrap text-slate-300">
            {customer.notes || "Henüz müşteri notu eklenmemiş."}
          </p>
        </section>
      </div>
    </main>
  );
}
