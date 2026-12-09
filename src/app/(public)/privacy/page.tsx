import type { Metadata } from "next";
import { canonicalMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/public/LegalPage";

export const metadata: Metadata = { title: "Kebijakan Privasi", ...canonicalMetadata("/privacy") };

export default function PrivacyPage() {
  return (
    <LegalPage title="Kebijakan Privasi" updated="9 Desember 2026">
      <p>CampusOS adalah ruang akademik independen. Kebijakan ini menjelaskan data pribadi yang kami proses, untuk apa, berapa lama, dan hak Anda berdasarkan Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi. Data pada mode demo bersifat fiktif. Dokumen ini adalah rancangan yang masih menunggu tinjauan hukum.</p>

      <h2>Pengendali data</h2>
      <p>CampusOS dioperasikan oleh pemilik layanan sebagai pengendali data. Kontak privasi dan permintaan data: <a href="mailto:alfizilham@gmail.com">alfizilham@gmail.com</a>.</p>

      <h2>Data yang diproses</h2>
      <ul>
        <li><strong>Akun:</strong> nama, email kampus (ac.id), username, peran, dan kata sandi yang disimpan dalam bentuk hash.</li>
        <li><strong>Profil akademik:</strong> NPM, program studi, angkatan; serta data akademik yang diunggah admin kampus atau dosen, seperti pendaftaran kelas, nilai, kehadiran, tagihan dan bimbingan.</li>
        <li><strong>Pekerjaan dan komunikasi:</strong> tugas dan jawaban, pesan obrolan, berkas yang Anda unggah, dan laporan konten yang Anda ajukan.</li>
        <li><strong>Sesi dan keamanan:</strong> cookie sesi, alamat IP dan user-agent pada sesi, penghitung pembatasan laju, serta catatan audit atas tindakan penting (siapa, apa, kapan; tanpa isi pesan).</li>
        <li><strong>Log operasional:</strong> waktu, ID permintaan, metode, nama rute tetap, status dan durasi, tanpa isi permintaan, token, atau URL mentah. Laporan galat dibersihkan dari data pribadi sebelum dikirim.</li>
      </ul>

      <h2>Tujuan dan dasar pemrosesan</h2>
      <p>Data dipakai untuk menyediakan fitur yang Anda minta, menjaga keamanan akun dan layanan, mencegah penyalahgunaan, serta memenuhi kewajiban hukum. Dasar pemrosesan adalah persetujuan Anda saat mendaftar, pelaksanaan layanan, dan kepentingan sah untuk keamanan. Kami tidak menjual data, tidak memakai analitik atau iklan pihak ketiga, dan tidak memindai isi pesan Anda. Admin hanya dapat membaca pesan yang dilaporkan.</p>

      <h2>Penyedia layanan dan transfer</h2>
      <p>Data diproses oleh penyedia hosting dan infrastruktur: Vercel (hosting), Neon (basis data), Supabase (penyimpanan berkas), Resend (pengiriman email), Cloudflare Turnstile (pemeriksaan bot), dan Sentry (laporan galat) bila diaktifkan. Sebagian penyedia dapat memproses data di luar Indonesia; kami memilih wilayah Singapura bila tersedia.</p>

      <h2>Retensi</h2>
      <ul>
        <li>Akun dan data akademik: selama akun aktif; dihapus permanen 30 hari setelah Anda meminta penghapusan akun.</li>
        <li>Pesan obrolan dan lampirannya: 12 bulan, lalu dihapus otomatis oleh pekerjaan retensi.</li>
        <li>Catatan audit dan laporan moderasi: 24 bulan.</li>
        <li>Log operasional dan email: mengikuti masa simpan penyedia (sekitar 1 sampai 90 hari).</li>
      </ul>

      <h2>Hak Anda</h2>
      <p>Anda berhak mengakses dan mengunduh salinan data (menu akun, bagian data), memperbaiki data, meminta penghapusan akun, menarik persetujuan, serta mengajukan keberatan. Hapus akun melalui halaman akun, atau kirim permintaan ke kontak privasi di atas; kami menanggapi dalam 3 x 24 jam dan menyelesaikannya dalam 30 hari. Jika terjadi kegagalan pelindungan data pribadi, kami memberi tahu pihak terdampak dan lembaga berwenang paling lambat 3 x 24 jam setelah mengetahuinya.</p>

      <h2>Keamanan</h2>
      <p>Koneksi memakai HTTPS, kata sandi di-hash, akses data dibatasi per peran dan per kelas, berkas disimpan privat dan dibuka lewat tautan sementara, dan tindakan istimewa dicatat. Tidak ada sistem yang sepenuhnya aman; laporkan dugaan kerentanan melalui halaman keamanan di repositori kami.</p>

      <h2>Perubahan</h2>
      <p>Perubahan material akan diumumkan di aplikasi dan tanggal pembaruan di atas diperbarui.</p>
    </LegalPage>
  );
}
