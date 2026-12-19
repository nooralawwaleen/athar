import CoreLocation
import Foundation

/// CoreLocation wrapper implementing `LocationProviding`.
///
/// Permission is requested ONLY from an explicit user action
/// (`requestWhenInUseAuthorization()` / `startUpdating()` called from a
/// «استخدم موقعي» button) — never on init or app launch. Until the user
/// opts in, views fall back to Al Ain and label it as the default.
final class LocationService: NSObject, ObservableObject, LocationProviding {

    /// Last known device coordinate; nil until the user opts in and a fix arrives.
    @Published private(set) var currentCoordinate: Coordinate?

    /// Compass heading in degrees clockwise from true north
    /// (magnetic heading when true heading is unavailable). Nil when the
    /// device has no compass or heading updates have not started.
    @Published private(set) var headingDegrees: Double?

    /// Heading accuracy in degrees; negative means invalid / needs calibration.
    @Published private(set) var headingAccuracy: Double = -1

    @Published private(set) var authorizationStatus: CLAuthorizationStatus

    /// Arabic, user-facing error (denied permission, location failure…).
    @Published private(set) var errorMessage: String?

    private let manager = CLLocationManager()

    override init() {
        authorizationStatus = manager.authorizationStatus
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
        manager.distanceFilter = 50
        // Deliberately NO authorization request and NO updates here.
    }

    var isAuthorized: Bool {
        authorizationStatus == .authorizedWhenInUse || authorizationStatus == .authorizedAlways
    }

    var isDenied: Bool {
        authorizationStatus == .denied || authorizationStatus == .restricted
    }

    // MARK: - LocationProviding (explicit user action only)

    func requestWhenInUseAuthorization() {
        guard CLLocationManager.locationServicesEnabled() else {
            errorMessage = "خدمات الموقع غير مفعّلة على الجهاز."
            return
        }
        if authorizationStatus == .notDetermined {
            manager.requestWhenInUseAuthorization()
        }
    }

    /// Starts location + heading updates. Call only from an explicit
    /// «استخدم موقعي» tap; if permission is still undetermined this is
    /// the moment the system prompt appears.
    func startUpdating() {
        errorMessage = nil
        switch authorizationStatus {
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        case .denied, .restricted:
            errorMessage = "إذن الموقع مرفوض. فعّله من إعدادات الجهاز لاستخدام موقعك، أو تابع بموقع العين الافتراضي."
        default:
            break
        }
        manager.startUpdatingLocation()
        if CLLocationManager.headingAvailable() {
            manager.headingFilter = 1
            manager.startUpdatingHeading()
        }
    }

    func stopUpdating() {
        manager.stopUpdatingLocation()
        manager.stopUpdatingHeading()
    }
}

extension LocationService: CLLocationManagerDelegate {

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        let status = manager.authorizationStatus
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.authorizationStatus = status
            if self.isAuthorized {
                // The user just granted permission from our explicit
                // request, so starting updates now is expected.
                self.errorMessage = nil
                self.manager.startUpdatingLocation()
                if CLLocationManager.headingAvailable() {
                    self.manager.headingFilter = 1
                    self.manager.startUpdatingHeading()
                }
            } else if self.isDenied {
                self.errorMessage = "إذن الموقع مرفوض. فعّله من إعدادات الجهاز لاستخدام موقعك، أو تابع بموقع العين الافتراضي."
            }
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let location = locations.last else { return }
        let coordinate = Coordinate(
            latitude: location.coordinate.latitude,
            longitude: location.coordinate.longitude
        )
        DispatchQueue.main.async { [weak self] in
            self?.currentCoordinate = coordinate
            self?.errorMessage = nil
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        let heading = newHeading.trueHeading >= 0 ? newHeading.trueHeading : newHeading.magneticHeading
        let accuracy = newHeading.headingAccuracy
        DispatchQueue.main.async { [weak self] in
            self?.headingDegrees = heading >= 0 ? heading : nil
            self?.headingAccuracy = accuracy
        }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        // Transient "location unknown" errors resolve on their own.
        if let clError = error as? CLError, clError.code == .locationUnknown { return }
        DispatchQueue.main.async { [weak self] in
            self?.errorMessage = "تعذّر تحديد موقعك الآن. تابع بموقع العين الافتراضي أو حاول مجددًا."
        }
    }
}
