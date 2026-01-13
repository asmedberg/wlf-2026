export function formatInput(input) {
  // remove non-letters/spaces, uppercase, collapse spaces, preserve trailing space while typing
  const raw = input || "";
  const hadTrailing = /\s$/.test(raw);
  let s = raw.replace(/[^a-zA-Z\s]/g, "").toUpperCase();
  s = s.replace(/\s+/g, " ");
  // remove leading spaces only so we can preserve a single trailing space while typing
  s = s.replace(/^\s+/, "");

  if (!s) return "";
  const parts = s.split(" ").filter(Boolean);
  const first = parts[0] || "";
  const second = parts[1] || "";
  const lastInitial = second ? second[0] : "";
  if (lastInitial) return `${first} ${lastInitial}`;
  if (hadTrailing && first) return `${first} `; // preserve a single trailing space while typing
  return first;
}

export function isValidName(value) {
  return /^[A-Z]{3,}\s[A-Z]$/.test(value);
}
