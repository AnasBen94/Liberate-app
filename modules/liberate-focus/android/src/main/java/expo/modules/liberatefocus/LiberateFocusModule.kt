package expo.modules.liberatefocus

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Mode focus de Liberate : active « Ne pas déranger » pendant une séance ou un minuteur,
 * puis le coupe à la fin. Ne touche jamais à un « Ne pas déranger » que l'utilisateur
 * avait déjà activé lui-même.
 *
 * Sur Android 15+ (cible API 35), setInterruptionFilter crée une règle automatique propre
 * à l'appli, activée puis désactivée au fil des appels : c'est le comportement prévu par Android.
 */
class LiberateFocusModule : Module() {
  private var startedByUs = false

  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "Contexte Android indisponible" }

  private val manager: NotificationManager
    get() = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  override fun definition() = ModuleDefinition {
    Name("LiberateFocus")

    Constant("supported") { true }

    Function("hasAccess") {
      manager.isNotificationPolicyAccessGranted
    }

    Function("isActive") {
      manager.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL
    }

    // Ouvre la page système où l'utilisateur autorise Liberate à gérer « Ne pas déranger ».
    Function("openAccessSettings") {
      val intent = Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    // Priorité seulement : les réveils et les contacts autorisés par l'utilisateur passent toujours.
    Function("start") {
      if (!manager.isNotificationPolicyAccessGranted) return@Function false
      if (manager.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL) {
        // Déjà en « Ne pas déranger » : on n'y touche pas, et on ne l'éteindra pas à la fin.
        return@Function true
      }
      manager.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
      startedByUs = true
      true
    }

    Function("stop") {
      if (startedByUs && manager.isNotificationPolicyAccessGranted) {
        manager.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL)
      }
      startedByUs = false
      true
    }
  }
}
