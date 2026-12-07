import ExpoModulesCore

/// Sur iPhone, Apple ne permet à aucune appli d'activer « Ne pas déranger » ou une Concentration.
/// L'appli guide plutôt l'utilisateur vers l'activation automatique d'iOS (« quand j'ouvre Liberate »).
public final class LiberateFocusModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LiberateFocus")

    Constant("supported") { false }

    Function("hasAccess") { false }
    Function("isActive") { false }
    Function("openAccessSettings") {}
    Function("start") { false }
    Function("stop") { true }
  }
}
