import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, type Ref } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, Rect } from "react-native-svg";

import { UrezaIcon } from "@/components/UrezaIcon";
import { UrezaLogo } from "@/components/UrezaLogo";
import { colors, font } from "@/constants/ureza";
import { useKeyboardReveal } from "@/hooks/use-keyboard-reveal";
import { gabimi, useGjuha, useTekstet, type Tekstet } from "@/i18n";
import { FJALEKALIMI_MAX, RREGULLAT, emailiIVlefshem, fjalekalimiIMire, rregullatEPlotesuara } from "@/lib/fjalekalimi";
import { useProfili } from "@/lib/profili";
import { GabimServeri, dergoPerseri, hyr, hyrMeGoogle, kerkoFjalekalimTeRi, krijoLlogari } from "@/lib/sesioni";

// Screen 1 of the design: sign in / create account with Supabase Auth, for the role chosen on
// the previous screen (kush-je.tsx). After signing in, the guard in _layout.tsx moves the app on.
// The header is on paper like the welcome screen (#27): the mark with the name, a serif title and
// one line, low enough that the fields and "Vazhdo me Google" fit on a small phone. No night sky
// and no bridge with towers.

// "harrim": asks for the email that gets the link to a new password.
type Mode = "hyrje" | "krijim" | "harrim";
// After an email was sent: what it was for and where it went (the sheet then says what to do next).
type Derguar = { lloji: "konfirmimi" | "fjalekalimi"; email: string };
type Message = { kind: "error" | "info"; text: string };

// Supabase answers in English, with a code; every case is said in the app's language, and nothing
// technical is ever shown.
function neGjuhen(t: Tekstet, e: unknown): string {
  const g = t.hyrja.gabimet;
  const message = e instanceof Error ? e.message : "";
  const m = message.toLowerCase();
  if (m.includes("network") || m.includes("fetch") || m.includes("timed out")) return g.rrjeti;
  if (!(e instanceof GabimServeri)) return gabimi(t, message) || g.tjeter; // our own words
  if (m.includes("invalid login credentials") || m.includes("invalid_credentials")) return g.kredencialet;
  if (m.includes("not confirmed") || m.includes("email_not_confirmed")) return g.paKonfirmuar;
  if (m.includes("already registered") || m.includes("already_exists")) return g.ekziston;
  if (m.includes("weak_password") || m.includes("password should")) return g.dobet;
  if (m.includes("for security purposes") || m.includes("email_send_rate_limit")) return g.prisni;
  if (m.includes("rate limit") || m.includes("rate_limit")) return g.shume;
  if (m.includes("validate email") || m.includes("invalid format") || m.includes("email_address_invalid")) return g.emaili;
  if (m.includes("error sending") || m.includes("email_address_not_authorized")) return g.emailiNukShkoi;
  if (m.includes("provider is not enabled") || m.includes("unsupported provider")) return g.google;
  console.warn("hyrja:", message);
  return g.tjeter;
}

function MailIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.textSecondary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x="3" y="5" width="18" height="14" rx="2" />
      <Path d="M3 7l9 6 9-6" />
    </Svg>
  );
}

function LockIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.textSecondary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Rect x="5" y="11" width="14" height="9" rx="2" />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Svg>
  );
}

function ArrowIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 12h14" />
      <Path d="M13 6l6 6-6 6" />
    </Svg>
  );
}

// Google's "G" in its own colours, as its sign-in guidelines ask.
function GoogleIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

function Field({
  label,
  icon,
  onFocus,
  syri,
  ...inputProps
}: {
  label: string;
  icon: React.ReactNode;
  syri?: { shfaqe: string; fshihe: string }; // a password: hidden, with an eye to see what was typed
  ref?: Ref<TextInputInstance>;
} & TextInputProps) {
  const [focused, setFocused] = useState(false);
  const [duket, setDuket] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <View style={styles.fieldIcon}>
          {icon}
        </View>
        <TextInput
          {...inputProps}
          accessibilityLabel={label}
          placeholderTextColor="#8FA3AC"
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={() => setFocused(false)}
          secureTextEntry={syri ? !duket : false}
          style={[styles.input, syri && styles.inputMeSy, focused && styles.inputFocused]}
        />
        {syri ? (
          <Pressable
            style={styles.syri}
            onPress={() => setDuket((d) => !d)}
            accessibilityRole="button"
            accessibilityLabel={duket ? syri.fshihe : syri.shfaqe}
          >
            <UrezaIcon name="eye" size={22} color={duket ? colors.petrol : colors.textSecondary} />
            {duket ? null : <View style={styles.syriVija} />}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

// The rules of a new password, ticked while typing.
function Rregullat({ fjalekalimi }: { fjalekalimi: string }) {
  const t = useTekstet().hyrja.rregullat;
  const plotesuar = rregullatEPlotesuara(fjalekalimi);
  return (
    <View style={styles.rregullat}>
      {RREGULLAT.map(({ id }) => (
        <View key={id} style={styles.rregulla} accessible accessibilityLabel={t[id]} accessibilityState={{ checked: plotesuar[id] }}>
          <View style={[styles.rregullaShenja, plotesuar[id] && styles.rregullaPo]}>
            {plotesuar[id] ? <UrezaIcon name="check" size={12} color={colors.white} strokeWidth={3.2} /> : null}
          </View>
          <Text style={[styles.rregullaTekst, plotesuar[id] && styles.rregullaTekstPo]}>{t[id]}</Text>
        </View>
      ))}
    </View>
  );
}

const PRITJA_PER_EMAIL_S = 60; // the server sends one email a minute to the same address

// "Check your email": where it went, what to do, and the same email once more after a minute.
function KontrolloEmailin({ derguar, vazhdo }: { derguar: Derguar; vazhdo: () => void }) {
  const tx = useTekstet();
  const t = tx.hyrja.kontrollo;
  const gjuha = useGjuha();
  const [mbetet, setMbetet] = useState(PRITJA_PER_EMAIL_S);
  const [duke, setDuke] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  useEffect(() => {
    if (mbetet <= 0) return;
    const ora = setTimeout(() => setMbetet((m) => m - 1), 1000);
    return () => clearTimeout(ora);
  }, [mbetet]);

  async function perseri() {
    if (duke || mbetet > 0) return;
    setDuke(true);
    setMessage(null);
    try {
      await (derguar.lloji === "konfirmimi" ? dergoPerseri : kerkoFjalekalimTeRi)(derguar.email, gjuha);
      setMessage({ kind: "info", text: t.uDergua });
      setMbetet(PRITJA_PER_EMAIL_S);
    } catch (e) {
      setMessage({ kind: "error", text: neGjuhen(tx, e) });
    } finally {
      setDuke(false);
    }
  }

  return (
    <>
      <View style={styles.emailiKoka} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <View style={styles.emailiIkona}>
          <UrezaIcon name="mail" size={26} color={colors.petrol} />
        </View>
        <Text style={[styles.sheetTitle, styles.flex]}>{t.titulli}</Text>
      </View>
      <Text style={styles.emailiTekst}>{t[derguar.lloji](derguar.email)}</Text>
      <Text style={styles.emailiNen}>{t.spam}</Text>
      {message ? (
        <Text style={[styles.message, message.kind === "error" ? styles.messageError : styles.messageInfo]}>{message.text}</Text>
      ) : null}
      <Pressable style={styles.primary} onPress={vazhdo} accessibilityRole="button">
        <Text style={styles.primaryText}>{t.hyr}</Text>
        <ArrowIcon />
      </Pressable>
      <Pressable
        style={[styles.secondary, (duke || mbetet > 0) && styles.disabled]}
        onPress={() => void perseri()}
        disabled={duke || mbetet > 0}
        accessibilityRole="button"
        accessibilityLabel={t.perseri}
      >
        {duke ? (
          <ActivityIndicator color={colors.petrol} />
        ) : (
          <Text style={styles.secondaryText}>
            {t.perseri}
            {mbetet > 0 ? ` (${mbetet} s)` : ""}
          </Text>
        )}
      </Pressable>
    </>
  );
}

export default function Hyrja() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const tx = useTekstet();
  const t = tx.hyrja;
  const { deklarimi, deklaroRolin, deklaroEmrin } = useProfili();
  const roli = deklarimi?.roli ?? "klient";
  const [mode, setMode] = useState<Mode>("hyrje");
  const [emri, setEmri] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [derguar, setDerguar] = useState<Derguar | null>(null);
  const [paKonfirmuar, setPaKonfirmuar] = useState(false); // the email still waits to be confirmed
  const gjuha = useGjuha();

  // Keyboard: the page stays as it is; it only scrolls when the keyboard would cover the field.
  const creating = mode === "krijim";
  const scrollRef = useRef<ScrollViewInstance>(null);
  const emailiRef = useRef<TextInputInstance>(null);
  const fjalekalimiRef = useRef<TextInputInstance>(null);
  const { keyboardHeight, revealSoon, trackScroll } = useKeyboardReveal(
    (y) => scrollRef.current?.scrollTo({ y, animated: true }),
    creating ? 150 : 24, // room for the list of password rules under the field
  );


  const harrim = mode === "harrim";

  function kaloTe(tjeter: Mode) {
    setMode(tjeter);
    setMessage(null);
    setDerguar(null);
    setPaKonfirmuar(false);
    if (tjeter !== mode) setPassword("");
  }

  // What is missing on the form, in words, before anything is sent.
  function pengesa(): string | null {
    if (creating && emri.trim().length < 2) return t.shkruajEmrin;
    if (harrim) return !email.trim() ? t.shkruajEmailin : emailiIVlefshem(email.trim()) ? null : t.gabimet.emaili;
    if (!email.trim() || !password) return t.shkruajTeDyja;
    if (!emailiIVlefshem(email.trim())) return t.gabimet.emaili;
    return creating && !fjalekalimiIMire(password) ? t.plotesoRregullat : null;
  }

  async function submit() {
    if (busy || googleBusy) return;
    setPaKonfirmuar(false);
    const mungon = pengesa();
    if (mungon) {
      setMessage({ kind: "error", text: mungon });
      return;
    }
    const adresa = email.trim();
    setBusy(true);
    setMessage(null);
    try {
      if (harrim) {
        await kerkoFjalekalimTeRi(adresa, gjuha);
        setDerguar({ lloji: "fjalekalimi", email: adresa });
        return;
      }
      deklaroRolin(roli, deklarimi?.zgjedhur ?? false); // keeps the default (Klient) when the role screen was skipped
      if (creating) {
        deklaroEmrin(emri.trim());
        if ((await krijoLlogari(adresa, password, gjuha)) === "konfirmo") setDerguar({ lloji: "konfirmimi", email: adresa });
      } else {
        await hyr(adresa, password);
      }
    } catch (e) {
      const text = neGjuhen(tx, e);
      setPaKonfirmuar(text === t.gabimet.paKonfirmuar);
      setMessage({ kind: "error", text });
    } finally {
      setBusy(false);
    }
  }

  // Signing in before the email was confirmed: the email can be sent once more from here.
  async function konfirmimiPerseri() {
    if (busy) return;
    const adresa = email.trim();
    setBusy(true);
    try {
      await dergoPerseri(adresa, gjuha);
      setMessage(null);
      setDerguar({ lloji: "konfirmimi", email: adresa });
    } catch (e) {
      setMessage({ kind: "error", text: neGjuhen(tx, e) });
    } finally {
      setBusy(false);
    }
  }

  // Google: the role chosen on the previous screen is kept, and a new account takes the
  // name Google gives (the role screen asks for it when Google gives none).
  async function google() {
    if (busy || googleBusy) return;
    setGoogleBusy(true);
    setMessage(null);
    deklaroRolin(roli, deklarimi?.zgjedhur ?? false);
    try {
      const rezultati = await hyrMeGoogle();
      if (rezultati?.emri) deklaroEmrin(rezultati.emri);
    } catch (e) {
      setMessage({ kind: "error", text: neGjuhen(tx, e) });
    } finally {
      setGoogleBusy(false);
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {/* keeps the clock and the battery readable when the page scrolls under them */}
      <View style={[styles.scrim, { height: insets.top }]} />
      <ScrollView
        ref={scrollRef}
        onScroll={trackScroll}
        scrollEventThrottle={16}
        bounces={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingBottom: keyboardHeight }]}
        showsVerticalScrollIndicator={false}
      >
          <View style={[styles.hero, { paddingTop: Math.max(insets.top, 24) + 12 }]}>
            <View style={styles.brand}>
              <UrezaLogo size={40} />
              <Text style={styles.brandName}>Urëza</Text>
            </View>
            <View style={styles.heroText}>
              <Text style={styles.title} accessibilityRole="header">
                {harrim ? t.riTitulli : creating ? t.mireSeVjen : t.mireSeUKtheve}
              </Text>
              <Text style={styles.subtitle}>
                {harrim ? t.riNen : creating ? t.krijoNen : t.hyrNen}
              </Text>
            </View>
          </View>

          <View style={styles.sheet}>
            {derguar ? (
              <KontrolloEmailin key={`${derguar.lloji}:${derguar.email}`} derguar={derguar} vazhdo={() => kaloTe("hyrje")} />
            ) : (
              <>
                <Text style={styles.sheetTitle}>{harrim ? t.harrova : creating ? t.krijo : t.hyrNeLlogari}</Text>

                {harrim ? null : (
                  <View style={styles.roliRresht}>
                    <UrezaIcon name={roli === "miku" ? "pin" : "home"} size={20} color={colors.petrol} />
                    <Text style={styles.roliTekst}>
                      {creating ? t.krijonSi : t.hynSi} <Text style={styles.roliEmri}>{tx.profili.rolet[roli]}</Text>
                    </Text>
                    <Pressable
                      onPress={() => (router.canGoBack() ? router.back() : router.replace("/kush-je"))}
                      hitSlop={8}
                      style={styles.roliNdrysho}
                      accessibilityRole="button"
                      accessibilityLabel={t.ndryshoRolin}
                    >
                      <Text style={styles.switchLink}>{t.ndrysho}</Text>
                    </Pressable>
                  </View>
                )}

                {creating ? (
                  <Field
                    label={t.emri}
                    icon={<UrezaIcon name="user" size={22} color={colors.textSecondary} />}
                    value={emri}
                    onChangeText={setEmri}
                    placeholder={t.emriShembull}
                    autoCapitalize="words"
                    autoComplete="name"
                    textContentType="name"
                    maxLength={40}
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => emailiRef.current?.focus()}
                    onFocus={revealSoon}
                  />
                ) : null}

                <Field
                  label={t.emaili}
                  icon={<MailIcon />}
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t.emailiShembull}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  autoComplete="email"
                  textContentType="emailAddress"
                  ref={emailiRef}
                  returnKeyType={harrim ? "go" : "next"}
                  submitBehavior="submit"
                  onSubmitEditing={() => (harrim ? void submit() : fjalekalimiRef.current?.focus())}
                  onFocus={revealSoon}
                />

                {harrim ? null : (
                  <View style={styles.fjalekalimi}>
                    <Field
                      label={t.fjalekalimi}
                      icon={<LockIcon />}
                      syri={t}
                      value={password}
                      onChangeText={setPassword}
                      placeholder={creating ? t.fjalekalimiShembull : t.fjalekalimiHyrje}
                      autoCapitalize="none"
                      autoCorrect={false}
                      maxLength={FJALEKALIMI_MAX}
                      autoComplete={creating ? "new-password" : "current-password"}
                      textContentType={creating ? "newPassword" : "password"}
                      passwordRules="minlength: 8; required: lower; required: upper; required: digit; required: [!?@#_-];"
                      ref={fjalekalimiRef}
                      returnKeyType="go"
                      onSubmitEditing={submit}
                      onFocus={revealSoon}
                    />
                    {creating ? (
                      <Rregullat fjalekalimi={password} />
                    ) : (
                      <Pressable onPress={() => kaloTe("harrim")} style={styles.harrova} accessibilityRole="button">
                        <Text style={styles.switchLink}>{t.harrova}</Text>
                      </Pressable>
                    )}
                  </View>
                )}

                {message ? (
                  <Text style={[styles.message, message.kind === "error" ? styles.messageError : styles.messageInfo]}>
                    {message.text}
                  </Text>
                ) : null}

                {paKonfirmuar ? (
                  <Pressable onPress={() => void konfirmimiPerseri()} style={styles.harrova} accessibilityRole="button">
                    <Text style={styles.switchLink}>{t.kontrollo.perseri}</Text>
                  </Pressable>
                ) : null}

                <Pressable
                  style={[styles.primary, (busy || googleBusy) && styles.disabled]}
                  onPress={submit}
                  disabled={busy || googleBusy}
                  accessibilityRole="button"
                >
                  {busy ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <>
                      <Text style={styles.primaryText}>{harrim ? t.riDergo : creating ? t.krijo : t.hyr}</Text>
                      <ArrowIcon />
                    </>
                  )}
                </Pressable>

                {harrim ? null : (
                  <>
                    <View style={styles.divider}>
                      <View style={styles.dividerLine} />
                      <Text style={styles.dividerText}>{t.ose}</Text>
                      <View style={styles.dividerLine} />
                    </View>

                    <Pressable
                      style={[styles.secondary, (busy || googleBusy) && styles.disabled]}
                      onPress={google}
                      disabled={busy || googleBusy}
                      accessibilityRole="button"
                      accessibilityLabel={t.google}
                    >
                      {googleBusy ? (
                        <ActivityIndicator color={colors.petrol} />
                      ) : (
                        <>
                          <GoogleIcon />
                          <Text style={styles.secondaryText}>{t.google}</Text>
                        </>
                      )}
                    </Pressable>
                  </>
                )}

                <Pressable
                  onPress={() => kaloTe(mode === "hyrje" ? "krijim" : "hyrje")}
                  hitSlop={8}
                  style={styles.switchRow}
                  accessibilityRole="button"
                >
                  {harrim ? (
                    <Text style={styles.switchLink}>{t.riKthehu}</Text>
                  ) : (
                    <Text style={styles.switchText}>
                      {creating ? t.keLlogari : t.nukKeLlogari} <Text style={styles.switchLink}>{creating ? t.hyr : t.krijo}</Text>
                    </Text>
                  )}
                </Pressable>
              </>
            )}
          </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.letra },
  scrim: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, backgroundColor: colors.letra },
  scroll: { flexGrow: 1 },
  hero: { backgroundColor: colors.letra, paddingHorizontal: 24, paddingBottom: 44 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandName: { color: colors.ink, fontSize: 20, fontFamily: font.w800, letterSpacing: 0.3 },
  heroText: { marginTop: 24 },
  title: { color: colors.ink, fontSize: 34, lineHeight: 40, fontFamily: font.serif700, letterSpacing: -0.3 },
  subtitle: { marginTop: 6, color: colors.textSecondary, fontSize: 16, lineHeight: 24, fontFamily: font.w500 },
  sheet: {
    flexGrow: 1,
    marginTop: -24,
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 16,
    shadowColor: "#0B2530",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  sheetTitle: { color: colors.ink, fontSize: 20, lineHeight: 26, fontFamily: font.w800 },
  field: { gap: 6 },
  label: { color: colors.ink, fontSize: 16, lineHeight: 20, fontFamily: font.w700 },
  fieldIcon: { position: "absolute", left: 16, top: 17, zIndex: 1, pointerEvents: "none" },
  input: {
    height: 56,
    paddingLeft: 48,
    paddingRight: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: 14,
    fontSize: 16,
    fontFamily: font.w500,
    color: colors.ink,
  },
  inputMeSy: { paddingRight: 56 },
  syri: { position: "absolute", right: 4, top: 4, width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  // the line across the eye while the password is hidden
  syriVija: {
    position: "absolute",
    width: 26,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.textSecondary,
    transform: [{ rotate: "-45deg" }],
  },
  flex: { flex: 1 },
  fjalekalimi: { gap: 10 },
  harrova: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  rregullat: { gap: 8 },
  rregulla: { flexDirection: "row", alignItems: "center", gap: 10 },
  rregullaShenja: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  rregullaPo: { backgroundColor: colors.ok, borderColor: colors.ok },
  rregullaTekst: { flex: 1, color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  rregullaTekstPo: { color: colors.ok, fontFamily: font.w600 },
  emailiKoka: { flexDirection: "row", alignItems: "center", gap: 12 },
  emailiIkona: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.ikonaBg,
    alignItems: "center",
    justifyContent: "center",
  },
  emailiTekst: { color: colors.ink, fontSize: 16, lineHeight: 24, fontFamily: font.w500 },
  emailiNen: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: font.w500 },
  inputFocused: { borderColor: colors.petrol },
  message: { fontSize: 14, lineHeight: 20, fontFamily: font.w600 },
  messageError: { color: colors.error },
  messageInfo: { color: colors.teal },
  primary: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryText: { color: colors.white, fontSize: 16, fontFamily: font.w700 },
  disabled: { opacity: 0.6 },
  divider: { flexDirection: "row", alignItems: "center", gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { color: colors.textSecondary, fontSize: 14, fontFamily: font.w600 },
  secondary: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  secondaryText: { color: colors.petrol, fontSize: 16, fontFamily: font.w700 },
  switchRow: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  switchText: { color: colors.textSecondary, fontSize: 16, lineHeight: 24, fontFamily: font.w500 },
  switchLink: { color: colors.petrol, fontFamily: font.w800 },
  roliRresht: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 14,
    backgroundColor: colors.ikonaBg,
  },
  roliTekst: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 22, fontFamily: font.w500 },
  roliEmri: { fontFamily: font.w800 },
  roliNdrysho: { minHeight: 44, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" },
});
