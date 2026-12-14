# PawBrawl

PawBrawl turns a photo into a boxing match between a cat and a dog. The [live arena](https://dawgvscat.vercel.app/) detects cats, dogs and people in your browser, so your photos stay on your device.

**[Play PawBrawl](https://dawgvscat.vercel.app/)** · [Run locally](#run-locally) · [Detection results](docs/evaluation.md)

[![PawBrawl with Team Cat and Team Dog in the ring, a scoreboard and photo controls](public/arena.jpg)](https://dawgvscat.vercel.app/)

## Try a round

Choose **Both** under the arena to see the fighters put their gloves down and hug. Tap **VS** for a practice fight. Neither practice nor replays change the score.

| Who's in the photo? | What happens |
| --- | --- |
| A cat or a dog | The pet's team wins by knockout. |
| A cat and a dog | The fighters hug, even if one has a higher score. |
| A person with a pet | Both get a label. The pet decides the round. |
| A person without a pet | Double K.O. |
| No match or an uncertain result | Nobody scores. Try a closer, brighter photo. |

Use the camera or pick a JPEG, PNG or WebP up to 12 MiB and 40 megapixels. The first scan loads about 100 MB of model and runtime files. You can save a result card as a PNG. It leaves out your photo unless you check **Include photo**.

## Run locally

Install Node.js 22.12 or later and Git. The browser model is included in the repository.

```sh
git clone https://github.com/kauie/Cat-vs-Dog.git
cd Cat-vs-Dog
npm ci
npm run dev
```

Open the local URL Vite prints, usually [localhost:5173](http://localhost:5173/). Select **Cat** to try a photo without granting camera access.

| Command | Purpose |
| --- | --- |
| `npm test` | Check box coordinates, duplicate removal and round outcomes. |
| `npm run verify` | Build the app and run both browser suites with Chrome installed. |
| `npm run build` | Create the static site in `dist/`. |

## How the detector works

A Web Worker runs RT-DETR R50 through ONNX Runtime Web. It checks the photo and a mirrored copy, then takes a closer look at a small uncertain subject when needed. The detector can label several animals and people in one image.

This is an experimental photo game. The percentages beside the boxes are model scores. Tiny subjects, overlapping animals and images on TV screens can fool it. The optional local API matched every target category on 45 of 50 photos in a second COCO validation sample. [See the test method and misses](docs/evaluation.md).

## Privacy and local API

The public site runs scans on your device. It keeps no photo history and uses no photos for training. Sound, volume and motion choices stay in browser storage. Reloading clears the scoreboard.

For development, you can compare the browser model with the full-precision model on a local Node server. From a second terminal in the project directory, run the following commands. The download is a one-time step of about 175 MB.

```sh
npm ci --prefix backend
node backend/download.mjs
npm run api
```

Open **How it works → Settings → On the server** on localhost. This mode sends the photo, including any embedded metadata, to the local API. The server processes it in memory and writes no uploads to disk. Reload to return to on-device scanning.

## Credits and licensing

- Built by [@kauie](https://github.com/kauie). The arena uses original SVG characters and synthesized Web Audio effects.
- [RT-DETR R50](https://huggingface.co/PekingU/rtdetr_r50vd_coco_o365) and [ONNX Community weights](https://huggingface.co/onnx-community/rtdetr_r50vd_coco_o365/tree/c24553bcd0d5974f3beda1f62f22030033a533ec). The browser uses the FP16 export. [Apache 2.0 model license](docs/model-license.txt).
- Cat and dog samples from [Unsplash](https://unsplash.com/). Toaster by Leon Brooks. [Sleeping pets](https://commons.wikimedia.org/wiki/File:Cat_and_dog_sleeping_together.jpeg) by Elsa Versailles. [Astronaut Eileen Collins](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut) from NASA via scikit-image.
- [Anybody](https://fonts.google.com/specimen/Anybody) and [Spline Sans](https://fonts.google.com/specimen/Spline+Sans) via Fontsource.

The repository does not currently specify a license for the application code.
