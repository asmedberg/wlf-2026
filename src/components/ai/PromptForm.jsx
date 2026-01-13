"use client";
import { useState, useMemo } from "react";
import { Field, Label, Select } from "@headlessui/react";

export default function PromptForm({ onSubmit }) {
  const [values, setValues] = useState({ questionOne: "", questionTwo: "", questionThree: "" });

  const handleChange = e => setValues(v => ({ ...v, [e.target.name]: e.target.value }));

  const isValid = useMemo(() => Object.values(values).every(v => v.trim() !== ""), [values]);

  return (
    <form onSubmit={onSubmit}>
      <div className="space-y-8">
        <Field className="flex flex-col gap-2">
          <Label className="font-bold text-lg">What is your answer to question one?</Label>
          <Select
            name="questionOne"
            value={values.questionOne}
            onChange={handleChange}
            className="p-2 border border-white rounded appearance-none"
          >
            <option value="">Choose</option>
            <option value="answer-one">Answer One</option>
            <option value="answer-two">Answer Two</option>
            <option value="answer-three">Answer Three</option>
            <option value="answer-four">Answer Four</option>
            <option value="answer-five">Answer Five</option>
            <option value="answer-six">Answer Six</option>
          </Select>
        </Field>
        <Field className="flex flex-col gap-2">
          <Label className="font-bold text-lg">What is your answer to question two?</Label>
          <Select
            name="questionTwo"
            value={values.questionTwo}
            onChange={handleChange}
            className="p-2 border border-white rounded appearance-none"
          >
            <option value="">Choose</option>
            <option value="answer-one">Answer One</option>
            <option value="answer-two">Answer Two</option>
            <option value="answer-three">Answer Three</option>
            <option value="answer-four">Answer Four</option>
            <option value="answer-five">Answer Five</option>
            <option value="answer-six">Answer Six</option>
          </Select>
        </Field>
        <Field className="flex flex-col gap-2">
          <Label className="font-bold text-lg">What is your answer to question three?</Label>
          <Select
            name="questionThree"
            value={values.questionThree}
            onChange={handleChange}
            className="p-2 border border-white rounded appearance-none"
          >
            <option value="">Choose</option>
            <option value="answer-one">Answer One</option>
            <option value="answer-two">Answer Two</option>
            <option value="answer-three">Answer Three</option>
            <option value="answer-four">Answer Four</option>
            <option value="answer-five">Answer Five</option>
            <option value="answer-six">Answer Six</option>
          </Select>
        </Field>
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
