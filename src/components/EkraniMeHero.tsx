import { StatusBar } from "expo-status-bar";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, font } from "@/constants/ureza";
import { useKeyboardReveal } from "@/hooks/use-keyboard-reveal";

import { UrezaIcon, type IconName } from "./UrezaIcon";

// Text fields inside the sheet call this on focus, so the page scrolls just enough
// to keep the field above the keyboard (see use-keyboard-reveal.ts).
export const RevealContext = createContext<() => void>(() => {});
export function useRevealOnFocus(): () => void {
  return useContext(RevealContext);
}

// Frame of the screens (Pronat, Ballina, ...): a plain petrol header with a kicker, a title and a
// sentence, and a rounded sheet with the content (the professor's brand proposal: no starry sky,
// no gradient). `kthehu` puts the back button on its own row above the kicker, so it never
// covers the title, however long. `deriNe` scrolls the page to a point in the sheet (its y from
// the top of the sheet), e.g. to the property tapped on Ballina. `veprimi` is a round button at the
// top right, beside the title (the bell on Ballina).
export function EkraniMeHero({
  kicker,
  title,
  subtitle,
  kthehu,
  deriNe,
  veprimi,
  children,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
  kthehu?: { etiketa: string; onPress: () => void };
  deriNe?: number | null;
  veprimi?: { ikona: IconName; etiketa: string; onPress: () => void };
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<ScrollViewInstance>(null);
  const { keyboardHeight, revealSoon, trackScroll } = useKeyboardReveal((y) =>
    listRef.current?.scrollTo({ y, animated: true }),
  );
  const lartesiaEKokes = useRef(0);

  useEffect(() => {
    if (deriNe == null) return;
    // the sheet starts 24 px above the header's end (marginTop: -24); a little air above the card
    listRef.current?.scrollTo({ y: Math.max(0, lartesiaEKokes.current - 24 + deriNe - 12), animated: true });
  }, [deriNe]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      {/* keeps the status bar area dark while the page scrolls under it */}
      <View style={[styles.scrim, { height: insets.top }]} />
      <ScrollView
        ref={listRef}
        bounces={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={trackScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.content, { paddingBottom: keyboardHeight }]}
      >
        <View
          style={[styles.hero, { paddingTop: insets.top + 12 }]}
          onLayout={(e) => {
            lartesiaEKokes.current = e.nativeEvent.layout.height;
          }}
        >
          {kthehu ? (
            <Pressable
              onPress={kthehu.onPress}
              style={({ pressed }) => [styles.kthehu, pressed && styles.shtypur]}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={kthehu.etiketa}
            >
              <UrezaIcon name="back" size={18} color={colors.white} strokeWidth={2.4} />
              <Text style={styles.kthehuText}>{kthehu.etiketa}</Text>
            </Pressable>
          ) : null}
          <View style={styles.rreshti}>
            <View style={styles.heroText}>
              <Text style={styles.kicker}>{kicker}</Text>
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {veprimi ? (
              <Pressable
                onPress={veprimi.onPress}
                style={({ pressed }) => [styles.veprimi, pressed && styles.shtypur]}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={veprimi.etiketa}
              >
                <UrezaIcon name={veprimi.ikona} size={22} color={colors.white} strokeWidth={2.2} />
              </Pressable>
            ) : null}
          </View>
        </View>
        <RevealContext.Provider value={revealSoon}>
          <View style={styles.sheet}>{children}</View>
        </RevealContext.Provider>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1 },
  scrim: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, backgroundColor: colors.petrol },
  hero: { backgroundColor: colors.petrol, paddingHorizontal: 20, paddingBottom: 44, gap: 12 },
  rreshti: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  heroText: { flex: 1, gap: 2 },
  veprimi: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
  },
  kicker: { color: colors.letra, fontSize: 12, lineHeight: 16, fontFamily: font.w700, letterSpacing: 1.5 },
  title: { color: colors.white, fontSize: 26, lineHeight: 32, fontFamily: font.serif700 },
  subtitle: { color: colors.onHeroText, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  shtypur: { opacity: 0.85 },
  kthehu: {
    alignSelf: "flex-start",
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
  },
  kthehuText: { color: colors.white, fontSize: 14, fontFamily: font.w700 },
  sheet: {
    marginTop: -24,
    flexGrow: 1, // the sheet reaches the tab bar even when the content is short
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 16,
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
});
