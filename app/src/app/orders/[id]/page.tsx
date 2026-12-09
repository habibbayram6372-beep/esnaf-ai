"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const statusLabels: Record<string, string> = {
  new: "Yeni",
  pending_approval: "Onay Bekliyor",
  approved: "Onaylandı",
  preparing: "Hazırlanıyor",
  packed: "Paketlendi",
  shipped: "Kargoya Verildi",
  delivered: "Teslim Edildi",
  cancelled: "İptal Edildi",
};

export default function OrderDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOrder() {
      setLoading(true);
      setError("");

      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        setError("Giriş yapmanız gerekiyor.");
        setLoading(false);
        return;
      }

      const { data: membership } = await supabase
        .from("tenant_memberships")
        .select("tenant_id")
        .eq("user_id", authData.user.id)
        .eq("is_active", true)
        .single();

      if (!membership) {
        setError("İşletme üyeliği bulunamadı.");
        setLoading(false);
        return;
      }

      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .select("*")
        .eq("id", id)
        .eq("tenant_id", membership.tenant_id)
        .single();

      if (orderError || !orderData) {
        setError("Sipariş bulunamadı.");
        setLoading(false);
        return;
      }

      setOrder(orderData);

      const { data: itemData } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", id)
        .eq("tenant_id", membership.tenant_id);

      setItems(itemData || []);

      const { data: customerData } = await supabase
        .from("customers")
        .select("*")
        .eq("id", orderData.customer_id)
        .eq("tenant_id", membership.tenant_id)
        .single();

      setCustomer(customerData);
      setLoading(false);
    }

    loadOrder();
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 p-6 text-white">
        Yükleniyor...
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-slate-950 p-6 text-white">
        <p>{error || "Sipariş bulunamadı."}</p>
        <Link href="/orders" className="mt-4 inline-block text-amber-400">
          Siparişlere Dön
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-4xl">
        <Link href="/orders" className="text-amber-400">
          ← Siparişlere Dön
        </Link>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h1 className="text-2xl font-bold text-amber-400">
            Sipariş #{order.order_number}
          </h1>

          <p className="mt-3 text-slate-300">
            Müşteri: {customer?.company_name || customer?.contact_name || "—"}
          </p>

          <p className="mt-2 text-slate-300">
            Tarih: {new Date(order.created_at).toLocaleDateString("tr-TR")}
          </p>

          <p className="mt-2 text-slate-300">
            Durum: {statusLabels[order.status] || order.status}
          </p>

          {order.notes && (
            <p className="mt-2 text-slate-400">Not: {order.notes}</p>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-4 text-xl font-semibold">Sipariş Ürünleri</h2>
          <Link
            href={`/orders/${id}/add-item`}
            className="mb-4 inline-block rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950"
          >
            + Ürün Ekle
          </Link>

          {items.length === 0 ? (
            <p className="text-slate-400">
              Bu siparişe henüz ürün eklenmedi.
            </p>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="rounded-lg bg-slate-800 p-4">
                  <p className="font-semibold">{item.product_name_snapshot}</p>
                  <p className="mt-1 text-sm text-slate-400">
                    SKU: {item.sku_snapshot || "—"}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Adet: {item.quantity}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Birim fiyat: {Number(item.unit_price).toLocaleString("tr-TR")} TL
                  </p>
                  <p className="mt-2 font-semibold text-amber-400">
                    Tutar: {Number(item.line_total).toLocaleString("tr-TR")} TL
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-slate-700 pt-4 text-right">
            <p className="text-slate-400">Genel Toplam</p>
            <p className="text-2xl font-bold text-amber-400">
              {Number(order.grand_total).toLocaleString("tr-TR")} TL
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
