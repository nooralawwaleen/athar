#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p build
xcrun --sdk iphoneos swiftc -target arm64-apple-ios16.0 -sdk "$(xcrun --sdk iphoneos --show-sdk-path)" -parse-as-library -O App.swift -o build/Athar
if codesign -d build/Athar 2>/dev/null; then codesign --remove-signature build/Athar; fi
python3 pack.py
unzip -t ../Athar-1.0.ipa
