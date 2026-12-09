"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [tenantId, setTenantId] = useState("");
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [minimumOrderQuantity, setMinimumOrderQuantity] = useState("1");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [variants, setVariants] = useState<any[]>([]);

  useEffect(() => {
    async function loadProduct() {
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

      const { data: product, error: productError } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .eq("tenant_id", membership.tenant_id)
        .single();

      if (productError || !product) {
        setError("Ürün bulunamadı.");
        setLoading(false);
        return;
      }

      setName(product.name || "");
      setSku(product.sku || "");
      setCategory(product.category || "");
      setRetailPrice(product.retail_price?.toString() || "");
      setWholesalePrice(product.wholesale_price?.toString() || "");
      setMinimumOrderQuantity(
        product.minimum_order_quantity?.toString() || "1"
      );

      const { data: variantData, error: variantError } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", id)
        .eq("tenant_id", membership.tenant_id);

      if (variantError) {
        setError(variantError.message);
      } else {
        setVariants(variantData || []);
      }

      setLoading(false);
    }

    loadProduct();
  }, [id]);

  async function saveProduct(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("products")
      .update({
        name,
        sku: sku || null,
        category: category || null,
        retail_price: retailPrice ? Number(retailPrice) : null,
        wholesale_price: wholesalePrice ? Number(wholesalePrice) : null,
        minimum_order_quantity: Number(minimumOrderQuantity),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("tenant_id", tenantId);

    setSaving(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    for (const variant of variants) {
      const { error: variantError } = await supabase
        .from("product_variants")
        .update({
          variant_sku: variant.variant_sku || null,
          color: variant.color || null,
          size: variant.size || null,
          material: variant.material || null,
          dimensions: variant.dimensions || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", variant.id)
        .eq("product_id", id)
        .eq("tenant_id", tenantId);

      if (variantError) {
        setError(variantError.message);
        return;
      }
    }

    setMessage("Ürün başarıyla güncellendi.");
    router.push("/products");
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
        <Link href="/products" className="text-amber-400">
          ← Ürünlere Dön
        </Link>

        <h1 className="mt-6 text-2xl font-bold text-amber-400">
          Ürünü Düzenle
        </h1>

        <form
          onSubmit={saveProduct}
          className="mt-6 space-y-4 rounded-xl bg-white p-6 text-slate-900"
        >
          <label className="block font-semibold">Ürün Adı</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border p-3"
          />

          <label className="block font-semibold">Ürün SKU</label>
          <input
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            className="w-full rounded-lg border p-3"
          />

          <label className="block font-semibold">Kategori</label>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border p-3"
          />

          <label className="block font-semibold">Perakende Fiyatı (TL)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={retailPrice}
            onChange={(e) => setRetailPrice(e.target.value)}
            className="w-full rounded-lg border p-3"
          />

          <label className="block font-semibold">Toptan Fiyatı (TL)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={wholesalePrice}
            onChange={(e) => setWholesalePrice(e.target.value)}
            className="w-full rounded-lg border p-3"
          />

          <label className="block font-semibold">Minimum Sipariş Adedi</label>
          <input
            required
            type="number"
            min="1"
            step="1"
            value={minimumOrderQuantity}
            onChange={(e) => setMinimumOrderQuantity(e.target.value)}
            className="w-full rounded-lg border p-3"
          />

          <div className="mt-8 border-t pt-6">
            <h2 className="mb-4 text-xl font-bold">Ürün Seçenekleri</h2>

            {variants.length === 0 ? (
              <p className="text-slate-500">Bu ürüne ait seçenek bulunamadı.</p>
            ) : (
              variants.map((variant, index) => (
                <div key={variant.id} className="mb-4 space-y-3 rounded-lg border p-4">
                  <h3 className="font-semibold">Seçenek {index + 1}</h3>

                  <label className="block font-semibold">Varyant SKU</label>
                  <input
                    value={variant.variant_sku || ""}
                    onChange={(e) => setVariants(old => old.map(v => v.id === variant.id ? {...v, variant_sku: e.target.value} : v))}
                    className="w-full rounded-lg border p-3"
                  />

                  <label className="block font-semibold">Renk</label>
                  <input
                    value={variant.color || ""}
                    onChange={(e) => setVariants(old => old.map(v => v.id === variant.id ? {...v, color: e.target.value} : v))}
                    className="w-full rounded-lg border p-3"
                  />

                  <label className="block font-semibold">Beden / Numara</label>
                  <input
                    value={variant.size || ""}
                    onChange={(e) => setVariants(old => old.map(v => v.id === variant.id ? {...v, size: e.target.value} : v))}
                    className="w-full rounded-lg border p-3"
                  />

                  <label className="block font-semibold">Kumaş / Malzeme</label>
                  <input
                    value={variant.material || ""}
                    onChange={(e) => setVariants(old => old.map(v => v.id === variant.id ? {...v, material: e.target.value} : v))}
                    className="w-full rounded-lg border p-3"
                  />

                  <label className="block font-semibold">Ölçüler</label>
                  <input
                    value={variant.dimensions || ""}
                    onChange={(e) => setVariants(old => old.map(v => v.id === variant.id ? {...v, dimensions: e.target.value} : v))}
                    className="w-full rounded-lg border p-3"
                  />
                </div>
              ))
            )}
          </div>

          {error && <p className="text-red-600">{error}</p>}
          {message && <p className="text-green-600">{message}</p>}

          <button
            type="submit"
            disabled={saving || !tenantId}
            className="w-full rounded-lg bg-slate-950 p-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
          </button>
        </form>
      </div>
    </main>
  );
}
