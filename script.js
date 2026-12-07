// ==========================================
// KONFIGURASI UTAMA (EDIT BAGIAN INI)
// ==========================================
const CONFIG = {
    // 1. Tempel URL Web App dari Google Apps Script di bawah ini:
    SCRIPT_URL: "https://script.google.com/macros/s/...../exec",,
    
    // 2. Masukkan Nomor WhatsApp Admin Juragan Camp (kode negara 62 tanpa + atau 0)
    ADMIN_WA: "6281990032400, 
    
    // 3. Pengaturan Harga & Diskon Trial
    HARGA_WEEKDAY: 500000,
    HARGA_WEEKEND: 600000,
    DISKON_PERSEN: 40, // Ubah ke 0 jika promo trial sudah selesai

    // 4. Daftar Unit Tenda (Bisa ditambah/dikurangi & diedit keterangannya)
    DAFTAR_TENDA: [
        { id: "Tenda 01", posisi: "Sisi Barat • View Sawah Luas " },
        { id: "Tenda 02", posisi: "Tengah Barat • View Sawah Luas" },
        { id: "Tenda 03", posisi: "Tengah Barat • View Sawah Luas" },
        { id: "Tenda 04", posisi: "Tengah • Dekat Restorasi" },
        { id: "Tenda 05", posisi: "Tengah • Dekat Restorasi" },
        { id: "Tenda 06", posisi: "Tengah Timur • Dekat Kamar Mandi" }
        { id: "Tenda 07", posisi: "Tengah Timur • Dekat Kamar Mandi" },
        { id: "Tenda 08", posisi: "Sisi Timur • Dekat Mushola" }
    
    ]
};

// Elemen DOM
const checkinInput = document.getElementById('checkin');
const durasiInput = document.getElementById('durasi');
const tendaInput = document.getElementById('jumlahTenda');
const detailHariEl = document.getElementById('detailHari');
const hargaNormalEl = document.getElementById('hargaNormal');
const totalHargaEl = document.getElementById('totalHarga');
const bookingForm = document.getElementById('bookingForm');
const submitBtn = document.getElementById('submitBtn');
const formMessage = document.getElementById('formMessage');

// Elemen Peta Tenda
const tentsGridEl = document.getElementById('tentsGrid');
const selectedTentTextEl = document.getElementById('selectedTentText');
const tendaDipilihInputEl = document.getElementById('tendaDipilihInput');
let selectedTents = [];

// Render Kartu Tenda ke Peta Visual
function renderTentsMap() {
    tentsGridEl.innerHTML = '';
    CONFIG.DAFTAR_TENDA.forEach(tenda => {
        const card = document.createElement('div');
        card.className = 'tent-card';
        if (selectedTents.includes(tenda.id)) {
            card.classList.add('selected');
        }

        card.innerHTML = `
            <span class="tent-icon">⛺</span>
            <h4>${tenda.id}</h4>
            <p>${tenda.posisi}</p>
            <span class="facing-arrow">⬇️ Hadap Selatan</span>
        `;

        card.addEventListener('click', () => toggleSelectTent(tenda.id));
        tentsGridEl.appendChild(card);
    });
}

// Fungsi Klik Pilih / Batal Pilih Tenda
function toggleSelectTent(tentId) {
    if (selectedTents.includes(tentId)) {
        selectedTents = selectedTents.filter(item => item !== tentId);
    } else {
        selectedTents.push(tentId);
    }

    // Urutkan nama tenda (Tenda 01, Tenda 02, dst.)
    selectedTents.sort();

    // Update tampilan teks & form booking secara otomatis
    if (selectedTents.length > 0) {
        const teksPilihan = selectedTents.join(', ');
        selectedTentTextEl.textContent = `${teksPilihan} (${selectedTents.length} Tenda)`;
        tendaDipilihInputEl.value = teksPilihan;
        tendaInput.value = selectedTents.length;
    } else {
        selectedTentTextEl.textContent = "Belum ada tenda dipilih (Klik kartu tenda di atas)";
        tendaDipilihInputEl.value = "";
        tendaInput.value = 1;
    }

    renderTentsMap();
    hitungHarga();
}

// Set minimal tanggal check-in adalah hari ini
const today = new Date().toISOString().split('T')[0];
checkinInput.setAttribute('min', today);
checkinInput.value = today;

// Format Rupiah
function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(angka);
}

// Kalkulator Harga Otomatis (Weekday vs Weekend)
function hitungHarga() {
    const startDate = new Date(checkinInput.value);
    const durasi = parseInt(durasiInput.value) || 1;
    const jumlahTenda = parseInt(tendaInput.value) || 1;

    if (isNaN(startDate.getTime())) return 0;

    let totalNormal = 0;
    let countWeekday = 0;
    let countWeekend = 0;

    for (let i = 0; i < durasi; i++) {
        let currentDay = new Date(startDate);
        currentDay.setDate(startDate.getDate() + i);
        let dayOfWeek = currentDay.getDay(); // 0 = Minggu, 5 = Jumat, 6 = Sabtu

        // Malam Jumat (5), Malam Sabtu (6), Malam Minggu (0) dihitung Weekend
        if (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0) {
            totalNormal += CONFIG.HARGA_WEEKEND * jumlahTenda;
            countWeekend++;
        } else {
            totalNormal += CONFIG.HARGA_WEEKDAY * jumlahTenda;
            countWeekday++;
        }
    }

    const potongan = totalNormal * (CONFIG.DISKON_PERSEN / 100);
    const totalAkhir = totalNormal - potongan;

    // Update tampilan rincian
    detailHariEl.textContent = `${countWeekday} Weekday, ${countWeekend} Weekend (${jumlahTenda} Tenda)`;
    hargaNormalEl.textContent = formatRupiah(totalNormal);
    totalHargaEl.textContent = formatRupiah(totalAkhir);

    return totalAkhir;
}

// Event Listener
checkinInput.addEventListener('change', hitungHarga);
durasiInput.addEventListener('input', hitungHarga);
tendaInput.addEventListener('input', hitungHarga);

// Inisialisasi awal saat halaman dibuka
renderTentsMap();
hitungHarga();

// Proses Submit Form ke Google Sheets + Redirect WhatsApp
bookingForm.addEventListener('submit', function(e) {
    e.preventDefault();

    // Validasi pastikan tamu sudah memilih tenda di peta
    if (selectedTents.length === 0) {
        alert("Silakan klik minimal 1 unit tenda pada peta 'Pilih Posisi Tenda Anda' terlebih dahulu.");
        document.getElementById('pilih-tenda').scrollIntoView({ behavior: 'smooth' });
        return;
    }

    const totalBayar = hitungHarga();
    const payload = {
        nama: document.getElementById('nama').value,
        whatsapp: document.getElementById('whatsapp').value,
        checkin: checkinInput.value,
        durasi: durasiInput.value + " Malam",
        jumlahTenda: tendaInput.value + " Tenda",
        statusTamu: document.getElementById('statusTamu').value,
        tendaDipilih: selectedTents.join(', '),
        totalHarga: formatRupiah(totalBayar),
        catatan: document.getElementById('catatan').value || "-",
        setujuAturan: document.getElementById('setujuAturan').checked
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Menyimpan Reservasi...";
    formMessage.style.color = "#1b4332";
    formMessage.textContent = "Mohon tunggu sebentar...";

    // Kirim data ke Google Apps Script
    fetch(CONFIG.SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    })
    .then(() => {
        formMessage.textContent = "Data tersimpan! Mengalihkan ke WhatsApp Admin...";
        
        // Buat pesan otomatis untuk WhatsApp
        const pesanWA = `Halo Admin *Juragan Camp*, saya ingin konfirmasi booking:%0A%0A` +
            `• *Nama:* ${payload.nama}%0A` +
            `• *No. WA:* ${payload.whatsapp}%0A` +
            `• *Check-in:* ${payload.checkin}%0A` +
            `• *Durasi:* ${payload.durasi}%0A` +
            `• *Unit Tenda:* ${payload.tendaDipilih} (${payload.jumlahTenda})%0A` +
            `• *Kategori:* ${payload.statusTamu}%0A` +
            `• *Total Estimasi (Diskon Trial 40%):* ${payload.totalHarga}%0A` +
            `• *Catatan:* ${payload.catatan}%0A%0A` +
            `Saya menyetujui aturan camp (Pasangan sah tunjukkan bukti nikah, dilarang merokok, & bebas barang non-halal/alkohol/narkotika).`;

        const waLink = `https://wa.me/${CONFIG.ADMIN_WA}?text=${pesanWA}`;
        
        setTimeout(() => {
            window.open(waLink, '_blank');
            bookingForm.reset();
            selectedTents = [];
            renderTentsMap();
            selectedTentTextEl.textContent = "Belum ada tenda dipilih (Klik kartu tenda di atas)";
            tendaDipilihInputEl.value = "";
            checkinInput.value = today;
            hitungHarga();
            submitBtn.disabled = false;
            submitBtn.textContent = "Kirim Booking & Konfirmasi WA";
            formMessage.textContent = "Reservasi berhasil dicatat! Silakan lanjutkan konfirmasi di WhatsApp.";
        }, 1000);
    })
    .catch(error => {
        console.error('Error:', error);
        submitBtn.disabled = false;
        submitBtn.textContent = "Kirim Booking & Konfirmasi WA";
        formMessage.style.color = "red";
        formMessage.textContent = "Terjadi kesalahan koneksi. Silakan coba lagi.";
    });
});
