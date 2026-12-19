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
  let retried = false;
  let playRequest = 0;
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

  function selectSong(track, play = true) {
    clearHighlight();
    songError.hidden = true;
    if (track !== activeTrack || soundtrack.error) {
      setSongPlaying(false);
      activeTrack.setAttribute('aria-pressed', 'false');
      activeTrack = track;
      activeTrack.setAttribute('aria-pressed', 'true');
      currentSong.textContent = track.textContent.trim();
      soundtrack.src = track.dataset.track;
    }
    if (play) setSound(true);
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
  soundtrack.addEventListener('playing', () => {
    if (!soundtrack.paused) setSongPlaying(true);
  });
  soundtrack.addEventListener('pause', () => {
    // Ignore pause events queued by a track change or a rapid resume.
    if (!soundtrack.paused) return;
    setSongPlaying(false);
    if (soundEnabled && !soundtrack.error) setSound(false);
  });
  for (const event of ['waiting', 'ended', 'emptied']) {
    soundtrack.addEventListener(event, () => setSongPlaying(false));
  }
  soundtrack.addEventListener('error', () => {
    if (!soundtrack.error || !soundEnabled) return;
    setSongPlaying(false);
    if (!retried && soundtrack.error.code !== MediaError.MEDIA_ERR_DECODE) {
      retried = true;
      startPlayback();
      return;
    }
    if (activeTrack === defaultTrack) {
      showPlaybackError();
      return;
    }
    selectSong(defaultTrack, soundEnabled);
    songError.lastElementChild.hidden = false;
    songError.hidden = false;
  });

  function showPlaybackError() {
    setSound(false);
    songError.lastElementChild.hidden = true;
    songError.hidden = false;
  }

  function startPlayback() {
    const request = ++playRequest;
    // A failed media resource must be reloaded before play() can recover.
    if (soundtrack.error) soundtrack.load();
    soundtrack.play().catch(() => {
      if (request === playRequest && soundEnabled && !soundtrack.error) showPlaybackError();
    });
  }

  function setSound(enabled) {
    soundEnabled = enabled;
    toggle.setAttribute('aria-pressed', String(soundEnabled));
    soundTooltip.textContent = soundEnabled ? 'Turn sound off' : 'Turn sound on';

    soundtrack.muted = !soundEnabled;
    if (soundEnabled) {
      songError.hidden = true;
      retried = false;
      startPlayback();
      if (AudioContext) enableMenuAudio();
    } else {
      soundtrack.pause();
    }
    if (menuOutput) menuOutput.gain.value = soundEnabled ? 1 : 0;
  }

  toggle.addEventListener('click', () => setSound(!soundEnabled));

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
