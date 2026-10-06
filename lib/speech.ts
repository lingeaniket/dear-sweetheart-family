/**
 * Helper to pronounce names in authentic Marathi using browser Web Speech API
 */
export function speakMarathi(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    console.warn('Speech synthesis not supported in this browser.');
    return false;
  }

  try {
    window.speechSynthesis.cancel(); // Stop any ongoing speech

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'mr-IN'; // Indian Marathi locale

    // Look for Marathi voice or best available Indian language voice
    const voices = window.speechSynthesis.getVoices();
    const marathiVoice =
      voices.find(v => v.lang === 'mr-IN' || v.lang.startsWith('mr') || v.name.toLowerCase().includes('marathi')) ||
      voices.find(v => v.lang === 'hi-IN' || v.lang.startsWith('hi')) ||
      voices.find(v => v.lang.includes('IN'));

    if (marathiVoice) {
      utterance.voice = marathiVoice;
    }

    utterance.rate = 0.85; // Slightly slower for clear and respectful pronunciation
    utterance.pitch = 1.0;

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    console.error('Failed to pronounce Marathi name:', err);
    return false;
  }
}
