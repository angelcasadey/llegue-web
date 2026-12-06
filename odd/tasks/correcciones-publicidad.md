# Correcciones legales de la publicidad (landing y portal)

Fix the claims flagged by the legal audit of 2026-12-05 (`D:\appgeo\docs\checklist-legal-llegue.md`) so public copy does not promise more than the law supports (art. 32 LFPC), shows the total price (art. 7 Bis LFPC), and matches the Terms.

## Specs
- S1 Every unqualified "prueba plena" claim becomes conditional. The "Registro con valor de prueba plena" card title becomes "Registro que puede valer como prueba plena" and its text becomes: "La ley le da valor de prueba plena al registro electrónico cuando la persona trabajadora y el patrón lo acuerdan. Por eso Llegué pide esa aceptación explícita a cada empleado." Any other "prueba plena" occurrence in live pages gets the same condition.
- S2 Phrases that say Llegué "cumple" the law/reform become "te ayuda a cumplir" (keep grammar natural). Calculations "conforme a la reforma" may stay.
- S3 Add this visible disclaimer once in the landing, inside or right after the reform section: "Llegué es una herramienta para registrar la jornada. No es una autoridad ni está certificada por la STPS; el cumplimiento de la ley corresponde a cada patrón."
- S4 FAQ "¿Mis datos están seguros?": replace "Cumplimos con la LFPDPPP." by "Tratamos tus datos conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares. Consulta nuestro <a href=\"/privacidad\">Aviso de Privacidad</a>." Keep the rest of the answer only if true.
- S5 "auditable": keep it only if administrators cannot edit or delete attendance records without a trace. Check in D:\appgeo\geoattend (backend routes/commands for attendance update/delete, any audit/history table). If they can, remove the word "auditable" everywhere in live pages (e.g. "Exporta el expediente en PDF o Excel cuando la STPS lo pida.").
- S6 Fine figure: every "$586,550 MXN" gets "(UMA 2026)" right after it.
- S7 Prices: under every price on the landing pricing cards and in the admin payment portal (admin/planes.html / planes.js), show "IVA incluido". Do not change amounts.
- S8 Single support response time: landing contact text becomes "Te respondemos en un máximo de 1 día hábil." and terminos.html section 11 says "con una primera respuesta en un máximo de 1 día hábil".
- S9 Do not touch the hidden (HTML-commented) Eventos blocks, `privacidad.html`, or anything else.

## Tasks
- T1 S1-S9 copy fixes — worker — commit: user
- T2 Store listing `D:\appgeo\store-assets\play-console\ficha-tienda.md` same rules S1-S3, S6 — parent inline (other repo)

## Log
- L1 (2026-12-05) "Dame los commits de lo que ya esta, despues aplica lo que propones" — proposal: corregir publicidad (prueba plena condicionada, "te ayuda a cumplir", no somos autoridad/STPS, LFPDPPP sin absolutos, "auditable" solo si es cierto), SLA único, UMA 2026, IVA incluido.
