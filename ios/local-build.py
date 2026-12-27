import os,subprocess as sp,pathlib as pl
def run(*a):sp.run(a,check=True)
os.makedirs('build',exist_ok=True)
run('zig','cc','-target','aarch64-ios.16.0','-fobjc-arc','-Os','-c','Local.m','-o','build/ath.o')
stubs=[]
for name,syms in {
'UIKit':'_UIApplicationMain _OBJC_CLASS_$_UIResponder _OBJC_METACLASS_$_UIResponder _OBJC_CLASS_$_UIScreen _OBJC_CLASS_$_UIViewController _OBJC_METACLASS_$_UIViewController _OBJC_CLASS_$_UIWindow',
'WebKit':'_OBJC_CLASS_$_WKWebView _OBJC_CLASS_$_WKWebViewConfiguration',
'Foundation':'_NSClassFromString _OBJC_CLASS_$_NSArray _NSStringFromClass _OBJC_CLASS_$_NSBundle',
'CoreFoundation':'___CFConstantStringClassReference',
'libobjc':'_OBJC_METACLASS_$_NSObject __objc_empty_cache _objc_alloc _objc_msgSendSuper2 _objc_autoreleaseReturnValue _objc_autoreleasePoolPop _objc_autoreleasePoolPush _objc_msgSend _objc_release _objc_retain _objc_retainAutoreleasedReturnValue _objc_storeStrong _objc_unsafeClaimAutoreleasedReturnValue',
'libSystem':'dyld_stub_binder'}.items():
 path='/usr/lib/'+name+('.B.dylib' if name=='libSystem' else '.A.dylib') if name.startswith('lib') else '/System/Library/Frameworks/'+name+'.framework/'+name
 stubs.append('build/'+name+'.tbd')
 pl.Path(stubs[-1]).write_text(f"""--- !tapi-tbd
tbd-version: 4
targets: [ arm64-ios ]
install-name: '{path}'
exports:
  - targets: [ arm64-ios ]
    symbols: [ {', '.join(syms.split())} ]
...
""")
run(os.getenv('LD64','ld64.lld'),'-arch','arm64','-platform_version','ios','16.0','17.5','-no_adhoc_codesign','-o','build/Athar','build/ath.o',*stubs)
