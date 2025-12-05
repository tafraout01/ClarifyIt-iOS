import { useState } from 'react'
import type { FormEvent } from 'react'
import '../styles/dashboard.css'

interface AddGoalModalProps {
  onClose: () => void
  onSubmit: (goal: string) => void
}

export default function AddGoalModal({ onClose, onSubmit }: AddGoalModalProps) {
  const [value, setValue] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!value.trim()) return
    onSubmit(value.trim())
    setValue('')
    onClose()
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal-card" onSubmit={handleSubmit}>
        <h2>Add a new study goal</h2>
        <p>Give yourself a quick objective to stay focused.</p>
        <input
          type="text"
          placeholder="e.g., Review biology flashcards"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoFocus
        />
        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            Add Goal
          </button>
        </div>
      </form>
    </div>
  )
}
