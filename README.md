# RepasoClaro

Organiza tus cursos y repasos en una página, y tus actividades de cada día en
otra. Puedes elegir si quieres recibir avisos mientras la página esté abierta.

La app usa React, Spring Boot y MySQL. Funciona en tu equipo con XAMPP; no
necesita una cuenta ni se publica en internet.

## Preparar la base de datos

1. Abre XAMPP e inicia **MySQL**.
2. Entra a `http://localhost/phpmyadmin`.
3. Abre **Importar**, selecciona `BD-Avance1DWI.sql` y pulsa **Importar**.
4. Se crearán la base `organizador_repasos` y las tablas para cursos, temas,
   repasos, actividades y sus repeticiones. El archivo no borra otras bases.

Si ya tenías una base `organizador_repasos` con actividades guardadas, importa
`BD-actualizar-orden-actividades.sql` en phpMyAdmin antes de iniciar el backend.
La actualización añade, si faltan, el orden, horario, duración, prioridad y
campos de repetición; también crea la tabla de series. Conserva las actividades
existentes y se puede ejecutar otra vez sin duplicar columnas o índices. No
vuelvas a importar el archivo de instalación para actualizar una base usada.

Si ya usabas cursos y temas, importa `BD-actualizar-cursos-repasos.sql` en
phpMyAdmin. Este es el archivo único para actualizar cursos y repasos: ajusta
las fechas, permite guardar repasos pendientes sin respuesta y agrega las
columnas del historial que falten. Conserva los repasos hechos y se puede
ejecutar más de una vez. No necesitas importar también
`BD-actualizar-estado-repasos.sql` ni `BD-actualizar-repasos-pendientes.sql`.

Si tu usuario o contraseña de MySQL son distintos de los valores por defecto,
configúralos en la misma ventana de PowerShell donde iniciarás el servidor:

```powershell
$env:DB_USERNAME = "tu_usuario"
$env:DB_PASSWORD = "tu_contraseña"
```

## Iniciar la aplicación

Abre PowerShell en la carpeta principal del proyecto. En una ventana, inicia el
servidor:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

En otra ventana, inicia la página:

```powershell
cd frontend
npm install
npm run dev
```

Abre la dirección que muestra Vite, normalmente `http://localhost:5173`.

## Publicar solo el frontend en Vercel

El frontend está preparado con `frontend/vercel.json`: compila con Vite y
redirige las rutas de la app, como `/cursos` y `/planificacion`, a su página
principal. Para crear o conectar el proyecto en Vercel:

1. Inicia sesión en Vercel y elige **Add New → Project**.
2. Importa el repositorio GitHub `vegeta-2/repaso-claro`.
3. En **Root Directory**, elige `frontend`.
4. Comprueba que **Build Command** sea `npm run build` y **Output Directory**
   sea `dist`. El archivo `vercel.json` de esa carpeta ya contiene estos valores.
5. Si el backend se publica más adelante, añade `VITE_API_URL` en **Environment
   Variables** con la dirección base de ese backend, sin `/` al final, y vuelve
   a publicar. Vite incorpora esta variable al compilar.

Esta configuración solo publica archivos del navegador. La API sigue usando
el backend local `http://localhost:8081` si `VITE_API_URL` no está configurada.
En un sitio público, `localhost` apunta al dispositivo de cada visitante; por
eso guardar y cargar datos no funcionará para ellos hasta que exista un backend
accesible desde internet y se configure `VITE_API_URL`. Consulta la sección de
Render para configurar el backend.

## Publicar el backend en Render

El backend usa Docker y MySQL. En Render crea un **Web Service** conectado a
`vegeta-2/repaso-claro` con estos valores:

1. **Branch:** `main`.
2. **Runtime:** `Docker`.
3. **Root Directory:** `backend`.
4. **Dockerfile Path:** `Dockerfile`.

En **Environment**, configura `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` y
`CORS_ALLOWED_ORIGINS`. Usa los datos de conexión de tu proveedor de MySQL.
Para TiDB Cloud, `DB_URL` tiene este formato:

```text
jdbc:mysql://HOST:4000/organizador_repasos?sslMode=VERIFY_IDENTITY&sslCA=/etc/secrets/tidb-ca.pem
```

Reemplaza `HOST` por el host que muestra TiDB. Descarga el certificado CA de
TiDB y agrégalo en Render, en **Environment → Secret Files**, con la ruta
`/etc/secrets/tidb-ca.pem`. El nombre de usuario y la contraseña van en
`DB_USERNAME` y `DB_PASSWORD`; no los guardes en el repositorio ni los compartas.

Configura `CORS_ALLOWED_ORIGINS` con el origen exacto del frontend, sin ruta ni
barra al final, por ejemplo `https://repaso-claro.vercel.app`. También puedes
añadir más orígenes separados por comas. No uses `*`. Render configura `PORT`
automáticamente; no hace falta agregarlo.

En TiDB, permite las IP de salida que Render muestra para el servicio. No abras
la base a todas las IP. Si eliges el plan gratuito de Render, el servicio puede
suspenderse cuando no se usa y tardar unos segundos en responder al volver.

Una vez publicado el backend, agrega en Vercel la variable `VITE_API_URL` con la
URL base del servicio Render, sin `/` al final, y vuelve a publicar el frontend.
La URL pública de la API no debe incluir `/api`.

## Las dos páginas

- **Planificación diaria:** elige una fecha, agrega actividades, márcalas como
  realizadas y vuelve a abrirlas si hace falta. Cambia su orden arrastrando el
  control de puntos; también puedes usar las flechas de subir y bajar. El orden
  se guarda para ese día y no cambia la fecha ni el estado de las actividades.
  Cada actividad puede tener hora, duración y prioridad. La agenda avisa si se
  cruzan horarios y muestra el progreso del día. Puedes mover una actividad a
  otra fecha o usar el botón **Mañana**. No muestra repasos de cursos.
- **Cursos y repasos:** crea cursos y temas, intenta recordar antes de revisar
  las notas. Aquí aparecen los repasos pendientes,
  las próximas fechas y la gráfica de progreso y retención estimada.

## Cursos y repasos

En **Cursos y repasos**, primero crea un curso. Después agrega dentro de ese
curso los temas que estudiaste, incluyendo la fecha y hora exacta de inicio o
estudio. La app calcula automáticamente las fechas de repaso a 1, 3, 7, 14,
30, 60 y 90 días desde ese momento.

Cada tema permite:

- editar o eliminar el tema y volver a calcular sus fechas futuras;
- ver cada fecha como **Futura**, **Hoy**, **Vencida** o **Hecha**;
- intentar recordar sin notas y después comparar con la nota guardada;
- marcar cada fecha como hecha o pendiente con un solo clic, sin responder
  preguntas, incluso antes o después del día programado; si te equivocas,
  puedes cambiarla otra vez;
- mover o cancelar una fecha individual; al regenerar, solo se reemplazan
  fechas pendientes y se pide confirmación si eso va a cambiar el plan;
- guardar la fecha real en que marcaste cada repaso, sin mover ni borrar las
  otras fechas del plan;
- ver temas estudiados, repasos completados, vencidos, racha y completitud;
- elegir tema y periodo en una gráfica interactiva por curso.

El cronograma es una guía de estudio. Al marcar un repaso, el progreso y la
gráfica se actualizan usando la fecha real registrada. No se pide una valoración
ni se cambian las fechas siguientes. La planificación diaria no se usa para
calcular la curva.

La app se adapta a pantallas pequeñas, incluidos teléfonos Android. En el móvil
los formularios quedan en una columna, las casillas y botones son más fáciles
de tocar, y las gráficas se ajustan al ancho de la pantalla. Cada fecha conserva
su día programado; al marcarla, también se muestra el momento real del clic.

La navegación superior permite cambiar fácilmente entre las dos páginas.

## Horarios y actividades repetidas

Al crear una actividad, indica hora de inicio, duración y prioridad. La
actividad debe terminar antes de la medianoche. Si dos actividades pendientes
se cruzan, la agenda muestra cuáles son para que puedas cambiar sus horarios.
El porcentaje del día cuenta solo las actividades completadas en la fecha que
estás viendo.

Puedes crear una repetición diaria o semanal. En la repetición semanal, marca
los días y elige una fecha final; el período máximo es de un año. Las fechas se
guardan al crear la repetición, por lo que abrir la agenda no crea duplicados.
Desde una actividad repetida puedes editar la serie o cancelarla. Al editar,
se actualizan las actividades futuras pendientes; se conserva el historial
completado y los cambios de fecha individuales. Al cancelar, se quitan las
ocurrencias pendientes desde hoy y se conserva lo que ya completaste.

Al mover una actividad repetida, se mueve solo esa fecha, no toda la serie.
Completarla y reabrirla funciona igual que con una actividad normal.

## Dictar actividades con el micrófono

En el formulario, pulsa **Dictar nombre** o **Dictar nota** y permite el uso
del micrófono cuando el navegador lo pida. El texto reconocido solo se coloca
en el campo correspondiente: revísalo y pulsa **Agregar** o **Guardar** para
confirmar. La app no guarda grabaciones. El dictado depende del navegador y
puede requerir conexión a internet o usar el servicio de reconocimiento de voz
del navegador. Si no está disponible o se bloquea, puedes escribir el texto.

## Repasos: qué hace y qué no hace

La app muestra siete fechas orientativas: 1, 3, 7, 14, 30, 60 y 90 días desde
el inicio de estudio. Intenta recordar el tema antes de mirar tus notas y marca
la fecha cuando termines. La casilla solo registra que hiciste el repaso; no
comprueba cuánto recuerdas ni garantiza un resultado.

La agenda permite elegir cualquier fecha, agregar actividades, marcarlas como
terminadas y volver a abrirlas si hace falta. Las tareas diarias son
independientes de los repasos y no cambian la gráfica de retención.

## Gráfica de la curva del olvido

En **Cursos y repasos**, elige un tema para ver una estimación de retención.
El modelo usa la fecha de estudio o del último repaso marcado y el intervalo
actual; también usa una valoración anterior si la hay. Dibuja los días desde
ese punto hasta 90 días y muestra cuándo cae por debajo de 70 por ciento como
referencia orientativa.

Es una estimación simplificada. No mide la memoria real, no usa las actividades
diarias y no garantiza cuándo olvidarás. Los repasos registrados aparecen como
último punto observado junto con la fecha y el tiempo transcurrido.

## Avisos

Elige una hora y activa **Recordatorios**. El navegador pedirá permiso para
mostrar avisos del sistema; esa decisión la tomas tú. Puedes elegir si quieres
avisos de repasos, actividades o ambos. Si el navegador no permite avisos o
los bloqueaste, la app todavía muestra un aviso dentro de la página cuando está
abierta.

**Importante:** en esta versión local, los avisos se revisan mientras la página
está abierta. El navegador puede retrasarlos si suspende la pestaña. No se
pueden programar cuando cierras la página o el navegador. Para avisos con la app
cerrada se necesita un servicio push y un servidor activo, que este proyecto
todavía no configura.

Puedes activar el sonido y pulsar **Probar sonido** desde el teléfono. El
navegador puede pedir que pruebes el sonido en cada sesión. El tono solo puede
sonar mientras la página está abierta y el navegador permite reproducir audio.
El sonido del aviso del sistema depende también del volumen, el modo silencio y
los ajustes de notificaciones del teléfono; la página no puede forzarlo.

Las preferencias de avisos se guardan en el navegador de este equipo. Los
cursos, temas y actividades se guardan en la base de datos MySQL local.

## Fuentes consultadas

- Cepeda, N. J. y otros (2006). *Distributed practice in verbal recall tasks:
  A review and quantitative synthesis*. **Psychological Bulletin, 132**(3),
  354–380. https://doi.org/10.1037/0033-2909.132.3.354
  Revisión sobre cómo distribuir las sesiones de estudio.
- Karpicke, J. D. y Roediger, H. L. (2008). *The Critical Importance of
  Retrieval for Learning*. **Science, 319**(5865), 966–968.
  https://doi.org/10.1126/science.1152408
  Estudio sobre intentar recuperar lo aprendido y recordar más adelante.
- The Learning Scientists. *Learn how to Study Using... Retrieval Practice*.
  https://www.learningscientists.org/blog/2016/6/23-1
  Guía práctica: intentar recordar primero y luego comprobar con apuntes.
- MDN Web Docs. *Notifications API* y
  *ServiceWorkerRegistration.showNotification()*.
  https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API
  https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/showNotification
  Referencia sobre permisos, avisos del sistema y límites de las notificaciones
  web.

Los datos bibliográficos de los dos artículos académicos se comprobaron en
Crossref: https://api.crossref.org/works/10.1037/0033-2909.132.3.354 y
https://api.crossref.org/works/10.1126/science.1152408.

## Comprobaciones

Desde `backend`, ejecuta `.\mvnw.cmd test`. Desde `frontend`, ejecuta
`npm test`, `npm run lint` y `npm run build`.
