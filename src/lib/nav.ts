import { router } from 'expo-router';

/** Go back, or home if there is nothing to go back to (e.g. opened from a notification). */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
