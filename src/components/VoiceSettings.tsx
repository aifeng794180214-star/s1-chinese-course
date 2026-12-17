import { useSpeech } from '../speech-context';

export function VoiceSettings() {
  const { voices, choice, choose, preview, message } = useSpeech();

  return (
    <details className="voice-box">
      <summary>語音</summary>
      <div className="voice-panel">
        <label className="voice-label">
          朗讀聲音
          <select data-testid="voice-select" value={choice} onChange={(event) => choose(event.target.value)} aria-label="選擇朗讀聲音">
            <option value="auto">自動（粵語優先，沒有就用任何語音）</option>
            {voices.map((voice) => (
              <option key={voice.voiceURI || voice.name} value={voice.voiceURI || voice.name}>
                {voice.name}（{voice.lang}）
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn-primary" data-testid="try-voice" onClick={preview}>試聽</button>
        <p className="speech-note">想要最自然的聲音，請用 Microsoft Edge。</p>
        {message && <p className="speech-help" data-testid="speech-message">{message}</p>}
      </div>
    </details>
  );
}
