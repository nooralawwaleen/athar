import SwiftUI
import AVFoundation
import CoreLocation

/// Qibla over live camera preview with bearing arrow (explicit permission only).
public struct QiblaCameraView: View {
    @StateObject private var location = LocationService()
    @State private var authorized = false
    public init() {}
    private var bearing: Double {
        let coord = location.currentCoordinate ?? PrayerCalculator.alAin
        return PrayerCalculator().qiblaBearing(from: coord)
    }
    public var body: some View {
        ZStack {
            if authorized {
                CameraPreview().ignoresSafeArea()
            } else {
                GlassBackground()
                VStack(spacing: 16) {
                    Image(systemName: "camera.fill").font(.largeTitle).foregroundStyle(AtharTheme.navy)
                    Text("قبلة بالكاميرا").font(AtharFont.title).foregroundStyle(AtharTheme.navy)
                    Text("نستخدم الكاميرا لعرض اتجاه القبلة فوق ما تراه. لا تُحفظ أي صورة.")
                        .font(AtharFont.caption).foregroundStyle(AtharTheme.muted)
                        .multilineTextAlignment(.center).padding(.horizontal, 32)
                    Button("تفعيل الكاميرا والموقع") {
                        location.requestWhenInUseAuthorization(); location.startUpdating()
                        AVCaptureDevice.requestAccess(for: .video) { granted in
                            DispatchQueue.main.async { authorized = granted }
                        }
                    }.buttonStyle(.borderedProminent).tint(AtharTheme.navy)
                }
            }
            if authorized {
                VStack {
                    Spacer()
                    VStack(spacing: 8) {
                        Image(systemName: "location.north.fill")
                            .font(.system(size: 44)).foregroundStyle(AtharTheme.gold)
                            .rotationEffect(.degrees(bearing - (location.headingDegrees ?? 0)))
                        Text("القبلة \(Int(bearing))°").font(AtharFont.headline).foregroundStyle(.white)
                        Text("حرّك الجهاز على شكل ٨ لمعايرة البوصلة").font(AtharFont.caption).foregroundStyle(.white.opacity(0.85))
                    }
                    .padding(20).background(.ultraThinMaterial).clipShape(RoundedRectangle(cornerRadius: 24))
                    .padding(.bottom, 110)
                }
            }
        }
        .navigationTitle("قبلة بالكاميرا").navigationBarTitleDisplayMode(.inline)
    }
}

struct CameraPreview: UIViewRepresentable {
    func makeUIView(context: Context) -> UIView {
        let view = UIView()
        let session = AVCaptureSession()
        guard let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back),
              let input = try? AVCaptureDeviceInput(device: device), session.canAddInput(input) else { return view }
        session.addInput(input)
        let layer = AVCaptureVideoPreviewLayer(session: session)
        layer.videoGravity = .resizeAspectFill
        layer.frame = UIScreen.main.bounds
        view.layer.addSublayer(layer)
        DispatchQueue.global(qos: .userInitiated).async { session.startRunning() }
        context.coordinator.session = session
        return view
    }
    func updateUIView(_ uiView: UIView, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator() }
    final class Coordinator { var session: AVCaptureSession? }
}
