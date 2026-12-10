# Daily pipeline: 4 Shorts for Gears in Minutes

Run this top to bottom once per day. Channel: **Gears in minutes**, `@gearsinminutes`, channel ID `UCEIk_ajkhxAqwRDv1kxt_Dw`.
The reference Short is `kit/js/mechanisms/geneva.js` + `kit/tools/clips/geneva_vo.py` + `voiceovers/geneva/spec.json`
(live: https://youtube.com/shorts/OBR3XCnwh98). Match its quality, look and pacing.

Hard rules
- Never upload to any other channel. The owner runs three channels with separate content (Storychalkai, Bilgapindili,
  Gears in minutes). This repo is only for Gears in minutes: Composio YouTube account `youtube_peaker-houri`; verify
  `channelId == UCEIk_ajkhxAqwRDv1kxt_Dw` in every upload response.
- Never upload a video you have not looked at (contact sheet + phase/narration sync check below).
- Never repeat a mechanism listed in `topics.json`. Vary themes day to day.
- Real behaviour only (see `docs/inkworks/SKILL.md`, "The rules"). Simplify numbers, never the logic.
- No em dashes in any text. Plain words, for a curious 14 year old.

## 0. Setup (fresh container)

```bash
git clone https://github.com/ottowilfredh/gears-in-minutes /home/user/gears-in-minutes   # if not already there
pip install -q "playwright==1.63.0"      # matches the preinstalled Chromium in /opt/pw-browsers
cd /home/user/gears-in-minutes/kit && (nohup python3 serve.py 9081 >/dev/null 2>&1 &)
# teardown (MIT): sound engine for the music bed + extra build/review rules, see docs/teardown.md
[ -d /home/user/elvarofficial/teardown/sfx ] || GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/elvarofficial/teardown /home/user/elvarofficial/teardown
```
Pushing needs the repo attached with push access (claude-code-remote `add_repo` owner `ottowilfredh`, repo `gears-in-minutes`, access `push`).
Read `docs/inkworks/SKILL.md`, `mechanism-api.md`, `look.md`, `lessons.md` and `docs/teardown.md` before writing a mechanism.

## 1. Pick the day's theme and 4 mechanisms

Read `topics.json`. Choose one theme not used recently (examples: clocks and watches, locks and keys, engines,
pumps and valves, cameras, bicycles, printers, toys, kitchen machines, cars, hydraulics, music boxes and instruments,
cranes and lifts, sewing machines, weapons-free historic machines like the printing press or loom). Pick 4 distinct mechanisms in it,
each with ONE driver variable, a clear 2 to 4 phase cycle and visible parts. Prefer ones that make a good "aha".
Add the theme and slugs to `topics.json` (status `planned`) before building.

## 2. Build each mechanism (repeat 4 times)

1. Copy `kit/js/mechanisms/geneva.js` as a template to `kit/js/mechanisms/<slug>.js`. Keep: `layout: 'figure'`, a `PORTRAIT`
   switch (`?portrait`) that arranges the machine taller than wide, a 3 phase-ish cycle, 6 to 9 callouts, 3 to 4 readouts.
2. Closed-form kinematics from theta only. Accumulating state only on forward motion (see pump example in `kit/js/mechanisms/examples/`).
3. Stills (Chromium):
   `python3 tools/shoot.py OUT.png --browser chromium --w 540 --h 960 --url "http://localhost:9081/?m=<slug>&layout=figure&portrait" --js "window.__sheet.setPlaying(false); window.__sheet.state.theta=<angle>" --wait 2`
   at both ends of the cycle and mid-phase. Look at every still. Fix framing (`view` radiusCompact/box/target), overlaps, parts leaving frame.
4. `python3 tools/smoke.py --browser chromium --url "http://localhost:9081/?m=<slug>"` must print `all checks passed`.

## 3. Narration (ElevenLabs connector)

- **Check the geometry before writing narration** (lesson from 2026-12-02): run the kinematics numerically (node or python) and confirm
  every claim (ratios, straightness, which side a path bulges, which phase is longer) before generating speech. A Chebyshev
  lambda leg was dropped after its narration was made, because the foot path did not match the walking story.
- Reusable helpers: `kit/js/mechanisms/lib/linkage.js` (circle intersection, bars, pins) and `kit/tools/clips/make_plan.py`
  (writes the continuous-play plan and the voiceover spec from cue times and `voiceovers/<slug>/lines.txt`).

- 6 lines, ~6 to 9 s each, taken from the page's own text: line 1 = the headline question + lede; lines 2..k = one per phase
  (from the phase `text`); then one line for running at speed (the input hint) and a closing line (the chart note / takeaway, ending with the mechanism's name).
- Voice: `GQQpeRnV5mCWTgxKhGo5` ("Ryan - American Documentary Narrator"), model `eleven_v4`, `generations_count: 1`.
  Create one flow per day (`creative_create_flow`, name `Gears in Minutes YYYY-MM-DD`) and pass its flow_id to every call.
  Never re-call a generation to retry (it charges again).
- Download each `content_url` with curl into `voiceovers/<slug>/l1.mp3 ... l6.mp3` (host elevenlabsusercontent.com is allowed).
- Measure trimmed lengths (see `kit/tools/voiceover.py`), then set cue times: each step click 0.3 s before its line; 0.4 to 0.6 s gap between lines.
- Write `voiceovers/<slug>/spec.json` like `voiceovers/geneva/spec.json`.

## 4. Clip plan, check, render

1. **Use continuous play, not Next-steps.** Next parks the machine at the *start* of a phase, so it sits frozen while the
   narrator describes the motion (lesson from 2026-12-01). Instead copy `kit/tools/clips/cam_vo.py` (or `steering_vo.py`) to
   `kit/tools/clips/<slug>_vo.py`, then in the mechanism:
   - pick the default (slowest) speed in `speeds`/`speed` so each phase lasts slightly longer than its narration line
     (phase seconds = phase degrees / (degPerSec(rate) / slow));
   - set `start` so phase 1 begins ~0.1 s before line 2: `start = -(deg/s * cue2) mod cycle`.
   Line 1 plays over the end of the cycle; lines 2..k land on phase starts; the speed line drags the input to max and clicks
   `speeds[1]`; the closing line orbits out and back and clicks `speeds[0]`.
2. Dry run and check sync: `python3 tools/record.py x --vertical --dry --log out/<slug>.json --plan tools/clips/<slug>_vo.py --url "http://localhost:9081/?m=<slug>&layout=figure&portrait"`
   then print phase changes from theta (`python3 docs/sync_check.py kit/out/<slug>.json <cycle> <bounds...>`). Each phase must begin
   0 to 0.5 s before its line, and every line must end before the next cue (also checked by `voiceover.py`).
3. Contact sheet: `--frames-every 90` into a folder, tile with ffmpeg (`tile=8x3`), look at it.
4. Render: `python3 tools/record.py out/<slug>-silent.mp4 --vertical --plan tools/clips/<slug>_vo.py --url "...&portrait"` (about 10 min each; run in background).
5. Music bed (teardown sound engine, since 2026-12-11): `python3 tools/score_bed.py ../voiceovers/<slug>/spec.json out/<slug>-silent.mp4 out/<slug>-bed.wav`
6. `python3 tools/voiceover.py ../voiceovers/<slug>/spec.json out/<slug>-silent.mp4 out/<slug>.mp4 --srt ../voiceovers/<slug>/<slug>.srt --bed out/<slug>-bed.wav`
   (must report no OVERLAP and about -14 LUFS with the bed). Check the bed sits well under the voice:
   `ffmpeg -nostats -ss <a voice gap> -t 1.5 -i out/<slug>.mp4 -af volumedetect -f null -` should read about 18 to 24 dB below a spoken
   stretch. If score_bed.py fails (teardown missing), mux without `--bed` and say so in the report; never skip the video for it.

If a mechanism still fails a check after two fix attempts, replace it with another mechanism from the same theme. If time runs short,
upload the ones that passed and record the rest as `failed` in `topics.json`.

## 5. Commit and stage media

- Commit mechanism files, clip plans, voiceover specs/srt and `topics.json` to `main` (`.mp3` and `.mp4` are gitignored). Push.
- Overwrite the `media` branch with only today's videos (orphan commit, force push), files `YYYY-MM-DD/NN-<slug>.mp4`.

## 6. Upload (Composio, YouTube account `youtube_peaker-houri`)

In `COMPOSIO_REMOTE_WORKBENCH` for each video: download
`https://raw.githubusercontent.com/ottowilfredh/gears-in-minutes/media/YYYY-MM-DD/NN-<slug>.mp4`, `upload_local_file(path)` -> s3key.
Then `YOUTUBE_MULTIPART_UPLOAD_VIDEO` with categoryId `27`, `privacyStatus: "private"`, and metadata:

- title: `How <thing> <does its job>: the <Mechanism Name> #shorts` (<= 100 chars)
- description: 1 hook sentence, 3 bullet facts (from the phase texts), 1 line "where else it is used", the channel line
  ("Every Short on Gears in Minutes is a moving engineering drawing of a real mechanism, built in code with real kinematics. New mechanisms every day."),
  then the links block below, `Narration: AI voice.`, then 8 to 10 hashtags ending in `#gearsinminutes #shorts`.
  Links block (see `uploads/refresh-2026-12-02.json` for the exact text):
  `More <theme>: https://www.youtube.com/playlist?list=<theme playlist>` /
  `Every mechanism so far: https://www.youtube.com/playlist?list=PLbbYxe3QxXy8` /
  `Subscribe for a new machine every day: https://www.youtube.com/@gearsinminutes?sub_confirmation=1`
- tags: 14 to 18 specific + general tags, ending with `gears in minutes`, `shorts` (total under 480 characters).

### Playlists (every video)
Playlist IDs live in `topics.json` -> `playlists`. Add each new video to "Every Mechanism, Explained in a Minute"
(`PLbbYxe3QxXy8`) and to its theme playlist; for a new theme, first `YOUTUBE_CREATE_PLAYLIST` (public, account
`youtube_peaker-houri`) and record its ID. Add items ONE AT A TIME per playlist (`YOUTUBE_ADD_VIDEO_TO_PLAYLIST`):
parallel inserts into the same playlist fail with 409 SERVICE_UNAVAILABLE. Check with `YOUTUBE_LIST_PLAYLIST_ITEMS` before retrying.

Publishing times (Europe/Berlin): video 1 09:05, 2 13:00, 3 17:00, 4 21:00.
Timing (since 2026-12-05, owner approved): build and stage early (daily run starts 04:37 Berlin), but upload only after the
YouTube quota resets at 09:00 Berlin (it is shared with the owner's other channels and is used up before then). When staging is
done, create a `send_later` at 09:05 Berlin that does the whole upload step: duplicate check on `UUEIk_ajkhxAqwRDv1kxt_Dw`, theme
playlist, video 1 public + its Reel, videos 2 to 4 private + `send_later`s at 13:00/17:00/21:00. Work without asking for permission.
Video files must stay under 95 MB for GitHub (re-encode with `-crf 18 -maxrate 8M -bufsize 16M` if needed). In the Composio workbench,
write big files under `/home/user` (large files under `/mnt/files` do not persist) and run long work in threads.
Do NOT schedule with `proxy_execute`: it has no account argument and acts on whichever YouTube account is the Composio
default (the owner's other channels, Storychalkai and Bilgapindili, share this Composio). Instead: upload a video `public` if
its slot has passed, otherwise upload it `private` and use `send_later` (this session) to run `YOUTUBE_UPDATE_VIDEO` with
`privacy_status: "public"` and account `youtube_peaker-houri` at the slot time. Never change which Composio YouTube account
is the default, and always pass `account` explicitly.

### Thumbnails (every video)
1. `cd kit && python3 tools/brand_capture.py ../brand/renders <slug>:<theta>[:p]` for each new mechanism (a clear, mid-motion angle).
2. Add `"<slug>": "Short title with one <em>red italic</em> phrase"` to `brand/thumbs.json`, serve `brand/` on :9090
   (`python3 -m http.server 9090 --bind 127.0.0.1`), run `python3 render.py` there, commit and push `brand/`.
3. After upload (one call per video, not 9 at once: YouTube answers 429 when thumbnails are set in bulk): `YOUTUBE_UPDATE_THUMBNAIL` (account `youtube_peaker-houri`) with
   `https://raw.githubusercontent.com/ottowilfredh/gears-in-minutes/main/brand/thumbs/<slug>.jpg`.
Channel banner and logo live in `brand/` (banner applied via `YOUTUBE_UPLOAD_CHANNEL_BANNER` + `YOUTUBE_UPDATE_CHANNEL`
with `brandingSettings.image.bannerExternalUrl`, always resending the existing `brandingSettings.channel` fields).

## 7. Record and report

Update `topics.json` entries with `status: "uploaded"`, `video_id`, `url`, `publish_at`. Commit and push to `main`.
Finish with a short report: theme, the 4 titles with links and publish times, anything that failed, ElevenLabs credits used.

## Instagram Reels (format note)

On tall phones Instagram fills the screen with a 9:16 Reel and crops its sides to about 887 of 1080 px, which cut off the edge labels of the full-bleed Shorts frame. Scale the frame to 82% and centre it on the paper colour. The owner approved this size; 62% was too small to read.

```bash
ffmpeg -i in.mp4 -vf "scale=886:1574:flags=lanczos,pad=1080:1920:97:173:color=0xe6e9f0,format=yuv420p" -r 30 -c:v libx264 -profile:v high -crf 20 -maxrate 8M -bufsize 16M -c:a aac -b:a 128k -ar 48000 -movflags +faststart out.mp4
```

Account: `instagram_mbunda-venery` (@gearsinminutes) only, never the storychalkai connections. The Graph API cannot delete posts. Records: `uploads/instagram.json`.

### Daily Reels (part of every daily run, since 2026-12-03)
1. Make the fit version of each of today's videos with the ffmpeg line above, add them to the `instagram` branch as
   `fit/NN-<slug>.mp4` (NN continues the running count), push, and check each raw URL answers 200.
2. Caption: the YouTube description with the "Every Short on Gears in Minutes..." line and the links block replaced by
   `A moving engineering drawing of a real mechanism, built in code with real kinematics. Follow @gearsinminutes for a new machine every day.`,
   then `Narration: AI voice.`, then the hashtags with `#gearsinminutes #shorts` replaced by `#reels #gearsinminutes #engineeringexplained #satisfying`.
3. Composio session `gold`, account `instagram_mbunda-venery`, `ig_user_id` `29729551589991077`:
   `INSTAGRAM_POST_IG_USER_MEDIA` (`media_type` REELS, `video_url` = raw.githubusercontent.com/.../instagram/fit/NN-<slug>.mp4,
   `share_to_feed` true, `thumb_offset` 6000, caption), then `INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH` with `creation_id` and `max_wait_seconds` 120.
4. Post each Reel when its YouTube Short goes public: video 1 right after upload, videos 2 to 4 inside each slot's `send_later`.
5. Record media ids and permalinks under `instagram_YYYY-MM-DD` in `uploads/instagram.json`.
