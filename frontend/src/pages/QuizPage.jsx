import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { postJSON } from '../api';
import { COUNTRIES, imagePath } from '../data/countries';

const MAX_QUESTIONS = 10;

// Fisher-Yates shuffle (returns a new array)
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Answers come from the countries that have an image for this mode;
// the 3 wrong options can come from the full list.
function buildQuestions(mode) {
  const pool = COUNTRIES.filter((c) => mode === 'flag' || c.outline);
  return shuffle(pool).slice(0, MAX_QUESTIONS).map((country) => {
    const wrong = shuffle(COUNTRIES.filter((c) => c.code !== country.code)).slice(0, 3);
    return { country, options: shuffle([country, ...wrong]) };
  });
}

// longest streak of consecutive correct answers
function longestRun(answers) {
  let best = 0;
  let run = 0;
  for (const a of answers) {
    run = a.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

function QuizPage() {
  const navigate = useNavigate();

  const [phase, setPhase] = useState('menu');   // 'menu' | 'playing' | 'finished'
  const [mode, setMode] = useState('flag');     // 'outline' | 'flag'
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState(null);     // country code clicked, or null
  const [answers, setAnswers] = useState([]);   // [{ country, guess, correct }]
  const [startTime, setStartTime] = useState(0);
  const [result, setResult] = useState(null);   // response from /api/savegame
  const [saveError, setSaveError] = useState('');
  const [menuError, setMenuError] = useState('');

  const correctCount = answers.filter((a) => a.correct).length;

  function startGame(chosenMode) {
    const built = buildQuestions(chosenMode);
    if (built.length === 0) {
      setMenuError('No countries have images for this mode yet.');
      return;
    }
    setMenuError('');
    setMode(chosenMode);
    setQuestions(built);
    setIndex(0);
    setGuess(null);
    setAnswers([]);
    setResult(null);
    setSaveError('');
    setStartTime(Date.now());
    setPhase('playing');
  }

  function handleGuess(option) {
    const current = questions[index];
    setGuess(option.code);
    setAnswers([
      ...answers,
      {
        country: current.country.code,
        guess: option.code,
        correct: option.code === current.country.code,
      },
    ]);
  }

  async function handleNext() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setGuess(null);
    } else {
      await finishGame();
    }
  }

  async function finishGame() {
    setPhase('finished');
    const seconds = Math.min(Math.round((Date.now() - startTime) / 1000), 3600);
    try {
      const { status, data } = await postJSON(
        '/api/savegame',
        {
          mode,
          correct: correctCount,
          total: questions.length,
          bestRun: longestRun(answers),
          durationSec: seconds,
          answers,
        },
        true
      );
      if (status === 200) {
        setResult(data);
      } else {
        setSaveError(data.error);
      }
    } catch (error) {
      setSaveError('Could not reach the server, so this game was not saved.');
    }
  }

  // ---------- MENU ----------
  if (phase === 'menu') {
    return (
      <div className="container">
        <h1>Name That Country</h1>
        <p>Up to {MAX_QUESTIONS} questions per game. Choose a mode:</p>
        <div className="choices">
          <button onClick={() => startGame('outline')}>Country Outlines</button>
          <button onClick={() => startGame('flag')}>Flags</button>
        </div>
        {menuError && <p className="error">{menuError}</p>}
      </div>
    );
  }

  // ---------- FINISHED ----------
  if (phase === 'finished') {
    return (
      <div className="container">
        <h1>Game Over</h1>
        <p>You got {correctCount} out of {questions.length} correct.</p>
        <p>Longest run: {longestRun(answers)}</p>

        {!result && !saveError && <p>Saving your score...</p>}
        {saveError && <p className="error">{saveError}</p>}
        {result && (
          <>
            <p><strong>Score: {result.score}</strong></p>
            {result.newHighScore
              ? <p className="success">New high score!</p>
              : <p>Your high score: {result.highScore}</p>}
            <p>Daily streak: {result.currentStreak} (longest: {result.longestStreak})</p>
          </>
        )}

        <div className="button-row">
          <button onClick={() => setPhase('menu')}>Play Again</button>
          <button onClick={() => navigate('/leaderboard')}>Leaderboard</button>
        </div>
      </div>
    );
  }

  // ---------- PLAYING ----------
  const current = questions[index];
  const isLast = index + 1 === questions.length;
  const isCorrect = guess === current.country.code;

  function buttonClass(option) {
    if (guess !== option.code) return '';
    return isCorrect ? 'correct' : 'wrong';
  }

  return (
    <div className="container">
      <h1>Name That Country</h1>
      <p>Question {index + 1} of {questions.length} · Correct so far: {correctCount}</p>

      <img
        src={imagePath(mode, current.country.code)}
        alt="Mystery country"
        className="country-img"
      />

      <div className="choices">
        {current.options.map((option) => (
          <button
            key={option.code}
            className={buttonClass(option)}
            disabled={guess !== null}
            onClick={() => handleGuess(option)}
          >
            {option.name}
          </button>
        ))}
      </div>

      {guess !== null && (
        <>
          <p className={isCorrect ? 'result-correct' : 'error'}>
            {isCorrect ? 'You got it correct!' : 'You were incorrect.'}
          </p>
          <button onClick={handleNext}>{isLast ? 'Finish' : 'Next'}</button>
        </>
      )}
    </div>
  );
}

export default QuizPage;
