import CoreLocation
import MapKit
import SwiftUI

/// Qibla compass: live dial rotating with the device heading, qibla
/// marker, bearing + distance to the Kaaba, haptic on alignment, and a
/// map with the great-circle line from the user to Makkah.
/// Defaults to Al Ain (262°, labelled) until the user taps «استخدم موقعي».
/// The dial and map are forced LTR so geography is never mirrored by RTL.
public struct QiblaView: View {

    @StateObject private var location: LocationService
    @Environment(\.dismiss) private var dismiss

    @AppStorage("athar.prayer.latitude") private var storedLatitude = PrayerCalculator.alAin.latitude
    @AppStorage("athar.prayer.longitude") private var storedLongitude = PrayerCalculator.alAin.longitude
    @AppStorage("athar.prayer.usingDeviceLocation") private var usingDeviceLocation = false

    @State private var camera: MapCameraPosition = .automatic

    private let calculator = PrayerCalculator()

    public init(location: LocationService? = nil) {
        _location = StateObject(wrappedValue: location ?? LocationService())
    }

    // MARK: - Derived state

    private var coordinate: Coordinate {
        if usingDeviceLocation, let current = location.currentCoordinate {
            return current
        }
        return Coordinate(latitude: storedLatitude, longitude: storedLongitude)
    }

    private var isDefaultLocation: Bool { !usingDeviceLocation }

    private var bearing: Double { calculator.qiblaBearing(from: coordinate) }
    private var distanceKm: Double { calculator.distanceToKaabaKm(from: coordinate) }
    private var heading: Double? { location.headingDegrees }

    /// Signed smallest angle from current heading to the qibla (-180...180).
    private var angleToQibla: Double? {
        guard let heading else { return nil }
        var diff = (bearing - heading).truncatingRemainder(dividingBy: 360)
        if diff > 180 { diff -= 360 }
        if diff < -180 { diff += 360 }
        return diff
    }

    private var isAligned: Bool {
        guard let angleToQibla else { return false }
        return abs(angleToQibla) <= 3
    }

    // MARK: - Body

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                header
                compass
                infoCard
                mapCard
                calibrationNote
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 16)
            .padding(.bottom, 40)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background)
        .sensoryFeedback(.success, trigger: isAligned) { _, aligned in aligned }
        .onAppear { updateCamera() }
        .onChange(of: location.currentCoordinate) { _, newValue in
            guard let newValue else { return }
            storedLatitude = newValue.latitude
            storedLongitude = newValue.longitude
            usingDeviceLocation = true
            updateCamera()
        }
    }

    // MARK: - Sections

    private var header: some View {
        HStack(alignment: .top) {
            VStack(alignment: .leading, spacing: 6) {
                Text("اتجاه القبلة")
                    .font(AtharFont.largeTitle)
                    .foregroundStyle(AtharTheme.navy)
                Text(isDefaultLocation ? "العين (الموقع الافتراضي)" : "موقعك الحالي")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }
            Spacer()
            Button("إغلاق") { dismiss() }
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
        }
    }

    private var compass: some View {
        VStack(spacing: 14) {
            ZStack {
                Circle()
                    .fill(AtharTheme.card)
                    .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
                Circle()
                    .stroke(isAligned ? AtharTheme.gold : AtharTheme.lavender, lineWidth: isAligned ? 5 : 2)
                    .padding(6)

                // Rotating dial: ticks + cardinal points turn against heading.
                ZStack {
                    ForEach(0..<24, id: \.self) { tick in
                        let angle = Double(tick) * 15
                        Capsule()
                            .fill(tick % 6 == 0 ? AtharTheme.navy : AtharTheme.periwinkle)
                            .frame(width: tick % 6 == 0 ? 3 : 2, height: tick % 6 == 0 ? 16 : 9)
                            .offset(y: -118)
                            .rotationEffect(.degrees(angle))
                    }
                    cardinalLabel("ش", angle: 0)
                    cardinalLabel("ق", angle: 90)
                    cardinalLabel("ج", angle: 180)
                    cardinalLabel("غ", angle: 270)
                }
                .rotationEffect(.degrees(-(heading ?? 0)))
                .animation(.easeOut(duration: 0.15), value: heading ?? 0)

                // Qibla marker at its bearing relative to current heading.
                qiblaMarker
                    .offset(markerOffset(radius: 92))
                    .animation(.easeOut(duration: 0.15), value: heading ?? 0)

                // Fixed pointer at the top = direction the device faces.
                Image(systemName: "arrowtriangle.down.fill")
                    .font(.system(size: 18))
                    .foregroundStyle(isAligned ? AtharTheme.gold : AtharTheme.navy)
                    .offset(y: -140)

                VStack(spacing: 2) {
                    Text("\(Int(bearing.rounded()))°")
                        .font(.system(size: 34, weight: .bold))
                        .foregroundStyle(AtharTheme.navy)
                        .monospacedDigit()
                    Text(isAligned ? "أنت باتجاه القبلة" : "اتجاه القبلة")
                        .font(AtharFont.caption)
                        .foregroundStyle(isAligned ? AtharTheme.gold : AtharTheme.muted)
                }
            }
            .frame(width: 300, height: 300)
            .frame(maxWidth: .infinity)
            // Geography must not mirror under RTL.
            .environment(\.layoutDirection, .leftToRight)

            if heading == nil {
                Text("البوصلة غير متاحة بعد — اضغط «استخدم موقعي» وحرّك الجهاز، أو وجّه نفسك نحو \(Int(bearing.rounded()))° من الشمال.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                    .multilineTextAlignment(.center)
            } else if let angleToQibla, !isAligned {
                Text(angleToQibla > 0
                     ? "أدر الجهاز يمينًا \(Int(abs(angleToQibla).rounded()))°"
                     : "أدر الجهاز يسارًا \(Int(abs(angleToQibla).rounded()))°")
                    .font(AtharFont.headline)
                    .foregroundStyle(AtharTheme.navy)
            }

            Button {
                location.startUpdating()
            } label: {
                Label("استخدم موقعي", systemImage: "location.fill")
                    .font(AtharFont.headline)
                    .foregroundStyle(Color.white)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .background(AtharTheme.navy)
                    .clipShape(Capsule())
            }
            .buttonStyle(.plain)

            if let error = location.errorMessage {
                Text(error)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                    .multilineTextAlignment(.center)
            }
        }
        .frame(maxWidth: .infinity)
    }

    private func cardinalLabel(_ text: String, angle: Double) -> some View {
        Text(text)
            .font(.system(size: 15, weight: .bold))
            .foregroundStyle(angle == 0 ? AtharTheme.gold : AtharTheme.muted)
            .offset(y: -92)
            .rotationEffect(.degrees(angle))
    }

    private var qiblaMarker: some View {
        VStack(spacing: 1) {
            Image(systemName: "location.north.fill")
                .font(.system(size: 20))
                .foregroundStyle(AtharTheme.gold)
            Text("القبلة")
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(AtharTheme.navy)
        }
        .padding(6)
        .background(AtharTheme.lavender.opacity(0.85))
        .clipShape(Capsule())
    }

    /// Marker position: bearing relative to heading, 0° = top of dial.
    private func markerOffset(radius: CGFloat) -> CGSize {
        let relative = (angleToQibla ?? bearing) * .pi / 180
        return CGSize(
            width: radius * CGFloat(sin(relative)),
            height: -radius * CGFloat(cos(relative))
        )
    }

    private var infoCard: some View {
        HStack(spacing: 12) {
            infoItem(title: "الاتجاه", value: "\(Int(bearing.rounded()))°")
            infoItem(title: "المسافة إلى مكة", value: "\(Int(distanceKm.rounded())) كم")
            infoItem(
                title: "اتجاه الجهاز",
                value: heading.map { "\(Int($0.rounded()))°" } ?? "—"
            )
        }
        .padding(18)
        .frame(maxWidth: .infinity)
        .atharCard()
    }

    private func infoItem(title: String, value: String) -> some View {
        VStack(spacing: 4) {
            Text(value)
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
                .monospacedDigit()
            Text(title)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
        }
        .frame(maxWidth: .infinity)
    }

    private var mapCard: some View {
        let user = CLLocationCoordinate2D(latitude: coordinate.latitude, longitude: coordinate.longitude)
        let kaaba = CLLocationCoordinate2D(
            latitude: PrayerCalculator.kaaba.latitude,
            longitude: PrayerCalculator.kaaba.longitude
        )
        return Map(position: $camera) {
            Marker(isDefaultLocation ? "العين" : "موقعك", coordinate: user)
                .tint(AtharTheme.navy)
            Marker("مكة المكرمة", coordinate: kaaba)
                .tint(AtharTheme.gold)
            MapPolyline(coordinates: [user, kaaba])
                .stroke(AtharTheme.gold, lineWidth: 3)
        }
        .mapStyle(.standard)
        .frame(height: 280)
        .frame(maxWidth: .infinity)
        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
        .shadow(color: AtharTheme.cardShadow, radius: 14, x: 0, y: 5)
        .environment(\.layoutDirection, .leftToRight)
    }

    private var calibrationNote: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("معايرة البوصلة")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            Text("إذا بدا الاتجاه غير دقيق، حرّك الجهاز على شكل رقم ٨ بعيدًا عن المعادن والمغناطيس، وضع الهاتف مستويًا. الاتجاه محسوب من الشمال الحقيقي.")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            if heading != nil, location.headingAccuracy < 0 || location.headingAccuracy > 20 {
                Text("دقة البوصلة الحالية منخفضة — المعايرة موصى بها.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.gold)
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    // MARK: - Map camera

    private func updateCamera() {
        let kaaba = PrayerCalculator.kaaba
        let center = CLLocationCoordinate2D(
            latitude: (coordinate.latitude + kaaba.latitude) / 2,
            longitude: (coordinate.longitude + kaaba.longitude) / 2
        )
        let span = MKCoordinateSpan(
            latitudeDelta: max(4, abs(coordinate.latitude - kaaba.latitude) * 1.6),
            longitudeDelta: max(4, abs(coordinate.longitude - kaaba.longitude) * 1.6)
        )
        camera = .region(MKCoordinateRegion(center: center, span: span))
    }
}
