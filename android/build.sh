#!/bin/bash
# Builds N-Indicator.apk. Needs: aapt dalvik-exchange apksigner zipalign libandroid-23-java, a JDK, and the signing folder, which is private and not in this repository.
# ANDROID_JAR: the Android 14 class library, org.robolectric:android-all:14-robolectric-10818077 from Maven Central.
set -e; cd "$(dirname "$0")"; J=/usr/lib/android-sdk/platforms/android-23/android.jar; A=${ANDROID_JAR:?path to the Android 14 class library}; SIGN=${1:?folder with n-indicator.keystore and password.txt}
rm -rf out assets; mkdir -p out/c out/gen assets; cp ../docs/* assets/; rm -f assets/sw.js
aapt package -f -m -J out/gen -M AndroidManifest.xml -S res -I $J
javac -nowarn --release 8 -cp $A -d out/c src/app/nindicator/*.java out/gen/app/nindicator/R.java
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/c
aapt package -f -M AndroidManifest.xml -S res -A assets -I $J -F out/u.apk; (cd out; aapt add u.apk classes.dex)
zipalign -f 4 out/u.apk out/a.apk
apksigner sign --ks $SIGN/n-indicator.keystore --ks-pass file:$SIGN/password.txt --out N-Indicator.apk out/a.apk
