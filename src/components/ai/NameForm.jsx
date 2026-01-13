"use client";
import { useState, useMemo } from "react";
import { Field, Label, Description, Input } from "@headlessui/react";
import { formatInput, isValidName } from "./nameUtils";

export default function NameForm({ onSubmit }) {
  const [value, setValue] = useState("");
  const [touched, setTouched] = useState(false);

  const handleChange = e => {
    setValue(formatInput(e.target.value));
  };

  const isValid = useMemo(() => isValidName(value), [value]);

  const handleSubmit = e => {
    e.preventDefault();
    // setTouched(true);
    if (!isValid) return;
    if (onSubmit) onSubmit(value);
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field className="flex flex-col gap-2">
        <Label className="font-bold text-lg">Name</Label>
        <Input
          name="name"
          placeholder="FIRST L"
          value={value}
          onChange={handleChange}
          onBlur={() => setTouched(true)}
          aria-invalid={!isValid}
          aria-describedby="name-desc name-error"
          className="w-full p-2 border border-white rounded uppercase"
        />
        <Description id="name-desc" className="text-sm text-gray-500">
          Use your first name and last initial.
        </Description>
        {!isValid && touched && (
          <p id="name-error" className="text-sm text-red-500 mt-1">
            Enter a first name (at least 3 letters) and a last initial, e.g. <span className="font-mono">JANE D</span>.
          </p>
        )}
      </Field>
      <div className="my-6">
        <button
          type="submit"
          disabled={!isValid}
          aria-disabled={!isValid}
          className="p-2 border border-white rounded disabled:text-gray-500 disabled:border-gray-500"
        >
          Submit
        </button>
      </div>
    </form>
  );
}
