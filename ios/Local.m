// UIKit dashboard and navigation. Offline reader shares the existing data store.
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
typedef struct {double w,h;} Size;
typedef struct {double x,y;} Offset;
typedef struct {double top,left,bottom,right;} Insets;
extern Class NSClassFromString(id);
#define K(x) NSClassFromString(@#x)
@interface NSArray:NSObject
+ (id)arrayWithObjects:(const id[])objects count:(unsigned long)n;
- (id)objectAtIndexedSubscript:(unsigned long)i;
- (unsigned long)count;
@end
@interface NSObject(Host)
- (BOOL)isEqual:(id)other;
- (BOOL)isKindOfClass:(Class)c;
+ (id)stringWithFormat:(id)format,...;
- (id)body;
- (id)userContentController;
- (void)addScriptMessageHandler:(id)handler name:(id)name;
- (void)evaluateJavaScript:(id)code completionHandler:(id)completion;
- (id)view;
- (void)viewDidLoad;
- (void)viewDidLayoutSubviews;
- (void)setNeedsLayout;
- (Insets)safeAreaInsets;
- (void)setFrame:(Rect)rect;
- (Offset)contentOffset;
- (void)setContentOffset:(Offset)p;
- (void)setContentSize:(Size)size;
- (void)setContentInsetAdjustmentBehavior:(long)v;
- (void)setAlwaysBounceVertical:(BOOL)v;
- (void)setBackgroundColor:(id)c;
- (void)setHidden:(BOOL)hide;
- (void)setClipsToBounds:(BOOL)clip;
- (void)setUserInteractionEnabled:(BOOL)value;
- (void)addSubview:(id)view;
- (void)removeFromSuperview;
- (id)layer;
- (void)setCornerRadius:(double)n;
- (void)setBorderWidth:(double)n;
- (void)setBorderColor:(void*)c;
- (void*)CGColor;
+ (id)colorWithRed:(double)r green:(double)g blue:(double)b alpha:(double)a;
+ (id)systemFontOfSize:(double)x weight:(double)w;
+ (id)fontWithName:(id)n size:(double)x;
+ (id)imageNamed:(id)name;
+ (id)systemImageNamed:(id)name;
- (void)setImage:(id)i;
- (void)setContentMode:(long)m;
- (void)setTintColor:(id)c;
- (void)setText:(id)t;
- (void)setTextAlignment:(long)a;
- (void)setNumberOfLines:(long)v;
- (void)setFont:(id)font;
- (void)setTextColor:(id)c;
- (void)setAdjustsFontSizeToFitWidth:(BOOL)v;
- (void)setMinimumScaleFactor:(double)n;
- (void)setTag:(long)n;
- (long)tag;
- (void)addTarget:(id)obj action:(SEL)sel forControlEvents:(unsigned long)v;
- (void)setAccessibilityLabel:(id)label;
- (void)setIsAccessibilityElement:(BOOL)v;
- (void)selectionChanged;
+ (id)effectWithStyle:(long)s;
- (id)initWithEffect:(id)e;
- (void)setOverrideUserInterfaceStyle:(long)n;
@end
#define F(x,y,w,h) ((Rect){x,y,w,h})
static id color(unsigned c,double a){return [K(UIColor) colorWithRed:(c>>16)/255. green:((c>>8)&255)/255. blue:(c&255)/255. alpha:a];}
static id add(id p,Class cls,Rect r){
 id v=[[cls alloc] initWithFrame:r];[p addSubview:v];return v;
}
static void roundView(id v,double radius){
 [v setClipsToBounds:1];[[v layer] setCornerRadius:radius];
 [[v layer] setBorderWidth:0.65];[[v layer] setBorderColor:[color(0xffffff,.44) CGColor]];
}
static id label(id p,id text,Rect r,double size,double weight,id ink,long align){
 id l=add(p,K(UILabel),r);[l setText:text];[l setTextColor:ink];[l setTextAlignment:align];
 [l setFont:[K(UIFont) systemFontOfSize:size weight:weight]];
 [l setAdjustsFontSizeToFitWidth:1];[l setMinimumScaleFactor:.58];return l;
}
static void symbol(id p,id name,Rect r,id c){
 id v=add(p,K(UIImageView),r);[v setImage:[K(UIImage) systemImageNamed:name]];[v setTintColor:c];[v setContentMode:1];
}
@interface NSObject(Scene)
- (double)doubleValue;
- (void)setScrollEnabled:(BOOL)enabled;
- (void)setShowsVerticalScrollIndicator:(BOOL)enabled;
- (void)setNeedsStatusBarAppearanceUpdate;
- (void)setShadowColor:(id)c;
- (void)setShadowOffset:(Size)s;
- (void)setMediaTypesRequiringUserActionForPlayback:(unsigned long)k;
- (void)setNavigationDelegate:(id)delegate;
- (void)reload;
- (void)setAlpha:(double)a;
+ (void)beginAnimations:(id)key context:(void*)context;
+ (void)setAnimationDuration:(double)duration;
+ (void)commitAnimations;
@end
static double num(id v){return [v isKindOfClass:K(NSNumber)]?[v doubleValue]:0;}
static BOOL array(id a){return [a isKindOfClass:K(NSArray)];}
static BOOL string(id a){return [a isKindOfClass:K(NSString)];}
@interface AtharRoot:UIViewController {
 WKWebView *web;
 UIView *panel,*rail;
 id scroll,timerLabel,scene;
 double oldW,oldH,oldTop,oldBottom,oldLeft,oldRight;
 BOOL lightStatus;
}
@end
@implementation AtharRoot
-(long)preferredStatusBarStyle{return lightStatus?1:3;}
-(void)viewDidLoad{
 [super viewDidLoad];
 id config=[WKWebViewConfiguration new];
 [config setMediaTypesRequiringUserActionForPlayback:0];
 [[config userContentController] addScriptMessageHandler:self name:@"atharUI"];
 web=[[WKWebView alloc] initWithFrame:[[self view] bounds] configuration:config];
 [web setNavigationDelegate:self];
 [[self view] addSubview:web];
 [[self view] setBackgroundColor:color(0x062e2a,1)];
 NSURL *url=[[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html"];
 [web loadFileURL:url allowingReadAccessToURL:[url URLByDeletingLastPathComponent]];
}
-(void)webViewWebContentProcessDidTerminate:(id)browser{[browser reload];}
-(void)sendSize{
 id root=[self view];Rect r=[root bounds];Insets s=[root safeAreaInsets];
 if(r.w<=0||r.h<=0)return;
 id js=[K(NSString) stringWithFormat:@"window.atharResize && window.atharResize(%.2f,%.2f,%.2f,%.2f,%.2f,%.2f)",r.w,r.h,s.top,s.bottom,s.left,s.right];
 [web evaluateJavaScript:js completionHandler:(id)0];
}
-(void)viewDidLayoutSubviews{
 [super viewDidLayoutSubviews];
 id root=[self view];Rect r=[root bounds];Insets s=[root safeAreaInsets];
 if(oldW==r.w&&oldH==r.h&&oldTop==s.top&&oldBottom==s.bottom&&oldLeft==s.left&&oldRight==s.right)return;
 oldW=r.w;oldH=r.h;oldTop=s.top;oldBottom=s.bottom;oldLeft=s.left;oldRight=s.right;
 [web setFrame:r];[self sendSize];
}
-(void)tap:(id)sender{
 long tag=[sender tag];if(tag<0||tag>512)return;
 [[K(UISelectionFeedbackGenerator) new] selectionChanged];
 [web evaluateJavaScript:[K(NSString) stringWithFormat:@"window.atharTap(%ld)",tag] completionHandler:(id)0];
}
-(void)populate:(NSArray*)items parent:(id)p{
 for(unsigned long i=0;i<[items count];i++){
  NSArray *a=items[i];if(!array(a)||[a count]<7||!string(a[0]))continue;
  id k=a[0];
  Rect r=F(num(a[1]),num(a[2]),num(a[3]),num(a[4]));
  if(r.w<=0||r.h<=0)continue;
  if([k isEqual:@"tap"]&&string(a[6])){
   id b=add(p,K(UIButton),r);
   [b setTag:(long)num(a[5])];[b setIsAccessibilityElement:1];[b setAccessibilityLabel:a[6]];
   [b addTarget:self action:@selector(tap:) forControlEvents:64];
  }else if([k isEqual:@"image"]&&string(a[5])){
   id v=add(p,K(UIImageView),r);
   [v setImage:[K(UIImage) imageNamed:a[5]]];[v setContentMode:(long)num(a[6])];[v setClipsToBounds:1];
   if([a count]>7)[[v layer] setCornerRadius:num(a[7])];
  }else if([k isEqual:@"icon"]&&string(a[5])){
   symbol(p,a[5],r,color(num(a[6]),1));
  }else if([k isEqual:@"text"]&&[a count]>=11&&string(a[5])){
   double size=num(a[6]);if(size<1)continue;
   id v=label(p,a[5],r,size,.22,color(num(a[7]),1),1);
   if(string(a[8])&&![a[8] isEqual:@""]){
    id font=[K(UIFont) fontWithName:a[8] size:size];if(font)[v setFont:font];
   }
   if(num(a[9])){[v setShadowColor:color(0x001921,.45)];[v setShadowOffset:(Size){0,1}];}
   if(num(a[10]))timerLabel=v;
  }else if(([k isEqual:@"box"]||[k isEqual:@"glass"])&&[a count]>=11){
   id v;
   if([k isEqual:@"glass"]){
    v=[[K(UIVisualEffectView) alloc] initWithEffect:[K(UIBlurEffect) effectWithStyle:17]];
    [v setFrame:r];[p addSubview:v];
   }else v=add(p,K(UIView),r);
   [v setUserInteractionEnabled:0];[v setBackgroundColor:color(num(a[5]),num(a[6]))];
   roundView(v,num(a[7]));
   [[v layer] setBorderColor:[color(num(a[8]),num(a[9])) CGColor]];
   [[v layer] setBorderWidth:num(a[10])];
  }
 }
}
-(void)userContentController:(id)ctrl didReceiveScriptMessage:(id)msg{
 NSArray *a=[msg body];
 if(!array(a)||[a count]<1||!string(a[0]))return;
 if([a[0] isEqual:@"ready"]){[self sendSize];return;}
 if([a[0] isEqual:@"time"]&&[a count]==2&&string(a[1])){[timerLabel setText:a[1]];return;}
 if(![a[0] isEqual:@"draw"]||[a count]!=11||!array(a[6])||!array(a[7])||!string(a[3]))return;
 id root=[self view];Rect r=[root bounds];
 if(__builtin_fabs(num(a[1])-r.w)>.02||__builtin_fabs(num(a[2])-r.h)>.02){[self sendSize];return;}
 BOOL same=[scene isEqual:a[3]];scene=a[3];
 BOOL bright=num(a[4])>0;
 if(lightStatus!=bright){lightStatus=bright;[self setNeedsStatusBarAppearanceUpdate];}
 Offset pos={0,0};if(same&&scroll)pos=[scroll contentOffset];
 timerLabel=(id)0;
 [panel removeFromSuperview];[rail removeFromSuperview];panel=rail=(id)0;scroll=(id)0;
 if([a[6] count]){
  panel=add(root,K(UIView),r);[panel setBackgroundColor:color(num(a[8]),1)];
  scroll=add(panel,K(UIScrollView),r);
  [scroll setContentInsetAdjustmentBehavior:2];[scroll setShowsVerticalScrollIndicator:0];
  double length=num(a[5]);
  [scroll setContentSize:(Size){r.w,length}];[scroll setScrollEnabled:length>r.h];
  [self populate:a[6] parent:scroll];
  if(pos.y>length-r.h)pos.y=length-r.h;
  if(pos.y>0)[scroll setContentOffset:pos];
  if(!same&&!num(a[9])){
   [panel setAlpha:.25];[K(UIView) beginAnimations:(id)0 context:0];
   [K(UIView) setAnimationDuration:.22];[panel setAlpha:1];[K(UIView) commitAnimations];
  }
 }
 if([a[7] count]){
  double y=num(a[10]);rail=add(root,K(UIView),F(0,y,r.w,r.h-y));
  [self populate:a[7] parent:rail];
 }
}
@end
@implementation AtharDelegate
- (BOOL)application:(id)application didFinishLaunchingWithOptions:(id)options {
 self.window=[[UIWindow alloc] initWithFrame:[[UIScreen mainScreen] bounds]];
 [self.window setRootViewController:[AtharRoot new]];
 [self.window makeKeyAndVisible];return 1;
}
@end
int main(int argc,char **argv) {
 @autoreleasepool {return UIApplicationMain(argc,argv,(id)0,NSStringFromClass([AtharDelegate class]));}
}
