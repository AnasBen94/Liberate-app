import ExpoModulesCore
import SwiftUI

// Barre d'onglets de Liberate, dessinée en SwiftUI comme dans les grandes applis iOS.
// - iOS 26 et plus (Xcode 26) : vrai Liquid Glass. Une pilule en verre interactif (.glassEffect), et une goutte
//   de verre plus claire sous l'onglet actif, qui s'étire d'un onglet à l'autre (glassEffectID).
// - Avant : pilule en .ultraThinMaterial, pastille qui glisse (matchedGeometryEffect).
// La navigation reste côté React Native : la barre envoie seulement l'index touché (onSelect).

struct TabItemRecord: Record {
  @Field var key: String = ""
  @Field var label: String = ""
  @Field var symbol: String = "circle"
}

struct TabItemData: Identifiable, Equatable {
  let id: String
  let label: String
  let symbol: String
}

final class TabBarModel: ObservableObject {
  @Published var items: [TabItemData] = []
  @Published var selected: Int = 0
  @Published var tint: Color = Color(red: 124 / 255, green: 57 / 255, blue: 214 / 255)
  @Published var ink: Color = Color(red: 30 / 255, green: 31 / 255, blue: 34 / 255)
  var onSelect: ((Int) -> Void)?
}

private let springy = Animation.spring(response: 0.38, dampingFraction: 0.78)

struct LiquidTabBar: View {
  @ObservedObject var model: TabBarModel
  @Namespace private var ns

  var body: some View {
    Group {
      #if compiler(>=6.2)
      if #available(iOS 26.0, *) {
        glassBar
      } else {
        materialBar
      }
      #else
      materialBar
      #endif
    }
    .frame(maxWidth: 460)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
  }

  private func row<Highlight: View>(@ViewBuilder highlight: @escaping (Bool) -> Highlight) -> some View {
    HStack(spacing: 0) {
      ForEach(Array(model.items.enumerated()), id: \.element.id) { index, item in
        let on = index == model.selected
        Button {
          guard !on else { return }
          withAnimation(springy) { model.selected = index }
          model.onSelect?(index)
        } label: {
          VStack(spacing: 3) {
            Image(systemName: item.symbol)
              .symbolVariant(on ? .fill : .none)
              .font(.system(size: 19, weight: on ? .semibold : .regular))
              .frame(height: 24)
            Text(item.label)
              .font(.system(size: 10, weight: on ? .semibold : .medium))
              .lineLimit(1)
              .minimumScaleFactor(0.8)
          }
          .foregroundStyle(on ? model.tint : model.ink.opacity(0.62))
          .frame(maxWidth: .infinity, minHeight: 54)
          .background { highlight(on) }
          .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(item.label)
        .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
      }
    }
    .padding(6)
  }

  #if compiler(>=6.2)
  @available(iOS 26.0, *)
  private var glassBar: some View {
    GlassEffectContainer(spacing: 10) {
      row { on in
        if on {
          // Goutte de verre plus claire sous l'onglet actif : elle s'étire vers le nouvel onglet.
          Capsule()
            .fill(.clear)
            .glassEffect(.regular.tint(model.tint.opacity(0.14)).interactive(), in: .capsule)
            .glassEffectID("active", in: ns)
        }
      }
      .glassEffect(.regular.interactive(), in: .capsule)
    }
  }
  #endif

  private var materialBar: some View {
    row { on in
      if on {
        Capsule()
          .fill(Color.white.opacity(0.7))
          .matchedGeometryEffect(id: "active", in: ns)
      }
    }
    .background(.ultraThinMaterial, in: Capsule())
    .overlay(Capsule().strokeBorder(Color.white.opacity(0.6), lineWidth: 1))
    .shadow(color: Color.black.opacity(0.12), radius: 18, x: 0, y: 8)
  }
}

final class LiberateTabBarView: ExpoView {
  let model = TabBarModel()
  let onSelect = EventDispatcher()
  private var host: UIHostingController<LiquidTabBar>?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    backgroundColor = .clear
    clipsToBounds = false
    let controller = UIHostingController(rootView: LiquidTabBar(model: model))
    controller.view.backgroundColor = .clear
    controller.view.clipsToBounds = false
    // La barre est déjà placée par React Native au-dessus de la zone sûre : pas de marge en plus.
    controller.safeAreaRegions = []
    addSubview(controller.view)
    host = controller
    model.onSelect = { [weak self] index in
      self?.onSelect(["index": index])
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    host?.view.frame = bounds
  }
}

public final class LiberateTabBarModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LiberateTabBar")

    Constant("liquidGlass") { () -> Bool in
      #if compiler(>=6.2)
      if #available(iOS 26.0, *) { return true }
      #endif
      return false
    }

    View(LiberateTabBarView.self) {
      Events("onSelect")

      Prop("items") { (view: LiberateTabBarView, items: [TabItemRecord]) in
        view.model.items = items.map { TabItemData(id: $0.key, label: $0.label, symbol: $0.symbol) }
      }

      Prop("selectedIndex") { (view: LiberateTabBarView, index: Int) in
        guard index != view.model.selected else { return }
        withAnimation(springy) { view.model.selected = index }
      }

      Prop("tint") { (view: LiberateTabBarView, color: UIColor?) in
        if let color { view.model.tint = Color(color) }
      }

      Prop("ink") { (view: LiberateTabBarView, color: UIColor?) in
        if let color { view.model.ink = Color(color) }
      }
    }
  }
}
