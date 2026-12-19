(() => {
  'use strict';

  const topbar = document.querySelector('.topbar');
  const navLinks = [...topbar.querySelectorAll('nav a')];
  const navSections = navLinks.map(link => document.querySelector(link.hash));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Swap in a sprite just for the bounce. Moving restores the native cursor.
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || reducedMotion.matches) return;
    const style = getComputedStyle(event.target);
    if (!style.getPropertyValue('--cursor-image')) return;

    const burst = document.createElement('div');
    burst.className = 'cursor-burst';
    burst.setAttribute('aria-hidden', 'true');
    const dialog = event.target.closest('dialog');
    // Animated dialogs establish their own coordinate system for positioned children.
    let x = event.clientX, y = event.clientY;
    if (dialog) {
      const rect = dialog.getBoundingClientRect();
      burst.style.position = 'absolute';
      x = (x - rect.left) * dialog.offsetWidth / rect.width - dialog.clientLeft + dialog.scrollLeft;
      y = (y - rect.top) * dialog.offsetHeight / rect.height - dialog.clientTop + dialog.scrollTop;
    }
    burst.style.left = x + 'px';
    burst.style.top = y + 'px';
    const sprite = document.createElement('span');
    sprite.style.backgroundImage = style.getPropertyValue('--cursor-image');
    sprite.style.setProperty('--cursor-x', style.getPropertyValue('--cursor-x'));
    burst.append(sprite);
    (dialog || document.body).append(burst);

    const root = document.documentElement;
    // Overlap the native cursor and sprite for a paint at each handoff.
    const afterPaint = callback => requestAnimationFrame(() => requestAnimationFrame(callback));
    let active = true;
    afterPaint(() => {
      if (active && sprite.getClientRects().length) root.classList.add('cursor-bouncing');
    });
    const restore = event => {
      if (!active) return;
      active = false;
      root.classList.remove('cursor-bouncing');
      if (event) sprite.remove();
      else afterPaint(() => sprite.remove());
      window.removeEventListener('pointermove', restore);
      window.removeEventListener('pointerdown', restore, true);
    };
    window.addEventListener('pointermove', restore);
    window.addEventListener('pointerdown', restore, true);
    // Closing a dialog can cancel the animations midway through a click.
    const finished = element => Promise.allSettled(element.getAnimations({ subtree: true }).map(a => a.finished));
    finished(sprite).then(() => restore());
    finished(burst).then(() => burst.remove());
  }, true);

  const picker = document.querySelector('.focus-picker');
  const selector = picker.querySelector('.selector');
  const cards = [...selector.querySelectorAll('.focus-card')];
  const focusControls = picker.querySelector('.focus-controls');
  const home = picker.closest('.home');
  const hero = home.querySelector('.hero');
  const focusStatus = picker.querySelector('.focus-status');
  let selectedIndex = cards.findIndex(card => card.classList.contains('is-selected'));

  function cardIndex(index) {
    return (index + cards.length) % cards.length;
  }

  let pointer;
  let landing;

  // Track the stationary card bounds. CSS handles hover, return and reduced motion.
  function setTilt(card) {
    if (!card || !pointer || reducedMotion.matches) return;
    const rect = card.getBoundingClientRect();
    const x = (pointer.x - rect.left) / rect.width - .5;
    const y = (pointer.y - rect.top) / rect.height - .5;
    card.style.setProperty('--tilt-x', `${-y * 26}deg`);
    card.style.setProperty('--tilt-y', `${x * 32}deg`);
  }

  function trackPointer(event) {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!landing) setTilt(event.target.closest('.focus-card'));
  }

  selector.addEventListener('pointerover', trackPointer);
  selector.addEventListener('pointermove', trackPointer);
  selector.addEventListener('pointerleave', () => { pointer = undefined; });

  function moveSelection(direction) {
    selector.classList.add('is-switching');
    const moveKeyboardFocus = cards[selectedIndex].contains(document.activeElement);
    selectedIndex = cardIndex(selectedIndex + direction);
    picker.dataset.direction = direction < 0 ? 'left' : 'right';
    const previousIndex = cardIndex(selectedIndex - 1);
    const nextIndex = cardIndex(selectedIndex + 1);

    cards.forEach((card, index) => {
      const selected = index === selectedIndex;
      card.classList.toggle('is-selected', selected);
      card.classList.toggle('is-previous', index === previousIndex);
      card.classList.toggle('is-next', index === nextIndex);
      card.classList.toggle('is-hidden', !selected && index !== previousIndex && index !== nextIndex);
      if (selected) card.setAttribute('aria-current', 'true');
      else card.removeAttribute('aria-current');
    });

    const selectedCard = cards[selectedIndex];
    // Wait for the actual landing, even if another selection interrupts this one.
    const animation = selectedCard.getAnimations().find(item => item.animationName === 'focus-land');
    landing = animation;
    function finishSwitch() {
      if (landing !== animation) return;
      landing = undefined;
      selector.classList.remove('is-switching');
      setTilt(selector.querySelector('.focus-card:hover'));
    }
    if (animation) animation.finished.then(finishSwitch, finishSwitch);
    else finishSwitch();
    focusStatus.textContent = `${selectedCard.querySelector('strong').textContent}, ${selectedIndex + 1} of ${cards.length}`;
    if (moveKeyboardFocus) selectedCard.querySelector('.card-action').focus({ preventScroll: true });
    picker.dispatchEvent(new Event('cardchange'));
  }

  focusControls.hidden = false;
  focusControls.addEventListener('click', event => {
    const arrow = event.target.closest('.focus-arrow');
    if (arrow) moveSelection(Number(arrow.dataset.direction));
  });

  selector.addEventListener('click', event => {
    const card = event.target.closest('.focus-card');
    if (!card?.matches('.is-previous,.is-next') || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    event.preventDefault();
    moveSelection(card.classList.contains('is-previous') ? -1 : 1);
  });

  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' || document.querySelector('dialog[open]')) return;

    const focusIsOnPage = document.activeElement === document.body;
    const homeIsVisible = home.getBoundingClientRect().bottom > topbar.offsetHeight;
    if (!picker.contains(document.activeElement) && !(focusIsOnPage && homeIsVisible)) return;

    event.preventDefault();
    moveSelection(event.key === 'ArrowLeft' ? -1 : 1);
    if (focusIsOnPage) {
      const bounds = selector.getBoundingClientRect();
      const pickerIsVisible = bounds.bottom > topbar.offsetHeight && bounds.top < document.documentElement.clientHeight;
      cards[selectedIndex].querySelector('.card-action').focus({ preventScroll: pickerIsVisible });
    }
  });

  let currentLink;
  let pendingNavSection;

  function revealTarget(section) {
    return section === home ? hero : section;
  }

  function updateNavigation() {
    const scrollRoot = document.documentElement;
    const anchorLine = parseFloat(getComputedStyle(scrollRoot).scrollPaddingTop) + 1;
    const atBottom = window.scrollY > 0 && window.scrollY + scrollRoot.clientHeight >= scrollRoot.scrollHeight - 1;
    if (pendingNavSection) {
      const bounds = pendingNavSection.getBoundingClientRect();
      const isInView = bounds.bottom > topbar.offsetHeight && bounds.top < scrollRoot.clientHeight;
      if (isInView && (bounds.top <= anchorLine + 32 || atBottom)) {
        if (!reducedMotion.matches) {
          const target = revealTarget(pendingNavSection);
          target.classList.remove('is-revealed');
          // Flush the removed animation so a repeated click starts it again.
          void target.offsetWidth;
          target.classList.add('is-revealed');
        }
        pendingNavSection = undefined;
      }
    }

    const index = atBottom
      ? navLinks.length - 1
      : navSections.findLastIndex(section => section.getBoundingClientRect().top <= anchorLine);
    const nextLink = navLinks[index];

    if (nextLink === currentLink) return;
    currentLink?.removeAttribute('aria-current');
    nextLink?.setAttribute('aria-current', 'location');
    currentLink = nextLink;
  }

  function updateTopbarHeight() {
    document.documentElement.style.setProperty('--topbar-height', topbar.offsetHeight + 'px');
    updateNavigation();
  }

  new ResizeObserver(updateTopbarHeight).observe(topbar);
  window.addEventListener('scroll', updateNavigation, { passive: true });
  window.addEventListener('resize', updateNavigation);
  updateTopbarHeight();

  topbar.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    pendingNavSection = document.querySelector(link.hash);
    requestAnimationFrame(updateNavigation);
  });

  // Keep words together when wrapping, but carry the wave across word boundaries.
  for (const line of document.querySelectorAll('.magic-line')) {
    let letterIndex = 0;
    for (const word of line.querySelectorAll(':scope > :is(span,em)')) {
      word.replaceChildren(...Array.from(word.textContent, character => {
        const letter = document.createElement('span');
        letter.style.setProperty('--letter-index', letterIndex++);
        letter.textContent = character;
        return letter;
      }));
    }
  }

  const revealObserver = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) target.classList.remove('is-revealed');
      else if (!reducedMotion.matches && target !== revealTarget(pendingNavSection)) target.classList.add('is-revealed');
    }
  }, { rootMargin: '0px 0px -32px 0px' });

  document.querySelectorAll('.hero, .focus-picker, .dossier, .skill-group > ul > li').forEach(element => revealObserver.observe(element));

  const skillDialog = document.querySelector('#skill-projects');
  const skillTitle = document.querySelector('#skill-projects-title');
  const skillProjects = document.querySelector('#skill-projects-list');

  document.querySelector('.skill-grid').addEventListener('click', event => {
    const skill = event.target.closest('.skill-button');
    if (!skill) return;

    skillTitle.textContent = skill.querySelector('span').textContent;
    skillProjects.replaceChildren(...skill.dataset.projects.split(' ').map(id => {
      const project = document.getElementById(id);
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + id;
      link.textContent = project.querySelector('h3').textContent;
      item.append(link);
      return item;
    }));
    skillDialog.showModal();
  });

  skillDialog.addEventListener('click', event => {
    if (event.target === skillDialog || event.target.closest('#skill-projects-list a')) skillDialog.close();
  });
})();
