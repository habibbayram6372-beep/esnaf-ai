"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Variant = {
  id: string;
  variant_sku: string | null;
  color: string | null;
  size: string | null;
  material: string | null;
  stock_quantity: number;
  low_stock_threshold: number;
};

type Product = {
status: string;
  id: string;
  name: string;
  sku: string | null;
  category: string | null;
  retail_price: number | null;
  wholesale_price: number | null;
  minimum_order_quantity: number;
  variants: Variant[];
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [tenantId, setTenantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("Tekstil");
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [minimumQuantity, setMinimumQuantity] = useState("1");
  const [variantSku, setVariantSku] = useState("");
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [material, setMaterial] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [lowStockThreshold, setLowStockThreshold] = useState("0");

  async function loadProducts(id: string) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("tenant_id", id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const productRows = data || [];
    const ids = productRows.map((p) => p.id);

    let variants: Variant[] = [];

    if (ids.length > 0) {
      const { data: variantRows, error: variantError } = await supabase
        .from("product_variants")
        .select("id, product_id, variant_sku, color, size, material, stock_quantity, low_stock_threshold")
        .in("product_id", ids);

      if (variantError) throw variantError;
      variants = (variantRows || []) as (Variant & { product_id: string })[];
    }

    setProducts(
      productRows.map((product) => ({
        ...product,
        variants: variants.filter(
          (variant) =>
            (variant as Variant & { product_id: string }).product_id === product.id
        ),
      }))
    );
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
        await loadProducts(membership.tenant_id);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Yükleme hatası.");
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  async function addProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!tenantId) return;

    setSaving(true);
    setMessage("");

    try {
      const { error } = await supabase.rpc("create_product_with_variant", {
        p_tenant_id: tenantId,
        p_name: name.trim(),
        p_sku: sku.trim() || null,
        p_category: category,
        p_retail_price: retailPrice ? Number(retailPrice) : null,
        p_wholesale_price: wholesalePrice ? Number(wholesalePrice) : null,
        p_minimum_order_quantity: Number(minimumQuantity),
        p_variant_sku: variantSku.trim() || null,
        p_color: color.trim() || null,
        p_size: size.trim() || null,
        p_material: material.trim() || null,
        p_dimensions: dimensions.trim() || null,
        p_stock_quantity: Number(stockQuantity),
        p_low_stock_threshold: Number(lowStockThreshold),
      });

      if (error) throw error;

      await loadProducts(tenantId);

      setName("");
      setSku("");
      setRetailPrice("");
      setWholesalePrice("");
      setMinimumQuantity("1");
      setVariantSku("");
      setColor("");
      setSize("");
      setMaterial("");
      setDimensions("");
      setStockQuantity("0");
      setLowStockThreshold("0");
      setMessage("Ürün ve stok bilgileri kaydedildi.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Kayıt hatası.");
    } finally {
      setSaving(false);
    }
  }

  const toggleArchive = async (product: Product) => {
    const newStatus =
      product.status === "archived" ? "active" : "archived";

    const { error } = await supabase
      .from("products")
      .update({ status: newStatus })
      .eq("id", product.id)
      .eq("tenant_id", tenantId);

    if (error) {
      setMessage(error.message);
      return;
    }

    setProducts((current) =>
      current.map((item) =>
        item.id === product.id
          ? { ...item, status: newStatus }
          : item
      )
    );

    setMessage(
      newStatus === "archived"
        ? "Ürün arşivlendi."
        : "Ürün arşivden çıkarıldı."
    );
  };

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-6">
      <header className="mb-8 rounded-2xl bg-slate-950 p-6 text-white">
        <h1 className="text-3xl font-bold">
          ESNAF <span className="text-amber-400">AI</span>
        </h1>
        <p className="mt-2 text-slate-300">Ürün ve Stok Yönetimi</p>
      </header>

      <section className="mb-8 rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-5 text-xl font-bold">Yeni Ürün Ekle</h2>

        <form onSubmit={addProduct} className="grid gap-4">
          <h3 className="font-bold">Ürün Bilgileri</h3>
          <input required placeholder="Ürün adı" value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg border p-3" />
          <input placeholder="Ürün kodu" value={sku} onChange={(e) => setSku(e.target.value)} className="rounded-lg border p-3" />

          <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border p-3">
            <option>Tekstil</option>
            <option>Ayakkabı</option>
            <option>Çanta</option>
            <option>Aksesuar</option>
          </select>

          <input type="number" min="0" step="0.01" placeholder="Perakende fiyatı (TL)" value={retailPrice} onChange={(e) => setRetailPrice(e.target.value)} className="rounded-lg border p-3" />
          <input type="number" min="0" step="0.01" placeholder="Toptan fiyatı (TL)" value={wholesalePrice} onChange={(e) => setWholesalePrice(e.target.value)} className="rounded-lg border p-3" />
          <input required type="number" min="1" placeholder="Minimum sipariş miktarı" value={minimumQuantity} onChange={(e) => setMinimumQuantity(e.target.value)} className="rounded-lg border p-3" />

          <hr />
          <h3 className="font-bold">Varyant Bilgileri</h3>
          <input placeholder="Varyant kodu" value={variantSku} onChange={(e) => setVariantSku(e.target.value)} className="rounded-lg border p-3" />
          <input placeholder="Renk" value={color} onChange={(e) => setColor(e.target.value)} className="rounded-lg border p-3" />
          <input placeholder="Beden / Numara" value={size} onChange={(e) => setSize(e.target.value)} className="rounded-lg border p-3" />
          <input placeholder="Kumaş / Malzeme" value={material} onChange={(e) => setMaterial(e.target.value)} className="rounded-lg border p-3" />
          <input placeholder="Ölçüler" value={dimensions} onChange={(e) => setDimensions(e.target.value)} className="rounded-lg border p-3" />

          <hr />
          <h3 className="font-bold">Stok Bilgileri</h3>
          <label>Başlangıç stok miktarı</label>
          <input required type="number" min="0" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} className="rounded-lg border p-3" />
          <label>Kritik stok sınırı</label>
          <input required type="number" min="0" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} className="rounded-lg border p-3" />

          <button disabled={saving || !tenantId} className="rounded-lg bg-slate-950 p-3 font-semibold text-white disabled:opacity-50">
            {saving ? "Kaydediliyor..." : "Ürünü Kaydet"}
          </button>
        </form>

        {message && <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm">{message}</p>}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow">
        <h2 className="mb-5 text-xl font-bold">Kayıtlı Ürünler ({products.length})</h2>

        {loading ? (
          <p>Ürünler yükleniyor...</p>
        ) : products.length === 0 ? (
          <p>Henüz ürün eklenmedi.</p>
        ) : (
          <div className="space-y-4">
            {products.map((product) => (
              <div key={product.id} className="rounded-lg border p-4">
                <h3 className="font-bold">{product.name}</h3>
<div className="mt-3">
  <a
    href={`/products/${product.id}/edit`}
    className="inline-block rounded-lg bg-amber-400 px-4 py-2 font-semibold text-slate-950"
  >
    Düzenle
  </a>
<button
  type="button"
  onClick={() => toggleArchive(product)}
  className="ml-2 rounded-lg bg-slate-200 px-4 py-2 font-semibold text-slate-800"
>
  {product.status === "archived" ? "Arşivden Çıkar" : "Arşivle"}
</button>

</div>
                <p className="text-sm text-slate-500">
                  Kod: {product.sku || "-"} | Kategori: {product.category || "-"}
                </p>
                <p className="mt-2 text-sm">
                  Perakende: {product.retail_price ?? "-"} TL | Toptan: {product.wholesale_price ?? "-"} TL
                </p>
                <p className="text-sm text-slate-500">
                  Minimum sipariş: {product.minimum_order_quantity}
                </p>

                {product.variants.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">Henüz varyant eklenmemiş.</p>
                ) : (
                  product.variants.map((variant) => (
                    <div key={variant.id} className="mt-3 rounded-lg bg-slate-100 p-3 text-sm">
                      <p className="font-semibold">Varyant: {variant.variant_sku || "-"}</p>
                      <p>Renk: {variant.color || "-"} | Beden: {variant.size || "-"}</p>
                      <p>Malzeme: {variant.material || "-"}</p>
                      <p>Mevcut stok: <strong>{variant.stock_quantity}</strong></p>
                      <p>Kritik stok sınırı: {variant.low_stock_threshold}</p>
                      {variant.stock_quantity <= variant.low_stock_threshold && (
                        <p className="mt-1 font-bold text-red-600">⚠️ Kritik stok uyarısı</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <a href="/" className="mt-6 inline-block font-semibold text-blue-700">← Ana panele dön</a>
    </main>
  );
}
