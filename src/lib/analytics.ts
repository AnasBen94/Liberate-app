/**
 * Mesure produit. Socle : journal en développement.
 * Brancher PostHog (instance UE) ici sans toucher aux écrans : seul `track` change.
 */
export type EventName =
  | 'intro_viewed'
  | 'intro_page_viewed'
  | 'tracker_logged'
  | 'split_selected'
  | 'avatar_saved'
  | 'integration_changed'
  | 'week_planned'
  | 'health_imported'
  | 'focus_mode'
  | 'custom_goal_created'
  | 'workout_completed'
  | 'onboarding_step_viewed'
  | 'onboarding_completed'
  | 'paywall_viewed'
  | 'trial_started'
  | 'purchase_completed'
  | 'paywall_skipped'
  | 'quest_completed'
  | 'meal_logged'
  | 'level_up'
  | 'account_deleted'
  | 'irl_plan_created'
  | 'irl_interest'
  | 'ai_import_started'
  | 'ai_import_applied'
  | 'coach_message';

export function track(event: EventName, props: Record<string, unknown> = {}) {
  if (__DEV__) console.log('[analytics]', event, props);
}
