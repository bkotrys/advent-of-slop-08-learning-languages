# Twenty-six hands

A 3D hand that fingerspells in American Sign Language (ASL), and a camera check for your own hand. [Open the page](https://bkotrys.github.io/advent-of-slop-08-learning-languages/).

Made for Day 8, "Learning languages", of [Advent of AI Slop](https://advent-of-slop.quesma.com). It has three modes:

- **Watch.** The arrows beside the word go through 65 words to learn: greetings, people, places, food, names and cities. You can also type a word of your own. The hand spells it at 0.5 to 4 letters a second, with the slide for a double letter and the movement of J and Z. Drag the hand to turn it, or select "Signer's side" to see it from behind, as the person who signs sees it. The A to Z row holds one letter. The address keeps the word, so a copied link opens the same word.
- **Sign.** Turn on the camera and make each letter of the word. When the word is done, "Next word" goes to the next one of the 65. The page tracks 21 points of your hand, compares the shape with the letter, and goes to the next letter when the shape holds for 0.35 seconds. The hand on the page is mirrored in this mode, so that it matches the camera picture. The tracking runs in the browser and no picture leaves the page.
- **Quiz.** The hand spells a word of three to six letters and does not show it. Type what you read.

## Limits

- The alphabet is the ASL one. Other sign languages, such as Polish Sign Language (PJM), have other alphabets.
- The handshapes were set by eye against two public-domain charts. A signer has not reviewed them.
- The camera check is approximate. It was measured on 18 photos of real hands from the photo chart, against shapes taken from the 3D hand only. The right letter was accepted for all 18. For 10 of them (B, C, I, L, O, R, U, V, W, Y) no other letter was accepted. For the closed-hand letters A, E, M, N, S and T the check also accepts other letters of that group, and for X it also accepts A, T and Z. The other eight letters were not measured, because the chart shows them from the side or the tracker did not find the hand.

## How it was made

Claude Code used Claude Fable 5.2, TypeScript and Vite, with three.js for the hand and MediaPipe Hand Landmarker for the tracking. Each letter is a set of joint angles in `src/shapes.ts`, applied to the 25 joints of the hand model. For the camera check, the 21 tracked points are measured in a frame fixed to the palm and compared with stored shapes of each letter (`src/templates.json`), and rules on the index and middle fingertips separate U, V, R, K and D. The stored shapes come from tracking the 3D hand from seven sides and from 18 photos of the chart. `lab.html` is the bench that renders the handshapes and writes these shapes. It is not part of the published page.

The built page was tested in headless Chromium at desktop and phone sizes: 54 checks of spelling, the word list, typing, shared addresses, the quiz, reduced motion and the message shown without WebGL, and 11 checks of the Sign mode with a fake camera that played photos of real hands (W, A, V, Y) and pictures of the 3D hand (H, O, L, D).

The first version of this page used line drawings. It is in the history of the repository. The local Claude Code usage record for both versions, through the final browser tests, totaled 28,201,986 tokens, including 27,157,030 cached input tokens and 333,499 output tokens.

## Sources

- The hand model is the right hand of the [generic-hand profile](https://github.com/immersive-web/webxr-input-profiles/tree/main/packages/assets/profiles/generic-hand) from WebXR Input Profiles, MIT License, Copyright 2019 Amazon. The license is in `src/assets/hand.glb.LICENSE.md`.
- The hand tracking is [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) by Google, Apache License 2.0: the `@mediapipe/tasks-vision` package and the model file `hand_landmarker.task`.
- The handshapes were set against [ABC pict just hands.png](https://commons.wikimedia.org/wiki/File:ABC_pict_just_hands.png), a photo chart on Wikimedia Commons, and the drawings [Sign language A.svg](https://commons.wikimedia.org/wiki/File:Sign_language_A.svg) to Sign language Z.svg from [WPClipart](https://www.wpclipart.com/sign_language/American_ABCs/index.html). Both are in the public domain. The pictures are not on the page. The tracked points of 18 hands of the photo chart are among the stored shapes.
- [three.js](https://threejs.org) draws the hand, MIT License.
- [Fraunces](https://fontsource.org/fonts/fraunces) and [DM Sans](https://fontsource.org/fonts/dm-sans) are bundled locally under the SIL Open Font License 1.1.
- The four colors are those of the Advent of AI Slop badge. The badge and the deployment workflow come from the [Advent of AI Slop template](https://github.com/QuesmaOrg/advent-of-slop-template).
- [1200 × 630 browser screenshot](./public/preview.png).

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` to type-check and build. GitHub Actions publishes pushes to `main`.
