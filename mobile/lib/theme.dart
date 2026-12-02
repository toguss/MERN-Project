import 'package:flutter/material.dart';

/// Colors and shared widgets copied from the website (frontend/src/index.css)
/// so the mobile app looks like the same product.
class C {
  static const ink = Color(0xFF13233A); // dark navy: text, nav bar
  static const muted = Color(0xFF5B6676);
  static const paper = Color(0xFFF4EFE4); // page background (old map)
  static const card = Color(0xFFFFFDF8);
  static const line = Color(0xFFE2DAC8);
  static const accent = Color(0xFF0B6E78); // teal buttons and links
  static const accentDark = Color(0xFF084F57);
  static const accentSoft = Color(0xFFE3F0F0);
  static const good = Color(0xFF1D7A3E);
  static const bad = Color(0xFFB3261E);
  static const gold = Color(0xFFF2C14E);
  static const stripe = Color(0xFFFAF6EC);
  static const me = Color(0xFFFDF0C8);
}

const String kSerif = 'serif';

ThemeData buildTheme() {
  const radius = BorderRadius.all(Radius.circular(10));
  return ThemeData(
    useMaterial3: true,
    scaffoldBackgroundColor: C.paper,
    colorScheme: ColorScheme.fromSeed(seedColor: C.accent).copyWith(
      primary: C.accent,
      onPrimary: Colors.white,
      error: C.bad,
      surface: C.card,
    ),
    textTheme: ThemeData.light().textTheme.apply(bodyColor: C.ink, displayColor: C.ink),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: const OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: C.line)),
      enabledBorder: const OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: C.line)),
      focusedBorder: const OutlineInputBorder(borderRadius: radius, borderSide: BorderSide(color: C.accent, width: 2)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: C.accent,
        foregroundColor: Colors.white,
        disabledBackgroundColor: C.accent.withValues(alpha: 0.45),
        disabledForegroundColor: Colors.white,
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 16),
        shape: const RoundedRectangleBorder(borderRadius: radius),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: C.accent,
        backgroundColor: Colors.white,
        side: const BorderSide(color: C.accent, width: 2),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
        textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 16),
        shape: const RoundedRectangleBorder(borderRadius: radius),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: C.accent,
        textStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
      ),
    ),
  );
}

/// Page background: paper color with the faint 48px grid the website uses.
class PaperBackground extends StatelessWidget {
  final Widget child;
  const PaperBackground({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        const Positioned.fill(child: ColoredBox(color: C.paper)),
        Positioned.fill(child: CustomPaint(painter: _GridPainter())),
        Positioned.fill(child: child),
      ],
    );
  }
}

class _GridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = C.ink.withValues(alpha: 0.05)
      ..strokeWidth = 1;
    for (double x = 0; x <= size.width; x += 48) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), p);
    }
    for (double y = 0; y <= size.height; y += 48) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), p);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// The white rounded box each page sits in (".container" on the website).
class PageCard extends StatelessWidget {
  final Widget child;
  const PageCard({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640),
        child: Container(
          margin: const EdgeInsets.all(12),
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: C.card,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: C.line),
            boxShadow: [BoxShadow(color: C.ink.withValues(alpha: 0.08), blurRadius: 30, offset: const Offset(0, 10))],
          ),
          child: child,
        ),
      ),
    );
  }
}

/// Scrollable page body used by every screen.
class PageBody extends StatelessWidget {
  final List<Widget> children;
  final Future<void> Function()? onRefresh;
  const PageBody({super.key, required this.children, this.onRefresh});

  @override
  Widget build(BuildContext context) {
    final list = ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      children: [
        PageCard(
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
        ),
      ],
    );
    return PaperBackground(
      child: SafeArea(
        top: false,
        child: onRefresh == null ? list : RefreshIndicator(onRefresh: onRefresh!, child: list),
      ),
    );
  }
}

class H1 extends StatelessWidget {
  final String text;
  const H1(this.text, {super.key});
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Text(text, style: const TextStyle(fontFamily: kSerif, fontSize: 28, fontWeight: FontWeight.bold, height: 1.2)),
      );
}

class H2 extends StatelessWidget {
  final String text;
  const H2(this.text, {super.key});
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 20, bottom: 10),
        child: Text(text, style: const TextStyle(fontFamily: kSerif, fontSize: 21, fontWeight: FontWeight.bold, height: 1.2)),
      );
}

class _Notice extends StatelessWidget {
  final String text;
  final Color fg;
  final Color bg;
  const _Notice(this.text, this.fg, this.bg);
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(top: 4, bottom: 12),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(10)),
        child: Text(text, style: TextStyle(color: fg, fontWeight: FontWeight.w600)),
      );
}

class ErrorBox extends StatelessWidget {
  final String text;
  const ErrorBox(this.text, {super.key});
  @override
  Widget build(BuildContext context) => _Notice(text, C.bad, const Color(0xFFFBECEB));
}

class SuccessBox extends StatelessWidget {
  final String text;
  const SuccessBox(this.text, {super.key});
  @override
  Widget build(BuildContext context) => _Notice(text, C.good, const Color(0xFFE6F3EA));
}

/// Table styled like the website's tables: dark header, striped rows,
/// and an optional highlighted row (the current user).
class GeoTable extends StatelessWidget {
  final List<String> headers;
  final List<List<String>> rows;
  final List<int> flex;
  final int? highlight;
  const GeoTable({super.key, required this.headers, required this.rows, required this.flex, this.highlight});

  Widget _row(List<String> cells, {required Color bg, bool header = false, bool bold = false}) {
    return Container(
      color: bg,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: null,
      child: Row(
        children: [
          for (var i = 0; i < cells.length; i++)
            Expanded(
              flex: flex[i],
              child: Text(
                header ? cells[i].toUpperCase() : cells[i],
                style: TextStyle(
                  fontSize: header ? 11 : 13,
                  letterSpacing: header ? 0.5 : 0,
                  fontWeight: header || bold ? FontWeight.w700 : FontWeight.w400,
                  color: header ? Colors.white : C.ink,
                ),
              ),
            ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      decoration: BoxDecoration(border: Border.all(color: C.line), borderRadius: BorderRadius.circular(12)),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          _row(headers, bg: C.ink, header: true),
          for (var i = 0; i < rows.length; i++)
            _row(rows[i],
                bg: highlight == i ? C.me : (i.isOdd ? C.stripe : C.card),
                bold: highlight == i),
        ],
      ),
    );
  }
}

/// Short local date like "12/1 11:49 PM".
String fmtDate(dynamic iso) {
  try {
    final d = DateTime.parse(iso.toString()).toLocal();
    final h = d.hour % 12 == 0 ? 12 : d.hour % 12;
    final m = d.minute.toString().padLeft(2, '0');
    return '${d.month}/${d.day} $h:$m ${d.hour >= 12 ? 'PM' : 'AM'}';
  } catch (_) {
    return '';
  }
}
