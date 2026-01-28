import SubmitButton from "../ui/SubmitButton";

export default function NameForm({ name, onNameChange, onSubmit, isSubmitting, error }) {
  // Validate format: FIRSTNAME L (all caps, space, single letter)
  const isValidFormat = /^[A-Z]+\s[A-Z]$/.test(name);

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="space-y-2">
        <label className="block text-lg font-semibold">Name (First name and last initial)</label>
        <input
          type="text"
          value={name}
          onChange={e => onNameChange(e.target.value)}
          placeholder="JON D"
          maxLength={20}
          required
        />
        <p className="text-gray-200">Format: FIRSTNAME L (all uppercase, e.g., JON D)</p>

        {error && <p className="text-sm text-red-600 font-semibold">{error}</p>}
      </div>

      <button type="submit" disabled={!isValidFormat || isSubmitting} className="not-disabled:gradient-border">
        {isSubmitting ? "Submitting..." : !isValidFormat ? "Enter Name" : "Submit Name"}
      </button>
    </form>
  );
}
