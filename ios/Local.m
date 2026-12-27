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
@interface AtharRoot:UIViewController {
 WKWebView *web;
 UIView *panel,*rail;
 id scroll;
 NSArray *data;
 double oldW,oldH,oldTop,oldBottom;
 BOOL changed;
}
@end
@implementation AtharRoot
-(void)viewDidLoad{
 [super viewDidLoad];
 id config=[WKWebViewConfiguration new];
 [[config userContentController] addScriptMessageHandler:self name:@"atharUI"];
 web=[[WKWebView alloc] initWithFrame:[[self view] bounds] configuration:config];
 [[self view] addSubview:web];
 NSURL *url=[[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html"];
 [web loadFileURL:url allowingReadAccessToURL:[url URLByDeletingLastPathComponent]];
}
-(void)userContentController:(id)ctrl didReceiveScriptMessage:(id)msg{
 id list=[msg body];
 if(![list isKindOfClass:K(NSArray)]||[list count]!=35||[list isEqual:data])return;
 for(int i=0;i<35;i++)if(![list[i] isKindOfClass:K(NSString)])return;
 data=list;changed=1;
 [self setOverrideUserInterfaceStyle:[data[3] isEqual:@"dark"]?2:1];
 [[self view] setNeedsLayout];
}
-(void)tap:(id)sender{
 long n=[sender tag];if(n<0||n>13)return;
 [[K(UISelectionFeedbackGenerator) new] selectionChanged];
 [web evaluateJavaScript:[K(NSString) stringWithFormat:@"nativeOpen(%ld)",n] completionHandler:(id)0];
}
-(id)action:(long)n parent:(id)p rect:(Rect)r title:(id)title{
 id v=add(p,K(UIButton),r);[v setTag:n];[v setIsAccessibilityElement:1];[v setAccessibilityLabel:title];
 [v addTarget:self action:@selector(tap:) forControlEvents:64];return v;
}
-(void)viewDidLayoutSubviews{
 [super viewDidLayoutSubviews];
 id root=[self view];Rect bounds=[root bounds];Insets safe=[root safeAreaInsets];
 double w=bounds.w,h=bounds.h;
 if(!changed&&w==oldW&&h==oldH&&oldTop==safe.top&&oldBottom==safe.bottom)return;
 oldW=w;oldH=h;oldTop=safe.top;oldBottom=safe.bottom;changed=0;
 [web setFrame:bounds];if(!data)return;
 BOOL home=[data[0] isEqual:@"home"],dark=[data[3] isEqual:@"dark"],ar=[data[2] isEqual:@"ar"],wide=w>=760;
 Offset offset={0,0};
 if(home&&scroll)offset=[scroll contentOffset];
 scroll=(id)0;[panel removeFromSuperview];[rail removeFromSuperview];panel=rail=(id)0;
 [web setHidden:home];if([data[0] isEqual:@"folio"])return;
 id bg=color(dark?0x0b1d21:0xf9f2e3,1),paper=color(dark?0x193236:0xfffdf5,1);
 id ink=color(dark?0xfff5da:0x143f37,1),gold=color(dark?0xf1ce88:0x86602a,1),white=color(0xfff9eb,1),green=color(0x114c41,1);
 double scale=[data[33] isEqual:@"1"]?1.2:1;
 double nw=w>720?660:w-28,barY=h-safe.bottom-76;
 if(home){
  panel=add(root,K(UIView),bounds);[panel setBackgroundColor:bg];
  scroll=add(panel,K(UIScrollView),bounds);[scroll setContentInsetAdjustmentBehavior:2];[scroll setAlwaysBounceVertical:1];
  double edge=wide?36:16,cw=w-2*edge,top=safe.top+8,hero=top+(wide?325:271);
  {
   id crop=add(scroll,K(UIView),F(0,0,w,hero+39));[crop setClipsToBounds:1];
   id panorama=add(crop,K(UIImageView),F(-w*.055,0,w*1.06>(hero+39)*3?w*1.06:(hero+39)*3,hero+39));
   [panorama setImage:[K(UIImage) imageNamed:@"dawn.jpg"]];[panorama setContentMode:2];
  }
  [add(scroll,K(UIView),F(0,0,w,hero+39)) setBackgroundColor:color(0x001c22,.21)];
  label(scroll,data[29],F(edge,top,cw,42),32,.5,white,ar?2:0);
  label(scroll,data[4],F(edge,top+41,cw,24),15,.25,white,ar?2:0);
  id gear=[self action:5 parent:scroll rect:F(ar?edge:w-edge-46,top,46,46) title:data[30]];
  [gear setBackgroundColor:color(0x273634,.48)];roundView(gear,23);symbol(gear,@"gearshape",F(11,11,24,24),white);
  double gw=wide?315:w*.49,gh=hero-top-84;
  id clock=[self action:2 parent:scroll rect:F(w-edge-gw,top+75,gw,gh) title:[K(NSString) stringWithFormat:@"%@ %@",data[6],data[7]]];
  roundView(clock,28);
  id blur=[[K(UIVisualEffectView) alloc] initWithEffect:[K(UIBlurEffect) effectWithStyle:7]];
  [blur setFrame:F(0,0,gw,gh)];[blur setUserInteractionEnabled:0];[clock addSubview:blur];
  [clock setBackgroundColor:color(0x02212a,.52)];
  label(clock,[K(NSString) stringWithFormat:@"%@ · %@",data[5],data[8]],F(9,gh*.06,gw-18,27),15,.2,white,1);
  label(clock,data[6],F(6,gh*.21,gw-12,gh*.21),wide?32:24,.45,white,1);
  id time=label(clock,data[7],F(5,gh*.39,gw-10,gh*.36),wide?66:48,.15,white,1);
  [time setFont:[K(UIFont) fontWithName:@"Georgia" size:wide?68:47]];
  label(clock,data[34],F(8,gh*.76,gw-16,30),17,.25,color(0xffdfa1,1),1);
  id strip=[self action:2 parent:scroll rect:F(edge,hero,cw,82) title:data[26]];roundView(strip,24);[strip setBackgroundColor:paper];
  for(int i=0;i<5;i++){
   double cell=(cw-12)/5;
   BOOL active=[data[32] isEqual:[K(NSString) stringWithFormat:@"%d",i]];
   id l=label(strip,data[19+i],F(6+(ar?4-i:i)*cell,7,cell,68),wide?17:13,.32,active?white:ink,1);
   [l setNumberOfLines:2];if(active){[l setBackgroundColor:green];roundView(l,18);}
  }
  double y=hero+99,col=wide?(cw-18)/2:cw,x=wide&&ar?edge+col+18:edge;
  id resume=[self action:6 parent:scroll rect:F(x,y,col,94) title:data[9]];[resume setBackgroundColor:paper];roundView(resume,23);
  symbol(resume,@"book.fill",F(ar?col-58:17,26,40,40),gold);
  label(resume,data[9],F(66,12,col-132,26),14*scale,.3,gold,ar?2:0);
  label(resume,data[10],F(66,37,col-132,44),22*scale,.4,ink,ar?2:0);
  label(resume,data[11],F(ar?6:col-65,26,59,40),13,.2,gold,1);
  NSArray *symbols=@[@"sun.max",@"circle.dotted",@"location.north.fill",@"books.vertical"];
  for(int i=0;i<4;i++){
   double cell=col/4;
   id v=[self action:7+i parent:scroll rect:F(x+(ar?3-i:i)*cell,y+107,cell,99) title:data[i+12]];
   id disk=add(v,K(UIView),F(cell/2-27,4,54,54));[disk setUserInteractionEnabled:0];roundView(disk,27);[disk setBackgroundColor:paper];
   symbol(disk,symbols[i],F(14,14,26,26),gold);
   label(v,data[i+12],F(1,60,cell-2,29),14*scale,.3,ink,1);
  }
  double qx=wide&&!ar?edge+col+18:edge,qy=wide?y:y+210;
  id card=[self action:11 parent:scroll rect:F(qx,qy,col,191) title:data[16]];[card setBackgroundColor:green];roundView(card,26);
  label(card,data[16],F(0,10,col,32),16,.3,color(0xf4d9a3,1),1);
  id verse=label(card,data[17],F(17,40,col-34,103),24*scale,.2,white,1);[verse setNumberOfLines:3];
  label(card,data[18],F(10,146,col-20,31),15,.25,white,1);
  double bottom=qy+211;
  id rec=[self action:12 parent:scroll rect:F(edge,bottom,cw,60) title:data[31]];[rec setBackgroundColor:paper];roundView(rec,21);
  symbol(rec,@"play.circle.fill",F(17,13,34,34),gold);
  label(rec,data[31],F(60,10,cw-80,40),18,.4,ink,ar?2:0);
  [scroll setContentSize:(Size){w,bottom+170+safe.bottom}];
  double maxY=bottom+170+safe.bottom-h; if(offset.y>maxY)offset.y=maxY; if(offset.y>0)[scroll setContentOffset:offset];
 }
 rail=add(root,K(UIView),F((w-nw)/2,barY,nw,70));roundView(rail,32);
 id fog=[[K(UIVisualEffectView) alloc] initWithEffect:[K(UIBlurEffect) effectWithStyle:9]];[fog setFrame:[rail bounds]];[rail addSubview:fog];
 NSArray *icons=@[@"house.fill",@"book",@"clock",@"heart",@"square.grid.2x2"];
 NSArray *tabs=@[@"home",@"book",@"prayer",@"heart",@"more"];
 for(int i=0;i<5;i++){
  BOOL active=[tabs[i] isEqual:data[1]];double cell=(nw-14)/5;
  id v=[self action:i parent:rail rect:F(7+(ar?4-i:i)*cell,6,cell,58) title:data[i+24]];
  if(active){roundView(v,25);[v setBackgroundColor:green];}
  symbol(v,icons[i],F(cell/2-11,6,22,22),active?white:ink);
  label(v,data[i+24],F(1,29,cell-2,24),12,.4,active?white:ink,1);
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
