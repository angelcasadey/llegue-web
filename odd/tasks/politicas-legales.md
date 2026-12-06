# Aviso de privacidad y términos y condiciones (dic 2026)

Rewrite `privacidad.html` and `terminos.html` from a review of competitor legal docs (ChecaTurno, CheckInGO, AsisYa as Kinmu substitute, GeoVictoria) and the real data inventory of the app. The parent acts as expert counsel (user mandate, L2).

## Specs

- S1 (L1) Base the documents on the competitors' policies and terms and on "nuestro producto": every statement must match what the code really does (data inventory below).
- S2 (L2) "sumamente profesional y de ser necesario toma decisiones como un abogado experto en la materia".
- S3 (L3) Include GeoVictoria ("la app que lleva nombre de victoria") in the comparison.
- S4 (L4) Legal identity: "Aún no lo tengo, deja marcadores" → `[NOMBRE O RAZÓN SOCIAL]`, `[DOMICILIO]`, `[RFC]` placeholders, visibly marked.
- S5 (L4) Jurisdiction: "Ciudad de México".
- S6 (decision) Dual role: Llegué = responsable for client/admin, particular, promoter and contact data; encargado for collaborators' data processed on behalf of the employer (as ChecaTurno, CheckInGO, AsisYa, GeoVictoria). Encargo clauses inside the terms.
- S7 (decision) Cite the new LFPDPPP (DOF 20-mar-2025, art. 15 content of the notice, art. 31 ARCO deadlines 20 + 15 business days); authority: Secretaría Anticorrupción y Buen Gobierno.
- S8 (decision) Llegué is a tool, not an authority: not certified by STPS; compliance with LFT art. 132-XXXIV (in force 1-ene-2027), 784 and 804 belongs to the employer.
- S9 (decision) Commercial terms that match the code: 15-day trial for companies; monthly one-time payments through MercadoPago, no automatic renewal; access blocked on expiry; free Particular plan with ads (remove false "paid plan without ads"); itemized refunds (duplicate, error, post-cancellation) + PROFECO carve-out; 30-day notice of price changes; 90-day data window after termination; liability cap 6 months of fees, excluding dolo/negligencia grave; no unilateral changes without notice.
- S10 (decision) Location: only at check-in/out and the "¿Estás ahí?" check (stores only distance and result), never in remote work (art. 330-I LFT); biometrics local only (boolean flag stored).

## Data inventory (evidence from explorers, 2026-12-05)
User: name, email, bcrypt password, role, company/office, avatar (Cloudinary), fcmToken, isRemote, registrationMethodAcceptedAt. Attendance: check-in/out lat/lon, method AUTO/MANUAL, biometric bool, manual reason. RandomCheckEvent: distance + status only. Incident: types FALTA_JUSTIFICADA, FALTA_INJUSTIFICADA, PERMISO, LICENCIA_MATERNIDAD, LICENCIA_PATERNIDAD + free-text reason, no attachments. Promoter: name, email, phone, commissions. DeletionRequest: name, email, phone, company, reason (manual review). Third parties: Railway (backend + Postgres), Cloudinary, Firebase Cloud Messaging, MercadoPago Checkout Pro, Google AdMob (Particular only), OpenStreetMap Nominatim (address search), Cloudflare (web + email routing), Google Fonts. Employee delete = soft delete when records exist. No account self-deletion, no retention purge job, no ToS acceptance at signup, no age gate. Events disabled (EVENTS_ENABLED false).

## Tasks
- [x] T1 S1-S10 Rewrite `privacidad.html` as an Aviso de Privacidad Integral — inline — commit: user (pending)
- [x] T2 S1-S10 Rewrite `terminos.html` as Términos y Condiciones + encargo clauses — inline — commit: user (pending)
- [x] T3 Verify consistency: anchors resolve, tags balanced, local links exist; link label renamed to "Aviso de privacidad" in index.html and eliminar-datos.html — inline
- Follow-ups (not in scope, report to user): ToS/privacy acceptance at signup in app + admin; account deletion process to honor the 90-day window; confirm Railway region; collaborator notice template for employers; fill placeholders before Play Console.

## Log
- L1 (2026-12-04) "con base a lo que tenemos quiero que te eches un clavado a las politicas y terminos y condiciones de las 3 apps con las que vamos a competir y hagas las nuestras, obviamente con base a nuestro product..."
- L2 (2026-12-05) "si hazlo y quiero que seas sumamente profesional y de ser necesario toma decisiones comom un abogado experto en la materia"
- L3 (2026-12-05) "ademas suma a la app que lleva nombre de victoria"
- L4 (2026-12-05) Responsable: "Aún no lo tengo, deja marcadores". Jurisdicción: "Ciudad de México".
- L5 Kinmu has no Mexican legal docs (binding Spanish GDPR version), substituted by AsisYa.
