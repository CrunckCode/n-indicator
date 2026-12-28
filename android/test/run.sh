#!/bin/bash
# Tests the Android code (alerts, widget, bars, Back button) without a phone. Needs Java 8, Maven and unzip.
# usage: JAVA_HOME=<java 8> bash run.sh     (run android/build.sh once first, it makes R.java)
set -e; H="$(cd "$(dirname "$0")" && pwd)"; W="$H/work/a/b"; S="$W/src/test/java/app/nindicator"; rm -rf "$H/work"; mkdir -p "$S" "$W/jars" "$H/work/docs" "$H/work/tools"
cp "$H/../../docs/widget.json" "$H/work/docs/"; cp "$H/usual.json" "$H/work/tools/"; cp "$H/../../tools/widget_want.txt" "$H/work/tools/"
cp "$H/pom.xml" "$W/"; cp "$H"/*.java "$H"/../src/app/nindicator/*.java "$H/../out/gen/app/nindicator/R.java" "$S/"
sed -i 's/Manifest.permission.POST_NOTIFICATIONS/"android.permission.POST_NOTIFICATIONS"/g; s/getColor(R.color.page)/0xFFF4F5F7/' "$S"/*.java
for v in 7.0.0_r1 8.0.0_r4; do f=android-all-$v-robolectric-r1.jar; [ -e "${JARS:-/none}/$f" ] && cp "$JARS/$f" "$W/jars/" || curl -sf -o "$W/jars/$f" https://repo1.maven.org/maven2/org/robolectric/android-all/$v-robolectric-r1/$f; done
cd "$W" && mvn -q test && grep -h "Tests run" target/surefire-reports/*.txt
