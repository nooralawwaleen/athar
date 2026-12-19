import Foundation
import SwiftUI

struct DuaEntry: Codable, Identifiable {
    var id = UUID()
    var title: String
    var text: String
    var date = Date()
}

/// All on-device state. Persisted in UserDefaults; nothing leaves the device.
final class AppStore: ObservableObject {
    @Published var userName: String { didSet { save(userName, "name") } }
    @Published var characterID: String { didSet { save(characterID, "character") } }
    @Published var glass: String { didSet { save(glass, "glass") } } // خفيف/متوسط/قوي
    @Published var fontScale: Double { didSet { save(fontScale, "fontScale") } }
    @Published var notificationsOn: Bool { didSet { save(notificationsOn, "notif") } }
    @Published var translationOn: Bool { didSet { save(translationOn, "translation") } }
    @Published var tafsirOn: Bool { didSet { save(tafsirOn, "tafsir") } }
    @Published var ramadanPreview: Bool { didSet { save(ramadanPreview, "ramadan") } }
    @Published var reciterID: String { didSet { save(reciterID, "reciter") } }
    @Published var mushafPage: Int { didSet { save(mushafPage, "mushafPage") } }
    @Published var bookmarks: [Int] { didSet { save(bookmarks, "bookmarks") } } // global ayah numbers
    @Published var doneLessons: [String] { didSet { save(doneLessons, "doneLessons") } }
    @Published var wirdDone: [String: [String]] { didSet { save(wirdDone, "wird") } } // day -> task ids
    @Published var duas: [DuaEntry] { didSet { save(duas, "duas") } }
    @Published var tasbihTotal: Int { didSet { save(tasbihTotal, "tasbihTotal") } }

    private let d = UserDefaults.standard
    init() {
        userName = d.string(forKey: "name") ?? "سيد محسن"
        characterID = d.string(forKey: "character") ?? "explorer"
        glass = d.string(forKey: "glass") ?? "متوسط"
        fontScale = d.object(forKey: "fontScale") as? Double ?? 1.0
        notificationsOn = d.bool(forKey: "notif")
        translationOn = d.bool(forKey: "translation")
        tafsirOn = d.bool(forKey: "tafsir")
        ramadanPreview = d.bool(forKey: "ramadan")
        reciterID = d.string(forKey: "reciter") ?? "ar.alafasy"
        mushafPage = max(1, d.integer(forKey: "mushafPage"))
        bookmarks = d.array(forKey: "bookmarks") as? [Int] ?? []
        doneLessons = d.array(forKey: "doneLessons") as? [String] ?? []
        wirdDone = d.dictionary(forKey: "wird") as? [String: [String]] ?? [:]
        tasbihTotal = d.integer(forKey: "tasbihTotal")
        if let data = d.data(forKey: "duas"),
           let decoded = try? JSONDecoder().decode([DuaEntry].self, from: data) {
            duas = decoded
        } else { duas = [] }
    }
    private func save(_ v: Any, _ k: String) { d.set(v, forKey: k) }
    private func save(_ v: [DuaEntry], _ k: String) {
        if let data = try? JSONEncoder().encode(v) { d.set(data, forKey: k) }
    }

    static var todayKey: String {
        let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"; f.locale = Locale(identifier: "en_US_POSIX")
        return f.string(from: Date())
    }
    func toggleWird(_ id: String) {
        var list = wirdDone[Self.todayKey] ?? []
        if let i = list.firstIndex(of: id) { list.remove(at: i) } else { list.append(id) }
        wirdDone[Self.todayKey] = list
    }
    func wirdIsDone(_ id: String) -> Bool { (wirdDone[Self.todayKey] ?? []).contains(id) }
    var streak: Int {
        var count = 0; var day = Date()
        let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"; f.locale = Locale(identifier: "en_US_POSIX")
        if (wirdDone[f.string(from: day)] ?? []).isEmpty {
            day = Calendar.current.date(byAdding: .day, value: -1, to: day) ?? day
        }
        while !(wirdDone[f.string(from: day)] ?? []).isEmpty {
            count += 1
            day = Calendar.current.date(byAdding: .day, value: -1, to: day) ?? day
        }
        return count
    }
    func toggleBookmark(_ global: Int) {
        if let i = bookmarks.firstIndex(of: global) { bookmarks.remove(at: i) }
        else { bookmarks.append(global) }
    }
}

let wirdTasks: [(id: String, title: String, symbol: String)] = [
    ("fajr", "صلاة الفجر", "moon.stars"),
    ("morning", "أذكار الصباح", "sunrise"),
    ("quran", "ورد القرآن", "book.closed"),
    ("lesson", "درس اليوم", "books.vertical"),
    ("evening", "أذكار المساء", "sunset"),
    ("witr", "الوتر قبل النوم", "moon"),
]

let characterNames: [(id: String, name: String)] = [
    ("explorer", "مستكشف"), ("historian", "مؤرخ"), ("calligrapher", "خطاط"),
    ("traveller", "رحّالة"), ("astronomer-m", "عالم فلك"), ("librarian-m", "أمين مكتبة"),
    ("sailor", "بحّار"), ("explorer-f", "مستكشفة"), ("historian-f", "مؤرخة"),
    ("calligrapher-f", "خطاطة"), ("traveller-f", "رحّالة"), ("astronomer", "عالمة فلك"),
    ("librarian", "أمينة مكتبة"), ("sailor-f", "بحّارة"),
]
