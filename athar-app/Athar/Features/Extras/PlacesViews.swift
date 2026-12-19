import SwiftUI
import MapKit
import CoreLocation

// MARK: - Places (Part C) — live Apple Maps search, nothing invented.
// Location is requested ONLY from the explicit button below, never on appear.

private struct PlacesXItem: Identifiable {
    let id = UUID()
    let mapItem: MKMapItem
    let distanceMeters: CLLocationDistance?

    var name: String { mapItem.name ?? "بدون اسم" }
    var coordinate: CLLocationCoordinate2D { mapItem.placemark.coordinate }
    var address: String {
        let p = mapItem.placemark
        let parts = [p.thoroughfare, p.subLocality, p.locality, p.administrativeArea]
            .compactMap { $0 }.filter { !$0.isEmpty }
        return parts.isEmpty ? "العنوان غير متوفر في خرائط آبل" : parts.joined(separator: "، ")
    }
    var distanceText: String? {
        guard let distanceMeters else { return nil }
        if distanceMeters < 1000 { return "\(Int(distanceMeters.rounded())) م" }
        return String(format: "%.1f كم", distanceMeters / 1000)
    }
}

private final class PlacesXLocator: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published private(set) var location: CLLocation?
    @Published private(set) var status: CLAuthorizationStatus
    @Published private(set) var errorMessage: String?

    private let manager = CLLocationManager()
    /// Set when the user taps the button; a fresh fix then triggers search.
    var wantsSearch = false

    override init() {
        status = manager.authorizationStatus
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
        // No authorization request and no updates here, by design.
    }

    var isDenied: Bool { status == .denied || status == .restricted }

    /// Explicit user action only.
    func requestAndLocate() {
        errorMessage = nil
        wantsSearch = true
        guard CLLocationManager.locationServicesEnabled() else {
            errorMessage = "خدمات الموقع غير مفعّلة على الجهاز."
            return
        }
        switch status {
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        case .denied, .restricted:
            errorMessage = "إذن الموقع مرفوض. فعّله من إعدادات الجهاز للبحث قربك."
        default:
            manager.requestLocation()
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.status = manager.authorizationStatus
            if self.wantsSearch {
                if self.status == .authorizedWhenInUse || self.status == .authorizedAlways {
                    manager.requestLocation()
                } else if self.isDenied {
                    self.errorMessage = "إذن الموقع مرفوض. فعّله من إعدادات الجهاز للبحث قربك."
                }
            }
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        DispatchQueue.main.async { [weak self] in
            self?.location = locations.last
            self?.errorMessage = nil
        }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        DispatchQueue.main.async { [weak self] in
            // A transient CLError.locationUnknown is common; keep it quiet
            // unless we have no fix at all.
            if self?.location == nil {
                self?.errorMessage = "تعذّر تحديد موقعك الآن. حاول مرة أخرى."
            }
        }
    }
}

private struct PlacesXSearchView: View {
    let title: String
    let subtitle: String
    let query: String
    let icon: String
    let disclaimer: String

    @StateObject private var locator = PlacesXLocator()
    @State private var items: [PlacesXItem] = []
    @State private var isSearching = false
    @State private var searchError: String?
    @State private var hasSearched = false
    @State private var camera: MapCameraPosition = .automatic
    @State private var lastSearchedCoordinate: CLLocationCoordinate2D?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(title).font(AtharFont.largeTitle).foregroundStyle(AtharTheme.navy)
                    Text(subtitle).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }

                Button {
                    searchError = nil
                    if let location = locator.location {
                        Task { await search(around: location) }
                    } else {
                        locator.requestAndLocate()
                    }
                } label: {
                    HStack(spacing: 10) {
                        if isSearching { ProgressView().tint(.white) }
                        Label(isSearching ? "جارٍ البحث…" : "ابحث قرب موقعي",
                              systemImage: "location.fill")
                            .font(AtharFont.headline)
                    }
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 14)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
                .disabled(isSearching)

                if let message = locator.errorMessage ?? searchError {
                    Label(message, systemImage: "exclamationmark.circle.fill")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        .padding(14).frame(maxWidth: .infinity, alignment: .leading).atharCard()
                }

                if !items.isEmpty {
                    Map(position: $camera) {
                        UserAnnotation()
                        ForEach(items) { item in
                            Marker(item.name, systemImage: icon, coordinate: item.coordinate)
                                .tint(AtharTheme.navy)
                        }
                    }
                    .mapStyle(.standard)
                    .frame(height: 280)
                    .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
                    .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)

                    ForEach(items) { item in
                        row(item)
                    }
                } else if hasSearched && !isSearching {
                    Text("لا نتائج قريبة في خرائط آبل لهذا البحث. جرّب من مكان آخر أو وسّع نطاقك بالتنقل.")
                        .font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .center).padding(24).atharCard()
                } else if !isSearching {
                    Text("اضغط «ابحث قرب موقعي» وسيُطلب إذن الموقع عندها فقط. النتائج مباشرة من خرائط آبل.")
                        .font(AtharFont.body).foregroundStyle(AtharTheme.muted)
                        .frame(maxWidth: .infinity, alignment: .center).padding(24).atharCard()
                }

                Text(disclaimer).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 20)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
        .onChange(of: locator.location) { _, newLocation in
            guard let newLocation, locator.wantsSearch else { return }
            // Avoid re-searching on every small fix.
            if let last = lastSearchedCoordinate {
                let lastLocation = CLLocation(latitude: last.latitude, longitude: last.longitude)
                if newLocation.distance(from: lastLocation) < 250 { return }
            }
            Task { await search(around: newLocation) }
        }
    }

    private func row(_ item: PlacesXItem) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 10) {
                Image(systemName: icon)
                    .font(.system(size: 18)).foregroundStyle(.white)
                    .frame(width: 42, height: 42)
                    .background(AtharTheme.navy)
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                VStack(alignment: .leading, spacing: 3) {
                    Text(item.name).font(AtharFont.headline).foregroundStyle(AtharTheme.navy)
                    Text(item.address).font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                }
                Spacer()
                if let distance = item.distanceText {
                    Text(distance).font(AtharFont.caption).foregroundStyle(AtharTheme.gold)
                        .monospacedDigit()
                }
            }
            HStack(spacing: 16) {
                Button {
                    item.mapItem.openInMaps(launchOptions: [
                        MKLaunchOptionsDirectionsModeKey: MKLaunchOptionsDirectionsModeDriving
                    ])
                } label: {
                    Label("الاتجاهات", systemImage: "arrow.triangle.turn.up.right.diamond.fill")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.navy)
                }
                if let phone = item.mapItem.phoneNumber,
                   let url = URL(string: "tel://\(phone.filter { $0.isNumber || $0 == "+" })") {
                    Link(destination: url) {
                        Label("اتصال", systemImage: "phone.fill")
                            .font(AtharFont.caption).foregroundStyle(AtharTheme.navy)
                    }
                }
                if let url = item.mapItem.url {
                    Link(destination: url) {
                        Label("الموقع", systemImage: "safari.fill")
                            .font(AtharFont.caption).foregroundStyle(AtharTheme.navy)
                    }
                }
                Spacer()
            }
            .buttonStyle(.plain)
        }
        .padding(16).frame(maxWidth: .infinity, alignment: .leading).atharCard()
    }

    @MainActor
    private func search(around location: CLLocation) async {
        guard !isSearching else { return }
        isSearching = true
        searchError = nil
        lastSearchedCoordinate = location.coordinate
        defer { isSearching = false; hasSearched = true }

        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = query
        request.resultTypes = .pointOfInterest
        request.region = MKCoordinateRegion(
            center: location.coordinate,
            latitudinalMeters: 8000,
            longitudinalMeters: 8000
        )
        do {
            let response = try await MKLocalSearch(request: request).start()
            items = response.mapItems
                .map { mapItem in
                    PlacesXItem(
                        mapItem: mapItem,
                        distanceMeters: location.distance(from: CLLocation(
                            latitude: mapItem.placemark.coordinate.latitude,
                            longitude: mapItem.placemark.coordinate.longitude))
                    )
                }
                .sorted { ($0.distanceMeters ?? .greatestFiniteMagnitude)
                        < ($1.distanceMeters ?? .greatestFiniteMagnitude) }
            camera = .region(MKCoordinateRegion(
                center: location.coordinate,
                latitudinalMeters: 6000,
                longitudinalMeters: 6000
            ))
        } catch {
            items = []
            searchError = "تعذّر البحث في خرائط آبل الآن. تحقق من اتصالك وحاول مرة أخرى."
        }
    }
}

// MARK: - Public screens

public struct NearbyMosquesView: View {
    public init() {}
    public var body: some View {
        PlacesXSearchView(
            title: "مساجد قريبة",
            subtitle: "نتائج مباشرة من خرائط آبل حول موقعك، مرتبة بالأقرب.",
            query: "mosque",
            icon: "building.columns.fill",
            disclaimer: "النتائج من خرائط آبل وقد لا تشمل كل المساجد؛ تحقق من الموقع قبل الذهاب. موقعك يُستخدم للبحث فقط ولا يُحفظ في هذه الصفحة."
        )
    }
}

public struct HalalPlacesView: View {
    public init() {}
    public var body: some View {
        PlacesXSearchView(
            title: "مطاعم حلال قريبة",
            subtitle: "نتائج مباشرة من خرائط آبل حول موقعك، مرتبة بالأقرب.",
            query: "halal restaurant",
            icon: "fork.knife",
            disclaimer: "النتائج من خرائط آبل بناءً على وصف الأماكن لنفسها؛ أَثَر لا يعتمد ولا يتحقق من شهادات الحلال — تأكد بنفسك من المطعم قبل الأكل. موقعك يُستخدم للبحث فقط ولا يُحفظ في هذه الصفحة."
        )
    }
}
