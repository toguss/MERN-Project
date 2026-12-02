import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';

/// Full game history with a mode filter and paging (POST /api/history).
class HistoryPage extends StatefulWidget {
  final bool active;
  const HistoryPage({super.key, this.active = true});

  @override
  State<HistoryPage> createState() => _HistoryPageState();
}

class _HistoryPageState extends State<HistoryPage> {
  String _mode = ''; // '' = all
  int _page = 1;
  int _totalPages = 1;
  int _total = 0;
  List _games = [];
  String _error = '';
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(HistoryPage old) {
    super.didUpdateWidget(old);
    if (widget.active && !old.active) {
      _page = 1;
      _load();
    }
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final r = await postJSON('/api/history', {'page': _page, 'pageSize': 10, if (_mode.isNotEmpty) 'mode': _mode}, auth: true);
    if (!mounted) return;
    setState(() {
      _loading = false;
      if (r.ok) {
        _games = (r.data['games'] ?? []) as List;
        _totalPages = (r.data['totalPages'] ?? 1) as int;
        _total = (r.data['totalGames'] ?? 0) as int;
        _error = '';
      } else {
        _error = r.error.isNotEmpty ? r.error : 'Could not reach the server.';
      }
    });
  }

  void _setMode(String m) {
    _mode = m;
    _page = 1;
    _load();
  }

  Widget _filter(String mode, String label) {
    final selected = _mode == mode;
    return Expanded(
      child: selected
          ? FilledButton(onPressed: () => _setMode(mode), child: Text(label))
          : OutlinedButton(onPressed: () => _setMode(mode), child: Text(label)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PageBody(
      onRefresh: _load,
      children: [
        const H1('Game History'),
        Row(children: [
          _filter('', 'All'),
          const SizedBox(width: 8),
          _filter('outline', 'Outlines'),
          const SizedBox(width: 8),
          _filter('flag', 'Flags'),
        ]),
        const SizedBox(height: 16),
        if (_loading && _games.isEmpty) const Center(child: Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator())),
        if (_error.isNotEmpty) ErrorBox(_error),
        if (!_loading && _error.isEmpty && _games.isEmpty) const Text('No games played yet.'),
        if (_games.isNotEmpty) ...[
          GameTable(games: _games),
          Text('$_total games · page $_page of $_totalPages', style: const TextStyle(color: C.muted)),
          const SizedBox(height: 8),
          Row(children: [
            OutlinedButton(onPressed: _page > 1 && !_loading ? () { _page--; _load(); } : null, child: const Text('Previous')),
            const SizedBox(width: 8),
            OutlinedButton(onPressed: _page < _totalPages && !_loading ? () { _page++; _load(); } : null, child: const Text('Next')),
          ]),
        ],
      ],
    );
  }
}

/// Shared by Profile (recent games) and History.
class GameTable extends StatelessWidget {
  final List games;
  const GameTable({super.key, required this.games});

  @override
  Widget build(BuildContext context) {
    if (games.isEmpty) return const Text('No games played yet.');
    return GeoTable(
      headers: const ['Date', 'Mode', 'Score', 'Correct', 'Time'],
      flex: const [5, 3, 3, 3, 2],
      rows: [
        for (final g in games)
          [fmtDate(g['playedAt']), '${g['mode']}', '${g['score']}', '${g['correct']}/${g['total']}', '${g['durationSec']}s'],
      ],
    );
  }
}
