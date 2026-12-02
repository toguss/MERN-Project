import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import '../api.dart';
import '../countries.dart';
import '../theme.dart';

const int kMaxQuestions = 10;

// Same image sources as the website (frontend/src/data/countries.js).
String imageUrl(String mode, String code) {
  final c = code.toLowerCase();
  return mode == 'flag' ? 'https://flagcdn.com/w320/$c.png' : '$apiBase/outlines/$c.svg';
}

Widget countryImage(String mode, String code, {BoxFit fit = BoxFit.contain}) {
  final url = imageUrl(mode, code);
  const spinner = Center(child: SizedBox(width: 28, height: 28, child: CircularProgressIndicator(strokeWidth: 3)));
  if (mode == 'flag') {
    return Image.network(
      url,
      fit: fit,
      loadingBuilder: (c, child, p) => p == null ? child : spinner,
      errorBuilder: (c, e, s) => const Icon(Icons.broken_image, color: C.muted),
    );
  }
  return SvgPicture.network(url, fit: fit, placeholderBuilder: (_) => spinner);
}

class Question {
  final Country country;
  final List<Country> options;
  Question(this.country, this.options);
}

class Answer {
  final String country;
  final String guess;
  final bool correct;
  Answer(this.country, this.guess, this.correct);
  Map<String, dynamic> toJson() => {'country': country, 'guess': guess, 'correct': correct};
}

final _rng = Random();

List<T> _shuffled<T>(Iterable<T> list) => [...list]..shuffle(_rng);

// Answers come from countries with an image for this mode; wrong options from the full list.
List<Question> buildQuestions(String mode) {
  final pool = countries.where((c) => mode == 'flag' || c.outline);
  return _shuffled(pool).take(kMaxQuestions).map((country) {
    final wrong = _shuffled(countries.where((c) => c.code != country.code)).take(3);
    return Question(country, _shuffled([country, ...wrong]));
  }).toList();
}

String nameOf(String code) {
  for (final c in countries) {
    if (c.code == code) return c.name;
  }
  return code;
}

int longestRun(List<Answer> answers) {
  var best = 0, run = 0;
  for (final a in answers) {
    run = a.correct ? run + 1 : 0;
    best = max(best, run);
  }
  return best;
}

enum Phase { menu, playing, finished }

class QuizPage extends StatefulWidget {
  final void Function(int) onGoTab;
  const QuizPage({super.key, required this.onGoTab});

  @override
  State<QuizPage> createState() => _QuizPageState();
}

class _QuizPageState extends State<QuizPage> {
  Phase _phase = Phase.menu;
  String _mode = 'flag';
  List<Question> _questions = [];
  int _index = 0;
  String? _guess;
  List<Answer> _answers = [];
  DateTime _start = DateTime.now();
  Map<String, dynamic>? _result;
  String _saveError = '';

  int get _correct => _answers.where((a) => a.correct).length;

  void _startGame(String mode) {
    setState(() {
      _mode = mode;
      _questions = buildQuestions(mode);
      _index = 0;
      _guess = null;
      _answers = [];
      _result = null;
      _saveError = '';
      _start = DateTime.now();
      _phase = Phase.playing;
    });
  }

  void _handleGuess(Country option) {
    final current = _questions[_index];
    setState(() {
      _guess = option.code;
      _answers = [..._answers, Answer(current.country.code, option.code, option.code == current.country.code)];
    });
  }

  Future<void> _next() async {
    if (_index + 1 < _questions.length) {
      setState(() {
        _index++;
        _guess = null;
      });
    } else {
      await _finish();
    }
  }

  Future<void> _finish() async {
    setState(() => _phase = Phase.finished);
    final seconds = min(DateTime.now().difference(_start).inSeconds, 3600);
    final r = await postJSON(
      '/api/savegame',
      {
        'mode': _mode,
        'correct': _correct,
        'total': _questions.length,
        'bestRun': longestRun(_answers),
        'durationSec': seconds,
        'answers': _answers.map((a) => a.toJson()).toList(),
      },
      auth: true,
    );
    if (!mounted) return;
    setState(() {
      if (r.status == 200) {
        _result = r.data;
      } else {
        _saveError = r.networkError ? 'Could not reach the server, so this game was not saved.' : r.error;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    switch (_phase) {
      case Phase.menu:
        return _menu();
      case Phase.finished:
        return _finished();
      case Phase.playing:
        return _playing();
    }
  }

  // ---------- MENU ----------
  Widget _modeCard(String mode, String title, String subtitle, String sampleCode) {
    return GestureDetector(
      key: Key('start_$mode'),
      onTap: () => _startGame(mode),
      child: Container(
        margin: const EdgeInsets.only(bottom: 14),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          border: Border.all(color: C.line, width: 2),
          borderRadius: BorderRadius.circular(14),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              height: 110,
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              margin: const EdgeInsets.only(bottom: 10),
              decoration: BoxDecoration(color: C.accentSoft, borderRadius: BorderRadius.circular(10)),
              child: countryImage(mode, sampleCode),
            ),
            Text(title, style: const TextStyle(fontFamily: kSerif, fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 2),
            Text(subtitle, style: const TextStyle(color: C.muted)),
            const SizedBox(height: 4),
            const Text('Start →', style: TextStyle(color: C.accent, fontWeight: FontWeight.w600)),
          ],
        ),
      ),
    );
  }

  Widget _step(String n, String text) => Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Row(children: [
          Container(
            width: 26,
            height: 26,
            alignment: Alignment.center,
            decoration: const BoxDecoration(color: C.ink, shape: BoxShape.circle),
            child: Text(n, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
          ),
          const SizedBox(width: 10),
          Expanded(child: Text(text, style: const TextStyle(color: C.muted, fontSize: 14))),
        ]),
      );

  Widget _menu() {
    final sampleOutline = countries.firstWhere((c) => c.outline);
    final sampleFlag = countries.firstWhere((c) => c.code == 'BR', orElse: () => countries.first);
    return PageBody(
      children: [
        const Text('GEOGRAPHY QUIZ',
            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, letterSpacing: 1.2, color: C.accent)),
        const SizedBox(height: 4),
        const H1('Name That Country'),
        const Text('$kMaxQuestions rounds, 4 choices each. How well do you know the world?',
            style: TextStyle(fontSize: 16, color: C.muted)),
        const SizedBox(height: 18),
        _modeCard('outline', 'Country Outlines', 'Guess the country from its shape.', sampleOutline.code),
        _modeCard('flag', 'Flags', 'Guess the country from its flag.', sampleFlag.code),
        const Divider(color: C.line, height: 28),
        _step('1', 'Pick a mode'),
        _step('2', 'Tap an answer'),
        _step('3', 'Tap Next for the next country'),
      ],
    );
  }

  // ---------- PLAYING ----------
  Widget _choice(Question q, Country option) {
    Color bg = Colors.white, fg = C.ink, border = C.line;
    if (_guess != null) {
      if (option.code == q.country.code) {
        bg = C.good;
        fg = Colors.white;
        border = C.good;
      } else if (option.code == _guess) {
        bg = C.bad;
        fg = Colors.white;
        border = C.bad;
      }
    }
    return GestureDetector(
      onTap: _guess == null ? () => _handleGuess(option) : null,
      child: Container(
        alignment: Alignment.center,
        padding: const EdgeInsets.symmetric(horizontal: 8),
        decoration: BoxDecoration(
          color: bg,
          border: Border.all(color: border, width: 2),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Text(option.name,
            textAlign: TextAlign.center,
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(color: fg, fontWeight: FontWeight.w600, fontSize: 15)),
      ),
    );
  }

  Widget _playing() {
    final q = _questions[_index];
    final isLast = _index + 1 == _questions.length;
    final isCorrect = _guess == q.country.code;
    return PageBody(
      children: [
        const H1('Name That Country'),
        Text('Question ${_index + 1} of ${_questions.length} · Correct so far: $_correct'),
        const SizedBox(height: 8),
        ClipRRect(
          borderRadius: BorderRadius.circular(999),
          child: LinearProgressIndicator(
            value: _answers.length / _questions.length,
            minHeight: 10,
            backgroundColor: C.line,
            color: C.accent,
          ),
        ),
        const SizedBox(height: 16),
        Container(
          key: const Key('countryImage'),
          height: 220,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: C.accentSoft, borderRadius: BorderRadius.circular(14)),
          child: countryImage(_mode, q.country.code),
        ),
        const SizedBox(height: 16),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 2.3,
          children: [for (final o in q.options) _choice(q, o)],
        ),
        const SizedBox(height: 14),
        if (_guess != null) ...[
          Text(isCorrect ? 'You got it correct!' : 'You were incorrect.',
              key: const Key('feedback'),
              style: TextStyle(fontWeight: FontWeight.w700, color: isCorrect ? C.good : C.bad)),
          const SizedBox(height: 10),
          FilledButton(key: const Key('nextButton'), onPressed: _next, child: Text(isLast ? 'Finish' : 'Next')),
        ],
        const SizedBox(height: 8),
        TextButton(
          onPressed: () => setState(() => _phase = Phase.menu),
          style: TextButton.styleFrom(foregroundColor: C.muted, alignment: Alignment.centerLeft, padding: EdgeInsets.zero),
          child: const Text('Quit game'),
        ),
      ],
    );
  }

  // ---------- FINISHED ----------
  Widget _reviewRow(Answer a) {
    // Uniform border + clipped red stripe (a multi-color border can't have rounded corners).
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: C.line),
        borderRadius: BorderRadius.circular(10),
      ),
      child: IntrinsicHeight(
        child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Container(width: 4, color: C.bad),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(children: [
                Container(
                  width: 64,
                  height: 46,
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(color: C.accentSoft, borderRadius: BorderRadius.circular(6)),
                  child: countryImage(_mode, a.country),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(nameOf(a.country), style: const TextStyle(fontWeight: FontWeight.bold)),
                    Text('You picked ${nameOf(a.guess)}', style: const TextStyle(fontSize: 13, color: C.muted)),
                  ]),
                ),
              ]),
            ),
          ),
        ]),
      ),
    );
  }

  Widget _finished() {
    final missed = _answers.where((a) => !a.correct).toList();
    final r = _result;
    return PageBody(
      children: [
        const H1('Game Over'),
        Text('You got $_correct out of ${_questions.length} correct.', key: const Key('summary')),
        const SizedBox(height: 6),
        Text('Longest run: ${longestRun(_answers)}'),
        const SizedBox(height: 8),
        if (r == null && _saveError.isEmpty) const Text('Saving your score...'),
        if (_saveError.isNotEmpty) ErrorBox(_saveError),
        if (r != null) ...[
          Text('Score: ${r['score']}', style: const TextStyle(fontWeight: FontWeight.bold)),
          const SizedBox(height: 6),
          if (r['newHighScore'] == true) const SuccessBox('New high score!') else Text('Your high score: ${r['highScore']}'),
          Text('Daily streak: ${r['currentStreak']} (longest: ${r['longestStreak']})'),
        ],
        if (missed.isEmpty)
          const Padding(padding: EdgeInsets.only(top: 12), child: SuccessBox('Perfect game, no misses!'))
        else ...[
          const H2('Review: what you missed'),
          for (final a in missed) _reviewRow(a),
        ],
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: FilledButton(onPressed: () => setState(() => _phase = Phase.menu), child: const Text('Play Again'))),
          const SizedBox(width: 10),
          Expanded(child: OutlinedButton(onPressed: () => widget.onGoTab(1), child: const Text('Leaderboard'))),
        ]),
      ],
    );
  }
}
