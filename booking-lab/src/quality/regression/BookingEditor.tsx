import { useState } from 'react'

type BookingEditorProps = {
  onSave: (guestCount: number) => void
}

export function BookingEditor({ onSave }: BookingEditorProps) {
  const [draft, setDraft] = useState('2')
  const [error, setError] = useState('')

  function save() {
    const count = Number(draft)
    if (!Number.isInteger(count) || count < 1 || count > 6) {
      setError('Enter 1 to 6 guests.')
      return
    }

    setError('')
    onSave(count)
  }

  return (
    <div>
      <label htmlFor="guest-count">Guests</label>
      <input
        id="guest-count"
        type="number"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="button" onClick={save}>Save booking</button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
