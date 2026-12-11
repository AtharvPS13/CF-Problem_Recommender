import { createContext, useEffect, useState } from 'react';

const ProblemContext = createContext();

function useStoredState(key, fallback, parse = JSON.parse, serialize = JSON.stringify) {
  const [value, setValue] = useState(() => {
    try {
      return parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, serialize(value));
    } catch {
      // Keep the current session usable when browser storage is unavailable.
    }
  }, [key, value, serialize]);

  return [value, setValue];
}

const asText = value => value;

function resultKey(results, handle) {
  const key = handle.trim().toLowerCase();
  if (!key) return undefined;
  return Object.hasOwn(results, key) ? key : Object.keys(results).find(item => item.toLowerCase() === key);
}

export function ProblemProvider({ children }) {
  const [results, setResults] = useStoredState('cfProblemsData', {});
  const [lastHandle, setLastHandle] = useStoredState('lastUsedHandle', '', asText, asText);
  const [solvedNotes, setSolvedNotes] = useStoredState('solvedProblems', []);
  const [reviewNotes, setReviewNotes] = useStoredState('skippedProblems', []);

  function saveResult({ handle, recommendations, current_rating, analytics }) {
    setResults(previous => {
      const existing = previous[resultKey(previous, handle)];
      return {
        ...previous,
        [handle.toLowerCase()]: {
          handle,
          problems: recommendations,
          rating: current_rating,
          analytics,
          timestamp: Date.now(),
          manualSolvedIds: existing?.manualSolvedIds ?? [],
          acceptedIds: existing?.acceptedIds ?? [],
        },
      };
    });
    setLastHandle(handle);
  }

  function getResult(handle) {
    const key = resultKey(results, handle);
    if (key === undefined) return undefined;
    const result = results[key];
    return { ...result, handle: result.handle || key };
  }

  function updateProgress(handle, update) {
    setResults(previous => {
      const key = resultKey(previous, handle);
      return key === undefined ? previous : { ...previous, [key]: update(previous[key]) };
    });
  }

  function toggleSolved(handle, id) {
    updateProgress(handle, result => {
      const manual = result.manualSolvedIds ?? [];
      return { ...result, manualSolvedIds: manual.includes(id) ? manual.filter(item => item !== id) : [...manual, id] };
    });
  }

  function syncSolves(handle, checkedIds, acceptedIds) {
    const accepted = new Set(acceptedIds);
    updateProgress(handle, result => ({
      ...result,
      acceptedIds: [...new Set([...(result.acceptedIds ?? []), ...checkedIds])].filter(id => accepted.has(id)),
    }));
  }

  function updateNotes(type, update) {
    const setNotes = type === 'solved' ? setSolvedNotes : setReviewNotes;
    setNotes(update);
  }

  function addNote(type, id) {
    updateNotes(type, notes => notes.some(entry => entry.id.toUpperCase() === id.toUpperCase())
      ? notes
      : [...notes, { id, note: '' }]);
  }

  return (
    <ProblemContext.Provider value={{
      lastHandle, saveResult, getResult, toggleSolved, syncSolves,
      solvedNotes, reviewNotes, updateNotes, addNote,
    }}>
      {children}
    </ProblemContext.Provider>
  );
}

export { ProblemContext };
