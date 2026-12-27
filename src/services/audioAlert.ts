// Web Audio API emergency acoustic distress siren & Text-to-Speech service

class AudioAlertService {
  private audioCtx: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private isSirenActive = false;
  private sirenInterval: number | null = null;

  public isPlayingSiren(): boolean {
    return this.isSirenActive;
  }

  public startSiren(): boolean {
    try {
      if (this.isSirenActive) return true;

      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return false;

      this.audioCtx = new AudioContextClass();
      this.oscillator = this.audioCtx.createOscillator();
      this.gainNode = this.audioCtx.createGain();

      this.oscillator.type = 'sawtooth';
      this.oscillator.frequency.setValueAtTime(650, this.audioCtx.currentTime);

      this.gainNode.gain.setValueAtTime(0.15, this.audioCtx.currentTime);

      this.oscillator.connect(this.gainNode);
      this.gainNode.connect(this.audioCtx.destination);
      this.oscillator.start();
      this.isSirenActive = true;

      // Two-tone rising and falling acoustic emergency siren
      let high = false;
      this.sirenInterval = window.setInterval(() => {
        if (!this.audioCtx || !this.oscillator || !this.isSirenActive) return;
        const targetFreq = high ? 650 : 980;
        this.oscillator.frequency.exponentialRampToValueAtTime(
          targetFreq,
          this.audioCtx.currentTime + 0.35
        );
        high = !high;
      }, 400);

      return true;
    } catch {
      return false;
    }
  }

  public stopSiren(): void {
    if (this.sirenInterval !== null) {
      clearInterval(this.sirenInterval);
      this.sirenInterval = null;
    }

    if (this.oscillator) {
      try {
        this.oscillator.stop();
        this.oscillator.disconnect();
      } catch {
        // Ignored
      }
      this.oscillator = null;
    }

    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // Ignored
      }
      this.gainNode = null;
    }

    if (this.audioCtx) {
      try {
        this.audioCtx.close();
      } catch {
        // Ignored
      }
      this.audioCtx = null;
    }

    this.isSirenActive = false;
  }

  // Text-To-Speech for Emergency Alerts
  public readAlert(text: string, langCode: string = 'en-IN'): void {
    if (!('speechSynthesis' in window)) return;
    this.stopReading();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    // Map language code to standard speech voices
    if (langCode === 'te') utterance.lang = 'te-IN';
    else if (langCode === 'ta') utterance.lang = 'ta-IN';
    else if (langCode === 'hi') utterance.lang = 'hi-IN';
    else utterance.lang = 'en-IN';

    window.speechSynthesis.speak(utterance);
  }

  public stopReading(): void {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioAlertService = new AudioAlertService();
