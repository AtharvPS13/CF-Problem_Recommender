import { createContext, useEffect, useState } from 'react';

const ProblemContext = createContext();

export function ProblemProvider({ children }) {
  const [problemsList, setProblemsList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cfProblemsData')) || {};
    } catch {
      return {};
    }
  });
  const [lastHandle, setLastHandle] = useState(() => localStorage.getItem('lastUsedHandle') || '');

  useEffect(() => {
    localStorage.setItem('cfProblemsData', JSON.stringify(problemsList));
  }, [problemsList]);

  function saveResult(result) {
    const { handle, recommendations, current_rating, analytics } = result;
    setProblemsList(previous => ({
      ...previous,
      [handle.toLowerCase()]: {
        handle,
        problems: recommendations,
        rating: current_rating,
        analytics,
        timestamp: Date.now(),
      },
    }));
    localStorage.setItem('lastUsedHandle', handle);
    setLastHandle(handle);
  }

  function getResult(handle) {
    const key = handle.trim().toLowerCase();
    if (!key) return undefined;
    const savedKey = Object.hasOwn(problemsList, key)
      ? key
      : Object.keys(problemsList).find(item => item.toLowerCase() === key);
    return savedKey === undefined ? undefined : problemsList[savedKey];
  }

  return (
    <ProblemContext.Provider value={{ lastHandle, saveResult, getResult }}>
      {children}
    </ProblemContext.Provider>
  );
}

export { ProblemContext };
