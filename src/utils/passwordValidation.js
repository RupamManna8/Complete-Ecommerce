export const PASSWORD_RULES = [
  {
    key: "minLength",
    label: "At least 8 characters",
    test: (pw) => pw.length >= 8 && pw.length <= 128,
  },
  {
    key: "uppercase",
    label: "1 uppercase letter (A-Z)",
    test: (pw) => /[A-Z]/.test(pw),
  },
  {
    key: "lowercase",
    label: "1 lowercase letter (a-z)",
    test: (pw) => /[a-z]/.test(pw),
  },
  {
    key: "number",
    label: "1 number (0-9)",
    test: (pw) => /\d/.test(pw),
  },
  {
    key: "special",
    label: "1 special character (!@#$...)",
    test: (pw) => /[^A-Za-z0-9\s]/.test(pw),
  },
  {
    key: "noSpaces",
    label: "No spaces",
    test: (pw) => pw.length > 0 && !/\s/.test(pw),
  },
];

export function validatePassword(password = "") {
  const pw = typeof password === "string" ? password : "";
  const checks = PASSWORD_RULES.map((rule) => ({
    key: rule.key,
    label: rule.label,
    met: rule.test(pw),
  }));

  const passedCount = checks.filter((item) => item.met).length;
  const totalChecks = checks.length;
  const isValid = passedCount === totalChecks && pw.length <= 128;

  const strengthLabel =
    !pw
      ? ""
      : passedCount <= 2
      ? "Weak"
      : passedCount <= 4
      ? "Fair"
      : passedCount === 5
      ? "Good"
      : "Strong";

  const unmet = checks.filter((item) => !item.met).map((item) => item.label);
  const message =
    pw.length > 128
      ? "Password cannot exceed 128 characters"
      : unmet.length > 0
      ? `Password must include: ${unmet.join(", ")}`
      : "";

  return {
    isValid,
    checks,
    passedCount,
    totalChecks,
    strengthLabel,
    message,
  };
}
