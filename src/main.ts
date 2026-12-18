interface TmdbSearch {
    results: { id: number; genre_ids: number[]; original_language: string }[];
}
interface TmdbImages {
    logos: { iso_639_1: string | null; file_path: string }[];
}
interface AniListAnime {
    title: { romaji: string; english: string | null };
    format: string;
    bannerImage: string | null;
    coverImage: { extraLarge: string };
}

const carousel = document.getElementById('carousel')!;
const list = carousel.querySelector<HTMLUListElement>('.grid-container')!;
const banner = document.querySelector<HTMLElement>('.banner')!;
const bannerImg = document.querySelector<HTMLImageElement>('.banner img')! ;
const bannerLogo = document.querySelector<HTMLImageElement>('.banner-logo')!;
const bannerTitleText = document.querySelector<HTMLHeadingElement>('.banner-title-text')!;
const perPage = 4;
let items: HTMLLIElement[] = [...list.querySelectorAll<HTMLLIElement>('.grid-item')];


const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const logoCache = new Map<string, Promise<string | null>>(); // title → promise of logo URL (or null), so each show is looked up once
let currentCard: HTMLElement | null = null;

// "Black Clover Season 2" → "Black Clover" (TMDB lists seasons inside one show)
function cleanTitle(title: string): string {
    return title
        .replace(/\s+(season|part|cour)\s*\d+.*$/i, '')
        .replace(/\s+\d+(st|nd|rd|th)\s+season.*$/i, '')
        .replace(/[\s:\-–]+$/, '')
        .trim();
}

async function tmdb<T>(path: string): Promise<T> {
    const res = await fetch(`https://api.themoviedb.org/3${path}`, {
        headers: { Authorization: `Bearer ${TMDB_TOKEN}`, accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    return res.json();
}

// Caches the promise, so the banner and the card asking at the same time share one lookup
function findLogo(card: HTMLLIElement | null): Promise<string | null> {
    const key = card?.dataset.title ?? '';
    let logo = logoCache.get(key);
    if (!logo) {
        logo = lookupLogo(card);
        logoCache.set(key, logo);
    }
    return logo;
}

async function lookupLogo(card: HTMLLIElement | null): Promise<string | null> {
    if (typeof TMDB_TOKEN === 'undefined') return null; // no config.js, so just use text titles

    const type = card?.dataset.format === 'MOVIE' ? 'movie' : 'tv';
    // Try the English title first, then the romaji one
    const names = [...new Set(
        [card?.dataset.title, card?.dataset.romaji].filter((t): t is string => Boolean(t)).map(cleanTitle)
    )];

    let logo: string | null = null;
    try {
        for (const name of names) {
            const search = await tmdb<TmdbSearch>(`/search/${type}?query=${encodeURIComponent(name)}`);
            // Only accept Japanese animation, so "ONE PIECE" doesn't match the live-action show
            const match = search.results.find(
                (r) => r.genre_ids.includes(16) && r.original_language === 'ja'
            );
            if (!match) continue;

            const images = await tmdb<TmdbImages>(`/${type}/${match.id}/images?include_image_language=en,null,ja`);
            const pick =
                images.logos.find((l) => l.iso_639_1 === 'en') || // English logo first
                images.logos.find((l) => l.iso_639_1 === 'ja') || // then Japanese
                images.logos.find((l) => !l.iso_639_1) ||         // then language-neutral
                images.logos[0];
            if (pick) logo = TMDB_IMG + pick.file_path;
            break;
        }
    } catch (err) {
        console.warn('Logo lookup failed:', err);
    }

    return logo;
}

// Puts the show's logo over the bottom of its poster, once the lookup finishes
async function addCardLogo(card: HTMLLIElement): Promise<void> {
    const logo = await findLogo(card);
    if (!logo) return; // no logo found, so the poster stays as it is

    const img = document.createElement('img');
    img.className = 'card-logo';
    img.alt = ''; // the poster's alt text already names the show
    img.onload = () => card.classList.add('has-logo');
    img.src = logo;
    card.querySelector('.ring')!.before(img); // under the focus ring
}

function showBanner(card: HTMLLIElement | null): void {
    const bannerUrl = card?.dataset.banner;
    if(!card || !bannerUrl || card === currentCard) return;
    const title = card.dataset.title ?? '';
    // if (!card || !card.dataset.banner || card === currentCard) return;
    // currentCard = card;

    bannerImg.classList.add('is-fading');
    bannerLogo.hidden = true; // hide the previous show's logo right away

    setTimeout(async () => {
        bannerImg.onload = bannerImg.onerror = () => bannerImg.classList.remove('is-fading');
        bannerImg.src = bannerUrl;
        banner.style.setProperty('--banner-url', `url("${bannerUrl}")`);
        bannerTitleText.textContent = title;

        const logo = await findLogo(card);
        // If the user moved to another card while we waited, don't show this logo
        if (card !== currentCard || !logo) return;

        const reveal = () => {
            if (card !== currentCard) return;
            bannerLogo.alt = title;
            bannerLogo.hidden = false; // the title text stays visible on the right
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
    const target = event.target as HTMLElement; 
    showBanner(target.closest<HTMLLIElement>('.grid-item'));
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
    // The card the key was pressed on (event.target is typed loosely, so we say it's an element)
    const card = (event.target as HTMLElement).closest<HTMLLIElement>('.grid-item');
    if (!card) return; // Not a card, ignore

    let next: Element | null = null; // Default to no target
    if (event.key === 'ArrowRight') next = card.nextElementSibling;
    else if (event.key === 'ArrowLeft') next = card.previousElementSibling;

    // instanceof checks at runtime AND tells TypeScript that next has .focus()
    if (next instanceof HTMLElement) {
        event.preventDefault(); // Prevent default scrolling behavior
        next.focus(); // Move focus to the neighbouring card
    }
});

function firstVisible() {
    const step = items[1].offsetLeft - items[0].offsetLeft; // Distance between two cards
    return Math.round(list.scrollLeft / step); // Index of the first visible card
}

function goTo(index: number) {
    index = Math.max(0, Math.min(index, items.length - perPage)); // Clamp index
    list.scrollTo({ left: items[index].offsetLeft - items[0].offsetLeft, behavior: 'smooth' }); // Scroll to the card
    items[index].focus({ preventScroll: true }); // Focus the card without scrolling
}

carousel.querySelector<HTMLButtonElement>('.arrow-prev')!.onclick = () => goTo(firstVisible() - perPage);
carousel.querySelector<HTMLButtonElement>('.arrow-next')!.onclick = () => goTo(firstVisible() + perPage);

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

    const cards = json.data.Page.media.map((anime: any) => {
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
    items = [...list.querySelectorAll<HTMLLIElement>('.grid-item')];
    list.scrollLeft = 0;
    showBanner(items[0]);
    items.forEach(addCardLogo);
  } catch (err) {
    console.error('Could not load anime:', err);
    const msg = document.createElement('li');
    msg.textContent = "Couldn't load anime. Try refreshing the page.";
    msg.style.color = 'white';
    list.replaceChildren(msg);
  }
}

loadAnime();