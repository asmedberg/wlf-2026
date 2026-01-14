"use client";
import { useState, useMemo } from "react";
import { Field, Label, Select } from "@headlessui/react";

const QUESTIONS = [
  {
    id: "questionOne",
    question: "What is your answer to question one?",
    responses: [
      {
        id: "1",
        answer: "Answer One"
      },
      {
        id: "2",
        answer: "Answer Two"
      },
      {
        id: "3",
        answer: "Answer Three"
      },
      {
        id: "4",
        answer: "Answer Four"
      },
      {
        id: "5",
        answer: "Answer Five"
      },
      {
        id: "6",
        answer: "Answer Six"
      }
    ]
  },
  {
    id: "questionTwo",
    question: "What is your answer to question two?",
    responses: [
      {
        id: "1",
        answer: "Answer One"
      },
      {
        id: "2",
        answer: "Answer Two"
      },
      {
        id: "3",
        answer: "Answer Three"
      },
      {
        id: "4",
        answer: "Answer Four"
      },
      {
        id: "5",
        answer: "Answer Five"
      },
      {
        id: "6",
        answer: "Answer Six"
      }
    ]
  },
  {
    id: "questionThree",
    question: "What is your answer to question three?",
    responses: [
      {
        id: "1",
        answer: "Answer One"
      },
      {
        id: "2",
        answer: "Answer Two"
      },
      {
        id: "3",
        answer: "Answer Three"
      },
      {
        id: "4",
        answer: "Answer Four"
      },
      {
        id: "5",
        answer: "Answer Five"
      },
      {
        id: "6",
        answer: "Answer Six"
      }
    ]
  }
];

export default function PromptForm({ onSubmit }) {
  const [values, setValues] = useState({});

  const handleChange = e => setValues(v => Object.keys({ ...v, [e.target.name]: e.target.value }));

  const isValid = useMemo(() => Object.values(values).every(v => v.trim() !== ""), [values]);

  return (
    <form onSubmit={onSubmit}>
      <div className="space-y-8">
        {QUESTIONS.map(q => (
          <Field key={q.id} className="flex flex-col gap-2">
            <Label className="font-bold text-lg">{q.question}</Label>
            <Select
              name={q.id}
              value={values[q.id]}
              onChange={handleChange}
              className="p-2 border border-white rounded appearance-none"
            >
              <option value="">Choose</option>
              {q.responses.map(r => (
                <option key={r.id} value={r.id}>
                  {r.answer}
                </option>
              ))}
            </Select>
          </Field>
        ))}
      </div>
      <div className="my-6">
        <button
          type="submit"
          disabled={!isValid}
          className="p-2 border border-white rounded disabled:text-gray-500 disabled:border-gray-500"
        >
          Submit
        </button>
      </div>
    </form>
  );
}
