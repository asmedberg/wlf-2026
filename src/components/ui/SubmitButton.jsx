export default function SubmitButton({ disabled, children }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="w-full py-2 px-4 text-lg uppercase not-disabled:bg-black/85 not-disabled:gradient-border disabled:bg-black/60 disabled:cursor-not-allowed cursor-pointer"
    >
      {children}
    </button>
  );
}
