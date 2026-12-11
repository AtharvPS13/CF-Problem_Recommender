import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://cf-problem-recommender.onrender.com',
  timeout: 55000,
});

function errorMessage(error) {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (error.code === 'ECONNABORTED') {
    return 'The server took too long to respond. Try again in a moment.';
  }
  return 'Could not reach the service. Try again in a moment.';
}

export async function recommendProblems(handle, signal) {
  try {
    const { data } = await api.post('/recommend', { handle }, { signal });
    return { success: true, data };
  } catch (error) {
    return { success: false, error: errorMessage(error) };
  }
}

export async function syncProblems(handle, signal) {
  try {
    const { data } = await api.get('/syncproblems', { params: { handle }, signal });
    return { success: true, solvedIds: data.solved_pids };
  } catch (error) {
    return { success: false, error: errorMessage(error) };
  }
}

export async function fetchTagStatistics(topN = 15, signal) {
  try {
    const { data } = await api.get('/api/tag-stats', { params: { top_n: topN }, signal });
    return { success: true, data: data.data, totalProblems: data.total_problems };
  } catch (error) {
    return { success: false, error: errorMessage(error) };
  }
}
