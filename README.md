# Asistente de Comunicación Académica

Chatbot educativo para mejorar ortografía, redacción y comprensión lectora en español, con autenticación y persistencia en Firebase, motor de corrección híbrido (API + reglas propias) y un módulo de quiz para reforzar el aprendizaje.

## Características

- **Autenticación de usuarios**: registro e inicio de sesión con Firebase Authentication (email/contraseña), rutas protegidas con `AuthGuard`.
- **Chat con corrección de texto**: analiza el texto del usuario combinando la API de [LanguageTool](https://languagetool.org/) con un motor de reglas propio en español:
  - Tildación (agudas, esdrújulas, diacríticas)
  - Uso de mayúsculas (nombres propios, inicio de oración)
  - Uso de C, S, Z (homófonos comunes)
  - Puntuación (¿¡, comas, enumeraciones)
  - Detección de repeticiones, muletillas, registro informal y coherencia en textos largos
  - Caché de respuestas de la API, reintentos y *fallback* local si la API no responde
- **Conversaciones múltiples**: historial de conversaciones por usuario, persistido en Firestore, con títulos automáticos y borrado.
- **Seguimiento de progreso**: estadísticas por tipo de ejercicio (tildación, mayúsculas, C/S/Z, puntuación, redacción, comprensión), historial de ejercicios y errores más frecuentes, persistido por usuario en Firestore.
- **Quiz de refuerzo**: pre-test oficial (20 preguntas) y banco de práctica adicional (20 preguntas) organizados en 4 bloques temáticos, con modo por bloque, revisión de respuestas y retroalimentación.
- **Tema claro/oscuro**: con detección de preferencia del sistema y persistencia local.

## Tecnologías Utilizadas

- **Angular 18**: framework principal
- **TypeScript**: lenguaje de programación
- **Firebase** (`@angular/fire`): Authentication y Firestore
- **LanguageTool API**: corrección gramatical y ortográfica en español
- **SCSS**: estilos y diseño
- **RxJS**: programación reactiva
- **Angular Material / CDK**: dependencias de UI disponibles en el proyecto

## Instalación

1. Clona el repositorio:
```bash
git clone <url-del-repositorio>
cd academic-chatbot
```

2. Instala las dependencias:
```bash
npm install
```

3. Configura Firebase en `src/environments/environment.ts` y `src/environments/environment.prod.ts` con las credenciales de tu proyecto Firebase (`apiKey`, `authDomain`, `projectId`, etc.).

4. Ejecuta el servidor de desarrollo:
```bash
ng serve
```

5. Abre tu navegador en `http://localhost:4200/`

## Uso

1. **Regístrate o inicia sesión** con tu email y contraseña.
2. **Escribe un texto** en el chat para que el asistente lo revise: recibirás correcciones y sugerencias de mejora.
3. **Consulta tu progreso** en el panel lateral: estadísticas por tipo de error y evolución.
4. **Practica con el Quiz**: responde el pre-test o los ejercicios de práctica por bloque temático.
5. **Gestiona tus conversaciones**: crea nuevas, cámbiate entre ellas o elimínalas desde la barra lateral.

## Estructura del Proyecto

```
src/
├── app/
│   ├── components/
│   │   ├── login/          # Inicio de sesión y registro
│   │   ├── main/           # Layout principal (sidebar, tabs, conversaciones)
│   │   ├── chat/           # Chat de revisión de texto
│   │   ├── quiz/           # Quiz de refuerzo (pre-test y práctica)
│   │   └── progress/       # Panel de estadísticas y progreso
│   ├── services/
│   │   ├── auth.service.ts        # Autenticación con Firebase
│   │   ├── auth.guard.ts          # Protección de rutas
│   │   ├── chatbot.service.ts     # Lógica de corrección (API + reglas propias)
│   │   ├── messages.service.ts    # Persistencia de conversaciones/mensajes en Firestore
│   │   ├── progress.service.ts    # Gestión y persistencia del progreso
│   │   ├── quiz.service.ts        # Preguntas y evaluación del quiz
│   │   └── theme.service.ts       # Tema claro/oscuro
│   ├── models/
│   │   ├── message.ts       # Modelo de mensaje y tipos de ejercicio
│   │   ├── progress.ts      # Modelo de progreso y estadísticas
│   │   ├── quiz.ts          # Modelo de preguntas, intentos y resultados
│   │   └── user.ts          # Modelo de usuario
│   └── app.module.ts        # Módulo principal
├── environments/            # Configuración de Firebase (dev/prod)
└── styles.scss              # Estilos globales
```

## Desarrollo

### Comandos Útiles

```bash
# Servidor de desarrollo
ng serve

# Build para producción
ng build

# Ejecutar tests
ng test

# Generar nuevo componente
ng generate component nombre-componente

# Generar nuevo servicio
ng generate service nombre-servicio
```

### Agregar Nuevas Funcionalidades

1. **Nuevas reglas de ortografía/gramática**: agrega el patrón correspondiente en `chatbot.service.ts` (por ejemplo en `HOMOFONOS_CSZ`, `ESDRUJULAS_COMUNES`, `AGUDAS_CON_TILDE` o los métodos `check*`).
2. **Nuevas preguntas de quiz**: agrégalas en `quiz.service.ts`, dentro de `testQuestions` o `practiceQuestions`, respetando el `QuizBlock` correspondiente.
3. **Nuevos tipos de ejercicio**: extiende `ExerciseType` en `message.ts` y actualiza `statsByType` en `progress.ts`.

## Notas de seguridad

Este proyecto usa Firestore como base de datos. Antes de desplegar a producción, revisa y ajusta las reglas de seguridad de Firestore para que cada usuario solo pueda leer/escribir sus propios documentos (por `uid`), en vez de reglas abiertas a cualquier usuario autenticado.

## Licencia

Este proyecto está bajo la Licencia MIT.

## Contacto

Para preguntas o sugerencias, por favor contacta al equipo de desarrollo.
