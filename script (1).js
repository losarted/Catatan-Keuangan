// ====== Kalkulator Keuangan (versi website) ======
const STORAGE_KEY = "keuangan_data_v1";
const KATEGORI_KELUAR = ["Makan", "Transport", "Belanja", "Tagihan", "Hiburan", "Lainnya"];
const KATEGORI_MASUK = ["Gaji", "Bonus", "Uang saku", "Lainnya"];
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// ---------- data ----------
let data = muat();
let mode = "harian";
let acuan = hariIniStr();

function muat() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function simpan() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ---------- helper tanggal (pakai waktu lokal, format YYYY-MM-DD) ----------
function pad(n) {
  return String(n).padStart(2, "0");
}
function toStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function fromStr(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function hariIniStr() {
  return toStr(new Date());
}
function geser(str, hari) {
  const d = fromStr(str);
  d.setDate(d.getDate() + hari);
  return toStr(d);
}
function geserBulan(str, n) {
  const d = fromStr(str);
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  return toStr(d);
}
function tglIndo(str) {
  const d = fromStr(str);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

function rentang(m, ref) {
  const d = fromStr(ref);
  if (m === "harian") return [ref, ref];
  if (m === "mingguan") {
    const selisihSenin = (d.getDay() + 6) % 7; // Senin = 0
    const senin = geser(ref, -selisihSenin);
    return [senin, geser(senin, 6)];
  }
  const awal = new Date(d.getFullYear(), d.getMonth(), 1);
  const akhir = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return [toStr(awal), toStr(akhir)];
}

// ---------- helper format ----------
function rupiah(n) {
  const teks = Math.abs(n).toLocaleString("id-ID");
  return (n < 0 ? "-Rp" : "Rp") + teks;
}

// ---------- elemen ----------
const $ = (id) => document.getElementById(id);
const form = $("formTransaksi");
const inTanggal = $("tanggal");
const inJumlah = $("jumlah");
const inKategori = $("kategori");
const inKet = $("keterangan");
const pesan = $("pesan");

// ---------- form ----------
function isiKategori() {
  const jenis = form.jenis.value;
  const daftar = jenis === "masuk" ? KATEGORI_MASUK : KATEGORI_KELUAR;
  inKategori.innerHTML = "";
  daftar.forEach((k) => {
    const o = document.createElement("option");
    o.value = k;
    o.textContent = k;
    inKategori.appendChild(o);
  });
}
form.querySelectorAll('input[name="jenis"]').forEach((r) => r.addEventListener("change", isiKategori));

inJumlah.addEventListener("input", () => {
  const angka = inJumlah.value.replace(/\D/g, "");
  inJumlah.value = angka ? Number(angka).toLocaleString("id-ID") : "";
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const jumlah = Number(inJumlah.value.replace(/\D/g, ""));
  if (!jumlah || jumlah <= 0) {
    pesan.textContent = "Jumlah harus lebih dari 0.";
    return;
  }
  data.push({
    id: Date.now() + Math.random(),
    tanggal: inTanggal.value || hariIniStr(),
    jenis: form.jenis.value,
    jumlah,
    kategori: inKategori.value,
    keterangan: inKet.value.trim(),
  });
  simpan();
  pesan.textContent = `Tersimpan: ${rupiah(jumlah)}`;
  inJumlah.value = "";
  inKet.value = "";
  acuan = inTanggal.value || hariIniStr(); // lompat ke periode transaksi yang baru dicatat
  render();
});

// ---------- tabs & navigasi ----------
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    mode = btn.dataset.mode;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });
});

function langkah(arah) {
  if (mode === "harian") acuan = geser(acuan, arah);
  else if (mode === "mingguan") acuan = geser(acuan, 7 * arah);
  else acuan = geserBulan(acuan, arah);
  render();
}
$("prev").addEventListener("click", () => langkah(-1));
$("next").addEventListener("click", () => langkah(1));
$("hariIni").addEventListener("click", () => {
  acuan = hariIniStr();
  render();
});
$("tanggalAcuan").addEventListener("change", (e) => {
  if (e.target.value) {
    acuan = e.target.value;
    render();
  }
});

// ---------- render ----------
function render() {
  const [awal, akhir] = rentang(mode, acuan);
  const terpilih = data
    .filter((t) => t.tanggal >= awal && t.tanggal <= akhir)
    .sort((a, b) => (a.tanggal === b.tanggal ? b.id - a.id : b.tanggal.localeCompare(a.tanggal)));

  // label periode
  let label;
  if (mode === "harian") label = tglIndo(awal);
  else if (mode === "mingguan") label = `${tglIndo(awal)} – ${tglIndo(akhir)}`;
  else {
    const d = fromStr(awal);
    label = `${BULAN[d.getMonth()]} ${d.getFullYear()}`;
  }
  $("labelPeriode").textContent = label;
  $("tanggalAcuan").value = acuan;

  // ringkasan periode
  const masuk = terpilih.filter((t) => t.jenis === "masuk").reduce((s, t) => s + t.jumlah, 0);
  const keluar = terpilih.filter((t) => t.jenis === "keluar").reduce((s, t) => s + t.jumlah, 0);
  $("sumMasuk").textContent = rupiah(masuk);
  $("sumKeluar").textContent = rupiah(keluar);
  $("sumSaldo").textContent = rupiah(masuk - keluar);

  // saldo total semua waktu
  const totalMasuk = data.filter((t) => t.jenis === "masuk").reduce((s, t) => s + t.jumlah, 0);
  const totalKeluar = data.filter((t) => t.jenis === "keluar").reduce((s, t) => s + t.jumlah, 0);
  $("saldoTotal").textContent = rupiah(totalMasuk - totalKeluar);

  renderKategori(terpilih, keluar);
  renderDaftar(terpilih);
}

function renderKategori(terpilih, totalKeluar) {
  const wadah = $("kategoriBars");
  wadah.innerHTML = "";
  const perKat = {};
  terpilih
    .filter((t) => t.jenis === "keluar")
    .forEach((t) => {
      perKat[t.kategori] = (perKat[t.kategori] || 0) + t.jumlah;
    });
  const urut = Object.entries(perKat).sort((a, b) => b[1] - a[1]);
  if (!urut.length) {
    const p = document.createElement("p");
    p.className = "kosong";
    p.textContent = "Belum ada pengeluaran di periode ini.";
    wadah.appendChild(p);
    return;
  }
  urut.forEach(([kat, nilai]) => {
    const row = document.createElement("div");
    row.className = "bar-row";
    const nama = document.createElement("span");
    nama.textContent = kat;
    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${(nilai / totalKeluar) * 100}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.textContent = rupiah(nilai);
    row.append(nama, track, val);
    wadah.appendChild(row);
  });
}

function renderDaftar(terpilih) {
  const ul = $("daftar");
  ul.innerHTML = "";
  if (!terpilih.length) {
    const li = document.createElement("li");
    li.className = "kosong";
    li.textContent = "Belum ada transaksi di periode ini.";
    ul.appendChild(li);
    return;
  }
  terpilih.forEach((t) => {
    const li = document.createElement("li");
    li.className = `item ${t.jenis}`;

    const kiri = document.createElement("div");
    const ket = document.createElement("div");
    ket.className = "ket";
    ket.textContent = t.keterangan || t.kategori;
    const sub = document.createElement("div");
    sub.className = "sub";
    sub.textContent = `${tglIndo(t.tanggal)} · ${t.kategori}`;
    kiri.append(ket, sub);

    const nominal = document.createElement("div");
    nominal.className = "nominal";
    nominal.textContent = (t.jenis === "masuk" ? "+ " : "− ") + rupiah(t.jumlah);

    const del = document.createElement("button");
    del.className = "del";
    del.title = "Hapus";
    del.setAttribute("aria-label", "Hapus transaksi");
    del.textContent = "✕";
    del.addEventListener("click", () => {
      data = data.filter((x) => x.id !== t.id);
      simpan();
      render();
    });

    li.append(kiri, nominal, del);
    ul.appendChild(li);
  });
}

// ---------- export & hapus semua ----------
$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `keuangan-${hariIniStr()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

$("hapusSemua").addEventListener("click", () => {
  if (data.length && confirm("Yakin hapus SEMUA data transaksi? Ini nggak bisa dibatalin.")) {
    data = [];
    simpan();
    render();
  }
});

// ---------- mulai ----------
inTanggal.value = hariIniStr();
isiKategori();
render();
