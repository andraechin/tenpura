const carousel = document.getElementById('carousel');
const list = carousel.querySelector('.grid-container');
const banner = document.querySelector('.banner');
const bannerImg = document.querySelector('.banner img');
const bannerLogo = document.querySelector('.banner-logo');
const bannerTitleText = document.querySelector('.banner-title-text');
const perPage = 4;
let items = [...list.querySelectorAll('.grid-item')];

// function showBanner(card) {
//     if (!card || !card.dataset.banner) return;          // skeletons have no banner
//     if (bannerImg.src === card.dataset.banner) return;  // already showing it

//     bannerImg.classList.add('is-fading');
//     setTimeout(() => {
//         bannerImg.onload = bannerImg.onerror = () => bannerImg.classList.remove('is-fading');
//         bannerImg.src = card.dataset.banner;
//         banner.style.setProperty('--banner-url', `url("${card.dataset.banner}")`);
//         bannerTitle.textContent = card.dataset.title;
//     }, 150);
// }

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const logoCache = new Map(); // title → logo URL (or null), so each show is looked up once
let currentCard = null;

// "Black Clover Season 2" → "Black Clover" (TMDB lists seasons inside one show)
function cleanTitle(title) {
    return title
        .replace(/\s+(season|part|cour)\s*\d+.*$/i, '')
        .replace(/\s+\d+(st|nd|rd|th)\s+season.*$/i, '')
        .replace(/[\s:\-–]+$/, '')
        .trim();
}

async function tmdb(path) {
    const res = await fetch(`https://api.themoviedb.org/3${path}`, {
        headers: { Authorization: `Bearer ${TMDB_TOKEN}`, accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    return res.json();
}

async function findLogo(card) {
    const key = card.dataset.title;
    if (logoCache.has(key)) return logoCache.get(key);
    if (typeof TMDB_TOKEN === 'undefined') return null; // no config.js, so just use text titles

    const type = card.dataset.format === 'MOVIE' ? 'movie' : 'tv';
    // Try the English title first, then the romaji one
    const names = [...new Set(
        [card.dataset.title, card.dataset.romaji].filter(Boolean).map(cleanTitle)
    )];

    let logo = null;
    try {
        for (const name of names) {
            const search = await tmdb(`/search/${type}?query=${encodeURIComponent(name)}`);
            // Only accept Japanese animation, so "ONE PIECE" doesn't match the live-action show
            const match = search.results.find(
                (r) => r.genre_ids.includes(16) && r.original_language === 'ja'
            );
            if (!match) continue;

            const images = await tmdb(`/${type}/${match.id}/images?include_image_language=en,null,ja`);
            const pick =
                images.logos.find((l) => l.iso_639_1 === 'en') || // English logo first
                images.logos.find((l) => !l.iso_639_1) ||         // then language-neutral
                images.logos[0];                                  // then anything (e.g. Japanese)
            if (pick) logo = TMDB_IMG + pick.file_path;
            break;
        }
    } catch (err) {
        console.warn('Logo lookup failed:', err);
    }

    logoCache.set(key, logo);
    return logo;
}

function showBanner(card) {
    if (!card || !card.dataset.banner || card === currentCard) return;
    currentCard = card;

    bannerImg.classList.add('is-fading');
    bannerLogo.hidden = true; // hide the previous show's logo right away

    setTimeout(async () => {
        bannerImg.onload = bannerImg.onerror = () => bannerImg.classList.remove('is-fading');
        bannerImg.src = card.dataset.banner;
        banner.style.setProperty('--banner-url', `url("${card.dataset.banner}")`);
        bannerTitleText.textContent = card.dataset.title;
        bannerTitleText.hidden = false;

        const logo = await findLogo(card);
        // If the user moved to another card while we waited, don't show this logo
        if (card !== currentCard || !logo) return;

        const reveal = () => {
            if (card !== currentCard) return;
            bannerLogo.alt = card.dataset.title;
            bannerLogo.hidden = false;
            bannerTitleText.hidden = true;
        };

        if (bannerLogo.src === logo && bannerLogo.complete) reveal(); // same image, already loaded
        else {
            bannerLogo.onload = reveal;
            bannerLogo.src = logo;
        }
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
          format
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
      li.dataset.romaji = anime.title.romaji;
      li.dataset.format = anime.format; // TV, MOVIE, etc. Decides which TMDB search to use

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

