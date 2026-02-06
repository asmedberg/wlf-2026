"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSocket } from "@/lib/SocketProvider";
import { questions } from "@/lib/promptQuestions";
import { validateName } from "@/lib/profanityFilter";
import QuestionForm from "./QuestionForm";
import NameForm from "./NameForm";
import QueueView from "./QueueView";
import Connecting from "../Connecting";

export default function AIExperience() {
  const router = useRouter();
  const { getSocket, isTouchDesignerConnected } = useSocket();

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

  // Listen for submission-cleared event
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleSubmissionCleared = data => {
      console.log("Submission cleared:", data);

      // Notify the user
      alert(`Your submission was cleared: ${data.reason}`);

      // Replace history to home so back button doesn't work
      router.replace("/");
    };

    const handleNameTimeout = data => {
      console.log("Name timeout:", data);

      // Redirect to timeout page
      router.replace("/session-timeout");
    };

    socket.on("submission-cleared", handleSubmissionCleared);
    socket.on("name-timeout", handleNameTimeout);

    return () => {
      socket.off("submission-cleared", handleSubmissionCleared);
      socket.off("name-timeout", handleNameTimeout);
    };
  }, [getSocket, router]);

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

  // Check first if TD is connected
  if (!isTouchDesignerConnected) {
    return <Connecting />;
  }

  // Render based on step
  if (step === "queue") {
    return <QueueView submissionId={submissionId} name={name} />;
  }

  return (
    <>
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
    </>
  );
}
