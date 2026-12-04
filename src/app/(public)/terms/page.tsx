import type { Metadata } from "next";
import { canonicalMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/public/LegalPage";

export const metadata: Metadata = { title: "Ketentuan Layanan", ...canonicalMetadata("/terms") };

export default function TermsPage() {
  return (
    <LegalPage title="Ketentuan Layanan" updated="4 Desember 2026">
      <p>Dengan menggunakan CampusOS, Anda menyetujui ketentuan berikut. CampusOS adalah prototipe independen dan bukan layanan resmi Universitas Syiah Kuala, EdLink, Google Classroom, atau penyedia sistem kampus lainnya.</p>

      <h2>Status layanan</h2>
      <p>Fitur demo menggunakan data contoh yang fiktif. Fitur server hanya memakai data yang tersimpan untuk akun Anda; CampusOS belum terhubung ke sistem akademik kampus. Tampilan jadwal, tugas, presensi, nilai, atau dokumen tidak menjadi catatan resmi kampus dan tidak boleh dipakai sebagai satu-satunya dasar keputusan akademik.</p>
      <p>CampusOS tidak mengirim presensi, mengumpulkan tugas, mengubah nilai, atau melakukan tindakan resmi pada sistem kampus. Jangan memasukkan kata sandi kampus atau data pribadi orang lain.</p>

      <h2>Akun dan penggunaan yang wajar</h2>
      <p>Jaga kerahasiaan kredensial dan gunakan akun hanya untuk keperluan yang sah. Jangan mencoba mengakses akun atau data orang lain, mengganggu layanan, atau mengirim konten yang melanggar hukum. Pendaftaran publik saat ini dinonaktifkan; akun server dibuat oleh operator.</p>

      <h2>Ketersediaan dan perubahan</h2>
      <p>Prototipe dapat berubah, tidak tersedia, atau memiliki keterbatasan. Unduhan APK Android, jika diterbitkan, dipasang di luar Google Play Store; tinjau sumber unduhan dan hash yang ditampilkan sebelum memasang, serta pertimbangkan peringatan Google Play Protect.</p>
      <p>Ketentuan ini akan diperbarui jika fungsi layanan berubah. Pertanyaan atau kontak resmi: TBD.</p>
    </LegalPage>
  );
}
