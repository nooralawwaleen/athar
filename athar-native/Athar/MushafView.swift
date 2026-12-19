import SwiftUI

/// Natural printed Madinah mushaf: one page portrait, two pages landscape.
/// Swipe between pages. Sample data: Al-Fatiha, Al-Baqarah opening, Maryam.
struct MushafView: View {
    @State private var index = 0
    private var pages: [MushafPage] { QuranStore.pages }

    var body: some View {
        GeometryReader { geo in
            let landscape = geo.size.width > geo.size.height
            TabView(selection: $index) {
                ForEach(Array(pages.enumerated()), id: \.offset) { i, page in
                    Group {
                        if landscape, i + 1 < pages.count {
                            HStack(spacing: 0) {
                                PageView(page: pages[i + 1]) // left page (RTL book)
                                Rectangle().fill(Color.black.opacity(0.08)).frame(width: 1)
                                PageView(page: page)         // right page
                            }
                        } else {
                            PageView(page: page)
                        }
                    }
                    .tag(i)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            .onChange(of: index) { _ in Haptics.select() }
        }
        .background(Color.white.ignoresSafeArea())
    }
}

private struct PageView: View {
    let page: MushafPage
    @ScaledMetric(relativeTo: .body) private var ayahSize: CGFloat = 25

    var body: some View {
        VStack(spacing: 10) {
            HStack {
                Text("الجزء \(arabic(page.juz))")
                Spacer()
                Text(page.surahName)
                Spacer()
                Text("الحزب \(arabic(page.hizb))")
            }
            .font(.footnote).foregroundStyle(.secondary)

            if page.startsSurah {
                Text(page.surahName)
                    .font(.custom("ScheherazadeNew", size: 24))
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 8)
                    .background(Color.black)
                if page.surahNumber != 1 && page.surahNumber != 9 {
                    Text("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ")
                        .font(.custom("ScheherazadeNew", size: ayahSize))
                }
            }

            ScrollView(showsIndicators: false) {
                Text(pageText)
                    .font(.custom("ScheherazadeNew", size: ayahSize))
                    .lineSpacing(14)
                    .multilineTextAlignment(.trailing)
                    .frame(maxWidth: .infinity, alignment: .trailing)
            }

            Text(arabic(page.number))
                .font(.custom("ScheherazadeNew", size: 18))
                .foregroundStyle(.secondary)
        }
        .padding(.horizontal, 22).padding(.vertical, 14)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.white)
    }

    private var pageText: String {
        page.ayahs.map { ayah in
            var text = ayah.text
            // Basmala is printed in the band area, not repeated in ayah 1
            if ayah.numberInSurah == 1, page.surahNumber != 1 {
                text = text.replacingOccurrences(of: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", with: "")
                    .trimmingCharacters(in: .whitespaces)
            }
            return "\(text) ﴿\(arabic(ayah.numberInSurah))﴾"
        }.joined(separator: " ")
    }

    private func arabic(_ n: Int) -> String {
        let digits = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"]
        return String(n).map { digits[Int(String($0))!] }.joined()
    }
}
