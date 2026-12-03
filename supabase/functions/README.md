# Urëza · Ndihma me AI (Edge Functions)

Tri funksione që e thërrasin Claude-in nga serveri. Çelësi i Anthropic ruhet te **Supabase secrets** dhe nuk hyn kurrë në aplikacion as në git.

| Funksioni | Kush e thërret | Çka bën |
|---|---|---|
| `raporti-ai` | klienti (dhe kush e sheh vizitën) pas dërgimit | përmbledhje me 3 fjali + përkthimi i komenteve të Mikut në gjuhën e klientit |
| `lista-ai` | klienti ose Miku, para dërgimit | kërkesa e klientit → 1–5 pika në shqip për Mikun, plus çka është jashtë shërbimit |
| `fotot-ai` | vetëm Miku i vizitës, gjatë vizitës, vetëm **inspektim prone** | këshilla për fotot (e errët, e paqartë, mungon çatia…), kurrë bllokim |

Përgjigjet ruhen (`raportet_ai`, `listat_ai`, `fotot_ai`), prandaj leximi i dytë nuk kushton.

## Buxheti: 4 € në ditë (2 € Flutura + 2 € Tringa)
- Çdo thirrje rezervon koston më të lartë të mundshme. Kur dita mbushet, AI-ja thotë "Buxheti i AI-së për sot u mbush" dhe pjesa tjetër e aplikacionit punon si zakonisht.
- Dita numërohet sipas orës së Kosovës. Një llogari ka më së shumti 30 thirrje në ditë.
- Ndryshimi (vetëm në SQL Editor):
  ```sql
  update public.ai_cilesimet set limiti_ditor_euro = 6.00 where id = 1;  -- limiti i ri
  update public.ai_cilesimet set aktiv = false where id = 1;             -- fike AI-në
  select dita, funksioni, count(*), sum(kosto_euro) from public.ai_perdorimi group by 1, 2 order by 1 desc;
  ```
- **Mbrojtja e dytë:** te Anthropic Console (Settings → Limits) vendos edhe një limit mujor shpenzimi, p.sh. 120 €.

## Modeli
`claude-opus-5-5` me `effort: "low"` dhe përgjigje JSON me skemë. Kosto e zakonshme: rreth 2 cent për një raport, rreth 5–10 cent për 8 foto. Kur një kontroll sigurie e refuzon kërkesën, API-ja e provon vetë një model rezervë (`fallbacks: "default"`, beta `server-side-fallback-2026-07-01`).

## Çelësi ON/OFF: e fikur deri në ditën e demos
- `ai_cilesimet.aktiv` vendos a shfaqet AI-ja në aplikacion. Kur është `false`, çdo pjesë AI fshihet dhe asnjë thirrje nuk shpenzon.
- **Shembujt pa pagesë** për dizajn dhe provë: shto `EXPO_PUBLIC_AI_SHEMBUJ=1` në `.env`-in tënd dhe rinise `npx expo start`. Pjesët AI shfaqen me përgjigje fikse dhe distinktivin "Shembull · AI ende e fikur". Pa server dhe pa kosto.
- Mos e vendos këtë rresht në telefonin e testuesve (U1, U2, …), që të mos i ngatërrojnë shembujt me AI të vërtetë.

## Dita e demos: lista
1. Çelësi te console.anthropic.com, me kredit dhe me limit mujor (Settings → Limits).
2. Supabase → Edge Functions → Secrets: `ANTHROPIC_API_KEY`.
3. Vendosja e funksioneve (hapi 3 më poshtë).
4. Ndize: `update public.ai_cilesimet set aktiv = true where id = 1;`
5. Hiqe `EXPO_PUBLIC_AI_SHEMBUJ` nga `.env` dhe rinise aplikacionin. Aplikacioni e lexon çelësin ON/OFF çdo 5 minuta.
6. Provë: një raport → "Përmbledhje me AI", pastaj `select * from public.ai_perdorimi order by id desc limit 5;`
7. Pas demos, nëse doni: `update public.ai_cilesimet set aktiv = false where id = 1;`

## Vendosja (e bëni ju, një herë)
1. `supabase/ai.sql` në SQL Editor (pas `raportet.sql` dhe `roli.sql`), dhe deri në demo: `update public.ai_cilesimet set aktiv = false where id = 1;`
2. Krijoni çelësin te console.anthropic.com. **Mos e ngjitni në chat, në kod ose në `.env`.**
3. Në terminal, nga dosja e projektit:
   ```bash
   npx supabase login
   ```
   ```bash
   npx supabase link --project-ref <ref-i-projektit>
   ```
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=<çelësi>
   ```
   ```bash
   npx supabase functions deploy raporti-ai lista-ai fotot-ai --project-ref <ref-i-projektit> --use-api
   ```
4. Në aplikacion: një vizitë me raport → "Përmbledhje me AI". Kontrolloni `ai_perdorimi` që kostoja u shënua.

`SUPABASE_URL` dhe çelësat e Supabase i jep vetë Supabase brenda funksionit; nuk vendosen me dorë.

## Rregullat që nuk ndryshojnë
- AI-ja nuk jep mendim mjekësor, nuk vendos për kundërshtimet dhe nuk e ndalon dërgimin.
- Fotot e vizitave te prindërit nuk i dërgohen kurrë AI-së.
- Çdo tekst i AI-së shënohet si i tillë, dhe origjinali i Mikut mbetet i dukshëm.
- Teksti i përdoruesve i jepet Claude-it si të dhëna, jo si urdhra.
