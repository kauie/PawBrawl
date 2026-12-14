# Detection checks

Run `npm test` for postprocessing tests and `npm run verify` with Chrome installed for the production build, browser scans, upload checks, cancellation, practice fight, replay, layout and privacy checks. The second browser suite uses a simulated webcam and a denied permission response. It checks real download byte counts, exported PNG sizes, the audio signal, settings, keyboard navigation and scoreboard resets. In PowerShell set `$env:TEST_API='1'` to include a running local API.

Both modes passed all five demo images. The old binary model called the mixed sample a dog and returned the same rejection for the astronaut and toaster. R18 missed the cat in the dim mixed sample at the 0.50 threshold. R50 detected both animals. This is a comparison on examples, not a general accuracy guarantee.

For the separate backend check, run `node backend/evaluate.mjs PATH_TO_VAL2017_LABELS` with the YOLO-format [COCO 2017 validation labels](https://github.com/ultralytics/assets/releases/download/v0.0.0/coco2017labels.zip) and the API running. The evaluator reads filenames in sorted order, takes up to eight per combination of target labels, and requests the public images from the COCO S3 bucket. No user photos are involved.

Use the --fresh flag after the labels directory to select the next eight photos per combination. Set COCO_IMAGES to a local directory of validation JPEGs to skip network requests. Each image counts as correct only when the predicted set of categories exactly matches its labels. An uncertain response counts as a miss. This test measures neither exact counts nor box quality.

| API evaluation | Previous | Updated |
| --- | --- | --- |
| Original 58 photos used for tuning | 48/58 (82.8%) | 52/58 (89.7%) |
| Next 50 photos | 45/50 (90%) | 45/50 (90%) |

The second set had one recovered person and one extra person label compared with the previous build. The model missed very small subjects and some labels overlap on what looks like one animal. These samples do not establish general accuracy. The browser uses different precision and preprocessing.

| Target categories | Original set after update | Second set after update |
| --- | --- | --- |
| Cat only | 8/8 | 8/8 |
| Dog only | 8/8 | 8/8 |
| Person only | 8/8 | 7/8 |
| None | 7/8 | 8/8 |
| Cat and dog | 6/8 | 0/2 |
| Cat and person | 7/8 | 7/8 |
| Dog and person | 8/8 | 7/8 |
| All three | 0/2 | No additional examples |

An individual score of 0.50 is sufficient. Weaker predictions require matching locations and labels across views. The interface flags results containing a score below 0.50. A detail scan can confirm a small candidate, but a new label found only in a crop cannot decide the round. The app detects people without identifying them.
