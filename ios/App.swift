import SwiftUI
import WebKit
import StoreKit

@main
struct AtharApp: App {
    var body: some Scene {
        WindowGroup { LibraryView().ignoresSafeArea(.container, edges: .vertical) }
    }
}

struct LibraryView: UIViewRepresentable {
    func makeCoordinator() -> StoreBridge { StoreBridge() }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        #if ATHAR_STORE
        config.userContentController.add(context.coordinator, name: "atharStore")
        #endif
        let browser = WKWebView(frame: .zero, configuration: config)
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        context.coordinator.browser = browser
        if let page = Bundle.main.url(forResource: "index", withExtension: "html") {
            browser.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        }
        return browser
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

// Opt-in store target only. The unsigned testing build is a non-billing preview.
@MainActor
final class StoreBridge: NSObject, WKScriptMessageHandler {
    weak var browser: WKWebView?
    private let ids = ["com.nooralawwaleen.athar.plus.monthly","com.nooralawwaleen.athar.pro.monthly"]
    private var products = [Product]()
    private var watcher: Task<Void,Never>?
    private var busy = false
    deinit { watcher?.cancel() }
    private func syncState() async {
        var tier = 0
        for await result in StoreKit.Transaction.currentEntitlements {
            guard case .verified(let item) = result, item.revocationDate == nil, !item.isUpgraded,
                  let index = ids.firstIndex(of: item.productID) else {continue}
            tier = max(tier, index+1)
        }
        var prices = ["","", ""]
        for product in products {
            if let index = ids.firstIndex(of: product.id) { prices[index+1] = product.displayPrice }
        }
        _ = try? await browser?.callAsyncJavaScript("applyStore(level,prices)", arguments: ["level":tier,"prices":prices], in:nil, contentWorld:.page)
    }
    private func observe() {
        guard watcher == nil else { return }
        watcher = Task { [weak self] in
            for await result in StoreKit.Transaction.updates {
                guard let self, case .verified(let transaction) = result, self.ids.contains(transaction.productID) else {continue}
                await self.syncState()
                await transaction.finish()
            }
        }
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.webView === browser,
              browser?.url?.isFileURL == true, let action = message.body as? Int,
              (-1...2).contains(action), !busy else {return}
        busy = true
        Task {
            defer { busy = false }
            observe()
            do {
                if action == -1 {
                    products = try await Product.products(for: ids)
                } else if action == 0 {
                    try await AppStore.sync()
                } else if let product = products.first(where: { $0.id == ids[action-1] }) {
                    switch try await product.purchase() {
                    case .success(.verified(let transaction)):
                        await syncState()
                        await transaction.finish()
                        return
                    case .success(.unverified(_, _)), .pending:
                        _ = try? await browser?.evaluateJavaScript("document.getElementById('status').textContent='لم يتم تأكيد الشراء · Purchase not confirmed'")
                        return
                    default: return
                    }
                }
                await syncState()
            } catch {
                await syncState()
                _ = try? await browser?.evaluateJavaScript("document.getElementById('status').textContent='المتجر غير متاح · Store unavailable'")
            }
        }
    }
}
