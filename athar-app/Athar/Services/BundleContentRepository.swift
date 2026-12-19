import Foundation

/// Phase 0 concrete repository: reads bundled JSON only. No network content.
struct BundleContentRepository: ContentRepository {
    var contentVersion: Int { 1 }

    func loadJSON<T: Decodable>(_ type: T.Type, resource: String) throws -> T {
        guard let url = Bundle.main.url(forResource: resource, withExtension: "json") else {
            throw ContentError.resourceMissing(resource)
        }
        let data = try Data(contentsOf: url)
        return try JSONDecoder().decode(T.self, from: data)
    }
}
