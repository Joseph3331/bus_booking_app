function SelectField({
  label,
  hint,
  error,
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
  name,
  disabled = false,
}) {
  return (
    <label className="field">
      {label && <span className="field__label">{label}</span>}
      <span
        className={`field__control field__control--select ${error ? "field__control--error" : ""}`.trim()}
      >
        <select
          className="input select-input"
          value={value}
          onChange={onChange}
          name={name}
          disabled={disabled}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => {
            const optionValue =
              typeof option === "string" ? option : option.value;
            const optionLabel =
              typeof option === "string" ? option : option.label;

            return (
              <option key={optionValue} value={optionValue}>
                {optionLabel}
              </option>
            );
          })}
        </select>
        <span className="select-chevron" aria-hidden="true" />
      </span>
      {(hint || error) && (
        <span className={`field__hint ${error ? "field__hint--error" : ""}`}>
          {error || hint}
        </span>
      )}
    </label>
  );
}

export default SelectField;
