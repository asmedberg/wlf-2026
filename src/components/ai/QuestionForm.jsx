import { questions } from "@/lib/promptQuestions";

export default function QuestionForm({ answers, onAnswerChange, onSubmit, isSubmitting, allQuestionsAnswered }) {
  return (
    <>
      <form onSubmit={onSubmit} className="space-y-6">
        {questions.map((question, index) => (
          <div key={question.id} className="space-y-2">
            <label htmlFor={question.id} className="block text-xl text-pretty text-shadow-light leading-none">
              {index + 1}. {question.question}
            </label>
            <select
              id={question.id}
              value={answers[question.id] || ""}
              onChange={e => onAnswerChange(question.id, e.target.value)}
              className="w-full px-3 py-1 border border-gray-300 bg-black/60 text-lg appearance-none focus:ring focus:ring-stop-1 focus:border-transparent"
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
          className="w-full py-3 px-6 text-lg uppercase not-disabled:bg-black/85 not-disabled:gradient-border disabled:bg-black/60 disabled:cursor-not-allowed cursor-pointer"
        >
          {isSubmitting ? "Submitting..." : !allQuestionsAnswered ? "Answer Questions" : "Continue"}
        </button>
      </form>
    </>
  );
}
