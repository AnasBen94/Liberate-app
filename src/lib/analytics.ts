/**
 * Mesure produit. Socle : journal en développement.
 * Brancher PostHog (instance UE) ici sans toucher aux écrans : seul `track` change.
 */
export type EventName =
  | 'intro_viewed'
  | 'intro_page_viewed'
  | 'tracker_logged'
  | 'split_selected'
  | 'profile_photo'
  | 'pic_mode'
  | 'avatar_saved'
  | 'integration_changed'
  | 'week_planned'
  | 'health_imported'
  | 'focus_mode'
  | 'custom_goal_created'
  | 'workout_completed'
  | 'onboarding_started'
  | 'onboarding_step_viewed'
  | 'onboarding_step_completed'
  | 'onboarding_step_skipped'
  | 'onboarding_demo_completed'
  | 'onboarding_personalization_completed'
  | 'onboarding_signin'
  | 'onboarding_completed'
  | 'first_action'
  | 'language_changed'
  | 'notification_permission'
  | 'notification_settings_changed'
  | 'notification_opened'
  | 'notification_outcome'
  | 'notification_muted'
  | 'streak_freeze_used'
  | 'wellbeing_check'
  | 'paywall_viewed'
  | 'trial_started'
  | 'purchase_completed'
  | 'paywall_skipped'
  | 'quest_completed'
  | 'story_posted'
  | 'story_viewed'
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
