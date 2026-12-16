# Sherlock Hums · GitHub Pages edition

**Quick start.** Open the published page, choose a solo show or host a room for two to six players. Share an invitation privately with trusted guests. Keep the host tab open and awake throughout the call. Leaving, closing or reloading it ends the room. Guest tabs can usually reconnect after a reload while the host is still online.

For an AI guest, use **Invite → Invite an AI**, choose one of the six heads and press **Hear** for a sample. Add the guest in the lobby. Solo shows open directly on the AI picker.

**Over Your Shoulder** pairs every player with a winged partner for three deliveries. Pack a gift in secret. The partners fly away for seven seconds to switch parcels and sometimes forge labels. When they come back, mime your gift to its recipient. Watch the player who sent yours and decide whether to believe the partner on your shoulder. Tap your partner, or focus it and use the arrow keys, to move it to the other side. Placement follows the video frame. No face tracking is used.

**Voices** mutes the cast on your device. By default, the game plays the studio recordings, loading each additional character’s lines on demand. Choose **Agent → Speaking voice** for an English voice installed on your device, if available. Captions remain visible. Private suggestions are quiet unless you request playback. Use headphones to keep them private.

## Put this folder on GitHub Pages

1. Put the **contents** of this folder on a branch such as `main` in a repository you control. Keep `index.html`, `.nojekyll`, all scripts, media, licenses and the `fonts` folder at their current relative paths. Upload the extracted files, including the hidden file.
2. Open the repository’s **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select that branch and **/(root)**, then save.
3. When GitHub finishes publishing, use **Visit site**. Keep HTTPS on for the camera and microphone. There is no build step, private key or hosted game server to configure.

See GitHub’s [publishing source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [site setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). Treat every file here as public.

For a local preview, run `python3 -m http.server 4177 --bind 127.0.0.1` in this folder and open [localhost](http://127.0.0.1:4177/). Opening a file directly may block browser modules.

## How the room works

- The host browser holds the game state in memory. The host can inspect it, including votes and private prompts. Use fictional details, keep sensitive information out and share the room code only with people you trust. Anyone with a valid code can join an open lobby until the seats fill.
- Moth, Coil and Velvet use built-in game logic, prompts and synthesized sounds. This edition makes no language model calls and has no external agent keys. No camera or microphone is needed to try a solo show.
- Multiplayer uses a bundled PeerJS client and the public PeerJS Cloud broker for introductions, followed by browser-to-browser WebRTC. Google’s public STUN service helps browsers find a direct route. As with other direct calls, peers may learn one another’s network addresses. Camera and microphone start off. No game recording is made.
- Some school, work and mobile networks block the broker or direct WebRTC. This build has no TURN relay. If invitations fail, try a different network or play with simulated guests. A separate TV window runs on the same device and browser profile, showing illustrated players and public cues.

The spoken scripts were rendered offline using [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) with [Kokoro ONNX](https://github.com/thewh1teagle/kokoro-onnx). The game sends no text to a speech service. The humming track was made with the same Web Audio synthesizer used in the game. Bundled software and font licenses are in `peer-licenses.txt`, `qr-license.txt` and `fonts/`.
