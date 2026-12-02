import 'package:flutter/material.dart';
import '../theme.dart';

/// Generic login-failure page (same wording as the website).
class LoginFailedPage extends StatelessWidget {
  const LoginFailedPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: PageBody(
        children: [
          const SizedBox(height: 24),
          const H1('Login Failed'),
          const ErrorBox('We could not log you in. Please check your credentials and try again.'),
          const SizedBox(height: 4),
          FilledButton(
            key: const Key('backToLogin'),
            onPressed: () => Navigator.pop(context),
            child: const Text('Back to Login'),
          ),
        ],
      ),
    );
  }
}
