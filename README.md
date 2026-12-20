# webDice

[Open webDice](https://peterkuo.github.io/webDice/) · [Browse published apps](https://peterkuo.github.io/webApps/)

A 3D dice cup for iPhone, iPad, Android phones and tablets, and desktop browsers. Shake to roll one to six dice, then lower your screen to see the result.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/webDice/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Roll

- Open **Settings** (gear) to choose one to six dice, sound and language. The default is three dice.
- On a compatible phone or tablet, tap **Enable motion** below the cup and allow access. Green means the app is receiving motion data. Tap the green indicator to turn motion off.
- When you enable motion, webDice requests portrait lock without entering full screen. If the browser cannot lock the screen, the indicator briefly shows a tip once motion data arrives. You can keep rolling. Open **?** to read the instructions again.
- If the display rotates, hold the device upright. On iPhone or iPad, turn on Rotation Lock in Control Center. On Android, turn off Auto-rotate in Quick Settings. The app releases its own lock when you turn off motion, lose the signal or leave the app. It cannot change your system setting.
- Hold securely and shake gently. The cup stays aligned with the device. The dice can strike the side wall or the rounded dome. Turning the device sideways keeps the side view.
- Stand the device on its bottom edge and hold it upright until the dice settle. Slowly lower it screen up to see the pips. The view changes while the faces stay fixed. Return upright to shake again. Tapping the cup is disabled during motion play.
- Without motion, tap the cup (or focus it and press Enter or Space) to roll and see the top view automatically. No separate roll button or numerical readout is needed. Screen readers announce the individual faces.

The indicator offers help if permission is denied and a retry if data stops for five seconds in the foreground. The plain HTTP network preview supports tap rolls. Use HTTPS for motion. Local file support varies by browser. See [motion permission](https://developer.mozilla.org/en-US/docs/Web/API/DeviceMotionEvent/requestPermission_static). Sensor readings stay on the device. Only your language, dice count and sound preference are saved locally. No account or remote service is required to play. Rolls are for casual play. Sensor calibration, collision forces and stabilization are approximations.

## Sound

Sound starts on by default. Tap the speaker to mute or restore it. The app remembers your choice. **? → Test sound** plays a die click, a dome hit and a felt landing in order, even if rolls are muted. It leaves your preference unchanged.

Each sound is synthesized locally from a collision. Stronger impacts are louder. Settling and tilting to read the dice are quiet. Silent mode, screen lock, switching apps or browser audio restrictions can interrupt playback. Check the device volume and tap the speaker again. The dice work without audio.

## Installation, offline use and updates

On iPhone and iPad use Safari → Share → Add to Home Screen. On Android phones and tablets use Chrome → ⋮ → Install or Add to Home screen. Launch once online from the icon to cache the app. Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. An active motion session or a roll defers the new version to the next launch. Clearing the cache may remove the installed release.

To keep this version, use **Ctrl+S**, **⌘S** or **? → Download offline HTML** before updating. Open the file on its own in a JavaScript-enabled browser. It never updates itself, even online. Download another copy for a newer version. Automatic language selection follows the first browser language and falls back to English. Settings offers 18 languages. A link such as `?lang=zh-TW` overrides the saved language for one visit.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. No installation is required for the site, offline build or standard tests. The browser build of cannon-es is bundled locally. After changes to runtime files, rebuild and keep offline.html alongside the source.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4901
```

Open [the local preview](http://127.0.0.1:4901/). For the optional browser tests, keep that server running, install Microsoft Edge and use a second terminal in this folder.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright-core@1.56.1
node tools/browser.mjs http://127.0.0.1:4901/
```

Regenerate the three app icons with `node tools/icons.mjs`. After explicit release approval and confirmation of the GitHub destination, run `node tools/publish.mjs` on a clean main. The tool uses the sibling webapp-kit and webApps checkouts and authenticated GitHub CLI to verify the deployment and update the public directory. Verify the site separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [cannon-es notice](THIRD_PARTY.txt) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
