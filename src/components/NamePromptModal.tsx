import { useState } from 'react'
import type { FormEvent } from 'react'
import '../styles/dashboard.css'

interface NamePromptModalProps {
  defaultValue: string
  onSubmit: (name: string) => void
  isOAuth?: boolean
}

export default function NamePromptModal({ defaultValue, onSubmit, isOAuth = false }: NamePromptModalProps) {
  const [value, setValue] = useState(defaultValue)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    onSubmit(trimmed)
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form className="modal-card" onSubmit={handleSubmit}>
        <h2>Welcome to ClarifyIt!</h2>
        <p>{isOAuth ? 'How should we address you?' : 'Let\'s get you started with your account.'}</p>
        <input
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={isOAuth ? 'Enter your full name' : 'Enter your full name'}
          autoFocus
          required
        />
        <div className="modal-actions">
          <button type="submit" className="primary">
            Continue
          </button>
        </div>
      </form>
    </div>
  )
}
