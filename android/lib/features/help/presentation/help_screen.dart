import "package:go_router/go_router.dart";
import "package:material_ui/material_ui.dart";

import "../data/help_content.dart";

class HelpScreen extends StatefulWidget {
  const HelpScreen({super.key});

  @override
  State<HelpScreen> createState() => _HelpScreenState();
}

class _HelpScreenState extends State<HelpScreen> {
  final _searchController = TextEditingController();
  final _messageController = TextEditingController();
  String _query = "";
  String? _category;
  String? _categoryError;
  String? _messageError;
  bool _submitted = false;

  @override
  void dispose() {
    _searchController.dispose();
    _messageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = _query.trim().toLowerCase();
    final matches = query.isEmpty
        ? helpFaqs
        : helpFaqs.where((faq) => faq.searchText.contains(query)).toList();

    return Scaffold(
      appBar: AppBar(title: const Text("Bantuan")),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          Text("Bantuan CampusOS", style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          Text(
            "Jawaban singkat, panduan lengkap, dan formulir masukan.",
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 12),
          const Card(
            child: ListTile(
              leading: Icon(Icons.offline_pin_outlined),
              title: Text("Panduan tersedia offline"),
              subtitle: Text("FAQ dan dokumentasi tersimpan di aplikasi."),
            ),
          ),
          const SizedBox(height: 20),
          TextField(
            controller: _searchController,
            onChanged: (value) => setState(() => _query = value),
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              labelText: "Cari bantuan",
              hintText: "Cari pertanyaan atau jawaban",
              prefixIcon: const Icon(Icons.search_rounded),
              suffixIcon: _query.isEmpty
                  ? null
                  : IconButton(
                      tooltip: "Hapus pencarian",
                      onPressed: _clearSearch,
                      icon: const Icon(Icons.close_rounded),
                    ),
            ),
          ),
          const SizedBox(height: 20),
          Text("Pertanyaan umum", style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 8),
          if (matches.isEmpty)
            _NoFaqResults(onClear: _clearSearch)
          else
            for (final faq in matches)
              Card(
                child: ExpansionTile(
                  title: Text(faq.question),
                  childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  children: [
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Text(faq.answer, style: Theme.of(context).textTheme.bodyMedium),
                    ),
                  ],
                ),
              ),
          const SizedBox(height: 20),
          Card(
            child: ListTile(
              leading: const Icon(Icons.menu_book_outlined),
              title: const Text("Panduan lengkap"),
              subtitle: const Text("Buka dokumentasi fitur dan batasannya"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/dokumentasi"),
            ),
          ),
          const SizedBox(height: 24),
          Text("Kirim masukan", style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 6),
          Text(
            "Simulasi lokal. Pesan tidak dikirim ke siapa pun dan tidak disimpan. Jangan masukkan kata sandi atau data pribadi.",
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 12),
          if (_submitted)
            Card(
              color: Theme.of(context).colorScheme.secondaryContainer,
              child: ListTile(
                leading: const Icon(Icons.check_circle_outline_rounded),
                title: const Text("Contoh masukan selesai"),
                subtitle: const Text(
                  "Pesan tetap hanya di perangkat dan langsung dihapus dari formulir.",
                ),
                trailing: TextButton(
                  onPressed: () => setState(() => _submitted = false),
                  child: const Text("Tulis lagi"),
                ),
              ),
            )
          else ...[
            DropdownButtonFormField<String>(
              initialValue: _category,
              decoration: InputDecoration(
                labelText: "Kategori",
                errorText: _categoryError,
              ),
              items: [
                for (final category in helpFeedbackCategories)
                  DropdownMenuItem(value: category, child: Text(category)),
              ],
              onChanged: (value) => setState(() {
                _category = value;
                _categoryError = null;
              }),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _messageController,
              minLines: 3,
              maxLines: 5,
              maxLength: 500,
              decoration: InputDecoration(
                labelText: "Pesan",
                hintText: "Tulis minimal 10 karakter",
                errorText: _messageError,
              ),
              onChanged: (_) {
                if (_messageError != null) setState(() => _messageError = null);
              },
            ),
            const SizedBox(height: 8),
            SizedBox(
              height: 48,
              child: FilledButton.icon(
                onPressed: _submitFeedback,
                icon: const Icon(Icons.check_circle_outline_rounded),
                label: const Text("Kirim masukan (simulasi)"),
              ),
            ),
          ],
        ],
      ),
    );
  }

  void _clearSearch() {
    _searchController.clear();
    setState(() => _query = "");
  }

  void _submitFeedback() {
    final trimmedMessage = _messageController.text.trim();
    setState(() {
      _categoryError = _category == null ? "Pilih kategori masukan." : null;
      _messageError = trimmedMessage.length < 10 ? "Tulis pesan minimal 10 karakter." : null;
    });
    if (_categoryError != null || _messageError != null) return;

    _messageController.clear();
    setState(() => _submitted = true);
  }
}

class _NoFaqResults extends StatelessWidget {
  const _NoFaqResults({required this.onClear});

  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 20),
    child: Column(
      children: [
        Icon(Icons.search_off_rounded, size: 36, color: Theme.of(context).colorScheme.primary),
        const SizedBox(height: 12),
        Text("Tidak ada jawaban yang cocok", style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 6),
        const Text("Coba kata lain atau lihat panduan lengkap."),
        const SizedBox(height: 8),
        TextButton(onPressed: onClear, child: const Text("Hapus pencarian")),
      ],
    ),
  );
}
