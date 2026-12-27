// Minimal UIKit host for an offline bundle. ARM64 iPhone only.
typedef _Bool BOOL;
typedef struct { double x,y,w,h; } Rect;
@interface NSObject
+ (id)alloc;
+ (id)new;
+ (id)class;
- (id)init;
@end
@interface NSURL:NSObject
- (id)URLByDeletingLastPathComponent;
@end
@interface NSBundle:NSObject
+ (id)mainBundle;
- (NSURL*)URLForResource:(id)name withExtension:(id)extension;
@end
@interface UIView:NSObject
- (Rect)bounds;
- (id)initWithFrame:(Rect)frame;
@end
@interface UIWindow:UIView
- (void)setRootViewController:(id)controller;
- (void)makeKeyAndVisible;
@end
@interface UIScreen:NSObject
+ (UIScreen*)mainScreen;
- (Rect)bounds;
@end
@interface UIViewController:NSObject
- (void)setView:(UIView*)view;
@end
@interface WKWebView:UIView
- (id)initWithFrame:(Rect)frame configuration:(id)config;
- (id)loadFileURL:(id)url allowingReadAccessToURL:(id)base;
@end
@interface WKWebViewConfiguration:NSObject
@end
@interface UIResponder:NSObject
@end
extern int UIApplicationMain(int,char**,id,id);
extern id NSStringFromClass(id);
@protocol UIApplicationDelegate
@end
@interface AtharDelegate:UIResponder <UIApplicationDelegate>
@property(nonatomic,strong) UIWindow *window;
@end
@implementation AtharDelegate
- (BOOL)application:(id)application didFinishLaunchingWithOptions:(id)options {
 @autoreleasepool {
 Rect screen=[[UIScreen mainScreen] bounds];
 self.window=[[UIWindow alloc] initWithFrame:screen];
 UIViewController *root=[UIViewController new];
 WKWebView *reader=[[WKWebView alloc] initWithFrame:screen configuration:[WKWebViewConfiguration new]];
 [root setView:reader];
 [self.window setRootViewController:root];
 [self.window makeKeyAndVisible];
 NSURL *url=[[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html"];
 [reader loadFileURL:url allowingReadAccessToURL:[url URLByDeletingLastPathComponent]];
 }
 return 1;
}
@end
int main(int argc,char **argv) {
 @autoreleasepool { return UIApplicationMain(argc,argv,(id)0,NSStringFromClass([AtharDelegate class])); }
}
