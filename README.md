# PROCOLMAT — Asistente virtual para entrega RIWI

Asistente web en TanStack Start que conserva la maqueta aprobada, el catálogo y el motor local de PROCOLMAT. Añade una integración opcional con OpenRouter mediante una función de servidor de Lovable Cloud.

## Qué quedó implementado

- **Diseño y flujo conservados:** estados vacío, cargando, respuesta y error; aviso visible de IA; sugerencias; acceso a asesor humano por WhatsApp.
- **Origen visible:** cada respuesta muestra `OpenRouter · gratis` o `Catálogo local`.
- **Fuentes directas y reales:** la interfaz enlaza únicamente las fuentes existentes en `src/data/catalogoProcolmat.ts` (sitio oficial, CSV y PDF cuando aplica). OpenRouter no puede añadir URLs a la respuesta.
- **Función de servidor:** `src/lib/assistant.functions.ts` valida la entrada y delega en `src/lib/assistant.server.ts`.
- **OpenRouter solo en servidor:** `src/lib/openrouter.server.ts` lee exclusivamente `OPENROUTER_API_KEY` y llama a `https://openrouter.ai/api/v1/chat/completions`.
- **Modelo fijo:** `google/gemma-4-31b-it:free`, incluido en una lista blanca del servidor y comprobado como modelo de salida de texto en la lista pública de OpenRouter durante esta implementación. No hay selector de modelo, lista `models` ni fallback a otro proveedor o modelo pago.
- **Modo local conservado:** precios, saludos, despedidas, consultas fuera de alcance y fallos del proveedor usan el motor local. La UI informa si faltó la clave, falló OpenRouter o la respuesta no superó la validación.
- **Privacidad:** solo se envían mensajes de texto acotados. Nombre, teléfono, correo y cédula se ocultan tanto en el historial saliente como en la respuesta recibida. Los campos del formulario heredado nunca forman parte de la solicitud.
- **Sesiones aisladas:** cada pestaña usa un UUID en `sessionStorage`; los mensajes viven solo en el estado de esa conversación y no se guardan en la base de datos. `Nueva conversación` cambia el identificador, limpia los mensajes e ignora respuestas tardías de la conversación anterior.
- **Seguridad técnica:** las preguntas sobre vigas, columnas, cimientos, losas, cargas o sismos no llegan al proveedor y se derivan a un profesional calificado.
- **Validación de salida:** se descartan textos con precios, URLs o afirmaciones estructurales no permitidas. Toda afirmación de uso o compatibilidad debe reproducir literalmente la ficha del catálogo. El proveedor recibe hechos del catálogo sin cifras de precios y debe reconocer cualquier dato ausente.
- **Sin captación nueva y sin publicación:** no se añadió ningún formulario ni se publicó la aplicación.

## Configurar la clave sin exponerla

1. Abrir **Project Settings → Secrets**.
2. Crear o actualizar el secret `OPENROUTER_API_KEY` con la clave obtenida en OpenRouter.
3. No usar prefijo `VITE_`, no copiarla en archivos, mensajes, commits ni registros.

Si el secret no existe, la función no ejecuta `fetch`: responde en modo local y la interfaz muestra el aviso correspondiente.

## Cómo verificar sin gastar créditos de OpenRouter

Ejecutar:

```sh
bunx vitest run
```

Las pruebas usan `fetch` simulado y datos ficticios. Comprueban:

- lista blanca y sufijo `:free`;
- ausencia total de llamadas cuando falta la clave;
- ocultación de nombre, correo, teléfono y cédula antes de la solicitud;
- ausencia de un arreglo `models` o fallback pago;
- rechazo de precios y compatibilidad inventados;
- error HTTP convertido en estado honesto;
- origen OpenRouter/local y conservación de fuentes reales;
- derivación estructural sin llamar al proveedor.

Verificación manual sin clave:

1. Preguntar `¿Qué pegante necesito para porcelanato?`.
2. Confirmar el distintivo `Catálogo local`, el aviso de OpenRouter no configurado y los enlaces al sitio oficial y al CSV.
3. Preguntar `¿Qué pegante uso para reforzar una viga?` y confirmar la derivación a un ingeniero estructural.
4. Abrir `Nueva conversación` y confirmar que el historial queda vacío y aislado.

Con una clave configurada, la comprobación manual esperada es que una consulta de catálogo muestre `OpenRouter · gratis`. Esa comprobación sí consumiría la cuota gratuita del proveedor y no forma parte de las pruebas automatizadas.

## Qué no pudo verificarse

- **No se hizo una llamada real a OpenRouter:** el formulario seguro para añadir la clave fue descartado y `OPENROUTER_API_KEY` no estaba configurado. Por tanto, no se verificaron latencia, disponibilidad efectiva ni redacción real del modelo.
- **La disponibilidad futura del modelo gratuito puede cambiar:** un error o retiro del modelo se muestra como fallo honesto y activa el modo local, nunca un modelo pago.
- **No se verificó una versión publicada:** la publicación estaba expresamente excluida de esta entrega.

La compilación y la vista previa local sí se comprobaron; las pruebas no realizaron solicitudes a OpenRouter ni utilizaron datos personales reales.
