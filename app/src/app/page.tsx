export default function Home() {
  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <header className="rounded-2xl bg-slate-950 p-8 text-white">
        <h1 className="text-3xl font-bold">
          ESNAF <span className="text-amber-400">AI</span>
        </h1>
        <p className="mt-2 text-slate-300">
          Akıllı İşletme Yönetim Platformu
        </p>
      </header>

      <h2 className="mb-5 mt-8 text-2xl font-bold">
        Genel Bakış
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-white p-6 shadow">
          <p className="text-slate-500">Toplam Ürün</p>
          <p className="mt-3 text-3xl font-bold">0</p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow">
          <p className="text-slate-500">Toplam Müşteri</p>
          <p className="mt-3 text-3xl font-bold">0</p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow">
          <p className="text-slate-500">Siparişler</p>
          <p className="mt-3 text-3xl font-bold">0</p>
        </div>

        <div className="rounded-xl bg-white p-6 shadow">
          <p className="text-slate-500">Stok Hareketleri</p>
          <p className="mt-3 text-3xl font-bold">0</p>
        </div>
      </div>

      <section className="mt-8 rounded-xl bg-white p-6 shadow">
        <h3 className="text-xl font-bold">ESNAF AI Asistan</h3>
        <p className="mt-3 text-slate-600">
          İşletmenizi tek bir platformdan yönetin.
        </p>
      </section>
    </main>
  );
}