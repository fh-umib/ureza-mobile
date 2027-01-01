import { router } from "expo-router";

// "Mbrapa": the screen before. When this screen was the first one (opened from a link or a
// notification) there is nothing before it, so the button goes to the person's home instead.
export function kthehu() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}
