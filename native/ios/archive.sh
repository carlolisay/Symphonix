#!/bin/bash
set -euo pipefail
test -n "$TEAM_ID"
test -n "$IOS_P12_B64"
test -n "$IOS_PROFILE_B64"
temp="$RUNNER_TEMP"
keys="$temp/studio.keychain-db"
pass=$(openssl rand -hex 32)
echo "$IOS_P12_B64" | base64 -D > "$temp/sign.p12"
echo "$IOS_PROFILE_B64" | base64 -D > "$temp/profile.mobileprovision"
security create-keychain -p "$pass" "$keys"
security set-keychain-settings -lut 5400 "$keys"
security unlock-keychain -p "$pass" "$keys"
security import "$temp/sign.p12" -k "$keys" -P "$IOS_P12_PASSWORD" -T /usr/bin/codesign
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$pass" "$keys"
security list-keychains -d user -s "$keys"
security cms -D -i "$temp/profile.mobileprovision" > "$temp/profile.plist"
uuid=$(/usr/libexec/PlistBuddy -c 'Print :UUID' "$temp/profile.plist")
profile=$(/usr/libexec/PlistBuddy -c 'Print :Name' "$temp/profile.plist")
mkdir -p "$HOME/Library/MobileDevice/Provisioning Profiles"
cp "$temp/profile.mobileprovision" "$HOME/Library/MobileDevice/Provisioning Profiles/$uuid.mobileprovision"
export PROFILE_NAME="$profile"
python3 - <<'PY'
import os, json, plistlib, pathlib, re
app=json.load(open('capacitor.config.json'))['appId']
profile=os.environ['PROFILE_NAME']
team=os.environ['TEAM_ID']
p=pathlib.Path('ios/App/App.xcodeproj/project.pbxproj')
s=p.read_text().replace('CODE_SIGN_STYLE = Automatic;', 'CODE_SIGN_STYLE = Manual;')
s=s.replace('PRODUCT_BUNDLE_IDENTIFIER = '+app+';', 'PRODUCT_BUNDLE_IDENTIFIER = '+app+'; DEVELOPMENT_TEAM = '+team+'; CODE_SIGN_STYLE = Manual; CODE_SIGN_IDENTITY = "Apple Distribution"; PROVISIONING_PROFILE_SPECIFIER = '+json.dumps(profile)+';')
assert 'PROVISIONING_PROFILE_SPECIFIER' in s
p.write_text(s)
plistlib.dump(dict(method='app-store-connect',teamID=team,signingStyle='manual',provisioningProfiles={app:profile},uploadSymbols=True),open('ExportOptions.plist','wb'))
PY
xcodebuild -workspace ios/App/App.xcworkspace -scheme App -configuration Release -destination 'generic/platform=iOS' -archivePath "$temp/App.xcarchive" archive
xcodebuild -exportArchive -archivePath "$temp/App.xcarchive" -exportPath "$temp/export" -exportOptionsPlist ExportOptions.plist
mkdir -p store
cp "$temp"/export/*.ipa store/Symphonix.ipa
