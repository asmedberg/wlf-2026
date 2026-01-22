import { questions } from "@/lib/promptQuestions";

export default function QuestionForm({ answers, onAnswerChange, onSubmit, isSubmitting, allQuestionsAnswered }) {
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
