import { useSpeech } from '../speech-context';

export function VoiceSettings() {
  const { voices, choice, choose } = useSpeech();

  return (
    <details className="voice-box">
      <summary>語音</summary>
      <label className="voice-label">
        朗讀聲音
        <select value={choice} onChange={(event) => choose(event.target.value)} aria-label="選擇朗讀聲音">
          <option value="auto">自動（優先粵語自然語音）</option>
          {voices.map((voice) => (
            <option key={voice.voiceURI || voice.name} value={voice.voiceURI || voice.name}>
              {voice.name}（{voice.lang}）
            </option>
          ))}
        </select>
      </label>
      <p className="speech-note">想要最自然的聲音，請用 Microsoft Edge。</p>
    </details>
  );
}
