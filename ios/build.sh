#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p build
xcrun --sdk iphoneos clang -target arm64-apple-ios16.0 -isysroot "$(xcrun --sdk iphoneos --show-sdk-path)" -fobjc-arc -Os Local.m -framework Foundation -framework UIKit -framework WebKit -framework CoreFoundation -o build/Athar
if codesign -d build/Athar 2>/dev/null; then codesign --remove-signature build/Athar; fi
python3 pack.py
unzip -t ../Athar-4.0.ipa
