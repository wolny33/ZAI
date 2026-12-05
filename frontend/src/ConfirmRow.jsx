/** Table row that asks to confirm a removal. It spans the whole table, so the question has room also on narrow screens. */
function ConfirmRow({ colSpan, question, action, sending, onConfirm, onCancel }) {
  return (
    <tr className="table-danger">
      <td colSpan={colSpan}>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="me-auto">{question}</span>
          <button type="button" className="btn btn-danger btn-sm" disabled={sending} onClick={onConfirm}>
            {action}
          </button>
          {/* Focus starts on Cancel */}
          <button type="button" className="btn btn-outline-secondary btn-sm" autoFocus onClick={onCancel}>
            Cancel
          </button>
        </div>
      </td>
    </tr>
  )
}

export default ConfirmRow
