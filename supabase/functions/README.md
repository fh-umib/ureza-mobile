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

## Vendosja (e bëni ju, një herë)
1. `supabase/ai.sql` në SQL Editor (pas `raportet.sql` dhe `roli.sql`).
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
   npx supabase functions deploy raporti-ai lista-ai fotot-ai
   ```
4. Në aplikacion: një vizitë me raport → "Përmbledhje me AI". Kontrolloni `ai_perdorimi` që kostoja u shënua.

`SUPABASE_URL` dhe çelësat e Supabase i jep vetë Supabase brenda funksionit; nuk vendosen me dorë.

## Rregullat që nuk ndryshojnë
- AI-ja nuk jep mendim mjekësor, nuk vendos për kundërshtimet dhe nuk e ndalon dërgimin.
- Fotot e vizitave te prindërit nuk i dërgohen kurrë AI-së.
- Çdo tekst i AI-së shënohet si i tillë, dhe origjinali i Mikut mbetet i dukshëm.
- Teksti i përdoruesve i jepet Claude-it si të dhëna, jo si urdhra.
