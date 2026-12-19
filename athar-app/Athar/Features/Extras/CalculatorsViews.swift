import SwiftUI

// MARK: - Zakat & Faraid calculators
//
// Educational estimators only — NOT fatwa. Both screens carry a visible
// disclaimer and point the user to a qualified scholar for their case.

/// Parses user input accepting Western and Arabic-Indic digits,
/// thousands separators and either decimal mark.
private func calcParse(_ raw: String) -> Double {
    var normalized = ""
    for ch in raw {
        switch ch {
        case "٠": normalized.append("0")
        case "١": normalized.append("1")
        case "٢": normalized.append("2")
        case "٣": normalized.append("3")
        case "٤": normalized.append("4")
        case "٥": normalized.append("5")
        case "٦": normalized.append("6")
        case "٧": normalized.append("7")
        case "٨": normalized.append("8")
        case "٩": normalized.append("9")
        case ",", "٬", " ", "_": continue
        case "٫": normalized.append(".")
        default: normalized.append(ch)
        }
    }
    return max(0, Double(normalized) ?? 0)
}

private func calcMoney(_ value: Double) -> String {
    let f = NumberFormatter()
    f.numberStyle = .decimal
    f.locale = Locale(identifier: "ar")
    f.maximumFractionDigits = 2
    f.minimumFractionDigits = value.truncatingRemainder(dividingBy: 1) == 0 ? 0 : 2
    return f.string(from: NSNumber(value: value)) ?? "\(value)"
}

private struct CalcField: View {
    let title: String
    let hint: String
    @Binding var text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
            TextField(hint, text: $text)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .keyboardType(.decimalPad)
                .padding(12)
                .background(AtharTheme.lavender.opacity(0.45))
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        }
    }
}

private struct CalcDisclaimer: View {
    let text: String
    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: "exclamationmark.triangle.fill")
                .foregroundStyle(AtharTheme.gold)
            Text(text)
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.muted)
                .lineSpacing(4)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(AtharTheme.lavender.opacity(0.4))
        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
    }
}

// MARK: - Zakat

public struct ZakatView: View {
    public init() {}

    @State private var cash: String = ""
    @State private var goldGrams: String = ""
    @State private var goldPrice: String = ""
    @State private var silverGrams: String = ""
    @State private var silverPrice: String = ""
    @State private var tradeGoods: String = ""
    @State private var debts: String = ""
    @State private var nisabBasis: String = "الذهب"
    @State private var hawlComplete: Bool = true

    private var goldValue: Double { calcParse(goldGrams) * calcParse(goldPrice) }
    private var silverValue: Double { calcParse(silverGrams) * calcParse(silverPrice) }

    /// Nisab: 85 g of gold, or 595 g of silver, at today's price.
    private var nisabValue: Double {
        nisabBasis == "الذهب"
            ? 85 * calcParse(goldPrice)
            : 595 * calcParse(silverPrice)
    }

    private var zakatable: Double {
        max(0, calcParse(cash) + goldValue + silverValue
            + calcParse(tradeGoods) - calcParse(debts))
    }

    private var reachesNisab: Bool {
        nisabValue > 0 && zakatable >= nisabValue
    }

    private var zakatDue: Double {
        (reachesNisab && hawlComplete) ? zakatable * 0.025 : 0
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("حاسبة الزكاة")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)
                    Text("زكاة المال والذهب والفضة وعروض التجارة — ربع العشر (2.5٪)")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }

                inputsCard
                resultCard
                notesCard

                CalcDisclaimer(text: "هذه الحاسبة تقديرية تعليمية وليست فتوى. أحكام الزكاة تختلف باختلاف نوع المال وحال صاحبه (حليّ الاستعمال، الديون، الأسهم، العقار…)، فاعرض حالتك على عالم موثوق قبل الإخراج.")
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
        .scrollDismissesKeyboard(.interactively)
    }

    private var inputsCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("أموالك الزكوية")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)

            CalcField(title: "النقود وما في حكمها (حسابات، مدخرات)",
                      hint: "0", text: $cash)

            HStack(alignment: .top, spacing: 12) {
                CalcField(title: "الذهب (غرام)", hint: "0", text: $goldGrams)
                CalcField(title: "سعر غرام الذهب اليوم", hint: "0", text: $goldPrice)
            }
            if goldValue > 0 {
                Text("قيمة الذهب: \(calcMoney(goldValue))")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }

            HStack(alignment: .top, spacing: 12) {
                CalcField(title: "الفضة (غرام)", hint: "0", text: $silverGrams)
                CalcField(title: "سعر غرام الفضة اليوم", hint: "0", text: $silverPrice)
            }
            if silverValue > 0 {
                Text("قيمة الفضة: \(calcMoney(silverValue))")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }

            CalcField(title: "عروض التجارة (قيمة البضاعة المعدّة للبيع)",
                      hint: "0", text: $tradeGoods)
            CalcField(title: "ديون عليك تُخصم (حسب قول من يرى الخصم)",
                      hint: "0", text: $debts)

            VStack(alignment: .leading, spacing: 8) {
                Text("تقدير النصاب بـ")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                Picker("تقدير النصاب", selection: $nisabBasis) {
                    Text("الذهب (85 غرامًا)").tag("الذهب")
                    Text("الفضة (595 غرامًا)").tag("الفضة")
                }
                .pickerStyle(.segmented)
                .tint(AtharTheme.navy)
                Text("كثير من أهل العلم المعاصرين يقدّرون نصاب النقود بالفضة لأنه أنفع للفقير، وآخرون بالذهب — اختر ما تطمئن إليه أو اسأل عالمًا.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }

            Toggle("مرّ حول كامل على المال وهو بالغ النصاب", isOn: $hawlComplete)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .tint(AtharTheme.navy)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private var resultCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Label("النتيجة", systemImage: "scalemass.fill")
                .font(AtharFont.caption)
                .foregroundStyle(AtharTheme.gold)

            resultRow(title: "إجمالي المال الزكوي", value: calcMoney(zakatable))
            resultRow(title: "النصاب (\(nisabBasis))",
                      value: nisabValue > 0 ? calcMoney(nisabValue) : "أدخل سعر الغرام")

            if nisabValue <= 0 {
                Text("أدخل سعر غرام \(nisabBasis) اليوم لحساب النصاب.")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.lavender)
            } else if !reachesNisab {
                Text("مالك دون النصاب — لا زكاة عليك فيه الآن. ينقصك \(calcMoney(nisabValue - zakatable)) لبلوغ النصاب.")
                    .font(AtharFont.body)
                    .foregroundStyle(.white)
                    .lineSpacing(5)
            } else if !hawlComplete {
                Text("مالك بالغ النصاب، لكن لم يمرّ عليه الحول بعد — تجب الزكاة عند تمام الحول إن بقي بالغًا النصاب.")
                    .font(AtharFont.body)
                    .foregroundStyle(.white)
                    .lineSpacing(5)
            } else {
                Text("الزكاة المستحقة (2.5٪)")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.lavender)
                Text(calcMoney(zakatDue))
                    .font(AtharFont.largeTitle)
                    .foregroundStyle(.white)
                Text("بنفس عملة المبالغ التي أدخلتها.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.lavender)
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            LinearGradient(colors: [AtharTheme.navy, AtharTheme.navyDeep],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
        )
        .clipShape(RoundedRectangle(cornerRadius: AtharTheme.radius, style: .continuous))
    }

    private func resultRow(title: String, value: String) -> some View {
        HStack {
            Text(title)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.lavender)
            Spacer()
            Text(value)
                .font(AtharFont.headline)
                .foregroundStyle(.white)
        }
    }

    private var notesCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("أصول الحساب")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)
            Text("• النصاب: 85 غرامًا من الذهب أو 595 غرامًا من الفضة.")
            Text("• المقدار الواجب: ربع العشر، أي 2.5٪ من المال الزكوي.")
            Text("• شرط الحول: مرور سنة قمرية على بلوغ النصاب في النقود والذهب والفضة والتجارة.")
            Text("• لا زكاة في بيت السكنى والسيارة الشخصية وأثاث المنزل.")
            Text("• زكاة الزروع والثمار والأنعام والركاز لها أنصبة ومقادير أخرى لا تشملها هذه الحاسبة.")
        }
        .font(AtharFont.body)
        .foregroundStyle(AtharTheme.navyDeep)
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }
}

// MARK: - Faraid (simplified inheritance)

private struct FaraidShare: Identifiable {
    let id: String
    let heir: String
    let fractionText: String
    let fraction: Double   // of the whole estate, after awl/radd
}

public struct FaraidView: View {
    public init() {}

    @State private var estate: String = ""
    @State private var spouse: String = "لا يوجد"   // لا يوجد / زوج / زوجة
    @State private var sons: Int = 0
    @State private var daughters: Int = 0
    @State private var fatherAlive: Bool = false
    @State private var motherAlive: Bool = false

    private var estateValue: Double { calcParse(estate) }
    private var hasChildren: Bool { sons > 0 || daughters > 0 }

    /// Simplified common-case division: spouse, sons, daughters, father,
    /// mother only. Handles awl (proportional reduction) and radd
    /// (return of surplus to non-spouse fixed heirs) in the simple forms.
    private var computation: (shares: [FaraidShare], note: String?) {
        var fixed: [(id: String, heir: String, text: String, value: Double, isSpouse: Bool)] = []
        var note: String?

        // Spouse
        if spouse == "زوج" {
            fixed.append(("husband", "الزوج",
                          hasChildren ? "الربع لوجود الفرع الوارث" : "النصف لعدم وجود فرع وارث",
                          hasChildren ? 0.25 : 0.5, true))
        } else if spouse == "زوجة" {
            fixed.append(("wife", "الزوجة",
                          hasChildren ? "الثمن لوجود الفرع الوارث" : "الربع لعدم وجود فرع وارث",
                          hasChildren ? 0.125 : 0.25, true))
        }

        // Mother (siblings not modelled — see disclaimer).
        // Umariyya case (spouse + mother + father, no children): mother
        // takes a third of the remainder after the spouse, per the
        // majority / Umar's ruling.
        if motherAlive {
            if hasChildren {
                fixed.append(("mother", "الأم", "السدس لوجود الفرع الوارث",
                              1.0 / 6.0, false))
            } else if spouse != "لا يوجد" && fatherAlive {
                let spouseShare = spouse == "زوج" ? 0.5 : 0.25
                fixed.append(("mother", "الأم",
                              "ثلث الباقي بعد نصيب الزوج (المسألة العمرية)",
                              (1.0 - spouseShare) / 3.0, false))
            } else {
                fixed.append(("mother", "الأم", "الثلث", 1.0 / 3.0, false))
            }
        }

        // Father: sixth with children; residuary otherwise / additionally.
        var fatherFixed: Double = 0
        if fatherAlive && hasChildren {
            fatherFixed = 1.0 / 6.0
        }

        // Daughters without sons: fixed share.
        var daughtersFixed: Double = 0
        if sons == 0 && daughters == 1 {
            daughtersFixed = 0.5
        } else if sons == 0 && daughters >= 2 {
            daughtersFixed = 2.0 / 3.0
        }

        let fixedTotal = fixed.reduce(0) { $0 + $1.value } + fatherFixed + daughtersFixed
        var shares: [FaraidShare] = []

        // Residuary heirs: sons (+ daughters with them 2:1), else father.
        let hasResiduary = sons > 0 || fatherAlive
        var residue = 1.0 - fixedTotal

        if fixedTotal > 1 {
            // Awl: everyone is reduced proportionally, residue is zero.
            note = "المسألة عائلة: مجموع الفروض تجاوز التركة، فخُفّضت الأنصبة بالتناسب (العول)."
            let scale = 1.0 / fixedTotal
            for item in fixed {
                shares.append(.init(id: item.id, heir: item.heir,
                                    fractionText: item.text,
                                    fraction: item.value * scale))
            }
            if fatherFixed > 0 {
                shares.append(.init(id: "father", heir: "الأب",
                                    fractionText: "السدس (بعد العول)",
                                    fraction: fatherFixed * scale))
            }
            if daughtersFixed > 0 {
                shares.append(.init(id: "daughters", heir: daughters == 1 ? "البنت" : "البنات مجتمعات",
                                    fractionText: (daughters == 1 ? "النصف" : "الثلثان") + " (بعد العول)",
                                    fraction: daughtersFixed * scale))
            }
            return (shares, note)
        }

        for item in fixed {
            shares.append(.init(id: item.id, heir: item.heir,
                                fractionText: item.text, fraction: item.value))
        }

        if sons > 0 {
            // Children take the residue, male : female = 2 : 1.
            let units = Double(sons * 2 + daughters)
            if residue > 0 {
                shares.append(.init(id: "sons", heir: sons == 1 ? "الابن" : "الأبناء مجتمعين",
                                    fractionText: "الباقي تعصيبًا (للذكر مثل حظ الأنثيين)",
                                    fraction: residue * Double(sons * 2) / units))
                if daughters > 0 {
                    shares.append(.init(id: "daughters", heir: daughters == 1 ? "البنت" : "البنات مجتمعات",
                                        fractionText: "مع الأبناء تعصيبًا (للذكر مثل حظ الأنثيين)",
                                        fraction: residue * Double(daughters) / units))
                }
            }
            if fatherAlive {
                shares.append(.init(id: "father", heir: "الأب",
                                    fractionText: "السدس لوجود الابن",
                                    fraction: fatherFixed))
            }
        } else {
            if daughtersFixed > 0 {
                shares.append(.init(id: "daughters", heir: daughters == 1 ? "البنت" : "البنات مجتمعات",
                                    fractionText: daughters == 1 ? "النصف" : "الثلثان",
                                    fraction: daughtersFixed))
            }
            if fatherAlive {
                // Sixth (with daughters) + residue, or residue alone.
                let fatherTotal = fatherFixed + max(0, residue)
                shares.append(.init(id: "father", heir: "الأب",
                                    fractionText: hasChildren
                                        ? "السدس فرضًا والباقي تعصيبًا"
                                        : "الباقي تعصيبًا",
                                    fraction: fatherTotal))
                residue = 0
            }
        }

        if residue > 0.000_001 && !hasResiduary {
            // Radd: surplus returns to fixed heirs other than the spouse.
            let raddBase = shares.filter { $0.id != "husband" && $0.id != "wife" }
                .reduce(0) { $0 + $1.fraction }
            if raddBase > 0 {
                note = "بقي فائض لا عاصب له، فرُدّ على أصحاب الفروض (غير الزوجين) بنسبة فروضهم — وهو قول الجمهور."
                shares = shares.map { share in
                    guard share.id != "husband", share.id != "wife" else { return share }
                    return FaraidShare(id: share.id, heir: share.heir,
                                       fractionText: share.fractionText + " + ردّ",
                                       fraction: share.fraction
                                           + residue * share.fraction / raddBase)
                }
            } else {
                note = "بقي فائض لا وارث له في هذه الصورة المبسطة؛ يرجع في الحقيقة لذوي الأرحام أو بيت المال بحسب الحال — راجع عالمًا."
            }
        }
        return (shares, note)
    }

    public var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: AtharTheme.sectionSpacing) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("حاسبة المواريث")
                        .font(AtharFont.largeTitle)
                        .foregroundStyle(AtharTheme.navy)
                    Text("تقسيم مبسّط للصور الشائعة: الزوجان والأبناء والبنات والأب والأم")
                        .font(AtharFont.caption)
                        .foregroundStyle(AtharTheme.muted)
                }

                CalcDisclaimer(text: "هذه الحاسبة تعليمية مبسطة وليست فتوى ولا قسمة شرعية ملزمة. لا تشمل الإخوة والأخوات والأجداد والجدات وأبناء الأبناء وذوي الأرحام ولا اختلاف الأديان والموانع، والأم فيها على فرض عدم وجود إخوة. تُقدَّم على القسمة: تجهيز الميت، ثم قضاء ديونه، ثم تنفيذ وصيته في حدود الثلث. اعرض أي قسمة حقيقية على عالم أو محكمة مختصة.")

                inputsCard
                resultCard
            }
            .padding(.horizontal, AtharTheme.pagePadding)
            .padding(.top, 24)
            .padding(.bottom, 120)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(AtharTheme.background.ignoresSafeArea())
        .environment(\.layoutDirection, .rightToLeft)
        .scrollDismissesKeyboard(.interactively)
    }

    private var inputsCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("التركة والورثة")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)

            CalcField(title: "قيمة التركة الصافية بعد الديون والوصية",
                      hint: "0", text: $estate)

            VStack(alignment: .leading, spacing: 8) {
                Text("الزوج / الزوجة")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
                Picker("الزوج أو الزوجة", selection: $spouse) {
                    Text("لا يوجد").tag("لا يوجد")
                    Text("زوج").tag("زوج")
                    Text("زوجة").tag("زوجة")
                }
                .pickerStyle(.segmented)
                .tint(AtharTheme.navy)
                Text("إن تعددت الزوجات اشتركن في نصيب الزوجة بالتساوي.")
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.muted)
            }

            Stepper("عدد الأبناء: \(sons)", value: $sons, in: 0...20)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
            Stepper("عدد البنات: \(daughters)", value: $daughters, in: 0...20)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
            Toggle("الأب حي", isOn: $fatherAlive)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .tint(AtharTheme.navy)
            Toggle("الأم حية", isOn: $motherAlive)
                .font(AtharFont.body)
                .foregroundStyle(AtharTheme.navy)
                .tint(AtharTheme.navy)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }

    private var resultCard: some View {
        let result = computation
        return VStack(alignment: .leading, spacing: 14) {
            Text("الأنصبة التقديرية")
                .font(AtharFont.headline)
                .foregroundStyle(AtharTheme.navy)

            if result.shares.isEmpty {
                Text("أدخل الورثة لعرض التقسيم.")
                    .font(AtharFont.body)
                    .foregroundStyle(AtharTheme.muted)
            } else {
                ForEach(result.shares) { share in
                    HStack(alignment: .top, spacing: 12) {
                        VStack(alignment: .leading, spacing: 3) {
                            Text(share.heir)
                                .font(AtharFont.body)
                                .foregroundStyle(AtharTheme.navy)
                            Text(share.fractionText)
                                .font(AtharFont.caption)
                                .foregroundStyle(AtharTheme.muted)
                        }
                        Spacer()
                        VStack(alignment: .trailing, spacing: 3) {
                            Text(String(format: "%.2f٪", share.fraction * 100))
                                .font(AtharFont.headline)
                                .foregroundStyle(AtharTheme.gold)
                            if estateValue > 0 {
                                Text(calcMoney(estateValue * share.fraction))
                                    .font(AtharFont.caption)
                                    .foregroundStyle(AtharTheme.muted)
                            }
                        }
                    }
                    if share.id != result.shares.last?.id { Divider() }
                }

                if (sons > 1 || daughters > 1) && estateValue > 0 {
                    Divider()
                    if sons > 1, let sonsShare = result.shares.first(where: { $0.id == "sons" }) {
                        Text("نصيب الابن الواحد: \(calcMoney(estateValue * sonsShare.fraction / Double(sons)))")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                    }
                    if daughters > 1, let dShare = result.shares.first(where: { $0.id == "daughters" }) {
                        Text("نصيب البنت الواحدة: \(calcMoney(estateValue * dShare.fraction / Double(daughters)))")
                            .font(AtharFont.caption)
                            .foregroundStyle(AtharTheme.muted)
                    }
                }
            }

            if let note = result.note {
                Text(note)
                    .font(AtharFont.caption)
                    .foregroundStyle(AtharTheme.periwinkle)
                    .lineSpacing(4)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .atharCard()
    }
}
