// Slovak voice. For now the browser's own speech engine (macOS, iOS and
// Android ship a Slovak voice); later this plays Azure MP3 files instead.
let voice: SpeechSynthesisVoice | null | undefined;

function slovakVoice(): SpeechSynthesisVoice | null {
  if (voice !== undefined && voice !== null) return voice;
  const voices = speechSynthesis.getVoices();
  voice = voices.find((v) => v.lang.toLowerCase().startsWith('sk')) ?? null;
  return voice;
}
if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.addEventListener?.('voiceschanged', () => {
    voice = undefined;
  });
}

export function canSpeak(): boolean {
  return typeof speechSynthesis !== 'undefined';
}

export function speak(text: string, slow = false) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'sk-SK';
  const v = slovakVoice();
  if (v) u.voice = v;
  u.rate = slow ? 0.6 : 0.95;
  speechSynthesis.speak(u);
}
