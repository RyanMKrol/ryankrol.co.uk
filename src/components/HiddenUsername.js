/**
 * Goes directly before the password input on a form that has other text fields. LastPass takes the
 * last text field before a password to be the username and puts its icon there. It ignores
 * autocomplete="off" and data-lpignore, so this gives it a hidden username field to find instead.
 */
export default function HiddenUsername() {
  return <input type="text" name="username" autoComplete="username" hidden tabIndex={-1} />;
}
