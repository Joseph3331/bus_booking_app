function Input({ placeholder, onChange, type = "text" }) {
  return (
    <input
      className="input"
      type={type}
      placeholder={placeholder}
      onChange={onChange}
    />
  );
}

export default Input;