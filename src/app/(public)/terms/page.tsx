import type { Metadata } from "next";
import { canonicalMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/public/LegalPage";

export const metadata: Metadata = { title: "Ketentuan Layanan", ...canonicalMetadata("/terms") };

export default function TermsPage() {
  return (
    <LegalPage title="Ketentuan Layanan" updated="9 Desember 2026">
      <p>Dengan menggunakan CampusOS, Anda menyetujui ketentuan berikut. CampusOS adalah layanan independen dan bukan layanan resmi Universitas Syiah Kuala, EdLink, Google Classroom, atau penyedia sistem kampus lainnya. Dokumen ini adalah rancangan yang masih menunggu tinjauan hukum.</p>

      <h2>Status layanan</h2>
      <p>Mode demo memakai data contoh yang fiktif. Mode server memakai data yang dimasukkan oleh Anda, dosen, atau admin kampus. CampusOS belum terhubung ke sistem akademik resmi, sehingga jadwal, kehadiran, nilai, tagihan, dan dokumen di sini tidak menggantikan catatan resmi kampus. Jika berbeda, catatan resmi kampus yang berlaku.</p>

      <h2>Akun</h2>
      <p>Pendaftaran memerlukan email kampus (ac.id) yang diverifikasi. Peran dosen, asisten, dan admin hanya diberikan setelah persetujuan admin. Jaga kerahasiaan kata sandi, gunakan satu akun untuk Anda sendiri, dan jangan memasukkan kata sandi sistem kampus lain.</p>

      <h2>Penggunaan yang wajar</h2>
      <p>Anda tidak boleh mengakses akun atau data orang lain, mengganggu layanan, mengirim spam, pelecehan, atau konten yang melanggar hukum, atau mengunggah berkas berbahaya atau milik orang lain tanpa hak. Pesan dan berkas dapat dilaporkan; admin dapat menyembunyikan atau menghapus konten pelanggar dan menonaktifkan akun, dan tindakan itu dicatat.</p>

      <h2>Konten Anda</h2>
      <p>Anda tetap memiliki konten Anda. Anda mengizinkan CampusOS menyimpan dan menampilkannya kepada pihak yang Anda tuju (misalnya teman sekelas atau dosen) untuk menjalankan fitur. Pesan disimpan 12 bulan; detail ada di Kebijakan Privasi.</p>

      <h2>Ketersediaan dan tanggung jawab</h2>
      <p>Layanan disediakan apa adanya dan dapat berubah atau tidak tersedia sewaktu-waktu. Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian tidak langsung akibat penggunaan layanan. Unduhan APK Android, jika diterbitkan, dipasang di luar Google Play Store; periksa sumber dan hash yang ditampilkan sebelum memasang.</p>

      <h2>Perubahan dan kontak</h2>
      <p>Ketentuan dapat diperbarui; perubahan material diumumkan di aplikasi. Pertanyaan atau permintaan: <a href="mailto:alfizilham@gmail.com">alfizilham@gmail.com</a>.</p>
    </LegalPage>
  );
}
