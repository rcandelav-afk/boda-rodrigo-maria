# Rodrigo & María — 8 de mayo de 2027

Web de la boda en Huerta del Conde (Cáceres).

## Web pública
- HTML, CSS y JavaScript estáticos.
- Publicación gratuita con GitHub Pages.
- No se almacenan nombres, teléfonos ni respuestas de invitados en este repositorio.

## Confirmaciones RSVP
La interfaz del formulario está integrada en la web. Para activar el almacenamiento privado:

1. Abre https://script.google.com/ con la cuenta de Google que vaya a custodiar las respuestas.
2. Crea un proyecto nuevo de Apps Script.
3. Copia el contenido de `google-apps-script/Code.gs` en el editor, sustituyendo el contenido de `Código.gs`.
4. Guarda el proyecto y ejecuta una vez la función `setup`. Autoriza los permisos solicitados.
5. La función crea una hoja de cálculo en tu Google Drive. Mantén esa hoja privada; no la compartas públicamente.
6. En Apps Script, pulsa **Implementar → Nueva implementación → Aplicación web**.
7. Ejecutar como: **tu cuenta**. Quién tiene acceso: **Cualquier usuario**. Esto permite que los invitados envíen respuestas sin iniciar sesión.
8. Implementa y copia la URL que termina en `/exec`.
9. Añadiremos esa URL a `rsvp-config.js` como valor de `window.RSVP_ENDPOINT`.

### Privacidad y límites
- El repositorio es público; no subas aquí datos de invitados ni la hoja de cálculo.
- La hoja de respuestas se crea en tu Drive y debe permanecer privada.
- El endpoint de envío será accesible públicamente para recibir confirmaciones. El script valida los campos, limita el tamaño de los envíos, usa un campo trampa y aplica una breve limitación de repetición por email. No es una verificación de identidad ni una protección absoluta contra abuso.
- No compartas la URL de administración ni la hoja de respuestas.
- El formulario admite hasta 10 personas por envío en esta primera configuración; se puede ajustar en `google-apps-script/Code.gs` y `script.js`.
- El sistema guarda una fila por persona, con su asistencia, alergias/necesidades alimentarias y preferencia de menú, además de los datos de transporte y contacto del grupo.
- La fecha límite que muestra el formulario es el 1 de marzo de 2027; se puede cambiar en `index.html`.

## Archivos
- `index.html`: estructura y formulario RSVP.
- `styles.css`: diseño adaptable.
- `script.js`: cuenta atrás, navegación y lógica del formulario.
- `rsvp-config.js`: URL pública del endpoint Apps Script (pendiente de configurar).
- `google-apps-script/Code.gs`: backend y creación de hoja privada.
