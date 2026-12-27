import plistlib,zipfile,pathlib as p,sys
binary=p.Path('build/Athar')
info=dict(CFBundleName='Athar',CFBundleDisplayName='أَثَر',CFBundleIdentifier='com.nooralawwaleen.athar',CFBundleVersion='1',CFBundleShortVersionString='0.1.0',CFBundleDevelopmentRegion='ar',CFBundleLocalizations=['ar','en'],CFBundleExecutable='Athar',CFBundleInfoDictionaryVersion='6.0',CFBundlePackageType='APPL',MinimumOSVersion='16.0',LSRequiresIPhoneOS=True,UIDeviceFamily=[1],UIRequiredDeviceCapabilities=['arm64'],CFBundleSupportedPlatforms=['iPhoneOS'],UILaunchScreen={},UISupportedInterfaceOrientations=['UIInterfaceOrientationPortrait'],CFBundleIcons={'CFBundlePrimaryIcon':{'CFBundleIconFiles':['Icon60'],'UIPrerenderedIcon':True}},CFBundleIconFiles=['Icon60'],ITSAppUsesNonExemptEncryption=False)
assert binary.read_bytes()[:4]==bytes.fromhex('cffaedfe')
root='Payload/Athar.app/'
binary.chmod(0o755)
with zipfile.ZipFile('../Athar.ipa','w',compression=zipfile.ZIP_DEFLATED) as z:
 z.write(binary,root+'Athar')
 z.writestr(root+'Info.plist',plistlib.dumps(info))
 for f in ['app.js','sun.js','index.html','content.js','sky.svg','Icon180.png','Icon120.png']:
  z.write('Athar/'+f,root+{'Icon180.png':'Icon60@3x.png','Icon120.png':'Icon60@2x.png'}.get(f,f))
