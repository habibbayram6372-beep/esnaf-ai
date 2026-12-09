"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Customer = {
  id: string;
  company_name: string | null;
  contact_name: string;
};

export default function NewOrderPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [tenantId, setTenantId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadCustomers();
  }, []);

  async function loadCustomers() {
    const { data: auth } = await supabase.auth.getUser();

    if (!auth.user) {
      setMessage("Lütfen önce giriş yapın.");
      setLoading(false);
      return;
    }

    const { data: membership, error: membershipError } = await supabase
      .from("tenant_memberships")
      .select("tenant_id")
      .eq("user_id", auth.user.id)
      .eq("is_active", true)
      .single();

    if (membershipError || !membership) {
      setMessage("İşletme bilgisi bulunamadı.");
      setLoading(false);
      return;
    }

    setTenantId(membership.tenant_id);

    const { data, error } = await supabase
      .from("customers")
      .select("id, company_name, contact_name")
      .eq("tenant_id", membership.tenant_id)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Müşteriler yüklenemedi: " + error.message);
    } else {
      setCustomers(data || []);
    }

    setLoading(false);
  }

  async function createOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!customerId || !tenantId) {
      setMessage("Lütfen bir müşteri seçin.");
      return;
    }

    setSaving(true);

    const { data: auth } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("orders")
      .insert({
        tenant_id: tenantId,
        customer_id: customerId,
        created_by: auth.user?.id,
        notes: notes || null,
      })
      .select("id, order_number")
      .single();

    if (error) {
      setMessage("Sipariş oluşturulamadı: " + error.message);
      setSaving(false);
      return;
    }

    setMessage(`Sipariş başarıyla oluşturuldu! Sipariş No: ${data.order_number}`);
    setSaving(false);

    setTimeout(() => {
      router.push("/orders");
      router.refresh();
    }, 1200);
  }

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white md:p-8">
      <div className="mx-auto max-w-3xl">
        <a href="/orders" className="text-amber-400">
          ← Siparişlere dön
        </a>

        <h1 className="mb-2 mt-6 text-3xl font-bold">Yeni Sipariş</h1>
        <p className="mb-8 text-slate-400">
          Müşterinizi seçerek yeni sipariş kaydı oluşturun.
        </p>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          {loading ? (
            <p className="text-slate-400">Müşteriler yükleniyor...</p>
          ) : (
            <form onSubmit={createOrder} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Müşteri
                </label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                  required
                >
                  <option value="">Müşteri seçin</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.company_name || customer.contact_name}
                    </option>
                  ))}
                </select>

                {customers.length === 0 && (
                  <p className="mt-2 text-sm text-amber-400">
                    Henüz kayıtlı müşteri yok.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Sipariş Notu
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Siparişle ilgili notlar..."
                  rows={4}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3"
                />
              </div>

              <button
                type="submit"
                disabled={saving || customers.length === 0}
                className="w-full rounded-lg bg-amber-400 px-5 py-3 font-bold text-slate-950 disabled:opacity-50"
              >
                {saving ? "Oluşturuluyor..." : "Sipariş Oluştur"}
              </button>
            </form>
          )}

          {message && (
            <p className="mt-5 rounded-lg bg-slate-800 p-3 text-sm">
              {message}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
