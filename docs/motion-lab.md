# Motion Lab (camera movement games)

`/tools/motion-lab/` is for instructors only. Children never sign in.

## How access works
- **Sign-in:** the instructor password is the same one as the quiz results page (`QUIZ_INSTRUCTOR_PASSWORD`). It sets an HttpOnly cookie on that device.
- **Game files are private:** each game sits in this public repo only as `public/motion-lab/encrypted/<id>.bin`. `/api/motion-lab/game` decrypts it on the server with `MOTION_LAB_FILE_KEY`, and only after the instructor check.
- **Licence:** each game opens with a 10-minute licence that the page renews every 4 minutes while the instructor is still signed in. If renewal fails (password changed, cookie gone), play stops and the page asks for sign-in again. Changing `QUIZ_INSTRUCTOR_PASSWORD` signs every device out.
- **Trace mark:** each session's game carries a short mark from its licence, so a leaked copy can be traced.

## Camera and privacy
- Only `/tools/motion-lab/*` may use the camera (`public/_headers`). Every other page keeps `camera=()`.
- Body tracking runs on the laptop with MediaPipe Pose Landmarker (Apache 2.0). Camera frames are never stored or sent anywhere. Only 33 body points per player exist, in memory, during play.
- The engine files are served from our own origin (`scripts/copy-motionlab.mjs` copies them from node_modules before `dev` and `build`).
- The pose model loads from `/motion-lab/models/pose_landmarker_lite.task` when that file exists, and otherwise from Google's model host. The model download carries no images or personal data.

## One-time setup (Cloudflare Pages)
1. Add `MOTION_LAB_FILE_KEY` as an encrypted environment variable (Production and Preview). The value is the base64 key the `.bin` files were encrypted with.
2. Confirm `QUIZ_INSTRUCTOR_PASSWORD` is set (it already is for quiz results).
3. Optional: add `public/motion-lab/models/pose_landmarker_lite.task` (download from Google's MediaPipe models page) to serve the model from our own origin.

## Updating a game
The plain game files are kept in the private codeship-ops repo (`work/rnd/motion-lab/games/`). Copy them into `scripts/motionlab/private/` (gitignored), then:

```
MOTION_LAB_FILE_KEY=<the site's key> node scripts/motionlab/encrypt.mjs
```

Commit only the new `.bin` files.

## Licences
Three.js (MIT), MediaPipe Tasks Vision (Apache 2.0), Kokoro voice model used to make the spoken lines (Apache 2.0), Kenney interface and jingle sounds (CC0).
