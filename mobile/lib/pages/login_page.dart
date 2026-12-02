import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import 'email_request_page.dart';
import 'leaderboard_page.dart';
import 'login_failed_page.dart';
import 'register_page.dart';
import 'shell_page.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _login = TextEditingController();
  final _password = TextEditingController();
  String _message = '';
  bool _needsVerification = false;
  bool _loading = false;

  Future<void> _submit() async {
    setState(() {
      _message = '';
      _needsVerification = false;
      _loading = true;
    });

    final r = await postJSON('/api/login', {'login': _login.text.trim(), 'password': _password.text});
    if (!mounted) return;
    setState(() => _loading = false);

    if (r.networkError) {
      setState(() => _message = r.error);
    } else if (r.status == 200 && r.error.isEmpty) {
      Session.start(r.data);
      Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => const ShellPage()));
    } else if (r.status == 403) {
      setState(() {
        _message = r.error;
        _needsVerification = true;
      });
    } else if (r.status == 400) {
      setState(() => _message = r.error);
    } else {
      // 401: wrong username/password -> generic failure page (same as the website)
      Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginFailedPage()));
    }
  }

  void _go(Widget page) => Navigator.push(context, MaterialPageRoute(builder: (_) => page));

  @override
  void dispose() {
    _login.dispose();
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: PageBody(
        children: [
          const SizedBox(height: 24),
          const H1('🌎 GeoGame Login'),
          TextField(
            key: const Key('loginField'),
            controller: _login,
            autocorrect: false,
            textInputAction: TextInputAction.next,
            decoration: const InputDecoration(hintText: 'Username or email'),
          ),
          const SizedBox(height: 12),
          TextField(
            key: const Key('passwordField'),
            controller: _password,
            obscureText: true,
            onSubmitted: (_) => _loading ? null : _submit(),
            decoration: const InputDecoration(hintText: 'Password'),
          ),
          const SizedBox(height: 12),
          FilledButton(
            key: const Key('loginButton'),
            onPressed: _loading ? null : _submit,
            child: _loading
                ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                : const Text('Log In'),
          ),
          const SizedBox(height: 12),
          if (_message.isNotEmpty) ErrorBox(_message),
          if (_needsVerification)
            TextButton(
              onPressed: () => _go(const EmailRequestPage(
                title: 'Resend verification',
                endpoint: '/api/resendverification',
                buttonText: 'Send verification email',
              )),
              child: const Text('Resend verification email'),
            ),
          _Row('No account?', 'Register', () => _go(const RegisterPage()), key: const Key('goRegister')),
          _Row('', 'Forgot your password?', () => _go(const EmailRequestPage(
                title: 'Forgot password',
                endpoint: '/api/forgotpassword',
                buttonText: 'Send reset link',
              ))),
          _Row('', 'View the leaderboard', () => _go(const LeaderboardPage(standalone: true))),
        ],
      ),
    );
  }
}

class _Row extends StatelessWidget {
  final String prefix;
  final String link;
  final VoidCallback onTap;
  const _Row(this.prefix, this.link, this.onTap, {super.key});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Wrap(
        crossAxisAlignment: WrapCrossAlignment.center,
        children: [
          if (prefix.isNotEmpty) Text('$prefix '),
          GestureDetector(
            onTap: onTap,
            behavior: HitTestBehavior.opaque,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Text(link, style: const TextStyle(color: C.accent, fontWeight: FontWeight.w600, fontSize: 15)),
            ),
          ),
        ],
      ),
    );
  }
}
