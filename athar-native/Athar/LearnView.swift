import SwiftUI

struct LearnView: View {
    @EnvironmentObject var store: AppStore
    @State private var query = ""
    @State private var category = "الكل"
    private let categories = ["الكل", "قرآن", "حديث", "سيرة", "فقه", "قصص"]

    private var lessons: [Lesson] {
        ContentStore.lessons.filter {
            (category == "الكل" || $0.category == category) &&
            (query.isEmpty || $0.title.contains(query) || $0.source.contains(query))
        }
    }
    private var books: [Book] {
        ContentStore.books.filter {
            (category == "الكل" || $0.category == category) &&
            (query.isEmpty || $0.title.contains(query) || $0.author.contains(query))
        }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("تعلّم").font(.largeTitle.weight(.bold)).foregroundColor(Theme.navy)
                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass").foregroundColor(Theme.muted)
                    TextField("ابحث في الدروس والكتب", text: $query)
                        .font(.body)
                }
                .padding(.horizontal, 16).frame(minHeight: 52)
                .atharCard()
                ChipRow(items: categories, selected: $category)
                Text("دروس موثقة · \(store.doneLessons.count) مكتمل من \(ContentStore.lessons.count)")
                    .font(.subheadline).foregroundColor(Theme.muted)
                ForEach(lessons) { lesson in
                    NavigationLink(value: "lesson:\(lesson.id)") {
                        lessonRow(lesson)
                    }
                }
                SectionTitle(title: "المكتبة")
                ForEach(books) { book in
                    NavigationLink(value: "book:\(book.id)") {
                        bookRow(book)
                    }
                }
                if lessons.isEmpty && books.isEmpty {
                    Text("لا نتائج مطابقة").foregroundColor(Theme.muted)
                        .frame(maxWidth: .infinity).padding(.vertical, 30)
                }
            }
            .padding(20).padding(.bottom, 140).atharColumn()
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationBarHidden(true)
    }

    private func lessonRow(_ lesson: Lesson) -> some View {
        let done = store.doneLessons.contains(lesson.id)
        return HStack(spacing: 14) {
            Image(systemName: done ? "checkmark.circle.fill" : "play.circle")
                .font(.title2).foregroundColor(done ? Theme.gold : Theme.periwinkle)
                .frame(width: 48, height: 48)
                .background(Theme.lavender).clipShape(Circle())
            VStack(alignment: .leading, spacing: 4) {
                Text(lesson.title).font(.headline).foregroundColor(Theme.navy)
                    .multilineTextAlignment(.leading)
                Text("\(lesson.category) · \(lesson.source) · \(lesson.minutes) دقائق")
                    .font(.footnote).foregroundColor(Theme.muted)
                    .multilineTextAlignment(.leading)
            }
            Spacer()
            Image(systemName: "chevron.left").foregroundColor(Theme.muted)
        }
        .padding(16).atharCard()
    }

    private func bookRow(_ book: Book) -> some View {
        HStack(spacing: 14) {
            Image(systemName: "book.fill").foregroundColor(Theme.navy)
                .frame(width: 48, height: 48)
                .background(Theme.lavender).clipShape(Circle())
            VStack(alignment: .leading, spacing: 4) {
                Text(book.title).font(.headline).foregroundColor(Theme.navy)
                    .multilineTextAlignment(.leading)
                Text("\(book.author) · \(book.level)")
                    .font(.footnote).foregroundColor(Theme.muted)
            }
            Spacer()
            Image(systemName: "chevron.left").foregroundColor(Theme.muted)
        }
        .padding(16).atharCard()
    }
}

struct LessonReaderView: View {
    @EnvironmentObject var store: AppStore
    let id: String
    @State private var picked: Int? = nil
    private var lesson: Lesson? { ContentStore.lessons.first { $0.id == id } }

    var body: some View {
        ScrollView {
            if let lesson = lesson {
                VStack(alignment: .leading, spacing: 16) {
                    Text(lesson.title).font(.title.weight(.bold)).foregroundColor(Theme.navy)
                    Text("\(lesson.path) · \(lesson.level) · المصدر: \(lesson.source)")
                        .font(.subheadline).foregroundColor(Theme.muted)
                    VStack(alignment: .leading, spacing: 14) {
                        ForEach(Array(lesson.lines.enumerated()), id: \.offset) { _, line in
                            Text(line)
                                .font(.system(size: 19 * store.fontScale))
                                .lineSpacing(8).foregroundColor(Theme.navyDeep)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                    .padding(20).atharCard()
                    if let quiz = lesson.quiz {
                        VStack(alignment: .leading, spacing: 12) {
                            SectionTitle(title: "اختبر فهمك")
                            Text(quiz.q).font(.headline).foregroundColor(Theme.navy)
                            ForEach(Array(quiz.opts.enumerated()), id: \.offset) { i, opt in
                                Button {
                                    picked = i
                                    if i == quiz.a { Haptics.success() } else { Haptics.tap() }
                                } label: {
                                    HStack {
                                        Text(opt).foregroundColor(Theme.navy)
                                        Spacer()
                                        if picked == i {
                                            Image(systemName: i == quiz.a
                                                  ? "checkmark.circle.fill" : "xmark.circle.fill")
                                                .foregroundColor(i == quiz.a ? .green : .red)
                                        }
                                    }
                                    .padding(.horizontal, 16).frame(minHeight: 52)
                                    .background(picked == i ? Theme.lavender : Theme.card)
                                    .clipShape(RoundedRectangle(cornerRadius: 14))
                                }
                            }
                        }
                        .padding(18).atharCard()
                    }
                    Button {
                        if !store.doneLessons.contains(lesson.id) {
                            store.doneLessons.append(lesson.id)
                        }
                        store.toggleWirdIfNeeded("lesson")
                        Haptics.success()
                    } label: {
                        Text(store.doneLessons.contains(lesson.id) ? "أُكمل الدرس ✓" : "أنهيت الدرس")
                            .font(.headline)
                            .frame(maxWidth: .infinity, minHeight: 54)
                            .background(Theme.navy).foregroundColor(.white)
                            .clipShape(Capsule())
                    }
                }
                .padding(20).atharColumn()
            }
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("درس")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct BookReaderView: View {
    let id: String
    private var book: Book? { ContentStore.books.first { $0.id == id } }
    var body: some View {
        ScrollView {
            if let book = book {
                VStack(alignment: .leading, spacing: 16) {
                    Text(book.title).font(.title.weight(.bold)).foregroundColor(Theme.navy)
                    Text("\(book.author) · \(book.level)")
                        .font(.subheadline).foregroundColor(Theme.muted)
                    infoCard("لماذا تقرأه؟", book.why)
                    infoCard("خطة القراءة", book.plan)
                    infoCard("مختارات منه", book.picks)
                    infoCard("سؤال للتأمل", book.question)
                    Text("الكتاب الكامل في مكتبة أَثَر على الموقع؛ هنا بطاقة تعريف وخطة قراءة.")
                        .font(.footnote).foregroundColor(Theme.muted)
                }
                .padding(20).atharColumn()
            }
        }
        .background(Theme.background.ignoresSafeArea())
        .navigationTitle("المكتبة")
        .navigationBarTitleDisplayMode(.inline)
    }
    private func infoCard(_ title: String, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            SectionTitle(title: title)
            Text(text).font(.body).lineSpacing(6).foregroundColor(Theme.navyDeep)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(18).atharCard()
    }
}

extension AppStore {
    func toggleWirdIfNeeded(_ id: String) {
        if !wirdIsDone(id) { toggleWird(id) }
    }
}
