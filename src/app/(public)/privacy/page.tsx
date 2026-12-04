import type { Metadata } from "next";
import { canonicalMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/public/LegalPage";

export const metadata: Metadata = { title: "Kebijakan Privasi", ...canonicalMetadata("/privacy") };

export default function PrivacyPage() {
  return (
    <LegalPage title="Kebijakan Privasi" updated="4 Desember 2026">
      <p>CampusOS adalah prototipe independen ruang akademik. Kebijakan ini menjelaskan data yang diproses oleh fitur yang tersedia. Data demo bersifat fiktif; mode server menyimpan data yang terkait dengan akun Anda.</p>

      <h2>Data yang diproses</h2>
      <ul>
        <li><strong>Akun:</strong> nama, alamat email, username jika digunakan, peran akun, dan kredensial masuk yang dikelola Better Auth.</li>
        <li><strong>Data aplikasi:</strong> tugas, semester, mata kuliah, jadwal, notifikasi, status baca notifikasi, dan preferensi notifikasi yang tersimpan untuk akun Anda.</li>
        <li><strong>Sesi dan akses:</strong> cookie sesi, sesi aktif, alamat IP dan user-agent yang dapat disimpan bersama sesi, serta token dan persetujuan OAuth saat Anda menggunakan klien OAuth.</li>
        <li><strong>Keamanan layanan:</strong> catatan pembatasan laju permintaan disimpan di database agar berlaku konsisten di beberapa instance server.</li>
        <li><strong>Log permintaan API:</strong> waktu, tingkat log, ID permintaan, metode HTTP, nama rute tetap, status, dan durasi. Log ini tidak menyimpan isi permintaan, URL mentah, token, atau teks identitas akun.</li>
      </ul>

      <h2>Tujuan dan penyimpanan</h2>
      <p>Data akun dan aplikasi digunakan untuk menyediakan fitur yang Anda minta, mempertahankan sesi, membatasi percobaan masuk, dan mendiagnosis kegagalan server. Cookie autentikasi diperlukan untuk menjaga sesi. Infrastruktur hosting dan database memproses data agar mode server dapat beroperasi.</p>
      <p>CampusOS saat ini tidak memakai analitik pihak ketiga atau pelaporan crash pihak ketiga. Integrasi dengan sistem kampus eksternal belum tersedia; jangan memasukkan kata sandi sistem kampus lain ke CampusOS.</p>

      <h2>Retensi, kontak, dan penghapusan</h2>
      <ul>
        <li><strong>Retensi data dan log: TBD.</strong> Jangka waktu dan jadwal penghapusan perlu ditetapkan pemilik layanan.</li>
        <li><strong>Kontak privasi: TBD.</strong> Alamat kontak resmi belum ditentukan.</li>
        <li><strong>Proses penghapusan akun dan data: TBD.</strong> Prosedur permintaan dan verifikasi belum ditetapkan.</li>
      </ul>
    </LegalPage>
  );
}
