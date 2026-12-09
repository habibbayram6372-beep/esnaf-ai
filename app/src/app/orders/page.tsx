"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Order = {
  id: string;
  order_number: number;
  customer_id: string;
  status: string;
  currency: string;
  grand_total: number;
  created_at: string;
};

type Customer = {
  id: string;
  company_name: string | null;
  contact_name: string;
};

const statusNames: Record<string, string> = {
  new: "Yeni",
  pending_approval: "Onay bekliyor",
  approved: "Onaylandı",
  preparing: "Hazırlanıyor",
  packed: "Paketlendi",
  shipped: "Kargoya verildi",
  delivered: "Teslim edildi",
  cancelled: "İptal edildi",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    setLoading(true);
    setMessage("");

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

    const { data: orderData, error } = await supabase
      .from("orders")
      .select("id, order_number, customer_id, status, currency, grand_total, created_at")
      .eq("tenant_id", membership.tenant_id)
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("Siparişler yüklenemedi: " + error.message);
      setLoading(false);
      return;
    }

    const loadedOrders = (orderData || []) as Order[];
    setOrders(loadedOrders);

    const customerIds = [...new Set(loadedOrders.map((order) => order.customer_id))];

    if (customerIds.length > 0) {
      const { data: customerData, error: customerError } = await supabase
        .from("customers")
        .select("id, company_name, contact_name")
        .eq("tenant_id", membership.tenant_id)
        .in("id", customerIds);

      if (customerError) {
        setMessage("Müşteri bilgileri yüklenemedi: " + customerError.message);
      } else {
        setCustomers(customerData || []);
      }
    }

    setLoading(false);
  }

  function customerName(customerId: string) {
    const customer = customers.find((item) => item.id === customerId);
    return customer
      ? customer.company_name || customer.contact_name
      : "Müşteri bilgisi yok";
  }

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white md:p-8">
      <div className="mx-auto max-w-5xl">
        <a href="/" className="text-amber-400">
          ← Ana sayfa
        </a>

        <div className="mb-8 mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Sipariş Yönetimi</h1>
            <p className="mt-2 text-slate-400">
              Kayıtlı siparişlerinizi takip edin.
            </p>
          </div>

          <a
            href="/orders/new"
            className="rounded-lg bg-amber-400 px-5 py-3 font-bold text-slate-950"
          >
            + Yeni Sipariş
          </a>
        </div>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Siparişler</h2>
            <button
              onClick={loadOrders}
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-amber-400"
            >
              Yenile
            </button>
          </div>

          {loading ? (
            <p className="text-slate-400">Siparişler yükleniyor...</p>
          ) : message ? (
            <p className="text-amber-400">{message}</p>
          ) : orders.length === 0 ? (
            <p className="text-slate-400">Henüz sipariş oluşturulmadı.</p>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold text-amber-400">
                        Sipariş #{order.order_number}
                      </p>
                      <p className="mt-1 font-medium">
                        {customerName(order.customer_id)}
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        {new Date(order.created_at).toLocaleDateString("tr-TR")}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-bold">
                        {Number(order.grand_total).toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                        })}{" "}
                        {order.currency}
                      </p>
                      <span className="mt-2 inline-block rounded-full bg-slate-800 px-3 py-1 text-sm text-amber-300">
                        {statusNames[order.status] || order.status}
                      </span>
                    </div>
                  </div>
<a href={`/orders/${order.id}`} className="mt-4 inline-block rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950">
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
