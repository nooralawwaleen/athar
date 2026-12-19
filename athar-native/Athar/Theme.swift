import SwiftUI

/// FlutterFlow-approved design: light lavender-grey, white cards,
/// deep navy primary, periwinkle accents, restrained gold. Always light.
enum Theme {
    static let background = Color(red: 0.945, green: 0.949, blue: 0.976) // lavender-grey
    static let navy = Color(red: 0.039, green: 0.122, blue: 0.361)       // #0A1F5C
    static let navyDeep = Color(red: 0.027, green: 0.086, blue: 0.255)
    static let periwinkle = Color(red: 0.486, green: 0.549, blue: 0.855)
    static let lavender = Color(red: 0.867, green: 0.882, blue: 0.969)
    static let gold = Color(red: 0.788, green: 0.612, blue: 0.184)
    static let card = Color.white
    static let muted = Color(red: 0.40, green: 0.44, blue: 0.55)
    static let radius: CGFloat = 20
}

extension View {
    func atharCard() -> some View {
        self.background(Theme.card)
            .clipShape(RoundedRectangle(cornerRadius: Theme.radius, style: .continuous))
            .shadow(color: Theme.navy.opacity(0.07), radius: 14, x: 0, y: 5)
    }
    /// Content column capped on iPad and explicitly centered.
    /// Spacers on both sides guarantee centering in RTL too, where a
    /// plain maxWidth frame can leave the column stuck to one side.
    func atharColumn() -> some View {
        HStack(spacing: 0) {
            Spacer(minLength: 0)
            self.frame(maxWidth: 760, alignment: .center)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, alignment: .center)
    }
}

enum Haptics {
    static func tap() { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
    static func select() { UISelectionFeedbackGenerator().selectionChanged() }
    static func success() { UINotificationFeedbackGenerator().notificationOccurred(.success) }
}

struct SectionTitle: View {
    let title: String
    var body: some View {
        HStack(spacing: 8) {
            Capsule().fill(Theme.gold).frame(width: 22, height: 4)
            Text(title).font(.headline).foregroundColor(Theme.navy)
            Spacer()
        }
    }
}

struct ChipRow: View {
    let items: [String]
    @Binding var selected: String
    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(items, id: \.self) { item in
                    Button(item) { selected = item; Haptics.select() }
                        .font(.subheadline.weight(.semibold))
                        .padding(.horizontal, 16).frame(minHeight: 44)
                        .background(selected == item ? Theme.navy : Theme.card)
                        .foregroundColor(selected == item ? .white : Theme.navy)
                        .clipShape(Capsule())
                        .shadow(color: Theme.navy.opacity(0.06), radius: 6, x: 0, y: 2)
                }
            }.padding(.vertical, 4)
        }
    }
}
