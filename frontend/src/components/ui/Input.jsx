function Input({
  label,
  hint,
  error,
  placeholder,
  onChange,
  type = "text",
  value,
  name,
  icon,
  autoComplete,
  ...inputProps
}) {
  return (
    <label className="field">
      {label && <span className="field__label">{label}</span>}
      <span className={`field__control ${error ? "field__control--error" : ""}`}>
        {icon && <span className="field__icon">{icon}</span>}
        <input
          className="input"
          type={type}
          placeholder={placeholder}
          onChange={onChange}
          value={value}
          name={name}
          autoComplete={autoComplete}
          {...inputProps}
        />
      </span>
      {(hint || error) && (
        <span className={`field__hint ${error ? "field__hint--error" : ""}`}>
          {error || hint}
        </span>
      )}
    </label>
  );
}

export default Input;
