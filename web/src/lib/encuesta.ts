// Opciones de la encuesta anónima "¿Cómo nos conociste?".
// La usan la página /es/encuesta/ (/en/survey/) y la tarjeta flotante (SurveyNudge).
// Los valores se guardan siempre en español para que las respuestas de ambos
// idiomas se puedan sumar; solo cambian las etiquetas que ve la persona.

// [valor guardado (español), etiqueta ES, etiqueta EN]
export type Opcion = [string, string, string];

export const ORIGENES: Opcion[] = [
  ['Instagram', 'Instagram', 'Instagram'],
  ['TikTok', 'TikTok', 'TikTok'],
  ['Google o Google Maps', 'Google o Google Maps', 'Google or Google Maps'],
  ['Recomendación de un amigo o familiar', 'Me lo recomendó un amigo o familiar', 'A friend or family member'],
  ['Hotel o concierge', 'Mi hotel o un concierge', 'My hotel or a concierge'],
  ['Pasé por el frente', 'Pasé por el frente', 'I walked by'],
  ['Evento anterior en Ana', 'Estuve en un evento en Ana', 'I attended an event at Ana'],
  ['Wedding o event planner', 'Un wedding o event planner', 'A wedding or event planner'],
  ['Otro', 'Otro', 'Other'],
];

export const EDADES = ['18–24', '25–34', '35–44', '45–54', '55+'];

export const SEXOS: Opcion[] = [
  ['Mujer', 'Mujer', 'Woman'],
  ['Hombre', 'Hombre', 'Man'],
  ['Otro', 'Otro', 'Other'],
  ['Prefiero no decir', 'Prefiero no decir', 'Prefer not to say'],
];

/** Función que suma las respuestas (netlify/functions/encuesta.mts). */
export const ENCUESTA_URL = '/api/encuesta';
