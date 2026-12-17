import { useSpeech } from '../speech-context';

interface Props {
  text: string;
}

export function ReadAloud({ text }: Props) {
  const speech = useSpeech();

  return (
    <div className="speech-bar" aria-label="朗讀控制">
      {speech.phase === 'idle' && (
        <button type="button" className="btn btn-primary" onClick={() => speech.speak(text)}>朗讀</button>
      )}
      {speech.phase === 'playing' && (
        <button type="button" className="btn" onClick={speech.pause}>暫停</button>
      )}
      {speech.phase === 'paused' && (
        <button type="button" className="btn btn-primary" onClick={speech.resume}>繼續</button>
      )}
      {speech.phase !== 'idle' && (
        <button type="button" className="btn" onClick={speech.stop}>停止</button>
      )}
      <span className="speech-note">{speech.note}</span>
    </div>
  );
}
