import Foundation

struct Lesson: Decodable, Identifiable {
    struct Quiz: Decodable { let q: String; let opts: [String]; let a: Int }
    let id: String; let title: String; let category: String; let path: String
    let level: String; let source: String; let minutes: Int
    let lines: [String]; let quiz: Quiz?
}
struct Book: Decodable, Identifiable {
    let id: String; let title: String; let author: String; let level: String
    let why: String; let plan: String; let picks: String; let question: String; let shelf: String
    var category: String {
        switch shelf {
        case "hadith": return "حديث"
        case "seerah": return "سيرة"
        default: return "قصص"
        }
    }
}
struct AdhkarCategory: Decodable, Identifiable {
    struct Item: Decodable, Identifiable {
        let id: String; let title: String; let text: String; let source: String; let count: Int
    }
    let id: String; let title: String; let sub: String; let items: [Item]
}

enum ContentStore {
    static let lessons: [Lesson] = load("lessons") ?? []
    static let books: [Book] = load("books") ?? []
    static let adhkar: [AdhkarCategory] = load("adhkar") ?? []
    private static func load<T: Decodable>(_ name: String) -> T? {
        guard let url = Bundle.main.url(forResource: name, withExtension: "json"),
              let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(T.self, from: data)
    }
}
