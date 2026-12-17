(() => {
  'use strict';

  const controls = document.querySelector('.audio-controls');
  const toggle = controls.querySelector('.sound-toggle');
  const soundTooltip = toggle.querySelector('.audio-tooltip');
  const soundtrack = document.querySelector('#portfolio-soundtrack');
  const songPicker = controls.querySelector('.song-picker');
  const songDialog = document.querySelector('#song-picker');
  const songList = songDialog.querySelector('.song-tracks');
  const songChoices = [...songList.querySelectorAll('button[data-track]')];
  const [defaultTrack] = songChoices;
  const songFeature = songDialog.querySelector('.song-feature');
  const playbackState = songFeature.querySelector('.song-playback-state');
  const songError = songFeature.querySelector('.song-error');
  const titleWindow = songFeature.querySelector('.song-title-window');
  const currentSong = document.querySelector('#current-song');
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  const switchDuration = .11;

  let soundEnabled = false;
  let activeTrack = defaultTrack;
  let highlightedChoice;
  let audio;
  let menuOutput;
  let switchNoise;

  function enableMenuAudio() {
    if (!audio) {
      audio = new AudioContext();
      menuOutput = audio.createGain();
      menuOutput.connect(audio.destination);

      switchNoise = audio.createBuffer(1, Math.ceil(audio.sampleRate * switchDuration), audio.sampleRate);
      const samples = switchNoise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = Math.random() * 2 - 1;
      }
    }

    if (audio.state !== 'running') void audio.resume().catch(() => {});
  }

  controls.hidden = false;
  soundtrack.volume = .22;

  const titleObserver = new ResizeObserver(() => {
    const room = titleWindow.clientWidth - currentSong.offsetWidth;
    titleWindow.style.setProperty('--song-title-travel', Math.min(room, 10) + 'px');
  });
  titleObserver.observe(titleWindow);
  titleObserver.observe(currentSong);

  function setSongPlaying(isPlaying) {
    songFeature.dataset.playing = String(isPlaying);
    playbackState.textContent = isPlaying ? 'Now playing' : 'Selected track';
  }

  function selectSong(track) {
    clearHighlight();
    if (track === activeTrack) return;
    setSongPlaying(false);
    songError.hidden = true;

    activeTrack.setAttribute('aria-pressed', 'false');
    activeTrack = track;
    activeTrack.setAttribute('aria-pressed', 'true');
    currentSong.textContent = track.textContent.trim();
    soundtrack.src = track.dataset.track;
    if (soundEnabled) void soundtrack.play().catch(() => {});
  }

  function clearHighlight() {
    highlightedChoice?.classList.remove('song-highlight');
    highlightedChoice = undefined;
  }

  function highlightChoice(choice, direction = songChoices.indexOf(choice) - songChoices.indexOf(highlightedChoice)) {
    if (!songChoices.includes(choice) || choice === highlightedChoice) return;

    songDialog.dataset.direction = direction < 0 ? 'up' : 'down';
    clearHighlight();
    highlightedChoice = choice;
    choice.classList.add('song-highlight');
  }

  songPicker.addEventListener('click', () => {
    songDialog.showModal();
    activeTrack.focus();
    clearHighlight();
  });
  songDialog.addEventListener('focusin', event => highlightChoice(event.target));
  songList.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') highlightChoice(event.target.closest('button[data-track]'));
  });
  songDialog.addEventListener('close', clearHighlight);
  songDialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;

    const focused = document.activeElement;
    if (event.key === 'Enter' && highlightedChoice && songChoices.includes(focused)) {
      event.preventDefault();
      const choice = highlightedChoice;
      choice.focus();
      selectSong(choice);
      return;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;

    event.preventDefault();
    const index = songChoices.indexOf(highlightedChoice || focused);
    const direction = event.key === 'ArrowUp' ? -1 : 1;
    const nextIndex = index === -1
      ? (direction < 0 ? songChoices.length - 1 : 0)
      : (index + direction + songChoices.length) % songChoices.length;
    const choice = songChoices[nextIndex];
    highlightChoice(choice, direction);
    choice.focus();
    playMenuSwitch();
  });
  songDialog.addEventListener('click', event => {
    if (event.target !== songDialog) return;
    const bounds = songDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX >= bounds.right ||
        event.clientY < bounds.top || event.clientY >= bounds.bottom) {
      songDialog.close();
    }
  });
  for (const track of songChoices) {
    track.addEventListener('click', () => selectSong(track));
  }
  soundtrack.addEventListener('playing', () => setSongPlaying(true));
  for (const event of ['pause', 'waiting', 'ended', 'emptied']) {
    soundtrack.addEventListener(event, () => setSongPlaying(false));
  }
  soundtrack.addEventListener('error', () => {
    setSongPlaying(false);
    if (activeTrack === defaultTrack) return;
    selectSong(defaultTrack);
    songError.hidden = false;
  });

  toggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    toggle.setAttribute('aria-pressed', String(soundEnabled));
    soundTooltip.textContent = soundEnabled ? 'Turn sound off' : 'Turn sound on';

    if (soundEnabled && AudioContext) enableMenuAudio();
    if (menuOutput) menuOutput.gain.value = soundEnabled ? 1 : 0;

    soundtrack.muted = !soundEnabled;
    if (soundEnabled) void soundtrack.play().catch(() => {});
    else soundtrack.pause();
  });

  function playMenuSwitch() {
    if (!soundEnabled || audio?.state !== 'running') return;

    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const envelope = audio.createGain();
    const start = audio.currentTime;

    source.buffer = switchNoise;
    filter.type = 'bandpass';
    filter.Q.value = .85;
    filter.frequency.setValueAtTime(1100, start);
    filter.frequency.exponentialRampToValueAtTime(3600, start + .036);
    filter.frequency.exponentialRampToValueAtTime(850, start + switchDuration);

    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(.24, start + .012);
    envelope.gain.exponentialRampToValueAtTime(.001, start + switchDuration);

    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(menuOutput);
    source.start(start);
  }

  document.querySelector('.focus-picker').addEventListener('cardchange', playMenuSwitch);
})();
