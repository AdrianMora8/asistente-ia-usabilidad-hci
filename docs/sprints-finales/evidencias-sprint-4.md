# Evidencias del Sprint 4 y verificación final

| Comprobación | Comando | Resultado |
|---|---|---|
| Pruebas unitarias del backend | `cd backend && npm test` | 36 pruebas en verde (esperado: 36) |
| Pruebas e2e del backend | `cd backend && npm run test:e2e` | 8 pruebas en verde (esperado: 8) |
| Pruebas del frontend | `cd frontend && npm test` | 65 pruebas en verde (esperado: 65) |
| Lint del frontend | `cd frontend && npm run lint` | sin advertencias |
| Build del backend y del frontend | `npm run build` en cada carpeta | sin errores |
| Contrato frontend ↔ backend | `cd frontend && npm run verificar:contrato` | 7 de 7 verificaciones correctas |
| Pruebas manuales de punta a punta | `docs/pruebas-integracion.md` | 20 de 21 en ✅, 1 con nota (ver documento) |

Fecha: 28 / 09 / 2026 · Responsable: Adrián Mora