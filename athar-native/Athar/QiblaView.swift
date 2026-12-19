import SwiftUI
import CoreLocation

/// Live qibla compass. Bearing/distance computed from device location when
/// available, else Al Ain default (262.38°, 1660.5 km — verified).
final class LocationManager: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published var heading: Double? = nil
    @Published var location: CLLocationCoordinate2D? = nil
    @Published var denied = false
    @Published var authorization: CLAuthorizationStatus = .notDetermined
    private let manager = CLLocationManager()

    override init() {
        super.init()
        manager.delegate = self
        manager.headingFilter = 1
        authorization = manager.authorizationStatus
        denied = (authorization == .denied || authorization == .restricted)
    }
    private var isAuthorized: Bool {
        authorization == .authorizedWhenInUse || authorization == .authorizedAlways
    }
    /// Called when Qibla appears. Never prompts: updates start only if
    /// the user already granted location. Default stays Al Ain.
    func startIfAuthorized() {
        authorization = manager.authorizationStatus
        guard isAuthorized else { return }
        manager.startUpdatingLocation()
        if CLLocationManager.headingAvailable() { manager.startUpdatingHeading() }
    }
    /// The ONLY place authorization is requested: explicit tap on the
    /// location button inside Qibla. Never at launch or other screens,
    /// so no system dialog can surface over adhkar/journal/etc.
    func requestAndStart() {
        if authorization == .notDetermined {
            manager.requestWhenInUseAuthorization()
        } else {
            startIfAuthorized()
        }
    }
    func stop() {
        manager.stopUpdatingLocation()
        manager.stopUpdatingHeading()
    }
    func locationManager(_ m: CLLocationManager, didUpdateHeading h: CLHeading) {
        // trueHeading is orientation-independent; the dial rotation below
        // compensates device orientation so portrait/landscape agree.
        heading = h.trueHeading >= 0 ? h.trueHeading : h.magneticHeading
    }
    func locationManager(_ m: CLLocationManager, didUpdateLocations locs: [CLLocation]) {
        location = locs.last?.coordinate
    }
    func locationManager(_ m: CLLocationManager, didChangeAuthorization status: CLAuthorizationStatus) {
        authorization = status
        denied = (status == .denied || status == .restricted)
        if status == .authorizedWhenInUse || status == .authorizedAlways {
            m.startUpdatingLocation()
            if CLLocationManager.headingAvailable() { m.startUpdatingHeading() }
        }
    }
}

enum QiblaMath {
    static let kaaba = (lat: 21.4225, lon: 39.8262)
    static func bearing(from lat: Double, lon: Double) -> Double {
        let dLon = (kaaba.lon - lon) * .pi / 180
        let lat1 = lat * .pi / 180, lat2 = kaaba.lat * .pi / 180
        let y = sin(dLon) * cos(lat2)
        let x = cos(lat1) * sin(lat2) - sin(lat1) * cos(lat2) * cos(dLon)
        var deg = atan2(y, x) * 180 / .pi
        if deg < 0 { deg += 360 }
        return deg
    }
    static func distanceKm(from lat: Double, lon: Double) -> Double {
        let r = 6371.0
        let dLat = (kaaba.lat - lat) * .pi / 180
        let dLon = (kaaba.lon - lon) * .pi / 180
        let a = sin(dLat / 2) * sin(dLat / 2)
            + cos(lat * .pi / 180) * cos(kaaba.lat * .pi / 180)
            * sin(dLon / 2) * sin(dLon / 2)
        return r * 2 * atan2(sqrt(a), sqrt(1 - a))
    }
}

struct QiblaView: View {
    @StateObject private var loc = LocationManager()
    @Environment(\.verticalSizeClass) private var vSize

    private var lat: Double { loc.location?.latitude ?? PrayerCalculator.latitude }
    private var lon: Double { loc.location?.longitude ?? PrayerCalculator.longitude }
    private var bearing: Double { QiblaMath.bearing(from: lat, lon: lon) }
    private var distance: Double { QiblaMath.distanceKm(from: lat, lon: lon) }
    private var heading: Double { loc.heading ?? 0 }
    private var aligned: Bool {
        guard loc.heading != nil else { return false }
        var diff = abs(bearing - heading).truncatingRemainder(dividingBy: 360)
        if diff > 180 { diff = 360 - diff }
        return diff < 5
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 20) {
                Text("القبلة").font(.title.weight(.bold)).foregroundColor(Theme.navy)
                compass
                Text(loc.authorization == .notDetermined
                     ? "الاتجاه محسوب من العين افتراضيًا"
                     : loc.heading == nil
                     ? "حرّك الجهاز لمعايرة البوصلة"
                     : aligned ? "أنت باتجاه القبلة ✓" : "أدر الجهاز حتى يصطف المؤشر")
                    .font(.headline)
                    .foregroundColor(aligned ? .green : Theme.muted)
                statsCard
                if loc.authorization == .notDetermined {
                    Button {
                        loc.requestAndStart()
                    } label: {
                        Label("استخدم موقعي لدقة القبلة", systemImage: "location.fill")
                            .font(.headline)
                            .frame(maxWidth: .infinity, minHeight: 54)
                            .background(Theme.lavender).foregroundColor(Theme.navy)
                            .clipShape(Capsule())
                    }
                }
                if loc.denied {
                    Text("إذن الموقع مرفوض — تُعرض قيم العين الافتراضية. فعّل الموقع من الإعدادات لدقة موقعك.")
                        .font(.footnote).foregroundColor(Theme.muted)
                        .multilineTextAlignment(.center)
                }
                NavigationLink(value: "tasbih") {
                    Text("المسبحة").font(.headline)
                        .frame(maxWidth: .infinity, minHeight: 54)
                        .background(Theme.navy).foregroundColor(.white)
                        .clipShape(Capsule())
                }
            }
            .padding(22).atharColumn()
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("القبلة والتسبيح")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { loc.startIfAuthorized() }
        .onDisappear { loc.stop() }
        .onChange(of: aligned) { if $0 { Haptics.success() } }
    }

    private var compass: some View {
        let size: CGFloat = vSize == .compact ? 220 : 280
        return ZStack {
            Circle().fill(Theme.card)
                .shadow(color: Theme.navy.opacity(0.10), radius: 16, x: 0, y: 6)
            Circle().stroke(Theme.lavender, lineWidth: 2).padding(10)
            // Dial rotates against heading so N stays true in any orientation.
            ZStack {
                ForEach(0..<12, id: \.self) { i in
                    Capsule().fill(i == 0 ? Theme.gold : Theme.muted.opacity(0.4))
                        .frame(width: 3, height: i % 3 == 0 ? 16 : 9)
                        .offset(y: -(size / 2 - 26))
                        .rotationEffect(.degrees(Double(i) * 30))
                }
                Text("ش").font(.headline.weight(.bold)).foregroundColor(Theme.gold)
                    .offset(y: -(size / 2 - 52))
                // Kaaba marker at bearing on the dial
                VStack(spacing: 2) {
                    Image(systemName: "building.columns.fill")
                        .font(.footnote).foregroundColor(Theme.navy)
                    Text("الكعبة").font(.caption2.weight(.bold)).foregroundColor(Theme.navy)
                        .fixedSize()
                }
                .offset(y: -(size / 2 - 38))
                .rotationEffect(.degrees(bearing))
            }
            .rotationEffect(.degrees(-heading))
            .animation(.easeOut(duration: 0.15), value: heading)
            // Fixed device pointer at top
            Image(systemName: "arrowtriangle.up.fill")
                .foregroundColor(aligned ? .green : Theme.navy)
                .offset(y: -(size / 2 + 4))
            VStack(spacing: 2) {
                Text("\(Int(bearing.rounded()))°")
                    .font(.system(size: 40, weight: .bold, design: .rounded))
                    .foregroundColor(Theme.navy).monospacedDigit()
                Text(directionName(bearing)).font(.subheadline).foregroundColor(Theme.muted)
            }
        }
        .frame(width: size, height: size)
        .accessibilityLabel("اتجاه القبلة \(Int(bearing.rounded())) درجة")
    }

    private var statsCard: some View {
        HStack(spacing: 0) {
            stat("الاتجاه", "\(Int(bearing.rounded()))° من الشمال")
            Divider().frame(height: 44)
            stat("المسافة", "\(Int(distance.rounded())) كم")
            Divider().frame(height: 44)
            stat("الموقع", loc.location == nil ? "العين (افتراضي)" : "موقعك الحالي")
        }
        .padding(.vertical, 16).atharCard()
    }
    private func stat(_ label: String, _ value: String) -> some View {
        VStack(spacing: 4) {
            Text(label).font(.footnote).foregroundColor(Theme.muted)
            Text(value).font(.subheadline.weight(.bold)).foregroundColor(Theme.navy)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
    }
    private func directionName(_ deg: Double) -> String {
        let names = ["شمال", "شمال شرق", "شرق", "جنوب شرق",
                     "جنوب", "جنوب غرب", "غرب", "شمال غرب"]
        return names[Int((deg + 22.5) / 45) % 8]
    }
}
