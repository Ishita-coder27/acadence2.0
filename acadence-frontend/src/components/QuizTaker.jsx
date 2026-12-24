import React, { useState } from 'react';
import { CheckCircle2, XCircle, Trophy, Award, Target, Lightbulb } from 'lucide-react';
import axios from 'axios';
import API_BASE_URL from '../config';
import toast from 'react-hot-toast';
import { celebrate } from '../suite/suite';

const QuizTaker = ({ quiz, onComplete }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [results, setResults] = useState(null);
  const [showResults, setShowResults] = useState(false);


  const handleAnswerSelect = (answer) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [currentQuestion]: answer
    });
  };

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    // Check if all questions are answered
    const unanswered = [];
    for (let i = 0; i < quiz.questions.length; i++) {
      if (!selectedAnswers[i]) {
        unanswered.push(i + 1);
      }
    }

    if (unanswered.length > 0) {
      toast.error(`Please answer all questions. Unanswered: ${unanswered.join(', ')}`);
      return;
    }

    setIsSubmitting(true);

    try {
      // Convert selectedAnswers object to array
      const answersArray = [];
      for (let i = 0; i < quiz.questions.length; i++) {
        answersArray.push(selectedAnswers[i] || '');
      }

      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_BASE_URL}/api/quizzes/${quiz._id}/submit`,
        { answers: answersArray },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      
      setResults(response.data);
      setShowResults(true);
      if (response.data.percentage >= 80) celebrate();
      
      
      // Call onComplete callback - parent will handle refreshing
      if (onComplete) {
        onComplete(response.data);
      }
    } catch (error) {
      console.error('❌ Error submitting quiz:', error);
      toast.error(error.response?.data?.message || 'Failed to submit quiz');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showResults) {
    return (
      <div className="max-w-2xl mx-auto sm:p-6 animate-fadeIn">
        <div className="s-card">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <Trophy className="text-[var(--s-warn)] w-16 h-16" />
            </div>
            <h2 className="text-3xl font-bold text-[var(--s-text)] mb-2">Quiz Completed!</h2>
            <p className="text-[var(--s-muted)]">Here are your results</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-[var(--s-raised)] rounded-lg p-4 text-center">
              <div className="flex justify-center mb-2">
                <Target className="text-[var(--s-accent-ink)] w-6 h-6" />
              </div>
              <p className="text-[var(--s-muted)] text-sm mb-1">Your Score</p>
              <p className="text-3xl font-bold text-[var(--s-text)]">{results.percentage}%</p>
            </div>
            <div className="bg-[var(--s-raised)] rounded-lg p-4 text-center">
              <div className="flex justify-center mb-2">
                <Award className="text-[var(--s-good)] w-6 h-6" />
              </div>
              <p className="text-[var(--s-muted)] text-sm mb-1">Correct Answers</p>
              <p className="text-3xl font-bold text-[var(--s-good)]">
                {results.correctAnswers}/{results.totalQuestions}
              </p>
            </div>
          </div>

          {results.pointsAwarded > 0 && (
            <div className="bg-[var(--s-raised)] border border-[var(--s-line)] rounded-lg p-4 mb-6 flex items-center justify-center gap-2">
              <Award className="text-[var(--s-warn)] w-5 h-5" />
              <p className="text-[var(--s-warn)] font-semibold">
                You earned {results.pointsAwarded} Learning Points!
              </p>
            </div>
          )}

          {results.alreadyCompleted && (
            <div className="bg-[var(--s-raised)] border border-[var(--s-line)] rounded-lg p-4 mb-6 text-center">
              <p className="text-[var(--s-accent-ink)]">
                You've already completed this quiz before. Points are awarded only once.
              </p>
            </div>
          )}

          <div className="space-y-4 mb-6">
            <h3 className="text-xl font-semibold text-[var(--s-text)] mb-4 flex items-center gap-2">
              <Lightbulb className="w-6 h-6 text-[var(--s-accent-ink)]" />
              Review Answers
            </h3>
            {quiz.questions.map((question, index) => {
              const result = results.results[index];
              return (
                <div key={index} className="bg-[var(--s-raised)] rounded-lg p-4 border border-[var(--s-line)]">
                  <div className="flex items-start gap-3">
                    {result.isCorrect ? (
                      <CheckCircle2 className="text-[var(--s-good)] w-6 h-6 mt-1 flex-shrink-0" />
                    ) : (
                      <XCircle className="text-[var(--s-bad)] w-6 h-6 mt-1 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className="text-[var(--s-text)] font-medium mb-3">
                        {index + 1}. {question.ques}
                      </p>
                      <div className="space-y-2">
                        <p className="text-sm">
                          <span className="text-[var(--s-muted)]">Your answer: </span>
                          <span className={result.isCorrect ? 'text-[var(--s-good)] font-semibold' : 'text-[var(--s-bad)] font-semibold'}>
                            {result.selectedAnswer}
                          </span>
                        </p>
                        {!result.isCorrect && (
                          <p className="text-sm">
                            <span className="text-[var(--s-muted)]">Correct answer: </span>
                            <span className="text-[var(--s-good)] font-semibold">{result.correctAnswer}</span>
                          </p>
                        )}
                        {result.explanation && (
                          <div className="flex items-start gap-2 mt-3 p-3 bg-[var(--s-raised)] rounded-lg border border-[var(--s-line)]">
                            <Lightbulb className="w-4 h-4 text-[var(--s-accent-ink)] mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-[var(--s-text)]">
                              {result.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => {
              setShowResults(false);
              setCurrentQuestion(0);
              setSelectedAnswers({});
              setResults(null);
            }}
            className="w-full s-btn transition-all"
          >
            Take Quiz Again
          </button>
        </div>
      </div>
    );
  }

  const question = quiz.questions[currentQuestion];
  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100;

  return (
    <div className="max-w-3xl mx-auto sm:p-6">
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-[var(--s-muted)] mb-2">
          <span>Question {currentQuestion + 1} of {quiz.questions.length}</span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
        <div className="h-2 bg-[var(--s-raised)] rounded-full overflow-hidden">
          <div
            className="h-full bg-[var(--s-accent)] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div
        key={currentQuestion}
        className="bg-[var(--s-raised)] rounded-2xl p-5 sm:p-8 border border-[var(--s-line)] mb-6 animate-slideIn"
      >
          <h3 className="text-2xl font-semibold text-[var(--s-text)] mb-6">
            {question.ques}
          </h3>

          <div className="space-y-3">
            {question.options?.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(option)}
                aria-pressed={selectedAnswers[currentQuestion] === option}
                className={`quiz-option${selectedAnswers[currentQuestion] === option ? " picked" : ""}`}
              >
                <b>{String.fromCharCode(65 + index)}</b>
                <span>{option}</span>
              </button>
            ))}
          </div>
        </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between items-center gap-4">
        <button
          onClick={handlePrevious}
          disabled={currentQuestion === 0}
          className="px-6 py-3 bg-[var(--s-raised)] text-[var(--s-text)] rounded-lg font-semibold hover:bg-[var(--s-raised)] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          Previous
        </button>

        <div className="flex gap-2">
          {quiz.questions.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentQuestion(index)}
              className={`w-3 h-3 rounded-full transition-all ${
                index === currentQuestion
                  ? 'bg-blue-600 w-8'
                  : selectedAnswers[index]
                  ? 'bg-green-600'
                  : 'bg-[var(--s-raised)]'
              }`}
            />
          ))}
        </div>

        {currentQuestion === quiz.questions.length - 1 ? (
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-6 py-3 s-btn disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Quiz'}
          </button>
        ) : (
          <button
            onClick={handleNext}
            className="px-6 py-3 s-btn transition-all"
          >
            Next
          </button>
        )}
      </div>
    </div>
  );
};

export default QuizTaker;
