const carousel = document.getElementById('carousel');
const list = carousel.querySelector('.grid-container');
const banner = document.querySelector('.banner');
const bannerImg = document.querySelector('.banner img');
const bannerTitle = document.querySelector('.banner-title');
const perPage = 4;
let items = [...list.querySelectorAll('.grid-item')];

function showBanner(card) {
    if (!card || !card.dataset.banner) return;          // skeletons have no banner
    if (bannerImg.src === card.dataset.banner) return;  // already showing it

    bannerImg.classList.add('is-fading');
    setTimeout(() => {
        bannerImg.onload = bannerImg.onerror = () => bannerImg.classList.remove('is-fading');
        bannerImg.src = card.dataset.banner;
        banner.style.setProperty('--banner-url', `url("${card.dataset.banner}")`);
        bannerTitle.textContent = card.dataset.title;
    }, 150);
}

// Whenever any card gets focus (Tab, arrow keys, or the prev/next buttons), update the banner
list.addEventListener('focusin', (event) => {
    showBanner(event.target.closest('.grid-item'));
});

// If no card has focus yet (e.g. right after reload), the first arrow press focuses card 1
document.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  if (list.contains(document.activeElement)) return; // a card already has focus; let the list handler move it

  event.preventDefault();
  items[0].focus();
});


// One page = the visible width plus one gap = exactly 4 cards
function pageWidth() {
  return list.clientWidth + parseFloat(getComputedStyle(list).columnGap); // Width of one page
}

list.addEventListener('keydown', (event) => {
    const card = event.target.closest('.grid-item');
    if (!card) return; // Not a card, ignore

    let target = null; // Default to no target
    if (event.key === 'ArrowRight') target = card.nextElementSibling;
    if (event.key === 'ArrowLeft') target = card.previousElementSibling;

    if (target) {
        event.preventDefault(); // Prevent default scrolling behavior
        target.focus(); // Move focus to the target card
    }
});

function firstVisible() {
    const step = items[1].offsetLeft - items[0].offsetLeft; // Distance between two cards
    return Math.round(list.scrollLeft / step); // Index of the first visible card
}

function goTo(index) {
    index = Math.max(0, Math.min(index, items.length - perPage)); // Clamp index
    list.scrollTo({ left: items[index].offsetLeft - items[0].offsetLeft, behavior: 'smooth' }); // Scroll to the card
    items[index].focus({ preventScroll: true }); // Focus the card without scrolling
}

carousel.querySelector('.arrow-prev').onclick = () => goTo(firstVisible() - perPage);
carousel.querySelector('.arrow-next').onclick = () => goTo(firstVisible() + perPage);

async function loadAnime() {
  const query = `
    query {
      Page(perPage: 12) {
        media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC) {
          title { romaji english }
          bannerImage
          coverImage { extraLarge }
        }
      }
    }
  `;

  try {
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = await res.json();

    const cards = json.data.Page.media.map((anime) => {
      const title = anime.title.english || anime.title.romaji;

      const li = document.createElement('li');
      li.className = 'grid-item';
      li.tabIndex = 0;
      li.dataset.banner = anime.bannerImage || anime.coverImage.extraLarge; // fallback when there's no banner
      li.dataset.title = title;

      const img = document.createElement('img');
      img.src = anime.coverImage.extraLarge;
      img.alt = title;

      // const p = document.createElement('p');
      // p.textContent = title;

      const ring = document.createElement('span');
      ring.className = 'ring';
      ring.setAttribute('aria-hidden', 'true'); // decorative, so screen readers skip it

      li.append(img, ring);
      return li;
    });

    list.replaceChildren(...cards);
    items = [...list.querySelectorAll('.grid-item')];
    list.scrollLeft = 0;
    showBanner(items[0]);
  } catch (err) {
    console.error('Could not load anime:', err);
    const msg = document.createElement('li');
    msg.textContent = "Couldn't load anime. Try refreshing the page.";
    msg.style.color = 'white';
    list.replaceChildren(msg);
  }
}

loadAnime();

