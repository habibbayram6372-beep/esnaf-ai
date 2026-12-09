"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function EditCustomerPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [tenantId, setTenantId] = useState("");

  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [customerType, setCustomerType] = useState("domestic");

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

      setTenantId(membership.tenant_id);

      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("id", id)
        .eq("tenant_id", membership.tenant_id)
        .single();

      if (error || !data) {
        setMessage("Müşteri bulunamadı.");
        setLoading(false);
        return;
      }

      setCompanyName(data.company_name || "");
      setContactName(data.contact_name || "");
      setPhone(data.phone || "");
      setEmail(data.email || "");
      setCountry(data.country || "");
      setCity(data.city || "");
      setCustomerType(data.customer_type || "domestic");

      setLoading(false);
    }

    if (id) loadCustomer();
  }, [id]);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!contactName.trim()) {
      setMessage("Yetkili kişi alanı boş bırakılamaz.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("customers")
      .update({
        company_name: companyName || null,
        contact_name: contactName,
        phone: phone || null,
        email: email || null,
        country: country || null,
        city: city || null,
        customer_type: customerType,
      })
      .eq("id", id)
      .eq("tenant_id", tenantId);

    if (error) {
      setMessage("Kaydetme hatası: " + error.message);
      setSaving(false);
      return;
    }

    router.push(`/customers/${id}`);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 p-6 text-white">
        Yükleniyor...
      </main>
    );
  }

  if (message && !tenantId) {
    return (
      <main className="min-h-screen bg-slate-950 p-6 text-white">
        {message}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white md:p-8">
      <div className="mx-auto max-w-2xl">
        <a
          href={`/customers/${id}`}
          className="text-amber-400 underline"
        >
          ← Müşteri detayına dön
        </a>

        <h1 className="mb-6 mt-6 text-3xl font-bold text-amber-400">
          Müşteriyi Düzenle
        </h1>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Firma adı
            </label>
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Yetkili kişi *
            </label>
            <input
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Telefon
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              E-posta
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Ülke
            </label>
            <input
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Şehir
            </label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-300">
              Müşteri türü
            </label>
            <select
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-white"
            >
              <option value="domestic">Yurtiçi</option>
              <option value="international">Yurtdışı</option>
            </select>
          </div>

          {message && (
            <p className="text-sm text-red-400">{message}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-amber-400 p-3 font-bold text-slate-950 disabled:opacity-50"
          >
            {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
          </button>
        </form>
      </div>
    </main>
  );
}
