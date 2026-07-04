import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Message, ExerciseType } from '../models/message';
import { Observable, of, BehaviorSubject, firstValueFrom } from 'rxjs';
import { map, catchError, retry, tap, timeout } from 'rxjs/operators';
import { MessagesService } from './messages.service';

@Injectable({
  providedIn: 'root'
})
export class ChatbotService implements OnDestroy {
  private messages: Message[] = [];
  private conversationId: string | null = null;
  private readonly LANGUAGE_TOOL_API = 'https://api.languagetool.org/v2/check';
  private readonly CACHE_TTL = 60 * 60 * 1000;
  private readonly API_TIMEOUT = 10000;
  private readonly MAX_CACHE_SIZE = 100;

  private apiCache: Map<string, { data: any; timestamp: number }> = new Map();
  private cacheCleanupTimer: ReturnType<typeof setInterval> | null = null;

  private isLoadingSubject = new BehaviorSubject<boolean>(false);
  public isLoading$ = this.isLoadingSubject.asObservable();

  private readonly CONECTORES = [
    'además', 'por otro lado', 'sin embargo', 'por tanto',
    'no obstante', 'en consecuencia', 'por ende', 'en efecto',
    'así mismo', 'del mismo modo', 'por su parte',
    'por el contrario', 'a diferencia de', 'mientras que',
    'dado que', 'puesto que', 'ya que'
  ];

  private readonly SINONIMOS: { [key: string]: string[] } = {
    'muy': ['bastante', 'sumamente', 'extremadamente', 'notablemente', 'considerablemente'],
    'bueno': ['excelente', 'perfecto', 'óptimo', 'magnífico', 'sobresaliente', 'destacado'],
    'malo': ['terrible', 'pésimo', 'deficiente', 'inadecuado', 'inferior', 'deplorable'],
    'decir': ['afirmar', 'sostener', 'manifestar', 'expresar', 'declarar', 'señalar'],
    'hacer': ['realizar', 'ejecutar', 'efectuar', 'llevar a cabo', 'elaborar'],
    'ver': ['observar', 'contemplar', 'presenciar', 'apreciar', 'percibir'],
    'tener': ['poseer', 'contar con', 'disponer de', 'ostentar'],
    'poner': ['colocar', 'ubicar', 'establecer', 'situar', 'depositar'],
    'ir': ['dirigirse', 'encaminarse', 'trasladarse', 'acudir', 'desplazarse'],
    'dar': ['entregar', 'proporcionar', 'otorgar', 'conceder', 'facilitar'],
    'llegar': ['arribar', 'alcanzar', 'presentarse', 'acceder'],
    'pasar': ['transcurrir', 'suceder', 'acontecer', 'ocurrir'],
    'grande': ['enorme', 'amplio', 'extenso', 'vasto', 'considerable'],
    'pequeño': ['diminuto', 'reducido', 'escaso', 'mínimo', 'modesto'],
    'importante': ['relevante', 'significativo', 'trascendental', 'fundamental', 'crucial'],
    'problema': ['dificultad', 'inconveniente', 'obstáculo', 'conflicto', 'complicación'],
    'cosa': ['elemento', 'asunto', 'objeto', 'aspecto', 'cuestión'],
    'parte': ['sección', 'porción', 'fragmento', 'segmento', 'componente'],
    'forma': ['manera', 'modo', 'método', 'procedimiento', 'estilo'],
    'lugar': ['sitio', 'espacio', 'ubicación', 'zona', 'área']
  };

  private readonly ESDRUJULAS_COMUNES: { [key: string]: string } = {
    'grafico': 'gráfico', 'tecnica': 'técnica', 'mecanica': 'mecánica',
    'musica': 'música', 'medico': 'médico', 'numero': 'número',
    'clasico': 'clásico', 'logico': 'lógico', 'basico': 'básico',
    'publico': 'público', 'practico': 'práctico', 'teorico': 'teórico',
    'historico': 'histórico', 'politico': 'político', 'economico': 'económico',
    'quimico': 'químico', 'fisico': 'físico', 'biologico': 'biológico',
    'matematica': 'matemática', 'estadistica': 'estadística', 'gramatica': 'gramática',
    'pagina': 'página', 'lampara': 'lámpara', 'pajaro': 'pájaro',
    'arbol': 'árbol', 'carcel': 'cárcel', 'dificil': 'difícil',
    'facil': 'fácil', 'util': 'útil', 'fertil': 'fértil',
    'debil': 'débil', 'movil': 'móvil', 'agil': 'ágil',
    'angel': 'ángel', 'cancer': 'cáncer', 'crater': 'cráter',
    'lapiz': 'lápiz', 'automovil': 'automóvil', 'cesped': 'césped',
    'mastil': 'mástil', 'fragil': 'frágil', 'esteril': 'estéril',
    'fenomeno': 'fenómeno', 'proposito': 'propósito', 'metodo': 'método',
    'analisis': 'análisis', 'sintesis': 'síntesis', 'hipotesis': 'hipótesis',
    'diagnostico': 'diagnóstico', 'pronostico': 'pronóstico', 'simpatico': 'simpático',
    'romantico': 'romántico', 'dramatico': 'dramático', 'fantastico': 'fantástico',
    'articulo': 'artículo', 'capitulo': 'capítulo', 'vehiculo': 'vehículo',
    'pelicula': 'película', 'piramide': 'pirámide', 'silaba': 'sílaba',
    'esdrujula': 'esdrújula', 'telefono': 'teléfono', 'kilometro': 'kilómetro',
    'centimetro': 'centímetro', 'termometro': 'termómetro', 'simbolo': 'símbolo',
    'limite': 'límite', 'codigo': 'código', 'credito': 'crédito',
    'deposito': 'depósito', 'estimulo': 'estímulo', 'obstaculo': 'obstáculo',
    'espectaculo': 'espectáculo', 'musculo': 'músculo', 'circulo': 'círculo',
    'rectangulo': 'rectángulo', 'triangulo': 'triángulo', 'penultima': 'penúltima',
    'ultima': 'última', 'maxima': 'máxima', 'minima': 'mínima',
    'optima': 'óptima', 'pesima': 'pésima', 'intima': 'íntima'
  };

  private readonly AGUDAS_CON_TILDE: { [key: string]: string } = {
    'acion': 'ación',
    'cafe': 'café', 'mama': 'mamá', 'papa': 'papá',
    'sofa': 'sofá', 'alla': 'allá', 'aca': 'acá',
    'atras': 'atrás', 'ademas': 'además', 'quizas': 'quizás',
    'jamas': 'jamás', 'detras': 'detrás', 'compas': 'compás',
    'despues': 'después', 'traves': 'través', 'interes': 'interés',
    'ingles': 'inglés', 'frances': 'francés', 'portugues': 'portugués',
    'tambien': 'también', 'segun': 'según', 'algun': 'algún',
    'ningun': 'ningún', 'comun': 'común', 'salon': 'salón',
    'corazon': 'corazón', 'razon': 'razón', 'cancion': 'canción',
    'leccion': 'lección', 'educacion': 'educación', 'informacion': 'información',
    'comunicacion': 'comunicación', 'organizacion': 'organización',
    'situacion': 'situación', 'relacion': 'relación', 'evaluacion': 'evaluación',
    'investigacion': 'investigación', 'direccion': 'dirección',
    'poblacion': 'población', 'atencion': 'atención', 'operacion': 'operación',
    'religion': 'religión', 'opinion': 'opinión', 'decision': 'decisión',
    'television': 'televisión', 'conclusion': 'conclusión', 'version': 'versión',
    'expresion': 'expresión', 'presion': 'presión', 'sesion': 'sesión',
    'pension': 'pensión', 'mision': 'misión', 'vision': 'visión',
    'pasion': 'pasión', 'ocasion': 'ocasión', 'comprension': 'comprensión',
    'coleccion': 'colección', 'produccion': 'producción', 'construccion': 'construcción'
  };

  private readonly DIACRITICAS: { sin: string; con: string; reglaSin: string; reglaCon: string }[] = [
    { sin: 'tu', con: 'tú', reglaSin: 'adjetivo posesivo (tu casa)', reglaCon: 'pronombre personal (tú cantas)' },
    { sin: 'el', con: 'él', reglaSin: 'artículo (el libro)', reglaCon: 'pronombre personal (él estudia)' },
    { sin: 'mi', con: 'mí', reglaSin: 'adjetivo posesivo (mi perro)', reglaCon: 'pronombre personal (para mí)' },
    { sin: 'si', con: 'sí', reglaSin: 'condicional (si llueve)', reglaCon: 'afirmación o pronombre (dijo que sí / volvió en sí)' },
    { sin: 'de', con: 'dé', reglaSin: 'preposición (de madera)', reglaCon: 'verbo dar (que me dé el libro)' },
    { sin: 'se', con: 'sé', reglaSin: 'pronombre (se fue)', reglaCon: 'verbo saber/ser (yo sé / sé bueno)' },
    { sin: 'te', con: 'té', reglaSin: 'pronombre (te quiero)', reglaCon: 'sustantivo bebida (una taza de té)' },
    { sin: 'mas', con: 'más', reglaSin: 'conjunción equivalente a "pero"', reglaCon: 'adverbio de cantidad (más grande)' },
    { sin: 'aun', con: 'aún', reglaSin: 'equivalente a "incluso" (aun así)', reglaCon: 'equivalente a "todavía" (aún no llega)' }
  ];

  private readonly HOMOFONOS_CSZ: { incorrecto: RegExp; correcto: string; explicacion: string }[] = [
    { incorrecto: /\bsapato\b/gi, correcto: 'zapato', explicacion: 'Se escribe con Z: "zapato"' },
    { incorrecto: /\bsavato\b/gi, correcto: 'zapato', explicacion: 'Se escribe con Z: "zapato"' },
    { incorrecto: /\bzavato\b/gi, correcto: 'zapato', explicacion: 'Se escribe con Z: "zapato"' },
    { incorrecto: /\bsebolla\b/gi, correcto: 'cebolla', explicacion: 'Se escribe con C: "cebolla"' },
    { incorrecto: /\bzebolla\b/gi, correcto: 'cebolla', explicacion: 'Se escribe con C: "cebolla"' },
    { incorrecto: /\bseboya\b/gi, correcto: 'cebolla', explicacion: 'Se escribe con C y LL: "cebolla"' },
    { incorrecto: /\bzopa\b/gi, correcto: 'sopa', explicacion: 'Se escribe con S: "sopa"' },
    { incorrecto: /\bsielo\b/gi, correcto: 'cielo', explicacion: 'Se escribe con C: "cielo"' },
    { incorrecto: /\bsiudad\b/gi, correcto: 'ciudad', explicacion: 'Se escribe con C: "ciudad"' },
    { incorrecto: /\bsiruela\b/gi, correcto: 'ciruela', explicacion: 'Se escribe con C: "ciruela"' },
    { incorrecto: /\bsinco\b/gi, correcto: 'cinco', explicacion: 'Se escribe con C: "cinco"' },
    { incorrecto: /\bsien\b/gi, correcto: 'cien', explicacion: 'Se escribe con C: "cien"' },
    { incorrecto: /\bsiencia\b/gi, correcto: 'ciencia', explicacion: 'Se escribe con C: "ciencia"' },
    { incorrecto: /\bserro\b/gi, correcto: 'cerro', explicacion: 'Se escribe con C: "cerro" (monte)' },
    { incorrecto: /\bservesa\b/gi, correcto: 'cerveza', explicacion: 'Se escribe con C y Z: "cerveza"' },
    { incorrecto: /\bserveza\b/gi, correcto: 'cerveza', explicacion: 'Se escribe con C: "cerveza"' },
    { incorrecto: /\bcervesa\b/gi, correcto: 'cerveza', explicacion: 'Se escribe con Z: "cerveza"' },
    { incorrecto: /\bkasa\b/gi, correcto: 'casa', explicacion: 'Se escribe con C: "casa"' },
    { incorrecto: /\bcassa\b/gi, correcto: 'casa', explicacion: 'Una sola S: "casa"' },
    { incorrecto: /\bconoser\b/gi, correcto: 'conocer', explicacion: 'Se escribe con C: "conocer"' },
    { incorrecto: /\bdesir\b/gi, correcto: 'decir', explicacion: 'Se escribe con C: "decir"' },
    { incorrecto: /\bhaser\b/gi, correcto: 'hacer', explicacion: 'Se escribe con C: "hacer"' },
    { incorrecto: /\bconsiencia\b/gi, correcto: 'conciencia', explicacion: 'Se escribe "conciencia" (sin S)' },
    { incorrecto: /\badolecente\b/gi, correcto: 'adolescente', explicacion: 'Se escribe con SC: "adolescente"' },
    { incorrecto: /\bconoscimiento\b/gi, correcto: 'conocimiento', explicacion: 'Se escribe con C: "conocimiento"' },
    { incorrecto: /\borganisacion\b/gi, correcto: 'organización', explicacion: 'Se escribe con Z: "organización"' },
    { incorrecto: /\brealisar\b/gi, correcto: 'realizar', explicacion: 'Se escribe con Z: "realizar"' },
    { incorrecto: /\banalisar\b/gi, correcto: 'analizar', explicacion: 'Se escribe con Z: "analizar"' },
    { incorrecto: /\butilisar\b/gi, correcto: 'utilizar', explicacion: 'Se escribe con Z: "utilizar"' },
  ];

  constructor(private http: HttpClient, private messagesService: MessagesService) {
    this.cacheCleanupTimer = setInterval(() => this.cleanOldCache(), this.CACHE_TTL);
  }

  ngOnDestroy(): void {
    if (this.cacheCleanupTimer) {
      clearInterval(this.cacheCleanupTimer);
      this.cacheCleanupTimer = null;
    }
  }

  getMessages(): Observable<Message[]> {
    return of(this.messages);
  }

  sendMessage(text: string): Observable<Message> {
    const userMessage: Message = {
      id: this.generateId(),
      text: text,
      isUser: true,
      timestamp: new Date()
    };

    this.messages.push(userMessage);
    this.ensureConversation().then(conversationId => {
      this.messagesService.addMessage(conversationId, 'user', text).catch(err => console.error('Persist user msg error:', err));
    }).catch(err => console.error('Create conversation error:', err));
    this.isLoadingSubject.next(true);

    return this.processMessageWithAPI(text).pipe(
      map(botResponse => {
        this.messages.push(botResponse);
        if (this.conversationId) {
          this.messagesService
            .addMessage(
              this.conversationId,
              'ai',
              botResponse.text,
              botResponse.exerciseType,
              { corrections: botResponse.corrections || [], suggestions: botResponse.suggestions || [] }
            )
            .catch(err => console.error('Persist bot msg error:', err));
        }
        this.isLoadingSubject.next(false);
        return botResponse;
      }),
      catchError(error => {
        this.isLoadingSubject.next(false);
        console.error('Error procesando mensaje:', error);
        const fallbackResponse = this.processMessageBasic(text);
        this.messages.push(fallbackResponse);
        return of(fallbackResponse);
      })
    );
  }

  private async ensureConversation(): Promise<string> {
    if (this.conversationId) {
      return this.conversationId;
    }
    const id = await firstValueFrom(this.messagesService.createConversation());
    this.conversationId = id || '';
    return this.conversationId;
  }

  public async getOrCreateConversationId(): Promise<string> {
    return this.ensureConversation();
  }

  public setConversation(conversationId: string): void {
    this.conversationId = conversationId;
  }

  public async startNewConversation(): Promise<string> {
    const id = await firstValueFrom(this.messagesService.createConversation());
    this.conversationId = id || '';
    return this.conversationId;
  }

  // ─── API Integration ───────────────────────────────────────────

  private processMessageWithAPI(text: string): Observable<Message> {
    return this.checkTextWithLanguageTool(text).pipe(
      map(languageToolData => {
        const corrections = this.extractCorrections(languageToolData);
        const allSuggestions = this.generateEnhancedSuggestions(text, languageToolData);
        const correctedText = this.applyCorrectionsToText(text, languageToolData);

        const criticalCorrections = corrections.filter(c =>
          c.toLowerCase().includes('corrección') ||
          c.toLowerCase().includes('error') ||
          c.toLowerCase().includes('incorrecto')
        );
        const styleSuggestions = allSuggestions.filter(s =>
          !s.toLowerCase().includes('oración larga detectada') &&
          !s.toLowerCase().includes('antes:') &&
          !s.toLowerCase().includes('sugerencia:')
        );
        const rewriteSuggestions = allSuggestions.filter(s =>
          s.toLowerCase().includes('oración larga detectada') ||
          s.toLowerCase().includes('antes:') ||
          s.toLowerCase().includes('sugerencia:')
        );

        const exerciseType = this.determineExerciseType(text, criticalCorrections, allSuggestions);

        return {
          id: this.generateId(),
          text: this.generateEnhancedResponse(text, criticalCorrections, correctedText, styleSuggestions, rewriteSuggestions),
          isUser: false,
          timestamp: new Date(),
          corrections: criticalCorrections,
          suggestions: [...styleSuggestions, ...rewriteSuggestions],
          exerciseType
        };
      }),
      catchError(error => {
        console.error('Error calling LanguageTool API:', error);
        return of(this.processMessageBasic(text));
      })
    );
  }

  private checkTextWithLanguageTool(text: string): Observable<any> {
    const cacheKey = this.generateCacheKey(text);
    const cached = this.apiCache.get(cacheKey);

    if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
      return of(cached.data);
    }

    const body = new HttpParams()
      .set('text', text)
      .set('language', 'es');

    return this.http.post(this.LANGUAGE_TOOL_API, body.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }).pipe(
      retry(2),
      timeout(this.API_TIMEOUT),
      tap(response => {
        if (this.apiCache.size >= this.MAX_CACHE_SIZE) {
          const oldestKey = this.apiCache.keys().next().value;
          if (oldestKey) this.apiCache.delete(oldestKey);
        }
        this.apiCache.set(cacheKey, { data: response, timestamp: Date.now() });
      }),
      catchError(error => {
        console.error('Error en LanguageTool API:', error);
        throw error;
      })
    );
  }

  private generateCacheKey(text: string): string {
    const str = text.trim().toLowerCase();
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const hash = (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
    return `lt_${hash}_${str.length}`;
  }

  private cleanOldCache(): void {
    const now = Date.now();
    for (const [key, value] of this.apiCache.entries()) {
      if (now - value.timestamp > this.CACHE_TTL) {
        this.apiCache.delete(key);
      }
    }
  }

  private extractCorrections(languageToolData: any): string[] {
    const corrections: string[] = [];
    if (!languageToolData?.matches) return corrections;

    languageToolData.matches.forEach((match: any) => {
      const errorText = match.context?.text?.substring(
        match.context.offset,
        match.context.offset + match.context.length
      );

      if (match.replacements?.length > 0) {
        const correction = match.replacements[0].value;
        const explanation = this.getExplanationForError(match);
        corrections.push(`${match.message}\n${explanation}\nCorrección: "${errorText}" → "${correction}"`);
      } else {
        const explanation = this.getExplanationForError(match);
        corrections.push(`${match.message}\n${explanation} en "${errorText}"`);
      }
    });

    return corrections;
  }

  private getExplanationForError(match: any): string {
    const errorType = match.rule?.category?.id || match.rule?.id || '';

    if (errorType.includes('ACENTUACION') || errorType.includes('ACCENT')) {
      return 'Regla de acentuación: Las esdrújulas siempre llevan tilde. Las agudas llevan tilde si terminan en N, S o vocal. Las graves llevan tilde si NO terminan en N, S o vocal.';
    }
    if (errorType.includes('CONCORDANCIA') || errorType.includes('AGREEMENT')) {
      return 'Concordancia: Las palabras deben coincidir en género y número. Ej: "los problemas" (correcto), "las problema" (incorrecto).';
    }
    if (errorType.includes('DEQUEISMO') || errorType.includes('QUEISMO')) {
      return 'Dequeísmo/Queísmo: Uso incorrecto de preposiciones con "que". Ej: "Creo que..." (correcto), "Creo de que..." (incorrecto).';
    }
    if (errorType.includes('UPPERCASE') || errorType.includes('MAYUSCULA')) {
      return 'Los nombres propios, ciudades, países e inicios de oración deben comenzar con mayúscula.';
    }

    const explanations: { [key: string]: string } = {
      'GRAMMAR': 'Error gramatical que afecta la estructura de la oración.',
      'TYPOGRAPHY': 'Error de tipografía.',
      'STYLE': 'Sugerencia de estilo para mejorar la claridad.',
      'SPELLING': 'Error ortográfico. La ortografía correcta es fundamental en la comunicación.',
    };
    return explanations[errorType] || 'Revisa este aspecto para mejorar la calidad de tu texto.';
  }

  // ─── Exercise Type Detection (content-based) ──────────────────

  determineExerciseType(text: string, corrections: string[] = [], suggestions: string[] = []): ExerciseType {
    const textLower = text.toLowerCase();
    const all = [...corrections, ...suggestions].join(' ').toLowerCase();

    let scores: Record<ExerciseType, number> = {
      tildacion: 0, mayusculas: 0, uso_csz: 0,
      puntuacion: 0, redaccion: 0, comprension: 0
    };

    // Analyze the text content for accent issues
    for (const word of textLower.split(/\s+/)) {
      const clean = word.replace(/[^a-záéíóúüñ]/g, '');
      if (this.ESDRUJULAS_COMUNES[clean]) scores.tildacion += 2;
      if (this.AGUDAS_CON_TILDE[clean]) scores.tildacion += 2;
    }

    // Check for C/S/Z issues
    for (const rule of this.HOMOFONOS_CSZ) {
      if (rule.incorrecto.test(text)) { scores.uso_csz += 3; rule.incorrecto.lastIndex = 0; }
    }

    // Check for uppercase issues
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    for (const s of sentences) {
      const trimmed = s.trim();
      if (trimmed.length > 0 && trimmed[0] !== trimmed[0].toUpperCase()) scores.mayusculas += 2;
    }

    // Check for punctuation issues
    if (text.length > 10 && !text.match(/[.!?]$/)) scores.puntuacion += 2;
    if (text.includes('?') && !text.includes('¿')) scores.puntuacion += 3;
    if (text.includes('!') && !text.includes('¡')) scores.puntuacion += 3;

    // Analyze corrections/suggestions feedback
    if (all.includes('tilde') || all.includes('acento') || all.includes('acentuación')) scores.tildacion += 2;
    if (all.includes('mayúscula') || all.includes('minúscula')) scores.mayusculas += 2;
    if (all.includes('c, s, z') || all.includes('ortograf')) scores.uso_csz += 2;
    if (all.includes('puntuación') || all.includes('coma') || all.includes('punto')) scores.puntuacion += 2;

    // Longer texts lean toward redaccion/comprension
    if (text.length >= 200) scores.redaccion += 2;
    if (text.length >= 400) scores.comprension += 3;

    const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    if (best[1] === 0) {
      if (text.length < 50) return 'tildacion';
      if (text.length < 200) return 'redaccion';
      return 'comprension';
    }
    return best[0] as ExerciseType;
  }

  // ─── Fallback basic processing ────────────────────────────────

  private processMessageBasic(text: string): Message {
    const corrections = this.checkAllRules(text);
    const suggestions = this.generateBasicSuggestions(text);
    const exerciseType = this.determineExerciseType(text, corrections, suggestions);

    return {
      id: this.generateId(),
      text: this.generateResponse(text, corrections, suggestions),
      isUser: false,
      timestamp: new Date(),
      corrections,
      suggestions,
      exerciseType
    };
  }

  // ─── Comprehensive Rule Checks ────────────────────────────────

  private checkAllRules(text: string): string[] {
    const corrections: string[] = [];
    this.checkAccentuation(text, corrections);
    this.checkCapitalization(text, corrections);
    this.checkCSZ(text, corrections);
    this.checkPunctuationRules(text, corrections);
    return corrections;
  }

  private checkAccentuation(text: string, corrections: string[]): void {
    const words = text.split(/\s+/);
    for (const raw of words) {
      const clean = raw.replace(/[^a-záéíóúüñA-ZÁÉÍÓÚÜÑ]/g, '').toLowerCase();
      if (!clean) continue;

      if (this.ESDRUJULAS_COMUNES[clean]) {
        corrections.push(`Tilde: "${raw}" debe escribirse "${this.ESDRUJULAS_COMUNES[clean]}". Las esdrújulas siempre llevan tilde.`);
      }
      if (this.AGUDAS_CON_TILDE[clean]) {
        corrections.push(`Tilde: "${raw}" debe escribirse "${this.AGUDAS_CON_TILDE[clean]}". Palabra aguda que lleva tilde.`);
      }
    }
  }

  private checkCapitalization(text: string, corrections: string[]): void {
    // After each sentence-ending punctuation, next word should be capitalized
    const sentences = text.split(/(?<=[.!?¿¡])\s+/);
    for (const sentence of sentences) {
      const trimmed = sentence.replace(/^[¿¡]+/, '').trim();
      if (trimmed.length > 0 && /^[a-záéíóúüñ]/.test(trimmed)) {
        corrections.push(`Mayúscula: La oración "${trimmed.substring(0, 30)}..." debe iniciar con mayúscula.`);
      }
    }

    // Known proper nouns that should be capitalized (common cities/countries)
    const properNouns: { pattern: RegExp; correct: string }[] = [
      { pattern: /\blima\b/g, correct: 'Lima' },
      { pattern: /\bperú\b/g, correct: 'Perú' },
      { pattern: /\bperu\b/g, correct: 'Perú' },
      { pattern: /\btrujillo\b/g, correct: 'Trujillo' },
      { pattern: /\barequipa\b/g, correct: 'Arequipa' },
      { pattern: /\bcusco\b/g, correct: 'Cusco' },
      { pattern: /\bespañ[a]\b/g, correct: 'España' },
      { pattern: /\bméxico\b/g, correct: 'México' },
      { pattern: /\bmexico\b/g, correct: 'México' },
      { pattern: /\bcolombia\b/g, correct: 'Colombia' },
      { pattern: /\bargentina\b/g, correct: 'Argentina' },
      { pattern: /\bchile\b/g, correct: 'Chile' },
      { pattern: /\bbolivia\b/g, correct: 'Bolivia' },
      { pattern: /\becuador\b/g, correct: 'Ecuador' },
      { pattern: /\bamazonas\b/g, correct: 'Amazonas' },
    ];

    for (const { pattern, correct } of properNouns) {
      const matches = text.match(pattern);
      if (matches) {
        for (const m of matches) {
          if (m !== correct && m[0] === m[0].toLowerCase()) {
            corrections.push(`Mayúscula: "${m}" es un nombre propio y debe escribirse "${correct}".`);
          }
        }
      }
    }

    // Detect wrongly capitalized common nouns mid-sentence
    const midSentenceCapital = /(?<=[a-záéíóúüñ]\s)(Mama|Papa|Hermano|Hermana|Tio|Tia|Primo|Prima|Abuelo|Abuela|Profesor|Profesora)\b/g;
    let match;
    while ((match = midSentenceCapital.exec(text)) !== null) {
      corrections.push(`Mayúscula innecesaria: "${match[1]}" no requiere mayúscula en medio de la oración. Escribir "${match[1].toLowerCase()}".`);
    }
  }

  private checkCSZ(text: string, corrections: string[]): void {
    for (const rule of this.HOMOFONOS_CSZ) {
      rule.incorrecto.lastIndex = 0;
      let match;
      while ((match = rule.incorrecto.exec(text)) !== null) {
        corrections.push(`Ortografía C/S/Z: "${match[0]}" es incorrecto. ${rule.explicacion}. Corrección: "${match[0]}" → "${rule.correcto}"`);
      }
    }

    // Contextual casa vs caza check
    if (/\bcaza\b/i.test(text) && /\b(del|de la|del|mi|tu|su|una|la)\s+caza\b/i.test(text)) {
      if (/\b(perro|gato|animal|mascota|jardín|grande|pequeña|bonita|nueva)\b/i.test(text)) {
        corrections.push('Posible confusión: ¿Quisiste decir "casa" (vivienda) en lugar de "caza" (cacería)?');
      }
    }
  }

  private checkPunctuationRules(text: string, corrections: string[]): void {
    // Missing opening question mark
    if (text.includes('?') && !text.includes('¿')) {
      corrections.push('Puntuación: En español, las preguntas deben tener signo de apertura "¿" y cierre "?". Ej: "¿Cómo te llamas?"');
    }

    // Missing opening exclamation mark
    if (text.includes('!') && !text.includes('¡')) {
      corrections.push('Puntuación: En español, las exclamaciones deben tener signo de apertura "¡" y cierre "!". Ej: "¡Qué bonito día!"');
    }

    // Sentence doesn't end with punctuation
    const trimmed = text.trim();
    if (trimmed.length > 15 && !/[.!?…]$/.test(trimmed)) {
      corrections.push('Puntuación: La oración debe terminar con un signo de puntuación (. ! ? ...)');
    }

    // Comma before "pero", "sino", "aunque"
    const adversatives = ['pero', 'sino', 'aunque', 'sin embargo'];
    for (const adv of adversatives) {
      const idx = text.toLowerCase().indexOf(adv);
      if (idx > 0) {
        const before = text.substring(Math.max(0, idx - 2), idx);
        if (!before.includes(',') && before.trim().length > 0) {
          corrections.push(`Puntuación: Se recomienda colocar una coma antes de "${adv}". Ej: "Quería ir, ${adv}..."`);
        }
      }
    }

    // Enumeration comma check (simple heuristic)
    const enumPattern = /\b(\w+)\s+(\w+)\s+y\s+(\w+)\b/;
    const enumMatch = text.match(enumPattern);
    if (enumMatch) {
      const before = text.substring(0, text.indexOf(enumMatch[0]));
      if (before.match(/\b(compré|compre|tengo|hay|son|fueron|había|tiene|traje|llevé|necesito)\b/i)) {
        if (!enumMatch[0].includes(',')) {
          corrections.push(`Puntuación: En enumeraciones, separa los elementos con coma. Ej: "${enumMatch[1]}, ${enumMatch[2]} y ${enumMatch[3]}".`);
        }
      }
    }
  }

  // ─── Enhanced Suggestions (for API path) ──────────────────────

  private generateEnhancedSuggestions(text: string, languageToolData?: any): string[] {
    const suggestions: string[] = [];

    this.checkAccentuationSuggestions(text, suggestions);
    this.checkCapitalizationSuggestions(text, suggestions);
    this.checkCSZSuggestions(text, suggestions);
    this.checkPunctuationSuggestions(text, suggestions);
    this.checkDiacriticsSuggestions(text, suggestions);
    this.detectWordRepetition(text, suggestions);
    this.detectFillerWords(text, suggestions);
    this.analyzeSentenceStructure(text, suggestions);
    this.analyzeCoherence(text, suggestions);
    this.detectRegister(text, suggestions);
    this.suggestConnectors(text, suggestions);
    this.suggestSynonyms(text, suggestions);

    return suggestions;
  }

  private checkAccentuationSuggestions(text: string, suggestions: string[]): void {
    const words = text.split(/\s+/);
    for (const raw of words) {
      const clean = raw.replace(/[^a-záéíóúüñA-ZÁÉÍÓÚÜÑ]/g, '').toLowerCase();
      if (!clean) continue;

      if (this.ESDRUJULAS_COMUNES[clean]) {
        suggestions.push(`Tilde: "${raw}" → "${this.ESDRUJULAS_COMUNES[clean]}". Regla: las esdrújulas siempre llevan tilde.`);
      }
      if (this.AGUDAS_CON_TILDE[clean]) {
        suggestions.push(`Tilde: "${raw}" → "${this.AGUDAS_CON_TILDE[clean]}". Regla: palabra aguda terminada en N, S o vocal.`);
      }
    }
  }

  private checkCapitalizationSuggestions(text: string, suggestions: string[]): void {
    const sentences = text.split(/(?<=[.!?])\s+/);
    for (const s of sentences) {
      const t = s.replace(/^[¿¡]+/, '').trim();
      if (t.length > 0 && /^[a-záéíóúüñ]/.test(t)) {
        suggestions.push(`Mayúscula: "${t.substring(0, 25)}..." debería iniciar con mayúscula.`);
      }
    }
  }

  private checkCSZSuggestions(text: string, suggestions: string[]): void {
    for (const rule of this.HOMOFONOS_CSZ) {
      rule.incorrecto.lastIndex = 0;
      if (rule.incorrecto.test(text)) {
        suggestions.push(`Ortografía: ${rule.explicacion}. Correcto: "${rule.correcto}".`);
        rule.incorrecto.lastIndex = 0;
      }
    }
  }

  private checkPunctuationSuggestions(text: string, suggestions: string[]): void {
    if (text.includes('?') && !text.includes('¿')) {
      suggestions.push('Puntuación: Falta el signo de apertura "¿". En español siempre se usa: "¿...?"');
    }
    if (text.includes('!') && !text.includes('¡')) {
      suggestions.push('Puntuación: Falta el signo de apertura "¡". En español siempre se usa: "¡...!"');
    }
    const t = text.trim();
    if (t.length > 15 && !/[.!?…]$/.test(t)) {
      suggestions.push('Puntuación: Tu texto no termina con signo de puntuación. Usa punto (.), signo de interrogación (?) o exclamación (!).');
    }
  }

  private checkDiacriticsSuggestions(text: string, suggestions: string[]): void {
    const textLower = text.toLowerCase();
    for (const d of this.DIACRITICAS) {
      const regex = new RegExp(`\\b${d.sin}\\b`, 'g');
      if (regex.test(textLower)) {
        suggestions.push(`Tilde diacrítica: Verifica "${d.sin}" → ¿debería ser "${d.con}"?\n• Sin tilde: ${d.reglaSin}\n• Con tilde: ${d.reglaCon}`);
      }
    }
  }

  private detectWordRepetition(text: string, suggestions: string[]): void {
    const words = text.toLowerCase().split(/\s+/);
    const wordCount: { [key: string]: number } = {};
    words.forEach(word => {
      const clean = word.replace(/[^a-záéíóúüñ]/g, '');
      if (clean.length > 3) wordCount[clean] = (wordCount[clean] || 0) + 1;
    });

    for (const [word, count] of Object.entries(wordCount)) {
      if (count > 2 && this.SINONIMOS[word]) {
        suggestions.push(`Repetición: "${word}" aparece ${count} veces. Alternativas: ${this.SINONIMOS[word].slice(0, 3).join(', ')}`);
      }
    }
  }

  private detectFillerWords(text: string, suggestions: string[]): void {
    const fillerDefs = ['este', 'o sea', 'pues', 'bueno', 'entonces', 'como'];
    const fillers = fillerDefs.map(w => ({ word: w, count: this.countOccurrences(text, w) }));

    for (const f of fillers) {
      if (f.count > 2) {
        suggestions.push(`Muletilla: "${f.word}" aparece ${f.count} veces. Considera reducir su uso.`);
      }
    }

    const totalFillers = fillers.reduce((s, f) => s + f.count, 0);
    const wordCount = text.split(/\s+/).length;
    if (wordCount > 0 && (totalFillers / wordCount) * 100 > 5) {
      suggestions.push('Tu texto tiene alta densidad de muletillas. Intenta eliminar palabras como "o sea", "pues", "entonces".');
    }
  }

  private countOccurrences(text: string, word: string): number {
    return (text.match(new RegExp(`\\b${word}\\b`, 'gi')) || []).length;
  }

  private analyzeSentenceStructure(text: string, suggestions: string[]): void {
    let sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length === 0 && text.trim().length > 0) sentences = [text.trim()];

    const longOnes = sentences.filter(s => s.trim().split(/\s+/).length > 25);
    if (longOnes.length > 0) {
      for (const s of longOnes) {
        const wc = s.trim().split(/\s+/).length;
        suggestions.push(`Oración larga detectada (${wc} palabras). Considera dividirla en oraciones más cortas para mayor claridad.`);
      }
    }

    const shortOnes = sentences.filter(s => s.trim().split(/\s+/).length < 3);
    if (shortOnes.length > sentences.length * 0.3 && sentences.length > 2) {
      suggestions.push('Muchas oraciones son muy cortas. Combínalas o añade detalles para mejorar el flujo.');
    }
  }

  private analyzeCoherence(text: string, suggestions: string[]): void {
    if (text.length < 200) return;

    const connectors = ['además', 'también', 'sin embargo', 'por otro lado', 'por tanto',
      'en consecuencia', 'por ende', 'no obstante', 'por el contrario', 'en efecto', 'de hecho'];
    const found = connectors.filter(c => text.toLowerCase().includes(c));

    if (found.length === 0) {
      suggestions.push(`Cohesión: Para textos largos, usa conectores para mejorar el flujo. Ejemplos: ${connectors.slice(0, 4).join(', ')}`);
    }

    if (text.length > 300) {
      const hasIntro = /^(introduc|resumen|este|en este|el presente|el objetivo)/i.test(text.substring(0, 100));
      const hasConclusion = /(conclu|finalmente|en resumen|en conclusión|para finalizar|en síntesis)/i.test(text.substring(text.length - 150));

      if (!hasIntro) suggestions.push('Estructura: Considera añadir una introducción que presente el tema.');
      if (!hasConclusion) suggestions.push('Estructura: Considera añadir una conclusión que sintetice las ideas principales.');
    }
  }

  private detectRegister(text: string, suggestions: string[]): void {
    const textLower = text.toLowerCase();
    const informalMarkers = ['o sea', 'pues', 'bueno', 'mira', 'tío', 'chaval', 'eh', 'vale', 'ya', 'guay', 'chévere', 'bacán'];
    const informalCount = informalMarkers.filter(m => textLower.includes(m)).length;

    if (informalCount > 0) {
      suggestions.push(`Registro informal detectado (${informalCount} marcadores). Para contexto académico, reemplaza: "o sea" → "es decir", "pues" → "por tanto", "bueno" → "así pues".`);
    }
  }

  private suggestConnectors(text: string, suggestions: string[]): void {
    if (text.length > 100) {
      const hasConnector = this.CONECTORES.some(c => text.toLowerCase().includes(c));
      if (!hasConnector) {
        suggestions.push(`Conectores: Para textos largos, usa conectores como: ${this.CONECTORES.slice(0, 4).join(', ')}`);
      }
    }
  }

  private suggestSynonyms(text: string, suggestions: string[]): void {
    for (const [word, syns] of Object.entries(this.SINONIMOS)) {
      const matches = text.match(new RegExp(`\\b${word}\\b`, 'gi'));
      if (matches && matches.length > 1) {
        suggestions.push(`Variedad léxica: "${word}" se repite. Alternativas: ${syns.slice(0, 3).join(', ')}`);
      }
    }
  }

  private generateBasicSuggestions(text: string): string[] {
    const suggestions: string[] = [];
    if (text.length > 50) {
      const hasConnector = this.CONECTORES.some(c => text.toLowerCase().includes(c));
      if (!hasConnector) {
        suggestions.push('Usa conectores como "además", "por otro lado", "sin embargo" para enriquecer tu texto.');
      }
    }
    return suggestions;
  }

  // ─── Text Correction ──────────────────────────────────────────

  private applyCorrectionsToText(originalText: string, languageToolData: any): string {
    if (!languageToolData?.matches?.length) return originalText;

    let correctedText = originalText;
    const sortedMatches = [...languageToolData.matches].sort((a: any, b: any) =>
      (b.offset || 0) - (a.offset || 0)
    );

    sortedMatches.forEach((match: any) => {
      if (match.replacements?.length > 0) {
        const offset = match.offset ?? 0;
        const length = match.length ?? 0;
        const replacement = match.replacements[0].value;
        correctedText = correctedText.substring(0, offset) + replacement + correctedText.substring(offset + length);
      }
    });

    return correctedText;
  }

  // ─── Response Generation ───────────────────────────────────────

  private generateEnhancedResponse(
    originalText: string,
    corrections: string[],
    correctedText: string,
    styleSuggestions: string[],
    rewriteSuggestions: string[]
  ): string {
    let response = '**Análisis del texto**\n\n';

    if (corrections.length > 0) {
      response += '**Errores detectados:**\n';
      corrections.forEach((c, i) => {
        const clean = c.replace(/<[^>]*>/g, '').replace(/\n/g, ' ');
        response += `${i + 1}. ${clean}\n\n`;
      });
    } else {
      response += 'No se encontraron errores críticos de ortografía o gramática.\n\n';
    }

    response += '**Texto corregido:**\n\n';
    if (correctedText !== originalText) {
      response += `"${correctedText}"\n\n`;
    } else {
      response += `"${originalText}"\n(No se requirieron correcciones)\n\n`;
    }

    const allSuggestions = [...rewriteSuggestions, ...styleSuggestions];
    if (allSuggestions.length > 0) {
      response += '**Sugerencias para mejorar:**\n\n';
      allSuggestions.forEach((s, i) => {
        response += `${i + 1}. ${s.replace(/\n/g, ' ')}\n\n`;
      });
    }

    if (corrections.length === 0 && allSuggestions.length === 0) {
      response += '\n¡Excelente trabajo! Tu texto está muy bien escrito y estructurado.';
    } else if (corrections.length === 0) {
      response += '\n**Tu texto es correcto gramaticalmente.** Las sugerencias te ayudarán a mejorar el estilo.';
    }

    return response;
  }

  private generateResponse(text: string, corrections: string[], suggestions: string[]): string {
    let response = 'He revisado tu texto. ';

    if (corrections.length > 0) {
      response += 'Encontré algunos aspectos que puedes mejorar:\n';
      corrections.forEach(c => { response += `• ${c}\n`; });
    }

    if (suggestions.length > 0) {
      response += '\nSugerencias para mejorar tu redacción:\n';
      suggestions.forEach(s => { response += `• ${s}\n`; });
    }

    if (corrections.length === 0 && suggestions.length === 0) {
      response += '¡Excelente! Tu texto está muy bien escrito.';
    }

    return response;
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  resetChat(): void {
    this.messages = [];
  }
}
