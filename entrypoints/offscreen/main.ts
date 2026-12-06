import { browser } from 'wxt/browser';

// Offscreen documents exist only to play audio; service workers cannot.
browser.runtime.onMessage.addListener((msg: unknown) => {
  const m = msg as { target?: string; type?: string };
  if (m?.target !== 'offscreen' || m.type !== 'chime') return;
  const audio = new Audio(browser.runtime.getURL('/sounds/chime.wav'));
  audio.volume = 0.5;
  void audio.play();
});
