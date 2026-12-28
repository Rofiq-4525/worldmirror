# WorldMirror Android pilot

This package launches the production HTTPS origin in an AndroidX Trusted Web Activity. It uses the browser's existing login flow and site storage. A browser without TWA support or a failed certificate association may show a browser toolbar. No native account data or API credentials are embedded. The app has no WebView bridge.

The test package com.softorik.worldmirror.pilot is separate from any future Play release. Its local test signing key is temporary. Do not reuse it as a release key. A replacement signed with a different key requires uninstalling the old pilot, or a distinct package name. Signing material must stay out of Git and chat.

## Rebuilding

Use Node 24, npm ci, Java 21, zip, Android SDK Platform 35 and Build Tools 35.0.0. Set TOOLS to the absolute build-tools directory and PLATFORM to android.jar. Set LIBS to a directory with Eclipse ECJ 3.40.0 as ecj.jar and the classes.jar from each AndroidX browser 1.8.0 and core 1.13.1 AAR named browser-1.8.0.jar and core-1.13.1.jar. AndroidX components are distributed under Apache License 2.0. Preserve their licenses when distributing.

Set KEYSTORE and PASSFILE to private absolute paths. Set APK_OUTPUT to the desired absolute output path. Run bash android/pilot/build.sh. Compare the SHA-256 signing certificate printed by apksigner with public/.well-known/assetlinks.json. Publish only approved public fingerprints. Never commit the private key. Use an owner-controlled signing workflow and a permanent package ID for release.

## Verification

After deployment confirm the manifest, icon paths, service worker and Digital Asset Links return HTTP 200 on the production origin. Run node tests/pwa.cjs after npm run build and npm run pretest with the browser environment configured. Test installation, Google sign-in, sign-out and offline restart on an Android device before distributing to testers.

The worker saves only the offline page, its logo and a generated public country index. Increment the cache version in public/sw.js when updating those assets. It bypasses API, auth callback and query URLs. A connection is required on first launch. To retire offline support, deploy a replacement worker that clears only WorldMirror atlas caches and unregisters itself before removing the route.
