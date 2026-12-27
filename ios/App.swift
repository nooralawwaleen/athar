import SwiftUI
import WebKit

@main
struct AtharApp: App {
    var body: some Scene {
        WindowGroup {
            LibraryView().ignoresSafeArea(.container, edges: .vertical)
        }
    }
}

struct LibraryView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let browser = WKWebView(frame: .zero)
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        if let page = Bundle.main.url(forResource: "index", withExtension: "html") {
            browser.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        }
        return browser
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
