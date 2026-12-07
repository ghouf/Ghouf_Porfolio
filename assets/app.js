import { drawIllustrations } from './art.js';
import { createSound } from './sound.js';

const views = new Map([...document.querySelectorAll('[data-view]')].map(view => [view.dataset.view, view]));
const cards = [...document.querySelectorAll('.focus-card')];
const tabs = [...document.querySelectorAll('nav a')];
const main = document.querySelector('main');
const soundButton = document.querySelector('.sound');
const soundState = document.querySelector('#sound-state');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const soundtrack = createSound();
const sweep = document.createElement('div');
sweep.className = 'sweep';
sweep.setAttribute('aria-hidden', 'true');
document.body.append(sweep);

let activeView;
let selectedCard = 0;
let transition;

function selectCard(index, focus = false) {
  selectedCard = (index + cards.length) % cards.length;
  cards.forEach((card, i) => card.classList.toggle('is-selected', i === selectedCard));
  if (focus) cards[selectedCard].focus();
}

function route() {
  const hash = location.hash.slice(1);
  return views.has(hash) ? hash : 'home';
}

function showView(next, moveFocus) {
  activeView = next;
  const activeTab = ['data', 'ai', 'systems'].includes(next) ? 'projects' : next;
  for (const [name, view] of views) {
    view.hidden = name !== next;
    view.classList.toggle('view-enter', moveFocus && name === next);
  }
  for (const tab of tabs) {
    if (tab.hash === '#' + activeTab) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (!moveFocus) return;

  if (next === 'home') cards[selectedCard].focus({ preventScroll: true });
  else views.get(next).querySelector('h2').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function navigate(next, trigger) {
  clearTimeout(transition);
  cards.forEach(card => card.classList.remove('is-activating'));
  sweep.classList.remove('is-moving');
  if (next === activeView) return;

  soundtrack.cue();
  if (!reducedMotion.matches) {
    trigger?.classList.add('is-activating');
    // Restart the sweep even when a visitor selects two destinations in quick succession.
    void sweep.offsetWidth;
    sweep.classList.add('is-moving');
  }
  const commit = () => {
    trigger?.classList.remove('is-activating');
    history.pushState(null, '', '#' + next);
    showView(next, true);
  };
  if (reducedMotion.matches) commit();
  else transition = setTimeout(commit, 160);
}

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  if (link.hash === '#content') {
    event.preventDefault();
    main.focus();
    return;
  }
  if (!views.has(link.hash.slice(1))) return;
  event.preventDefault();
  const index = cards.indexOf(link);
  if (index !== -1) selectCard(index);
  navigate(link.hash.slice(1), index === -1 ? null : link);
});

cards.forEach((card, index) => {
  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') selectCard(index);
  });
  card.addEventListener('focus', () => selectCard(index));
});

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
  if (event.key === 'Escape' && activeView !== 'home') {
    event.preventDefault();
    navigate('home');
    return;
  }
  if (activeView !== 'home') return;
  const onCard = cards.includes(document.activeElement);
  const onPage = document.activeElement === document.body || document.activeElement === main;
  if (!onCard && !onPage) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    const change = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    selectCard(selectedCard + change, true);
  } else if (event.key === 'Enter' && onPage) {
    event.preventDefault();
    cards[selectedCard].click();
  }
});

window.addEventListener('hashchange', () => {
  clearTimeout(transition);
  sweep.classList.remove('is-moving');
  cards.forEach(card => card.classList.remove('is-activating'));
  const next = route();
  if (next !== activeView) showView(next, true);
});

soundButton.addEventListener('click', async () => {
  soundButton.disabled = true;
  try {
    const enabled = await soundtrack.toggle();
    soundButton.setAttribute('aria-pressed', String(enabled));
    soundState.textContent = enabled ? 'on' : 'off';
  } catch {
    soundState.textContent = 'unavailable';
  } finally {
    soundButton.disabled = false;
  }
});

document.documentElement.classList.add('enhanced');
showView(route(), false);
drawIllustrations();
