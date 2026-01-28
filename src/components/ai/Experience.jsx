"use client";
import { useState } from "react";
import { useSocket } from "@/lib/SocketProvider";
import { questions } from "@/lib/promptQuestions";
import { validateName } from "@/lib/profanityFilter";
import QuestionForm from "./QuestionForm";
import NameForm from "./NameForm";
import QueueView from "./QueueView";

export default function AIExperience() {
  const { getSocket, isConnected } = useSocket();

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

  // Render based on step
  if (step === "queue") {
    return <QueueView submissionId={submissionId} name={name} />;
  }

  return (
    <div className="p-4">
      {!isConnected && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded mb-4">
          Connecting to server...
        </div>
      )}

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
  );
}
