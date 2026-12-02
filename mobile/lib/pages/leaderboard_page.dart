import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';

/// Leaderboard. Used as a tab when logged in, or standalone from the login page.
class LeaderboardPage extends StatefulWidget {
  final bool standalone;
  final bool active;
  const LeaderboardPage({super.key, this.standalone = false, this.active = true});

  @override
  State<LeaderboardPage> createState() => _LeaderboardPageState();
}

class _LeaderboardPageState extends State<LeaderboardPage> {
  String _mode = 'outline';
  List _entries = [];
  String _error = '';
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(LeaderboardPage old) {
    super.didUpdateWidget(old);
    if (widget.active && !old.active) _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final r = await postJSON('/api/leaderboard', {'mode': _mode, 'limit': 10});
    if (!mounted) return;
    setState(() {
      _loading = false;
      if (r.status == 200) {
        _entries = (r.data['entries'] ?? []) as List;
        _error = '';
      } else {
        _error = r.error.isNotEmpty ? r.error : 'Could not reach the server.';
      }
    });
  }

  void _setMode(String m) {
    _mode = m;
    _load();
  }

  Widget _modeButton(String mode, String label) {
    final selected = _mode == mode;
    return Expanded(
      child: selected
          ? FilledButton(key: Key('mode_$mode'), onPressed: () => _setMode(mode), child: Text(label))
          : OutlinedButton(key: Key('mode_$mode'), onPressed: () => _setMode(mode), child: Text(label)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final meIndex = _entries.indexWhere((e) => Session.loggedIn && e['login'] == Session.login);
    final body = PageBody(
      onRefresh: _load,
      children: [
        const H1('Leaderboard'),
        Row(children: [
          _modeButton('outline', 'Outlines'),
          const SizedBox(width: 8),
          _modeButton('flag', 'Flags'),
        ]),
        const SizedBox(height: 16),
        if (_loading && _entries.isEmpty) const Center(child: Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator())),
        if (_error.isNotEmpty) ErrorBox(_error),
        if (!_loading && _error.isEmpty && _entries.isEmpty) const Text('No scores yet. Be the first!'),
        if (_entries.isNotEmpty)
          GeoTable(
            headers: const ['Rank', 'Player', 'Score'],
            flex: const [2, 6, 3],
            highlight: meIndex >= 0 ? meIndex : null,
            rows: [
              for (final e in _entries) ['${e['rank']}', '${e['login']} (${e['firstName']})', '${e['score']}'],
            ],
          ),
      ],
    );

    if (!widget.standalone) return body;
    return Scaffold(
      appBar: AppBar(
        backgroundColor: C.ink,
        foregroundColor: Colors.white,
        title: const Text('🌎 GeoGame', style: TextStyle(fontFamily: kSerif, fontWeight: FontWeight.bold, color: Colors.white)),
      ),
      body: body,
    );
  }
}
