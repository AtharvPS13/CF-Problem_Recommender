import { useContext } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AccuracyChart from '../../components/Charts/AccuracyChart';
import TagsAccuracy from '../../components/Charts/TagsAccuracy';
import { ProblemContext } from '../../context/ProblemContext';

function Stats() {
  const [params] = useSearchParams();
  const { lastHandle, getResult } = useContext(ProblemContext);
  const handle = params.get('handle') || lastHandle;
  const result = getResult(handle);

  return (
    <main className="recommend-page">
      <h1>Submission accuracy{handle && ` for ${result?.handle || handle}`}</h1>
      {result?.analytics ? (
        <>
          <h2>By problem rating</h2>
          <AccuracyChart data={result.analytics.rating_accuracy} />
          <h2>By tag</h2>
          <TagsAccuracy data={result.analytics.tag_accuracy} />
        </>
      ) : (
        <p><Link to="/">Get recommendations</Link> for this handle to see its submission accuracy.</p>
      )}
    </main>
  );
}

export default Stats;
