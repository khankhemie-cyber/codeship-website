# Motion Lab (camera movement games)

`/tools/motion-lab/` is for instructors only. Children never sign in.

## How access works
- **Instructor accounts:** each instructor has their own email and password (PBKDF2-hashed). The owner adds them in `/tools/motion-lab/admin/` and gets a temporary password to hand over; the instructor chooses their own at first sign-in. Five wrong passwords lock the account for 15 minutes.
- **Laptops:** each browser gets a device cookie. A new laptop waits until the owner approves it, and a licence allows only its number of approved laptops.
- **Licences:** one per organisation (CODEship, or a partner clinic or school), with a laptop limit, start and expiry dates and an on/off switch.
- **Owner:** Khemie signs in to the admin screen with the instructor password (`QUIZ_INSTRUCTOR_PASSWORD`) and can play on any laptop.
- **Game files are private:** each game sits in this public repo only as `public/motion-lab/encrypted/<id>.bin`. `/api/motion-lab/game` decrypts it on the server with `MOTION_LAB_FILE_KEY`, and only after the access check.
- **Licence while playing:** each game opens with a 10-minute licence, signed and tied to that sign-in, renewed every 4 minutes. Every renewal repeats every check, so switching off a licence, instructor or laptop stops play within 4 minutes.
- **Usage log:** which licence, instructor, laptop and game, and for how long. Nothing about children is ever stored.

## Camera and privacy
- Only `/tools/motion-lab/*` may use the camera (`public/_headers`). Every other page keeps `camera=()`.
- Body tracking runs on the laptop with MediaPipe Pose Landmarker (Apache 2.0). Camera frames are never stored or sent anywhere. Only 33 body points per player exist, in memory, during play.
- The engine files are served from our own origin (`scripts/copy-motionlab.mjs` copies them from node_modules before `dev` and `build`).
- The pose model loads from `/motion-lab/models/pose_landmarker_lite.task` when that file exists, and otherwise from Google's model host. The model download carries no images or personal data.

## One-time setup (Cloudflare Pages)
1. **Database:** in Cloudflare, Storage & Databases > D1 > Create, name it `codeship-motion-lab`. Then in Workers & Pages > codeship-website > Settings > Bindings, add a D1 binding named `MOTION_DB` pointing to it (Production and Preview). The tables are created on first use.
2. **Key:** add `MOTION_LAB_FILE_KEY` as an encrypted environment variable (Production and Preview). The value is the base64 key the `.bin` files were encrypted with.
3. Confirm `QUIZ_INSTRUCTOR_PASSWORD` is set (it already is for quiz results).
4. Open `/tools/motion-lab/admin/`, add the CODEship Academy licence, then add instructors.
5. Optional: add `public/motion-lab/models/pose_landmarker_lite.task` (download from Google's MediaPipe models page) to serve the model from our own origin.

## Updating a game
The plain game files are kept in the private codeship-ops repo (`work/rnd/motion-lab/games/`). Copy them into `scripts/motionlab/private/` (gitignored), then:

```
MOTION_LAB_FILE_KEY=<the site's key> node scripts/motionlab/encrypt.mjs
```

Commit only the new `.bin` files.

## Licences
Three.js (MIT), MediaPipe Tasks Vision (Apache 2.0), Kokoro voice model used to make the spoken lines (Apache 2.0), Kenney interface and jingle sounds (CC0).
