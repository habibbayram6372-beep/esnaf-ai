"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Variant = {
  id: string;
  product_id: string;
  variant_sku: string | null;
  color: string | null;
  size: string | null;
  stock_quantity: number;
  low_stock_threshold: number;
};

type Product = {
  id: string;
  name: string;
};

type StockItem = {
  variant: Variant;
  productName: string;
};

type Movement = {
  id: string;
  movement_type: string;
  quantity_delta: number;
  note: string | null;
  created_at: string;
};

export default function StockPage() {
  const [tenantId, setTenantId] = useState("");
  const [items, setItems] = useState<StockItem[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [movementType, setMovementType] = useState("purchase");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData(id: string) {
    const { data: products, error: productError } = await supabase
      .from("products")
      .select("id, name")
      .eq("tenant_id", id);

    if (productError) throw productError;

    const { data: variants, error: variantError } = await supabase
      .from("product_variants")
      .select("*")
      .eq("tenant_id", id);

    if (variantError) throw variantError;

    const productRows = (products || []) as Product[];
    const variantRows = (variants || []) as Variant[];

    const stockItems = variantRows.map((variant) => ({
      variant,
      productName:
        productRows.find((product) => product.id === variant.product_id)?.name ||
        "Ürün",
    }));

    setItems(stockItems);

    if (!selectedVariant && stockItems.length > 0) {
      setSelectedVariant(stockItems[0].variant.id);
    }

    const { data: history, error: historyError } = await supabase
      .from("inventory_movements")
      .select("id, movement_type, quantity_delta, note, created_at")
      .eq("tenant_id", id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (historyError) throw historyError;

    setMovements((history || []) as Movement[]);
  }

  useEffect(() => {
    async function init() {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError) throw userError;
        if (!userData.user) throw new Error("Önce giriş yapmalısınız.");

        const { data: membership, error } = await supabase
          .from("tenant_memberships")
          .select("tenant_id")
          .eq("user_id", userData.user.id)
          .eq("is_active", true)
          .maybeSingle();

        if (error) throw error;
        if (!membership) throw new Error("İşletme üyeliği bulunamadı.");

        setTenantId(membership.tenant_id);
        await loadData(membership.tenant_id);
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : "Veriler yüklenemedi."
        );
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  async function saveMovement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!tenantId || !selectedVariant) {
      setMessage("Önce bir ürün varyantı seçmelisiniz.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { data, error } = await supabase.rpc("record_stock_movement", {
        p_tenant_id: tenantId,
        p_variant_id: selectedVariant,
        p_movement_type: movementType,
        p_quantity: Number(quantity),
        p_note: note.trim() || null,
      });

      if (error) throw error;

      await loadData(tenantId);
      setQuantity("1");
      setNote("");
      setMessage(`İşlem başarılı. Yeni stok miktarı: ${data}`);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Stok işlemi kaydedilemedi."
      );
    } finally {
      setSaving(false);
    }
  }

  const movementNames: Record<string, string> = {
    opening: "Başlangıç stoğu",
    purchase: "Stok girişi",
    sale: "Satış",
    return: "İade",
    adjustment: "Stok düzeltme",
    reservation: "Rezervasyon",
    release: "Rezervasyon iptali",
  };

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-6">
      <header className="mb-8 rounded-2xl bg-slate-950 p-6 text-white">
        <h1 className="text-3xl font-bold">
          ESNAF <span className="text-amber-400">AI</span>
        </h1>
        <p className="mt-2 text-slate-300">Stok Hareketleri Yönetimi</p>
      </header>

      <section className="mb-8 rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-5 text-xl font-bold">Stok Giriş / Çıkış İşlemi</h2>

        <form onSubmit={saveMovement} className="grid gap-4">
          <label className="font-medium">Ürün / Varyant</label>
          <select
            required
            value={selectedVariant}
            onChange={(e) => setSelectedVariant(e.target.value)}
            className="rounded-lg border p-3"
          >
            {items.length === 0 && <option value="">Varyant bulunamadı</option>}
            {items.map(({ variant, productName }) => (
              <option key={variant.id} value={variant.id}>
                {productName} - {variant.color || "-"} / {variant.size || "-"}
                {" | Stok: "}{variant.stock_quantity}
              </option>
            ))}
          </select>

          <label className="font-medium">İşlem türü</label>
          <select
            value={movementType}
            onChange={(e) => setMovementType(e.target.value)}
            className="rounded-lg border p-3"
          >
            <option value="purchase">Stok girişi</option>
            <option value="sale">Satış / Stok çıkışı</option>
            <option value="return">Müşteri iadesi</option>
            <option value="adjustment">Stok düzeltme</option>
          </select>

          <label className="font-medium">
            {movementType === "adjustment"
              ? "Olması gereken toplam stok"
              : "Miktar"}
          </label>
          <input
            required
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="rounded-lg border p-3"
          />

          <label className="font-medium">Açıklama (isteğe bağlı)</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Örn. Tedarikçiden yeni ürün geldi"
            className="rounded-lg border p-3"
          />

          <button
            type="submit"
            disabled={saving || items.length === 0}
            className="rounded-lg bg-slate-950 p-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Kaydediliyor..." : "Stok İşlemini Kaydet"}
          </button>
        </form>

        {message && (
          <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm">
            {message}
          </p>
        )}
      </section>

      <section className="mb-8 rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-5 text-xl font-bold">Mevcut Stoklar</h2>

        {loading ? (
          <p>Yükleniyor...</p>
        ) : items.length === 0 ? (
          <p>Henüz stoklu varyant bulunmuyor.</p>
        ) : (
          <div className="space-y-3">
            {items.map(({ variant, productName }) => (
              <div key={variant.id} className="rounded-lg border p-4">
                <h3 className="font-bold">{productName}</h3>
                <p className="text-sm text-slate-500">
                  {variant.variant_sku || "-"} | {variant.color || "-"} |{" "}
                  {variant.size || "-"}
                </p>
                <p className="mt-2">
                  Mevcut stok: <strong>{variant.stock_quantity}</strong>
                </p>
                <p className="text-sm text-slate-500">
                  Kritik sınır: {variant.low_stock_threshold}
                </p>
                {variant.stock_quantity <= variant.low_stock_threshold && (
                  <p className="mt-1 font-bold text-red-600">
                    ⚠️ Kritik stok uyarısı
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-5 text-xl font-bold">Son 30 Stok Hareketi</h2>

        {loading ? (
          <p>Yükleniyor...</p>
        ) : movements.length === 0 ? (
          <p>Henüz stok hareketi bulunmuyor.</p>
        ) : (
          <div className="space-y-3">
            {movements.map((movement) => (
              <div key={movement.id} className="rounded-lg border p-3">
                <p className="font-semibold">
                  {movementNames[movement.movement_type] ||
                    movement.movement_type}
                </p>
                <p>
                  Miktar:{" "}
                  <strong>
                    {movement.quantity_delta > 0 ? "+" : ""}
                    {movement.quantity_delta}
                  </strong>
                </p>
                {movement.note && (
                  <p className="text-sm text-slate-500">{movement.note}</p>
                )}
                <p className="text-xs text-slate-400">
                  {new Date(movement.created_at).toLocaleString("tr-TR")}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <a href="/products" className="mt-6 inline-block font-semibold text-blue-700">
        ← Ürünlere dön
      </a>
    </main>
  );
}
