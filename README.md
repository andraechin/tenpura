# Tenpura

A TV-style browse app for anime, navigated with arrow keys. The plan is to build it in React and TypeScript. Right now the repo holds weekly JavaScript practice and a plain HTML/CSS/JS prototype of the browse screen.

## The grid prototype

`practice/week2/grid/` is a first version of the home screen:

- A carousel of the 12 most popular anime currently airing, loaded from the [AniList GraphQL API](https://docs.anilist.co/).
- A banner at the top that changes to whichever card has focus. When a [TMDB](https://www.themoviedb.org/) API token is set up, it shows the show's logo instead of its plain-text title.
- Keyboard navigation: the left and right arrow keys move between cards, and the prev/next buttons page through four at a time.
- Skeleton placeholders while the list loads, and a spinning red focus ring on the selected card. Both respect `prefers-reduced-motion`.

### Running it

1. Serve the folder over HTTP. Either works:
   - VS Code's **Live Server** extension: right-click `index.html` → *Open with Live Server*
   - From the repo root: `npx serve practice/week2/grid`
2. Open the URL it prints.

The page runs without a TMDB token. Without one, the banner shows text titles.

### Adding a TMDB token (optional)

1. Create a free TMDB account and copy the **API Read Access Token** from *Settings → API*.
2. Create `practice/week2/grid/config.js` with this line:

   ```js
   const TMDB_TOKEN = 'your-read-access-token';
   ```

`config.js` is listed in `.gitignore`, so the token stays out of git. The browser still sends the token with every TMDB request, so anyone using the page can see it. That's acceptable for a local prototype but not for a deployed app.

### How the logo lookup works

For each show, `findLogo()` in `main.js`:

1. Removes season and part suffixes from the title ("Black Clover Season 2" → "Black Clover"), since TMDB lists every season under one show.
2. Searches TMDB by the English title, then by the romaji title. It only accepts results that are Japanese-language animation, so a live-action show with the same name doesn't match.
3. Uses an English logo if there is one, then a language-neutral logo, then any other logo.
4. Caches the result, including "no logo found", so each show is looked up once.

## Repo layout

```
practice/
  week1/          loops, functions, arrow functions, arrays, objects
  week2/          promises, async/await, try/catch, fetch
    grid/         browse-screen prototype (index.html, main.js, style.css)
```

Run a practice file with Node, for example `node practice/week2/try-catch.js`. A few files, such as `objects.js` and `functions.js`, call `prompt()` or `confirm()`. Those only exist in the browser, so paste those files into the browser's DevTools console instead.

## Dependencies

The prototype loads everything it needs from CDNs: Google Fonts (Audiowide, Material Symbols) and the [dotLottie web component](https://github.com/LottieFiles/dotlottie-web). `package.json` also lists `@lottiefiles/dotlottie-wc`, but the page doesn't use that local copy yet, so you don't need `npm install` to run it.
