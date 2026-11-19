import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const IMAGE = '/us_flag.webp';
const CORRECT_ANSWER = 'United States';
const OPTIONS = ['United States', 'Chile', 'Poland', 'Australia'];

function QuizPage() {
  const navigate = useNavigate();

  // which button the player clicked (null = hasn't guessed yet)
  const [guess, setGuess] = useState(null);

  // shuffle the buttons once, so the right answer isn't always in the same spot
  const [choices] = useState(() => [...OPTIONS].sort(() => Math.random() - 0.5));

  // decide a button's color class
  function buttonClass(option) {
    if (guess === option) {
      return option === CORRECT_ANSWER ? 'correct' : 'wrong';
    }
    return '';
  }

  return (
    <div className="container">
      <button className="top-right" onClick={() => navigate('/profile')}>
        Profile
      </button>

      <h1>Name That Country</h1>
      <img src={IMAGE} alt="Flag of a country" className="country-img" />

      <div className="choices">
        {choices.map((option) => (
          <button
            key={option}
            className={buttonClass(option)}
            disabled={guess !== null}
            onClick={() => setGuess(option)}
          >
            {option}
          </button>
        ))}
      </div>

      {guess !== null && (
        <p className={guess === CORRECT_ANSWER ? 'result-correct' : 'error'}>
          {guess === CORRECT_ANSWER ? 'You got it correct!' : 'You were incorrect.'}
        </p>
      )}
    </div>
  );
}

export default QuizPage;
