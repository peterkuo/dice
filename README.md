# webDice

[Open webDice](https://peterkuo.github.io/webDice/) · [Browse published apps](https://peterkuo.github.io/webApps/)

A 3D dice cup for iPhone, iPad, Android phones and tablets, and desktop browsers. Shake to roll one to six dice, then lower your screen to see the result.

## Roll

- Choose one to six dice with − and +. The first cup holds three.
- On a compatible touch device, tap **Enable motion** and allow access. Hold the device securely and shake gently. The dice respond to acceleration and spin, bounce off the rounded dome and collide with each other.
- Rest the bottom edge on a table and hold the device upright until the dice settle. Slowly lower it screen up. The view follows the tilt. The upward faces stay fixed, and the result lists each die from left to right. Apply your own game rules.
- Tap the cup to reveal a settled roll. Press **Roll** to throw again at any time. This also works with a keyboard, without sensors or when permission is denied.

On touch devices, a phone icon below the dice values stays visible throughout each roll. Tap the amber control to enable motion or retry after a denied request or missing signal. Green means the app has received motion data. Tap again to turn it off. If the signal stops for five seconds in the foreground, the control offers a retry. A gray message explains when the connection requires HTTPS or the browser lacks motion support. The plain HTTP network preview supports tap rolls. Local file support varies by browser. See [motion permission](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/requestPermission_static). Sensor readings stay on the device. Only your language, dice count and sound preference are saved locally. There is no account, tracking or remote dependency. Rolls are for casual play. Sensor calibration, collision forces and stabilization are approximations.

## Sound

Sound starts on by default. Tap the speaker to mute or restore it. The app remembers your choice. **? → Test sound** plays a die click, a dome hit and a felt landing in order, even if rolls are muted. It leaves your preference unchanged.

Each sound is synthesized locally from a collision. Stronger impacts are louder. Settling and tilting to read the dice are quiet. Silent mode, screen lock, switching apps or browser audio restrictions can interrupt playback. Check the device volume and try the speaker or Roll again. The dice work without audio.

## Installation, offline use and updates

On iPhone and iPad use Safari → Share → Add to Home Screen. On Android phones and tablets use Chrome → ⋮ → Install or Add to Home screen. Launch once online from the icon to cache the app. The site and Home Screen app keep the cached version until you choose **? → Check for updates and install**. An active motion session or a roll defers the new version to the next launch. Clearing the cache may remove the installed release.

To keep this version, use **Ctrl+S**, **⌘S** or **? → Download offline HTML** before updating. Open the file on its own in a JavaScript-enabled browser. It never updates itself, even online. Download another copy for a newer version. Automatic language selection follows the first browser language and falls back to English. The globe offers 18 languages. A link such as `?lang=zh-TW` overrides the saved language for one visit.

## Development

Use Node.js 22.15+ or 24+ and Git. No installation is required for the site, offline build or standard tests. The browser build of cannon-es is bundled locally. After changes to runtime files, rebuild and keep offline.html alongside the source.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4897
```

Open [the local preview](http://127.0.0.1:4897/). For the optional browser tests, keep that server running, install Microsoft Edge and use a second terminal in this folder.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright-core@1.56.1
node tools/browser.mjs http://127.0.0.1:4897/
```

Regenerate the three app icons with `node tools/icons.mjs`. After explicit release approval and confirmation of the GitHub destination, run `node tools/publish.mjs` on a clean main. The tool uses the sibling webapp-kit and webApps checkouts and authenticated GitHub CLI to verify the deployment and update the public directory. Verify the site separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [cannon-es notice](THIRD_PARTY.txt) · [Handoff](docs/HANDOFF.md)
