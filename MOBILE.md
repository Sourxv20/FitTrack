# FitTrack phone setup

The Android and iPhone builds open [FitTrack](https://fittrack-pied-five.vercel.app/) inside an app with access to the phone's location service. Opening the same link in a browser or adding that web page to the home screen still uses browser GPS. The [web geolocation specification](https://www.w3.org/TR/geolocation/#request-a-position) limits location updates to visible pages.

## Android

1. Download the [FitTrack Android test APK](https://fittrack-pied-five.vercel.app/FitTrack-Android-test.apk) on Android 9 or later. The APK is a development build signed by the [GitHub build](https://github.com/Sourxv20/FitTrack/actions/runs/53314600934). Its SHA-256 digest is `4feff375ef55c8b2a11f0512c1dcd25448f9cc5a1745944db236526dbf47beaf`.
2. Open it with Android's package installer. If your device policy prevents installation, use the source build from Android Studio. Keep Android System WebView up to date.
3. In the installed FitTrack app, sign in and open Running. Allow precise location while using the app. Allow notifications so the run and Stop GPS control stay visible. Android uses a [location foreground service](https://developer.android.com/develop/background-work/services/fgs/service-types#location) started while the app is visible.

To build from source, use Android SDK 35, JDK 17 and Gradle 8.11.1. Run `gradle :app:assembleDebug` in `mobile/android`. Separate CI builds have different test signing keys. Sign release builds with a persistent key before distributing updates.

## iPhone

An Apple-signed build is required to install on a physical phone. The repository builds an unsigned app for compilation checks. The app targets iOS 16 or later.

1. On a Mac with Xcode and Homebrew, open Terminal and run the following commands.

```sh
git clone https://github.com/Sourxv20/FitTrack.git
cd FitTrack/mobile/ios
brew install xcodegen
xcodegen generate
open FitTrack.xcodeproj
```

2. Add your Apple account in Xcode settings. Choose the FitTrack target, open Signing & Capabilities, enable automatic signing and select your team. Use a unique bundle identifier if Xcode asks.
3. Connect and select your iPhone as the destination. Follow [Apple's device setup steps](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices), including Developer Mode if prompted, then choose Product → Run.
4. Sign in, open Running and allow precise location while using the app. A location indicator appears when [Core Location continues a run in the background](https://developer.apple.com/documentation/corelocation/cllocationmanager/allowsbackgroundlocationupdates).

## Check recording

- Tap **Locate Me** for a live preview. Tap **Start GPS Run** and wait for **GPS tracking** before locking the screen or switching apps.
- Walk outside for at least one minute with the phone locked. Unlock it, return to FitTrack and allow the location samples to appear. Compare the route, time and distance with a second walk while the app stays visible.
- Pause, walk further, then resume. Confirm that paused movement is excluded. Finish the run and save it. Confirm that the system location indicator or recording notification clears.
- Keep the run page open in FitTrack during the run. Navigating away inside FitTrack, force-closing the app, an OS process termination or a page reload can end an unsaved session. Background points remain in memory until the map reads them. Save before closing. Each installation has its own session and local storage.
- When testing in the browser, check **Keep screen awake** and leave the page visible. Missing GPS segments are excluded from distance. Browser reconnection cannot reconstruct a route traveled while GPS was suspended.
