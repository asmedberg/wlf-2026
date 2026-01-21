"use client";
import { useState, useEffect } from "react";
import { useSocket } from "@/lib/SocketProvider";
import { questions } from "@/lib/promptQuestions";
import { validateName } from "@/lib/profanityFilter";

export default function AIExperience() {
  const { getSocket } = useSocket();

  // Multi-step state
  const [step, setStep] = useState("questions"); // 'questions' | 'name' | 'queue'
  const [submissionId, setSubmissionId] = useState("");

  // Question form state
  const [answers, setAnswers] = useState({});
  const [isSubmittingQuestions, setIsSubmittingQuestions] = useState(false);

  // Name form state
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [isSubmittingName, setIsSubmittingName] = useState(false);

  // Question handlers
  const handleAnswerChange = (questionId, answer) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const allQuestionsAnswered = questions.every(q => answers[q.id]);

  const handleQuestionsSubmit = async e => {
    e.preventDefault();

    if (!allQuestionsAnswered) return;

    setIsSubmittingQuestions(true);

    const socket = getSocket();
    if (!socket) {
      alert("Not connected to server");
      setIsSubmittingQuestions(false);
      return;
    }

    socket.emit("submit-questions", answers, response => {
      setIsSubmittingQuestions(false);

      if (response.success) {
        setSubmissionId(response.submissionId);
        setStep("name");
      } else {
        alert("Failed to submit answers");
      }
    });
  };

  // Name handlers
  const handleNameChange = value => {
    const upperValue = value.toUpperCase();
    setName(upperValue);
    setNameError("");
  };

  const handleNameSubmit = async e => {
    e.preventDefault();

    const validation = validateName(name);
    if (!validation.valid) {
      setNameError(validation.error || "Invalid name");
      return;
    }

    setIsSubmittingName(true);

    const socket = getSocket();
    if (!socket) {
      alert("Not connected to server");
      setIsSubmittingName(false);
      return;
    }

    socket.emit("submit-name", { submissionId, name }, response => {
      setIsSubmittingName(false);

      if (response.success) {
        setStep("queue");
      } else {
        setNameError(response.error || "Failed to submit name");
      }
    });
  };

  // Render based on step (similar to room lobby/room view pattern)
  if (step === "queue") {
    return <QueueView submissionId={submissionId} name={name} />;
  }

  return (
    <div>
      <div>
        {step === "questions" && (
          <QuestionForm
            answers={answers}
            onAnswerChange={handleAnswerChange}
            onSubmit={handleQuestionsSubmit}
            isSubmitting={isSubmittingQuestions}
            allQuestionsAnswered={allQuestionsAnswered}
          />
        )}

        {step === "name" && (
          <NameForm
            name={name}
            onNameChange={handleNameChange}
            onSubmit={handleNameSubmit}
            isSubmitting={isSubmittingName}
            error={nameError}
          />
        )}
      </div>
    </div>
  );
}

// ============================================
// QUESTION FORM COMPONENT
// ============================================

function QuestionForm({ answers, onAnswerChange, onSubmit, isSubmitting, allQuestionsAnswered }) {
  return (
    <>
      <form onSubmit={onSubmit} className="space-y-6">
        {questions.map((question, index) => (
          <div key={question.id} className="space-y-2">
            <label className="block text-lg font-semibold">
              {index + 1}. {question.question}
            </label>
            <select
              value={answers[question.id] || ""}
              onChange={e => onAnswerChange(question.id, e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg appearance-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Select an answer...</option>
              {question.options.map(option => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        ))}

        <button
          type="submit"
          disabled={!allQuestionsAnswered || isSubmitting}
          className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors cursor-pointer"
        >
          {isSubmitting ? "Submitting..." : "Continue"}
        </button>
      </form>
    </>
  );
}

// ============================================
// NAME FORM COMPONENT
// ============================================

function NameForm({ name, onNameChange, onSubmit, isSubmitting, error }) {
  // Validate format: FIRSTNAME L (all caps, space, single letter)
  const isValidFormat = /^[A-Z]+\s[A-Z]$/.test(name);

  return (
    <>
      <h1 className="text-3xl font-bold mb-6">Enter Your Name</h1>

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="block text-lg font-semibold">Name (First name and last initial)</label>
          <input
            type="text"
            value={name}
            onChange={e => onNameChange(e.target.value)}
            placeholder="JON D"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-xl font-mono tracking-wider focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            maxLength={20}
            required
          />
          <p className="text-sm text-gray-500">Format: FIRSTNAME L (all uppercase, e.g., JON D)</p>

          {error && <p className="text-sm text-red-600 font-semibold">{error}</p>}
        </div>

        <button
          type="submit"
          disabled={!isValidFormat || isSubmitting}
          className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition-colors cursor-pointer"
        >
          {isSubmitting ? "Submitting..." : "Submit"}
        </button>
      </form>
    </>
  );
}

// ============================================
// QUEUE VIEW COMPONENT
// ============================================

function QueueView({ submissionId, name }) {
  const { getSocket } = useSocket();

  const [status, setStatus] = useState("waiting"); //'waiting' | 'processing' | 'displaying' | 'completed'
  const [position, setPosition] = useState(null);
  const [estimatedWaitTime, setEstimatedWaitTime] = useState(null);
  const [notInQueue, setNotInQueue] = useState(false);
  const [showThankYou, setShowThankYou] = useState(false);

  // Format estimated wait time
  const formatWaitTime = seconds => {
    if (seconds === null || seconds === 0) return "Starting soon...";

    const minutes = Math.floor(seconds / 60);

    if (minutes === 0) {
      return `About ${seconds} seconds`;
    } else if (minutes === 1) {
      return `About 1 minute`;
    } else {
      return `About ${minutes} minutes`;
    }
  };

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Get initial status
    const fetchStatus = () => {
      socket.emit("get-queue-status", submissionId, response => {
        if (response.success) {
          setStatus(response.status);
          setPosition(response.position);
          setEstimatedWaitTime(response.estimatedWaitTime);
          setNotInQueue(false);
        } else {
          setNotInQueue(true);
        }
      });
    };

    fetchStatus();

    // Poll for updates every 30 seconds
    const interval = setInterval(fetchStatus, 30000);

    // Listen for real-time status updates
    const handleStatusUpdate = data => {
      if (data.submissionId === submissionId) {
        setStatus(data.status);
        setPosition(data.position);
        setEstimatedWaitTime(data.estimatedWaitTime);

        // Show thank you message when completed
        if (data.status === "completed") {
          setShowThankYou(true);
        }
      }
    };

    const handleQueueUpdate = data => {
      if (data.submissionId === submissionId) {
        setPosition(data.position);
        setEstimatedWaitTime(data.estimatedWaitTime);
      }
    };

    socket.on("status-update", handleStatusUpdate);
    socket.on("queue-update", handleQueueUpdate);

    return () => {
      socket.off("status-update", handleStatusUpdate);
      socket.off("queue-update", handleQueueUpdate);
      clearInterval(interval);
    };
  }, [submissionId, getSocket]);

  const getStatusMessage = () => {
    switch (status) {
      case "waiting":
        return position ? `You are #${position} in queue` : "Waiting in queue...";
      case "processing":
        return "Your submission is being processed...";
      case "displaying":
        return "Your experience is now playing!";
      case "completed":
        return "Complete!";
      default:
        return "Checking status...";
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "waiting":
        return "bg-yellow-100 border-yellow-400 text-yellow-800";
      case "processing":
        return "bg-blue-100 border-blue-400 text-blue-800";
      case "displaying":
        return "bg-purple-100 border-purple-400 text-purple-800";
      case "completed":
        return "bg-green-100 border-green-400 text-green-800";
      default:
        return "bg-gray-100 border-gray-400 text-gray-800";
    }
  };

  // Thank you view
  if (showThankYou) {
    return (
      <div className="flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-6">🎉</div>
          <h1 className="text-4xl font-bold mb-4">Thank You!</h1>
          <p className="text-gray-600 mb-8 text-lg">We appreciate your participation in this experience.</p>

          <button
            onClick={() => window.location.reload()}
            className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
          >
            Start New Experience
          </button>
        </div>
      </div>
    );
  }

  // Not in queue view
  if (notInQueue) {
    return (
      <div>
        <h1 className="text-3xl font-bold mb-6 text-center">Session Ended</h1>

        <div className="text-center mb-6">
          <div className="text-6xl mb-4">⏱️</div>
          <p className="text-gray-600 mb-4">Your submission is no longer in the queue.</p>
        </div>

        <button
          onClick={() => setShowThankYou(true)}
          className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg"
        >
          End Session
        </button>
      </div>
    );
  }

  // Queue status view
  return (
    <div>
      <>
        <h2 className="text-xl font-bold mb-2">Hello, {name}!</h2>
        <p className="text-gray-600 mb-8 text-sm">ID: {submissionId?.slice(0, 16)}...</p>

        <div className={`border-2 rounded-lg p-6 mb-6 ${getStatusColor()}`}>
          <div className="text-center">
            <div className="text-4xl font-bold mb-2">{status === "waiting" && position ? `#${position}` : ""}</div>
            <div className="text-xl font-semibold">{getStatusMessage()}</div>
          </div>
        </div>
      </>

      {status === "waiting" && (
        <div className="text-center text-gray-600 space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="text-sm text-blue-600 font-semibold mb-1">Estimated Wait Time</div>
            <div className="text-2xl font-bold text-blue-800">{formatWaitTime(estimatedWaitTime)}</div>
          </div>

          <p className="text-sm">Please wait while we process submissions...</p>
          <div className="mt-4">
            <div className="animate-pulse inline-block text-2xl">⏳</div>
          </div>

          <p className="text-xs text-gray-400 mt-4">Updates every 30 seconds</p>
        </div>
      )}

      {status === "processing" && (
        <div className="text-center text-gray-600">
          <p className="mb-2">Your experience is being generated...</p>
          <p className="text-sm text-gray-500 mb-4">This won&apos;t take long!</p>
          <div className="mt-4">
            <div className="animate-spin inline-block text-4xl">⚙️</div>
          </div>
        </div>
      )}

      {status === "displaying" && (
        <div className="text-center text-gray-600">
          <p className="text-lg mb-2">🎬 Your experience is now playing!</p>
          <p className="text-sm text-gray-500 mb-4">Enjoy the show</p>
          <div className="mt-4">
            <div className="animate-pulse inline-block text-4xl">✨</div>
          </div>
        </div>
      )}
    </div>
  );
}
