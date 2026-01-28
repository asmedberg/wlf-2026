import { questions } from "@/lib/promptQuestions";
import SubmitButton from "../ui/SubmitButton";

export default function QuestionForm({ answers, onAnswerChange, onSubmit, isSubmitting, allQuestionsAnswered }) {
  return (
    <>
      <form onSubmit={onSubmit} className="space-y-6">
        {questions.map((question, index) => (
          <div key={question.id} className="space-y-2">
            <label htmlFor={question.id}>
              {index + 1}. {question.question}
            </label>
            <select
              id={question.id}
              value={answers[question.id] || ""}
              onChange={e => onAnswerChange(question.id, e.target.value)}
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

        <button type="submit" disabled={!allQuestionsAnswered || isSubmitting} className="not-disabled:gradient-border">
          {isSubmitting ? "Submitting..." : !allQuestionsAnswered ? "Answer Questions" : "Continue"}
        </button>
      </form>
    </>
  );
}
