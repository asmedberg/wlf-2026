export default function NameForm({ name, onNameChange, onSubmit, isSubmitting, error }) {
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
