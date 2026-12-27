import plistlib,zipfile,pathlib as p,sys
binary=p.Path('build/Athar')
info=dict(CFBundleName='Athar',CFBundleDisplayName='أَثَر',CFBundleIdentifier='com.nooralawwaleen.athar',CFBundleVersion='40',CFBundleShortVersionString='4.0.0',CFBundleDevelopmentRegion='ar',CFBundleLocalizations=['ar','en'],CFBundleExecutable='Athar',CFBundleInfoDictionaryVersion='6.0',CFBundlePackageType='APPL',MinimumOSVersion='16.0',LSRequiresIPhoneOS=True,UIDeviceFamily=[1,2],UIRequiredDeviceCapabilities=['arm64'],CFBundleSupportedPlatforms=['iPhoneOS'],UILaunchScreen={},UISupportedInterfaceOrientations=['UIInterfaceOrientationPortrait'],CFBundleIcons={'CFBundlePrimaryIcon':{'CFBundleIconFiles':['Icon60'],'UIPrerenderedIcon':True}},CFBundleIconFiles=['Icon60'],ITSAppUsesNonExemptEncryption=False)
info['UISupportedInterfaceOrientations~ipad']=['UIInterfaceOrientation'+s for s in ['Portrait','PortraitUpsideDown','LandscapeLeft','LandscapeRight']]
info['CFBundleIcons~ipad']={'CFBundlePrimaryIcon':{'CFBundleIconFiles':['Icon76','Icon83.5','Icon60']}}
info['UIAppFonts']=['Naskh.ttf']
assert binary.read_bytes()[:4]==bytes.fromhex('cffaedfe')
root='Payload/Athar.app/'
binary.chmod(0o755)
with zipfile.ZipFile('../Athar-4.0.ipa','w',compression=zipfile.ZIP_DEFLATED) as z:
 z.write(binary,root+'Athar')
 z.writestr(root+'Info.plist',plistlib.dumps(info))
 for f in ['lake.jpg','horizon.jpg','binding.jpg','Dial.png','experience.css','experience.js','native.js','dawn.jpg','Naskh.ttf','FontLicense.txt','glass.css','mushaf.js','app.js','sun.js','editions.js','plus.js','style.css','Icon152.png','Icon167.png','index.html','content.js','sky.svg','Icon180.png','Icon120.png']:
  z.write('Athar/'+f,root+{'Icon152.png':'Icon76@2x.png','Icon167.png':'Icon83.5@2x.png','Icon180.png':'Icon60@3x.png','Icon120.png':'Icon60@2x.png'}.get(f,f))
