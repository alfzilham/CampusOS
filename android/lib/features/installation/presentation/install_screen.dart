import "package:material_ui/material_ui.dart";

class InstallScreen extends StatelessWidget {
  const InstallScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Pasang aplikasi")),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        Card(
          color: Theme.of(context).colorScheme.primaryContainer,
          child: const ListTile(
            minVerticalPadding: 16,
            leading: Icon(Icons.android, semanticLabel: "Aplikasi Android"),
            title: Text("Aplikasi Android aktif"),
            subtitle: Text(
              "Anda sedang menggunakan CampusOS untuk Android. Tidak perlu memasangnya lagi di perangkat ini.",
            ),
          ),
        ),
        const SizedBox(height: 24),
        Text("Pasang versi web di Android", style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 8),
        Text(
          "Jika ingin membuka CampusOS dari layar utama melalui Chrome, ikuti langkah berikut.",
          style: Theme.of(context).textTheme.bodyLarge,
        ),
        const SizedBox(height: 12),
        Card(
          child: Column(
            children: const [
              _InstallStep(
                number: 1,
                text: "Buka alamat CampusOS yang biasa Anda gunakan di Chrome.",
              ),
              Divider(height: 1, indent: 56),
              _InstallStep(number: 2, text: "Ketuk menu titik tiga di kanan atas."),
              Divider(height: 1, indent: 56),
              _InstallStep(number: 3, text: "Pilih Instal aplikasi atau Tambahkan ke layar utama."),
              Divider(height: 1, indent: 56),
              _InstallStep(number: 4, text: "Ikuti konfirmasi yang ditampilkan Chrome."),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Text(
          "Nama menu dapat berbeda menurut versi Chrome. Panduan ini tidak memasang aplikasi secara otomatis.",
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: 24),
        Card(
          child: ListTile(
            leading: const Icon(Icons.wifi_off_rounded),
            title: const Text("Saat offline"),
            subtitle: const Text(
              "Data akun dan sinkronisasi memerlukan koneksi. Perubahan tidak diantrekan untuk dikirim otomatis saat jaringan kembali.",
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: ListTile(
            leading: const Icon(Icons.system_update_alt_rounded),
            title: const Text("Pembaruan aplikasi"),
            subtitle: const Text(
              "Aplikasi ini tidak memeriksa atau memasang pembaruan sendiri. Gunakan saluran distribusi yang memberikan aplikasi ini.",
            ),
          ),
        ),
      ],
    ),
  );
}

class _InstallStep extends StatelessWidget {
  const _InstallStep({required this.number, required this.text});

  final int number;
  final String text;

  @override
  Widget build(BuildContext context) => ListTile(
    minVerticalPadding: 12,
    leading: CircleAvatar(
      radius: 16,
      child: Text("$number", semanticsLabel: "Langkah $number"),
    ),
    title: Text(text),
  );
}
