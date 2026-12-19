const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : undefined);

export const canSpeak = () => !!synth() && typeof SpeechSynthesisUtterance !== 'undefined';

// Chrome fills the voice list asynchronously; asking early makes it ready by the first click.
synth()?.getVoices();

export const stopSpeaking = () => synth()?.cancel();

/** Speaks German. Returns false when the browser has no speech synthesis. */
export function speak(text: string): boolean {
	const s = synth();
	if (!s || !canSpeak()) return false;
	const u = new SpeechSynthesisUtterance(text);
	u.lang = 'de-DE';
	// without a German voice the browser still tries with `lang` alone
	const voices = s.getVoices();
	u.voice = voices.find((v) => v.lang === 'de-DE') ?? voices.find((v) => v.lang.startsWith('de')) ?? null;
	u.rate = 0.92;
	s.cancel();
	s.speak(u);
	return true;
}
