"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [sector, setSector] = useState("textile");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              business_name: businessName.trim(),
              sector,
            },
          },
        });

        if (error) throw error;

        setMessage(
          "Kayıt başarılı. E-posta adresinizi onaylayın, ardından giriş yapın."
        );
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        const user = data.user;
        const savedBusinessName = user.user_metadata?.business_name;
        const savedSector = user.user_metadata?.sector;

        if (savedBusinessName && savedSector) {
          const slugBase = String(savedBusinessName)
            .toLowerCase()
            .replace(/ı/g, "i")
            .replace(/ğ/g, "g")
            .replace(/ü/g, "u")
            .replace(/ş/g, "s")
            .replace(/ö/g, "o")
            .replace(/ç/g, "c")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 40) || "isletme";

          const slug = `${slugBase}-${Math.random()
            .toString(36)
            .slice(2, 8)}`;

          const { error: tenantError } = await supabase.rpc(
            "create_tenant_with_owner",
            {
              tenant_name: savedBusinessName,
              tenant_slug: slug,
              tenant_sector: savedSector,
            }
          );

          if (tenantError) throw tenantError;

          const { error: updateError } = await supabase.auth.updateUser({
            data: {
              business_name: null,
              sector: null,
            },
          });

          if (updateError) throw updateError;
        }

        window.location.href = "/";
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Bir hata oluştu."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8"
      >
        <h1 className="text-3xl font-bold text-slate-900">
          ESNAF AI
        </h1>

        <p className="text-slate-600">
          Akıllı İşletme Yönetim Platformu
        </p>

        <h2 className="text-xl font-semibold text-slate-900">
          {isRegister ? "İşletme Hesabı Oluştur" : "Giriş Yap"}
        </h2>

        {isRegister && (
          <>
            <input
              type="text"
              required
              placeholder="İşletme adı"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-lg border p-3"
            />

            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              className="w-full rounded-lg border p-3"
            >
              <option value="textile">Tekstil</option>
              <option value="shoes">Ayakkabı</option>
              <option value="bags">Çanta</option>
              <option value="mixed">Karma</option>
            </select>
          </>
        )}

        <input
          type="email"
          required
          placeholder="E-posta adresi"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border p-3"
        />

        <input
          type="password"
          required
          minLength={6}
          placeholder="Şifre (en az 6 karakter)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border p-3"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-slate-900 p-3 font-semibold text-white"
        >
          {loading
            ? "Lütfen bekleyin..."
            : isRegister
              ? "İşletme Kaydı Oluştur"
              : "Giriş Yap"}
        </button>

        {message && (
          <p className="text-sm text-slate-700">{message}</p>
        )}

        <button
          type="button"
          onClick={() => {
            setIsRegister(!isRegister);
            setMessage("");
          }}
          className="w-full text-sm text-blue-700"
        >
          {isRegister
            ? "Zaten hesabım var"
            : "Yeni işletme hesabı oluştur"}
        </button>
      </form>
    </main>
  );
}
