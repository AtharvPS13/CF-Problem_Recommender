import { useContext, useState } from 'react';
import { ProblemContext } from '../../context/ProblemContext';
import { problemIdPattern, problemUrl } from '../../problem';
import './Notes.css';

function NotesSection({ type, title, entries, empty }) {
  const { updateNotes, addNote } = useContext(ProblemContext);
  const [input, setInput] = useState('');
  const [open, setOpen] = useState({});

  function add(event) {
    event.preventDefault();
    addNote(type, input.trim().toUpperCase());
    setInput('');
  }

  function edit(index, note) {
    updateNotes(type, previous => previous.map((item, position) => position === index ? { ...item, note } : item));
  }

  function remove(index) {
    updateNotes(type, previous => previous.filter((_, position) => position !== index));
  }

  return (
    <section className="panel">
      <h2>{title} <span className="notes-count">{entries.length}</span></h2>
      <form className="notes-form" onSubmit={add}>
        <input className="field" aria-label={`Problem ID for ${title.toLowerCase()}`} value={input}
          placeholder="Enter problem ID (e.g. 1791-A)" required pattern={problemIdPattern}
          title="Use a problem ID such as 1791-A." onChange={event => setInput(event.target.value)} />
        <button className="button" type="submit">Add</button>
      </form>
      {entries.length === 0 && <p className="muted">{empty}</p>}
      <ul className="notes-list">
        {entries.map(({ id, note }, index) => (
          <li key={`${id}:${index}`} className="note-item">
            <div className="note-heading">
              <a href={problemUrl(id)} target="_blank" rel="noreferrer">{id}</a>
              <div className="note-actions">
                <button className="button button-quiet" type="button" title={open[id] ? 'Hide note' : 'Show note'}
                  aria-expanded={Boolean(open[id])} onClick={() => setOpen(previous => ({ ...previous, [id]: !previous[id] }))}>
                  {open[id] ? 'Hide note' : 'Edit note'}
                </button>
                <button className="button button-quiet note-remove" type="button" aria-label={`Remove ${id}`}
                  onClick={() => remove(index)}>Remove</button>
              </div>
            </div>
            {open[id] && <textarea className="field" aria-label={`Note for ${id}`} rows={3}
              placeholder="Add note for this problem..." value={note ?? ''} onChange={event => edit(index, event.target.value)} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Notes() {
  const { solvedNotes, reviewNotes } = useContext(ProblemContext);
  return (
    <main className="page">
      <header className="page-heading">
        <h1>Problem notes</h1>
        <p>Save problems to revisit and keep notes on approaches worth remembering.</p>
      </header>
      <div className="notes-layout">
        <NotesSection type="solved" title="Solved problems" entries={solvedNotes}
          empty="Add a solved problem to keep a note about your approach." />
        <NotesSection type="review" title="Review queue" entries={reviewNotes}
          empty="Save a practice pick for review or add a problem by ID." />
      </div>
    </main>
  );
}
