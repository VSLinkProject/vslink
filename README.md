# VSLink

[Tiếng Việt](README.vi.md) · **English**

A website that recognizes 400 signs of Vietnamese Sign Language (VSL) through a webcam and helps hearing people learn to sign. The model runs entirely in the browser, so camera images never leave the user’s device. The site’s mascot is Mèo, a dog who gives feedback after every attempt.

A project by Grade 11 students at the High School for the Gifted (VNU-HCM), Vietnam. The recognition model is trained in the [vslink-spoter](https://github.com/VSLinkProject/vslink-spoter) repository.

<p align="center">
  <img src="docs/anh/trang-chu-en.webp" width="720" alt="VSLink home page">
</p>

| Practising one sign | Translating on a phone |
| --- | --- |
| <img src="docs/anh/tap-ky-en.webp" width="480" alt="Practice"> | <img src="docs/anh/dich-dien-thoai-en.webp" width="240" alt="Translate on a phone"> |

Screenshots are taken in simulation mode (`?gia-lap=1`): a stick figure signs instead of the camera and the sample video is a placeholder. The real app uses the camera and videos from the QIPEDC Vietnamese Sign Language Dictionary.

## Features

| Page | What it does |
| --- | --- |
| Translate | Sign to the camera; the site detects the start and end automatically (raise hands, sign, lower hands). Shows the 5 most likely words with percentages and warns when unsure. Videos can also be uploaded. |
| Sentence (experimental) | Sign word by word; the top 3 candidates of each word are sent to Gemini to pick the word that fits the context and reorder the signs into a Vietnamese sentence. Without the Worker, words are joined in signing order. Research in [`nghien-cuu/ghep-cau/`](nghien-cuu/ghep-cau/README.md). |
| Learn | Library of 400 words in 19 topics, searchable without diacritics. Each attempt is graded Correct / Almost / Not yet, shows which hand or segment differs from the sample (with a sound cue), and Mèo comments. A "Review: you vs sample" button plays your skeleton next to the sample skeleton and colours the parts that differ. The sample video pauses while you sign so the camera runs more smoothly. |
| Quiz | Watch a sign and guess its meaning, or see a word and sign it. |
| Progress | Daily streak, learned words, spaced review with Leitner boxes (1, 2, 4, 7, 15 days). Stored in the browser, no account needed. |
| About, Feedback | The team, how the site works, limitations. Feedback is sent to the team’s Google Sheet. |

## How it works

```
Camera → MediaPipe Holistic → 75 points/frame → square frame → segmentation → 60 frames → ONNX model → 400 probabilities
         (33 body + 21×2 hands)  (x, y)          (as in VSL400)  (in seconds)    (linspace)   (SPOTER)
```

- Left and right hands are assigned by the signer’s body on the original image and only mirrored for display, to match the training data.
- VSL400 is filmed at 1080×1080, so the 16:9 webcam image is padded to a virtual square (not cropped) so the body is not stretched.
- Automatic segmentation (`src/lib/loi/cat-doan.ts`) is a state machine WAITING → SIGNING → SCORING → RESTING; all thresholds are in seconds, so it does not depend on device speed.
- For live signing, the 60 frames are sampled evenly in time (interpolation, `lay-mau.ts`) so dropped frames do not distort the rhythm of the movement.
- Grading in Learn (`src/lib/loi/danh-gia.ts`): Correct means the target word ranks 1st, Almost means 2nd–5th. The part and segment that differ from the sample are measured with occlusion analysis (Zeiler & Fergus, 2014): hide each hand or the arm, or “freeze” each segment, and see how the probability changes. The original runs first so Correct/Not yet appears immediately; the 6 occlusion variants follow right after in one model call.
- Quality gate: a segment shorter than 0.8 s asks the user to sign again instead of being graded, because the model often guesses wrong on very short segments.
- Review you vs sample: both skeletons are normalised and aligned with DTW; each part’s colour combines the occlusion result and the skeleton distance. The colour thresholds were tuned on 93 labelled attempts, then checked on 190 test videos from 9 other signers.
- Mèo’s feedback: the site sends only measured facts (word, rank, %, part label), never images or coordinates, to a Cloudflare Worker where Gemini rephrases them. The model always decides right or wrong. Without a network connection or when the quota runs out, Mèo uses pre-written lines.

## Model results

VSL400 test set: 9,751 videos from 10 signers the model never saw during training. Since 12/2026 the site uses two models with the same architecture (notebook 11, chosen by a rule written before the run, seed chosen on the validation set):

| | Learn, Quiz (`vsl400.onnx`, A2M) | Translate (`vsl400-dich.onnx`, A2MN) |
| --- | --- | --- |
| Training | Drop the non-dominant hand on one-handed words (p 0.25) | As A2M, plus webcam simulation: 12-30 fps, short bursts of hand loss |
| Top-1, clean test (seed used on the site) | 89.8 % | 90.5 % |
| Top-1, simulated weak device (14 fps, hand lost in 38 % of frames) | 84.1 % | 87.9 % |
| Why this page | Strict grading: no "Correct" when a two-handed word is signed with one hand | More robust on weak webcams, but lenient with two-handed words signed with one hand, so not used for grading |
| ONNX Runtime Web vs. Python | difference < 0.0001 (checked at `/kiem-tra/`) | difference < 0.0001 (checked at `/kiem-tra/`) |

Previous model (single-view student, PIISE): top-1 89.51 %, top-5 97.81 %.

With webcams outside the studio (different lighting and camera angles), accuracy can be lower, so the site always shows 5 possibilities.

## Run it locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The camera only works on `localhost` or `https`. Without a camera, add `?gia-lap=1` (for example `/dich/?gia-lap=1`) and a stick figure signs instead. The first time the camera opens, the site downloads the MediaPipe model (over 10 MB) and the sign model (14 MB; Translate uses a separate 14 MB file).

Setting up the Worker for Mèo AI, Sentence and Feedback, and deploying to GitHub Pages: see [`docs/cai-dat.md`](docs/cai-dat.md) The system check page and the sample-video picker for the team: see [`docs/cong-cu-nhom.md`](docs/cong-cu-nhom.md).

## Tests

```bash
npm test                          # unit tests (79)
npm run check                     # TypeScript / Svelte type check
npx playwright install chromium   # first time only
npm run test:e2e                  # end-to-end on the build, desktop and mobile
```

- Unit (`tests/unit/`): 60-frame sampling matching the notebook’s `np.linspace`, coordinate conversion to the square frame, hand assignment, segmentation (fast/slow devices, shaky hands, signer leaving, too-short signs), grading and occlusion, Mèo’s lines, Leitner boxes, Worker with a mocked Gemini, QIPEDC name matching.
- End-to-end (`tests/e2e/`): ONNX Runtime Web matches Python; every page opens without errors or horizontal overflow; Translate / Learn / Quiz / Progress flows with the stick figure; the mocked Worker accepts exactly the 12 fact fields; the sample-video picker against a mocked QIPEDC page. Also runs with `BASE_PATH=/vslink` as on GitHub Pages.

## Limitations

- Only 400 single words, signed one at a time. Sentence mode still requires lowering the hands between words, and sentences are simple because the vocabulary lacks pronouns and question words.
- MediaPipe Holistic also computes the face mesh, so slow computers may drop below 6 frames per second; video upload is recommended then.
- HEVC videos from some phones do not open in Chrome/Edge; record in H.264 or WebM.
- Sample videos stream directly from QIPEDC; if blocked, the site shows a button to open them in a new tab.
- Progress is stored per browser and is lost when changing devices or clearing browser data.
- Sample skeletons (for words without a video) have no facial expression, and each hand has only 21 points.
- The colours in "Review: you vs sample" are hints only: they catch a misplaced arm and a wrong word, but not a wrong handshape or wrong timing.

## Role of AI

- In the product: Gemini (Google), called through a Cloudflare Worker, is used for Sentence mode and Mèo’s comments. Gemini only receives text and numbers, never images, and never decides right or wrong.
- In building this repo: the team used Claude (Anthropic) to help write most of the web code (interface, in-browser recognition, occlusion analysis, Sentence mode) and to export the model to ONNX. The team came up with the ideas, then read, edited, integrated and tested the code with unit tests, end-to-end tests and ONNX-vs-Python comparisons. Some commits carry `Co-Authored-By: Claude` in the git history, but not every AI-assisted part is marked this way.

## Folder structure

```
src/lib/loi/          core: keypoints, segmentation, sampling, ONNX, MediaPipe, grading + occlusion, camera
src/lib/meo/          Mèo: artwork, pre-written lines, Worker calls
src/lib/cau/          Sentence mode
src/lib/kho/          progress, Leitner boxes (localStorage)
src/lib/hoc/          word library, practice page
src/lib/thanh-phan/   camera frame, sample video, top 5, part table
src/lib/cong-cu/      sample-video picker
src/routes/           pages
static/models/        vsl400.onnx (Learn), vsl400-dich.onnx (Translate); input [B, 60, 75, 2] → output [B, 400]
static/du-lieu/       video-mau.json, khung-mau/
worker/               Cloudflare Worker (Mèo, Sentence, Feedback)
nghien-cuu/           sentence building (gloss → sentence), sample skeleton export
scripts/              copy wasm, download MediaPipe models, build data
```

## References

- Boháček, M., & Hrúz, M. (2022). Sign pose-based transformer for word-level sign language recognition. *WACV Workshops*.
- Grishchenko, I., & Bazarevsky, V. (2020). *MediaPipe Holistic: Simultaneous face, hand and pose prediction, on device*. Google AI Blog.
- Sakoe, H., & Chiba, S. (1978). Dynamic programming algorithm optimization for spoken word recognition. *IEEE Transactions on Acoustics, Speech, and Signal Processing*, 26(1), 43–49.
- Zeiler, M. D., & Fergus, R. (2014). Visualizing and understanding convolutional networks. *ECCV*.
- McNemar, Q. (1947). Note on the sampling error of the difference between correlated proportions or percentages. *Psychometrika*.
- Leitner, S. (1972). *So lernt man lernen*. Herder.
- Cepeda, N. J., et al. (2006). Distributed practice in verbal recall tasks. *Psychological Bulletin*.
- W3C. (2018). *Web Content Accessibility Guidelines (WCAG) 2.1*.
- VSL400 dataset; sample videos from the Sign Language Dictionary, QIPEDC project, Vietnam Ministry of Education and Training (qipedc.moet.gov.vn).
- Correct / almost / not-yet sound cues: 3 free sounds from Pixabay (pixabay.com), used under the Pixabay Content License.
- Libraries: ONNX Runtime Web, MediaPipe Tasks Vision, SvelteKit, Lucide, Nunito.

## License

Source code under GPL-3.0 ([LICENSE](LICENSE)). Sample videos belong to QIPEDC; the model is trained on VSL400 and follows the dataset’s terms. The Mèo mascot was drawn for this project.
