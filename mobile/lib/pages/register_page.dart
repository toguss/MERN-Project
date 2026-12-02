import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import 'email_request_page.dart';

class RegisterPage extends StatefulWidget {
  const RegisterPage({super.key});

  @override
  State<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends State<RegisterPage> {
  final _first = TextEditingController();
  final _last = TextEditingController();
  final _login = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  String _message = '';
  bool _done = false;
  bool _loading = false;

  Future<void> _submit() async {
    if ([_first, _last, _login, _email, _password].any((c) => c.text.trim().isEmpty)) {
      setState(() => _message = 'firstName, lastName, login, email, and password are required');
      return;
    }
    if (_password.text.length < 6) {
      setState(() => _message = 'Password must be at least 6 characters');
      return;
    }
    setState(() {
      _message = '';
      _loading = true;
    });
    final r = await postJSON('/api/register', {
      'firstName': _first.text.trim(),
      'lastName': _last.text.trim(),
      'login': _login.text.trim(),
      'email': _email.text.trim(),
      'password': _password.text,
    });
    if (!mounted) return;
    setState(() {
      _loading = false;
      if (r.status == 201) {
        _message = (r.data['message'] ?? 'Account created. Check your email to verify your account.').toString();
        _done = true;
      } else {
        _message = r.error.isNotEmpty ? r.error : 'Registration failed. Please try again.';
      }
    });
  }

  @override
  void dispose() {
    for (final c in [_first, _last, _login, _email, _password]) {
      c.dispose();
    }
    super.dispose();
  }

  Widget _field(Key key, TextEditingController c, String hint,
      {bool obscure = false, TextInputType? type, TextCapitalization cap = TextCapitalization.none}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        key: key,
        controller: c,
        obscureText: obscure,
        keyboardType: type,
        textCapitalization: cap,
        autocorrect: false,
        decoration: InputDecoration(hintText: hint),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_done) {
      return Scaffold(
        body: PageBody(
          children: [
            const SizedBox(height: 24),
            const H1('Almost there!'),
            SuccessBox(_message),
            const Text("Didn't get the email?"),
            TextButton(
              style: TextButton.styleFrom(alignment: Alignment.centerLeft, padding: EdgeInsets.zero),
              onPressed: () => Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const EmailRequestPage(
                    title: 'Resend verification',
                    endpoint: '/api/resendverification',
                    buttonText: 'Send verification email',
                  ),
                ),
              ),
              child: const Text('Resend it'),
            ),
            const SizedBox(height: 8),
            FilledButton(
              key: const Key('backToLoginFromRegister'),
              onPressed: () => Navigator.pop(context),
              child: const Text('Back to Login'),
            ),
          ],
        ),
      );
    }

    return Scaffold(
      body: PageBody(
        children: [
          const SizedBox(height: 24),
          const H1('Register'),
          _field(const Key('firstName'), _first, 'First name', cap: TextCapitalization.words),
          _field(const Key('lastName'), _last, 'Last name', cap: TextCapitalization.words),
          _field(const Key('regLogin'), _login, 'Username'),
          _field(const Key('regEmail'), _email, 'Email', type: TextInputType.emailAddress),
          _field(const Key('regPassword'), _password, 'Password (6+ characters)', obscure: true),
          FilledButton(
            key: const Key('registerButton'),
            onPressed: _loading ? null : _submit,
            child: _loading
                ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                : const Text('Create Account'),
          ),
          const SizedBox(height: 12),
          if (_message.isNotEmpty) ErrorBox(_message),
          Wrap(
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              const Text('Already have an account? '),
              GestureDetector(
                onTap: () => Navigator.pop(context),
                behavior: HitTestBehavior.opaque,
                child: const Padding(
                  padding: EdgeInsets.symmetric(vertical: 8),
                  child: Text('Log in', style: TextStyle(color: C.accent, fontWeight: FontWeight.w600, fontSize: 15)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
