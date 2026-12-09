"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function AddOrderItemPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;

  const [variants, setVariants] = useState<any[]>([]);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [tenantId, setTenantId] = useState("");

  useEffect(() => {
    async function loadData() {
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

      setTenantId(membership.tenant_id);

      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .select("id")
        .eq("id", orderId)
        .eq("tenant_id", membership.tenant_id)
        .single();

      if (orderError || !orderData) {
        setError("Sipariş bulunamadı.");
        setLoading(false);
        return;
      }

      const { data: productData } = await supabase
        .from("products")
        .select("id, name, sku, wholesale_price")
        .eq("tenant_id", membership.tenant_id);

      const { data: variantData, error: variantError } = await supabase
        .from("product_variants")
        .select("*")
        .eq("tenant_id", membership.tenant_id);

      if (variantError) {
        setError("Ürün seçenekleri yüklenemedi.");
      } else {
        const productMap = new Map(
          (productData || []).map((product) => [product.id, product])
        );

        const combined = (variantData || []).map((variant) => ({
          ...variant,
          product: productMap.get(variant.product_id),
        }));

        setVariants(combined);
      }

      setLoading(false);
    }

    loadData();
  }, [orderId]);

  const selected = variants.find(
    (variant) => variant.id === selectedVariant
  );

  async function addItem(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!selectedVariant) {
      setError("Lütfen bir ürün seçin.");
      return;
    }

    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount <= 0) {
      setError("Adet sıfırdan büyük tam sayı olmalıdır.");
      return;
    }

    setSaving(true);

    const { error: saveError } = await supabase.rpc("add_order_item", {
      p_order_id: orderId,
      p_variant_id: selectedVariant,
      p_quantity: amount,
    });

    setSaving(false);

    if (saveError) {
      setError(saveError.message);
      return;
    }

    setMessage("Ürün siparişe eklendi.");
    router.push(`/orders/${orderId}`);
    router.refresh();
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 p-6 text-white">
        Yükleniyor...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-2xl">
        <Link
          href={`/orders/${orderId}`}
          className="text-amber-400"
        >
          ← Siparişe Dön
        </Link>

        <h1 className="mt-6 text-2xl font-bold text-amber-400">
          Siparişe Ürün Ekle
        </h1>

        <form
          onSubmit={addItem}
          className="mt-6 space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-6"
        >
          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Ürün Seç
            </label>
            <select
              value={selectedVariant}
              onChange={(event) => setSelectedVariant(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
              required
            >
              <option value="">Ürün seçiniz</option>
              {variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.product?.name || "Ürün"} —{" "}
                  {variant.variant_sku || variant.product?.sku || "SKU yok"}
                  {" | "}
                  {variant.color || "Renk yok"}
                  {" | "}
                  {variant.size || "Beden yok"}
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div className="rounded-lg bg-slate-800 p-4">
              <p>
                Ürün: {selected.product?.name || "—"}
              </p>
              <p className="mt-2">
                Toptan fiyat:{" "}
                {Number(selected.product?.wholesale_price || 0).toLocaleString("tr-TR")} TL
              </p>
              <p className="mt-2">
                Mevcut stok: {selected.stock_quantity}
              </p>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Adet
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white"
              required
            />
          </div>

          {selected && (
            <p className="text-lg font-bold text-amber-400">
              Toplam:{" "}
              {(
                Number(selected.product?.wholesale_price || 0) *
                Number(quantity || 0)
              ).toLocaleString("tr-TR")} TL
            </p>
          )}

          {error && <p className="text-red-400">{error}</p>}
          {message && <p className="text-green-400">{message}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-amber-400 px-4 py-3 font-bold text-slate-950 disabled:opacity-50"
          >
            {saving ? "Ekleniyor..." : "Siparişe Ekle"}
          </button>
        </form>
      </div>
    </main>
  );
}
