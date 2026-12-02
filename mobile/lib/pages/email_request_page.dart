import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';

/// Used for both "Forgot password" and "Resend verification" (like the website).
class EmailRequestPage extends StatefulWidget {
  final String title;
  final String endpoint;
  final String buttonText;
  const EmailRequestPage({super.key, required this.title, required this.endpoint, required this.buttonText});

  @override
  State<EmailRequestPage> createState() => _EmailRequestPageState();
}

class _EmailRequestPageState extends State<EmailRequestPage> {
  final _email = TextEditingController();
  String _message = '';
  bool _isError = false;
  bool _loading = false;

  Future<void> _submit() async {
    setState(() {
      _message = '';
      _loading = true;
    });
    final r = await postJSON(widget.endpoint, {'email': _email.text.trim()});
    if (!mounted) return;
    setState(() {
      _loading = false;
      _isError = !(r.status == 200 && r.error.isEmpty);
      _message = _isError ? (r.error.isNotEmpty ? r.error : 'Something went wrong.') : (r.data['message'] ?? '').toString();
    });
  }

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: PageBody(
        children: [
          const SizedBox(height: 24),
          H1(widget.title),
          TextField(
            controller: _email,
            keyboardType: TextInputType.emailAddress,
            autocorrect: false,
            decoration: const InputDecoration(hintText: 'Email address'),
          ),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: _loading ? null : _submit,
            child: _loading
                ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                : Text(widget.buttonText),
          ),
          const SizedBox(height: 12),
          if (_message.isNotEmpty) (_isError ? ErrorBox(_message) : SuccessBox(_message)),
          TextButton(
            style: TextButton.styleFrom(alignment: Alignment.centerLeft, padding: EdgeInsets.zero),
            onPressed: () => Navigator.pop(context),
            child: const Text('Back to Login'),
          ),
        ],
      ),
    );
  }
}
