#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
: "${TOOLS:?Android build-tools 35}" "${PLATFORM:?android.jar}" "${LIBS:?directory with browser-1.8.0.jar, core-1.13.1.jar and ecj.jar}" "${KEYSTORE:?pilot keystore}" "${PASSFILE:?private password file}"
node scripts/pwa.mjs
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -r android/pilot/* "$work"
mkdir -p "$work"/{classes,dex,res/drawable-nodpi}
cp public/pwa/maskable.png "$work/res/drawable-nodpi/logo.png"
cd "$work"
"$TOOLS/aapt2" compile --dir res -o res.zip
"$TOOLS/aapt2" link -I "$PLATFORM" --manifest AndroidManifest.xml -o base.apk res.zip
java -jar "$LIBS/ecj.jar" -proc:none -source 8 -target 8 -bootclasspath "$PLATFORM:$TOOLS/core-lambda-stubs.jar" -cp "$LIBS/browser-1.8.0.jar:$LIBS/core-1.13.1.jar" -d classes Launcher.java
(cd classes; zip -qr ../classes.jar .)
java -cp "$TOOLS/lib/d8.jar" com.android.tools.r8.R8 --release --min-api 23 --lib "$PLATFORM" --pg-conf rules.pro --output dex classes.jar "$LIBS/browser-1.8.0.jar" "$LIBS/core-1.13.1.jar"
(cd dex; zip -q ../base.apk classes.dex)
"$TOOLS/zipalign" -f 4 base.apk aligned.apk
"$TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass "file:$PASSFILE" --out signed.apk aligned.apk
"$TOOLS/apksigner" verify --verbose --print-certs signed.apk
"$TOOLS/aapt" dump badging signed.apk | sed -n "1,20p"
cp signed.apk "${APK_OUTPUT:-$root/WorldMirror-Pilot.apk}"
