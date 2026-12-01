import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { postJSON } from '../api';
import { COUNTRIES, imagePath } from '../data/countries';

const MAX_QUESTIONS = 10;

const SAVE_KEY = 'geogame_quiz';   // where an unfinished game is kept

// read the unfinished game saved in this tab (or null if there isn't one)
function loadSavedGame() {
  try {
    const game = JSON.parse(sessionStorage.getItem(SAVE_KEY));
    return game && game.questions && game.questions.length ? game : null;
  } catch {
    return null;
  }
}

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

// country code -> name, e.g. nameOf('IT') -> 'Italy'
function nameOf(code) {
  const found = COUNTRIES.find((c) => c.code === code);
  return found ? found.name : code;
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

  const [saved] = useState(loadSavedGame);      // read once, when the page opens

  const [phase, setPhase] = useState(saved ? 'playing' : 'menu');
  const [mode, setMode] = useState(saved ? saved.mode : 'flag');
  const [questions, setQuestions] = useState(saved ? saved.questions : []);
  const [index, setIndex] = useState(saved ? saved.index : 0);
  const [guess, setGuess] = useState(saved ? saved.guess : null);
  const [answers, setAnswers] = useState(saved ? saved.answers : []);
  const [startTime, setStartTime] = useState(saved ? saved.startTime : 0);
  const [result, setResult] = useState(null);   // response from /api/savegame
  const [saveError, setSaveError] = useState('');
  const [menuError, setMenuError] = useState('');

  const correctCount = answers.filter((a) => a.correct).length;

  // keep an unfinished game saved, so leaving the page doesn't lose it
  useEffect(() => {
    if (phase === 'playing') {
      sessionStorage.setItem(SAVE_KEY, JSON.stringify({ mode, questions, index, guess, answers, startTime }));
    } else {
      sessionStorage.removeItem(SAVE_KEY);   // finished or back at the menu: nothing to resume
    }
  }, [phase, mode, questions, index, guess, answers, startTime]);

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

  useEffect(() => {
    if (phase !== 'playing') return;
    function onKey(e) {
      if (guess === null && e.key >= '1' && e.key <= '4') {
        const option = questions[index].options[Number(e.key) - 1];
        if (option) handleGuess(option);
      } else if (guess !== null && e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
        handleNext();   // (a focused button already handles Enter by itself)
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });


  // ---------- MENU ----------
    // ---------- MENU ----------
  if (phase === 'menu') {
    const sampleOutline = COUNTRIES.find((c) => c.outline);
    const sampleFlag = COUNTRIES.find((c) => c.code === 'BR') || COUNTRIES[0];

    return (
      <div className="container">
        <p className="eyebrow">Geography quiz</p>
        <h1>Name That Country</h1>
        <p className="lead">{MAX_QUESTIONS} rounds, 4 choices each. How well do you know the world?</p>

        <div className="mode-cards">
          <button className="mode-card" onClick={() => startGame('outline')}>
            {sampleOutline && <img src={imagePath('outline', sampleOutline.code)} alt="" />}
            <strong>Country Outlines</strong>
            <span>Guess the country from its shape.</span>
            <em>Start →</em>
          </button>
          <button className="mode-card" onClick={() => startGame('flag')}>
            <img src={imagePath('flag', sampleFlag.code)} alt="" />
            <strong>Flags</strong>
            <span>Guess the country from its flag.</span>
            <em>Start →</em>
          </button>
        </div>

        {menuError && <p className="error">{menuError}</p>}

        <div className="how-to">
          <div><span>1</span>Pick a mode</div>
          <div><span>2</span>Click an answer or press <kbd>1</kbd>–<kbd>4</kbd></div>
          <div><span>3</span>Press <kbd>Enter</kbd> for the next country</div>
        </div>
      </div>
    );
  }

  // ---------- FINISHED ----------
  if (phase === 'finished') {
    const missed = answers.filter((a) => !a.correct);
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


                {missed.length === 0 ? (
          <p className="success">Perfect game, no misses!</p>
          ) : (
            <>
              <h2>Review: what you missed</h2>
              <ul className="review">
                {missed.map((a) => (
                  <li key={a.country}>
                    <img src={imagePath(mode, a.country)} alt={nameOf(a.country)} />
                    <div>
                      <strong>{nameOf(a.country)}</strong>
                      <span>You picked {nameOf(a.guess)}</span>
                    </div>
                  </li>
                ))}
              </ul>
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
    if (guess === null) return '';                              // not answered yet
    if (option.code === current.country.code) return 'correct'; // always show the right answer
    if (option.code === guess) return 'wrong';                  // the player's wrong pick
    return '';
  }

  return (
    <div className="container">
      <h1>Name That Country</h1>
      <p>Question {index + 1} of {questions.length} · Correct so far: {correctCount}</p>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${(answers.length / questions.length) * 100}%` }}
         />
        </div>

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

      <button className="quit" onClick={() => setPhase('menu')}>Quit game</button>
    </div>
  );
}

export default QuizPage;
