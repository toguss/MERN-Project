import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import 'history_page.dart';
import 'leaderboard_page.dart';
import 'login_page.dart';
import 'profile_page.dart';
import 'quiz_page.dart';

/// Logged-in app: dark navy bar with the GeoGame brand and a log-out button,
/// plus Play / Leaderboard / History / Profile tabs (same as the website nav).
class ShellPage extends StatefulWidget {
  const ShellPage({super.key});

  @override
  State<ShellPage> createState() => _ShellPageState();
}

class _ShellPageState extends State<ShellPage> {
  int _tab = 0;

  void _goTab(int i) => setState(() => _tab = i);

  void _logout() {
    Session.clear();
    Navigator.pushAndRemoveUntil(context, MaterialPageRoute(builder: (_) => const LoginPage()), (_) => false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: C.ink,
        foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
        title: const Text('🌎 GeoGame',
            key: Key('welcome'), style: TextStyle(fontFamily: kSerif, fontWeight: FontWeight.bold, fontSize: 22, color: Colors.white)),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: OutlinedButton(
              key: const Key('logout'),
              onPressed: _logout,
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.white,
                backgroundColor: Colors.transparent,
                side: const BorderSide(color: Colors.white54),
                shape: const StadiumBorder(),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                minimumSize: const Size(0, 34),
                textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
              ),
              child: const Text('Log Out'),
            ),
          ),
        ],
      ),
      body: IndexedStack(
        index: _tab,
        children: [
          QuizPage(onGoTab: _goTab),
          LeaderboardPage(active: _tab == 1),
          HistoryPage(active: _tab == 2),
          ProfilePage(active: _tab == 3, onGoTab: _goTab),
        ],
      ),
      bottomNavigationBar: Theme(
        data: Theme.of(context).copyWith(
          navigationBarTheme: NavigationBarThemeData(
            backgroundColor: C.ink,
            indicatorColor: C.gold,
            labelTextStyle: WidgetStateProperty.resolveWith((s) => TextStyle(
                  fontSize: 12,
                  fontWeight: s.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
                  color: s.contains(WidgetState.selected) ? C.gold : const Color(0xFFC9D3E0),
                )),
            iconTheme: WidgetStateProperty.resolveWith((s) =>
                IconThemeData(color: s.contains(WidgetState.selected) ? C.ink : const Color(0xFFC9D3E0))),
          ),
        ),
        child: NavigationBar(
          selectedIndex: _tab,
          onDestinationSelected: _goTab,
          destinations: const [
            NavigationDestination(icon: Icon(Icons.public), label: 'Play'),
            NavigationDestination(icon: Icon(Icons.emoji_events), label: 'Leaderboard'),
            NavigationDestination(icon: Icon(Icons.history), label: 'History'),
            NavigationDestination(icon: Icon(Icons.person), label: 'Profile'),
          ],
        ),
      ),
    );
  }
}
