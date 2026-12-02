import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import 'history_page.dart';

class ProfilePage extends StatefulWidget {
  final bool active;
  final void Function(int) onGoTab;
  const ProfilePage({super.key, this.active = true, required this.onGoTab});

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  Map<String, dynamic>? _profile;
  String _error = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(ProfilePage old) {
    super.didUpdateWidget(old);
    if (widget.active && !old.active) _load();
  }

  Future<void> _load() async {
    final r = await postJSON('/api/profile', {}, auth: true);
    if (!mounted) return;
    setState(() {
      if (r.ok) {
        _profile = r.data;
        _error = '';
      } else {
        _error = r.error.isNotEmpty ? r.error : 'Could not reach the server.';
      }
    });
  }

  Widget _tile(String value, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 6),
      decoration: BoxDecoration(color: C.accentSoft, borderRadius: BorderRadius.circular(12)),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(value, style: const TextStyle(fontFamily: kSerif, fontSize: 30, fontWeight: FontWeight.bold, color: C.accentDark)),
          Text(label, textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, color: C.muted)),
        ],
      ),
    );
  }

  Widget _info(String label, String value) => Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Text.rich(TextSpan(children: [
          TextSpan(text: '$label: ', style: const TextStyle(fontWeight: FontWeight.bold)),
          TextSpan(text: value),
        ])),
      );

  @override
  Widget build(BuildContext context) {
    if (_error.isNotEmpty && _profile == null) {
      return PageBody(onRefresh: _load, children: [ErrorBox(_error)]);
    }
    if (_profile == null) {
      return const PaperBackground(child: Center(child: CircularProgressIndicator()));
    }
    final user = (_profile!['user'] ?? {}) as Map;
    final stats = (_profile!['stats'] ?? {}) as Map;
    final hs = (_profile!['highScores'] ?? {}) as Map;
    final recent = (_profile!['recentGames'] ?? []) as List;
    String since = '';
    try {
      final d = DateTime.parse(user['createdAt'].toString()).toLocal();
      since = '${d.month}/${d.day}/${d.year}';
    } catch (_) {}

    return PageBody(
      onRefresh: _load,
      children: [
        const H1('Profile'),
        _info('Name', '${user['firstName']} ${user['lastName']}'),
        _info('Username', '${user['login']}'),
        _info('Email', (user['email'] ?? '').toString().isEmpty ? 'n/a' : '${user['email']}'),
        if (since.isNotEmpty) _info('Member since', since),
        const H2('Stats'),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 1.7,
          children: [
            _tile('${stats['gamesPlayed']}', 'games played'),
            _tile('${stats['accuracy']}%', 'accuracy (${stats['totalCorrect']}/${stats['totalQuestions']})'),
            _tile('${stats['currentStreak']}', 'day streak'),
            _tile('${stats['longestStreak']}', 'longest streak'),
            _tile('${hs['outline']}', 'best outline score'),
            _tile('${hs['flag']}', 'best flag score'),
          ],
        ),
        const H2('Recent Games'),
        GameTable(games: recent),
        TextButton(
          style: TextButton.styleFrom(alignment: Alignment.centerLeft, padding: EdgeInsets.zero),
          onPressed: () => widget.onGoTab(2),
          child: const Text('View full history'),
        ),
      ],
    );
  }
}
