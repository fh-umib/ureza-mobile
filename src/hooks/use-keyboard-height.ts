import { useEffect, useState } from "react";
import { Keyboard, Platform, TextInput } from "react-native";

// Height of the on-screen keyboard in points (0 when it is hidden).
// Screens add this as bottom padding to their scroll content, so that a form
// can be scrolled up above the keyboard instead of being covered by it.
//
// On Android, going from one field to another with a different keyboard (email -> password)
// reports "hidden" and often never "shown" again, because Android notices the new keyboard only
// at the next layout. So when the focus has just moved to another field, the height is kept, the
// layout is nudged by one point to make Android look again, and only if no keyboard is reported
// then does the height go to 0.
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const show = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hide = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const fokusi = () => TextInput.State?.currentlyFocusedInput?.() ?? null;
    let fushaMeTastiere: unknown = null;
    let oret: ReturnType<typeof setTimeout>[] = [];
    const ndal = () => {
      oret.forEach(clearTimeout);
      oret = [];
    };
    const onShow = Keyboard.addListener(show, (e) => {
      ndal();
      fushaMeTastiere = fokusi();
      setHeight(e.endCoordinates.height);
    });
    const onHide = Keyboard.addListener(hide, () => {
      ndal();
      const tani = fokusi();
      if (Platform.OS === "android" && tani && tani !== fushaMeTastiere) {
        fushaMeTastiere = tani;
        oret = [setTimeout(() => setHeight((h) => h + 1), 250), setTimeout(() => setHeight(0), 700)];
        return;
      }
      setHeight(0);
    });
    return () => {
      ndal();
      onShow.remove();
      onHide.remove();
    };
  }, []);

  return height;
}
