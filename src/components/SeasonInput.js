/**
 * "Watched up to season" number field for the TV forms. Password managers take the last field
 * before a password for a username, so this one opts out of LastPass, 1Password and Bitwarden.
 */
export default function SeasonInput({ value, onChange, disabled = false, hint }) {
  return (
    <div className="collection-form-group">
      <label className="collection-form-label" htmlFor="watchedUpTo">
        Watched up to season{disabled ? '' : ' (optional)'}
      </label>
      <input
        type="number"
        id="watchedUpTo"
        name="watchedUpTo"
        min="1"
        max="100"
        step="1"
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="collection-form-input season-input"
        autoComplete="off"
        data-lpignore="true"
        data-1p-ignore="true"
        data-bwignore="true"
      />
      {hint && <p className="season-input-hint">{hint}</p>}
    </div>
  );
}
