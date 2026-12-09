"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Customer = {
  id: string;
  company_name: string | null;
  contact_name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  customer_type: string;
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [tenantId, setTenantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [customerType, setCustomerType] = useState("domestic");

  async function loadCustomers() {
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

    setTenantId(membership.tenant_id);

    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("tenant_id", membership.tenant_id)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setCustomers((data || []) as Customer[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  async function addCustomer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!contactName.trim()) {
      setMessage("Yetkili kişi adı zorunludur.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("customers").insert({
      tenant_id: tenantId,
      company_name: companyName.trim() || null,
      contact_name: contactName.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      city: city.trim() || null,
      customer_type: customerType,
    });

    if (error) {
      setMessage("Kayıt hatası: " + error.message);
    } else {
      setMessage("Müşteri başarıyla kaydedildi.");
      setCompanyName("");
      setContactName("");
      setPhone("");
      setEmail("");
      setCity("");
      setCustomerType("domestic");
      await loadCustomers();
    }

    setSaving(false);
  }

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white md:p-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-2 text-3xl font-bold text-amber-400">
          Müşteri Yönetimi
        </h1>
        <p className="mb-8 text-slate-400">
          Müşterilerinizi kaydedin ve yönetin.
        </p>

        <section className="mb-8 rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="mb-5 text-xl font-semibold">Yeni Müşteri Ekle</h2>

          <form onSubmit={addCustomer} className="grid gap-4 md:grid-cols-2">
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Firma adı"
              className="rounded-lg border border-slate-700 bg-slate-800 p-3"
            />

            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Yetkili kişi *"
              required
              className="rounded-lg border border-slate-700 bg-slate-800 p-3"
            />

            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Telefon"
              className="rounded-lg border border-slate-700 bg-slate-800 p-3"
            />

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-posta"
              className="rounded-lg border border-slate-700 bg-slate-800 p-3"
            />

            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Şehir"
              className="rounded-lg border border-slate-700 bg-slate-800 p-3"
            />

            <select
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 p-3"
            >
              <option value="domestic">Yurtiçi</option>
              <option value="international">Yurtdışı</option>
            </select>

            <button
              type="submit"
              disabled={saving || !tenantId}
              className="rounded-lg bg-amber-500 p-3 font-bold text-slate-950 disabled:opacity-50 md:col-span-2"
            >
              {saving ? "Kaydediliyor..." : "Müşteriyi Kaydet"}
            </button>
          </form>

          {message && (
            <p className="mt-4 text-sm text-amber-300">{message}</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-700 bg-slate-900 p-5">
          <h2 className="mb-5 text-xl font-semibold">Müşteri Listesi</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Firma, yetkili veya telefon ara..."
            className="mb-5 w-full rounded-lg border border-slate-700 bg-slate-800 p-3"
          />

          {loading ? (
            <p className="text-slate-400">Yükleniyor...</p>
          ) : customers.length === 0 ? (
            <p className="text-slate-400">Henüz müşteri kaydedilmedi.</p>
          ) : (
            <div className="space-y-3">
              {customers.filter((customer) => `${customer.company_name || ""} ${customer.contact_name} ${customer.phone || ""}`.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr"))).map((customer) => (
                <div
                  key={customer.id}
                  className="rounded-lg border border-slate-700 p-4"
                >
                  <h3 className="font-bold text-amber-300">
                    {customer.company_name || customer.contact_name}
                  </h3>
                  <p className="text-sm text-slate-300">
                    Yetkili: {customer.contact_name}
                  </p>
                  <p className="text-sm text-slate-400">
                    Telefon: {customer.phone || "-"}
                  </p>
                  <p className="text-sm text-slate-400">
                    Şehir: {customer.city || "-"}
                  </p>
                  <span className="mt-2 inline-block rounded bg-slate-800 px-2 py-1 text-xs text-amber-300">
                    {customer.customer_type === "international"
                      ? "Yurtdışı"
                      : "Yurtiçi"}
                  </span>
<a
  href={`/customers/${customer.id}`}
  className="mt-3 inline-block text-sm font-semibold text-amber-400 underline"
>
  Detayları Gör
</a>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
