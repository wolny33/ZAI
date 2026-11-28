/** Text input with its label and error message; other props go to the input. */
function TextField({ id, label, error, ...inputProps }) {
  const errorId = `${id}-error`
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">{label}</label>
      <input id={id} className={error ? 'form-control is-invalid' : 'form-control'}
        aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} {...inputProps} />
      {error && <div id={errorId} className="invalid-feedback">{error}</div>}
    </div>
  )
}

export default TextField