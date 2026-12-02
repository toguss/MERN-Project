import 'package:flutter/material.dart';
import 'api.dart';
import 'pages/login_page.dart';
import 'theme.dart';

void main() {
  runApp(const GeoGameApp());
}

class GeoGameApp extends StatelessWidget {
  const GeoGameApp({super.key});

  @override
  Widget build(BuildContext context) {
    // If the token expires, go back to the login screen.
    onUnauthorized = () {
      navigatorKey.currentState?.pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const LoginPage()),
        (_) => false,
      );
    };
    return MaterialApp(
      title: 'GeoGame',
      debugShowCheckedModeBanner: false,
      navigatorKey: navigatorKey,
      theme: buildTheme(),
      // The first screen on launch is always the login page.
      home: const LoginPage(),
    );
  }
}
