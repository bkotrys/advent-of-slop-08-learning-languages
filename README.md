# Twenty-six hands

A page for learning the manual alphabet of American Sign Language (ASL): the 26 handshapes that fingerspell names and words. [Open the page](https://bkotrys.github.io/advent-of-slop-08-learning-languages/).

Made for Day 8, "Learning languages", of [Advent of AI Slop](https://advent-of-slop.quesma.com). It has three sections:

- **Spell.** Type a word or a name and watch it fingerspelled at 0.5 to 4 letters a second. Select a hand to hold it on the stage. The address keeps the word, so a copied link opens the same word.
- **Alphabet.** The chart of all 26 letters. Each letter has a note on how to form it, a way to remember it, and the letters it is easy to mix up with. The letter keys and the arrow keys move through the chart.
- **Practice.** "Name the letter" shows one hand and asks for its letter. It starts with three letters and brings in two more when the letters in play are known. "Read the word" fingerspells a word without captions and asks what it was, with words of three to six letters. Progress stays in the local storage of the browser.

The drawings show a right hand as the person watching sees it. The notes on each letter were written for this page and have not been reviewed by a signer.

## How it was made

Claude Code used Claude Fable 5.2, TypeScript and Vite, with no framework. The 26 drawings are kept as SVG paths in `src/hands.ts` and placed once in a hidden sprite, so that every hand on the page is a reference that takes its color from the text around it. Practice picks letters by how well each one is known: a right answer raises a letter by one step of four, a wrong answer lowers it by two.

The built page was tested in headless Chromium at desktop and phone sizes: the speller, the chart, both exercises, shared addresses, reduced motion and keyboard input.

The local Claude Code usage record from Day 8 setup through browser testing totaled 5,500,010 tokens, including 5,228,835 cached input tokens and 104,051 output tokens.

## Sources

- The hand drawings are the 26 files from [Sign language A.svg](https://commons.wikimedia.org/wiki/File:Sign_language_A.svg) to Sign language Z.svg in [Category:ASL letters](https://commons.wikimedia.org/wiki/Category:ASL_letters) on Wikimedia Commons. They come from [WPClipart](https://www.wpclipart.com/sign_language/American_ABCs/index.html), were edited by Paul Sherman, and are in the public domain.
- [Fraunces](https://fontsource.org/fonts/fraunces) and [DM Sans](https://fontsource.org/fonts/dm-sans) are bundled locally under the SIL Open Font License 1.1.
- The four colors are those of the Advent of AI Slop badge. The badge and the deployment workflow come from the [Advent of AI Slop template](https://github.com/QuesmaOrg/advent-of-slop-template).
- [1200 × 630 browser screenshot](./public/preview.png).

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` to type-check and build. GitHub Actions publishes pushes to `main`.
