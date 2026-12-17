import { Check, Circle } from "lucide-react";
import { validatePassword } from "../../utils/passwordValidation.js";

export const PasswordRequirements = ({
  password = "",
  confirmPassword,
  showWhenEmpty = false,
}) => {
  const { checks, passedCount, totalChecks, strengthLabel } = validatePassword(password);
  const hasConfirm = typeof confirmPassword === "string" && confirmPassword.length > 0;
  const passwordsMatch = password === confirmPassword;

  if (!password && !hasConfirm && !showWhenEmpty) {
    return null;
  }

  const barPercent = password ? Math.round((passedCount / totalChecks) * 100) : 0;
  const barColor =
    passedCount <= 2
      ? "bg-red-500"
      : passedCount <= 4
      ? "bg-amber-500"
      : passedCount === 5
      ? "bg-sky-500"
      : "bg-emerald-500";

  return (
    <div className="rounded-xl border border-brand-border dark:border-brand-dark-border bg-brand-bg/60 dark:bg-brand-dark/60 p-3 space-y-2.5 text-xs">
      {password && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-brand-muted uppercase tracking-wider">Password Strength</span>
            <span
              className={`font-semibold ${
                passedCount === totalChecks
                  ? "text-emerald-600 dark:text-emerald-400"
                  : passedCount <= 2
                  ? "text-red-500"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {strengthLabel}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-brand-border dark:bg-brand-dark-border overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${barColor}`}
              style={{ width: `${barPercent}%` }}
            />
          </div>
        </div>
      )}

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {checks.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-1.5 text-[11px] ${
              rule.met
                ? "text-emerald-600 dark:text-emerald-400 font-medium"
                : "text-brand-muted dark:text-brand-dark-muted"
            }`}
          >
            {rule.met ? (
              <Check size={12} className="shrink-0" />
            ) : (
              <Circle size={10} className="shrink-0 opacity-60" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>

      {hasConfirm && (
        <p
          className={`pt-1 border-t border-brand-border/60 dark:border-brand-dark-border/60 text-[11px] font-medium ${
            passwordsMatch
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-red-500"
          }`}
        >
          {passwordsMatch ? "Passwords match" : "Passwords do not match"}
        </p>
      )}
    </div>
  );
};
