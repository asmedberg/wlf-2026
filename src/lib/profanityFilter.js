const profanityList = [
  "anal",
  "anus",
  "ass",
  "balls",
  "bastard",
  "bitch",
  "cock",
  "crap",
  "cum",
  "cunt",
  "damn",
  "dick",
  "dildo",
  "fag",
  "fart",
  "fuck",
  "hell",
  "hoe",
  "jerk",
  "jizz",
  "piss",
  "porn",
  "pube",
  "pussy",
  "rape",
  "sex",
  "shit",
  "slut",
  "tit",
  "turd",
  "twat",
  "whore"
  // Add more as needed
];

export function containsProfanity(text) {
  const cleanText = text.toLowerCase().replace(/[^a-z]/g, "");
  return profanityList.some(word => cleanText.includes(word));
}

export function validateName(name) {
  // Check format: "FIRSTNAME L"
  const nameRegex = /^[A-Z]+\s[A-Z]$/;

  if (!nameRegex.test(name)) {
    return {
      valid: false,
      error: "Name must be in format: FIRSTNAME L (e.g., JON D)"
    };
  }

  // Check for profanity
  if (containsProfanity(name)) {
    return {
      valid: false,
      error: "Name contains inappropriate content"
    };
  }

  return { valid: true };
}
