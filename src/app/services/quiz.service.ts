import { Injectable } from '@angular/core';
import { QuizQuestion, QuizBlock, QuizResult, QuizAttempt } from '../models/quiz';

@Injectable({
  providedIn: 'root'
})
export class QuizService {

  // ═══════════════════════════════════════════════════════════════
  // Preguntas 1-20: Exactas del PRE-TEST DE ORTOGRAFIA Y REDACCION
  // Puntaje total: 20 puntos (1 punto por respuesta correcta)
  // ═══════════════════════════════════════════════════════════════

  private readonly testQuestions: QuizQuestion[] = [

    // ─── BLOQUE A: Tildación (Preguntas 1 al 5) ──────────────────
    {
      id: 1, block: 'tildacion',
      question: '¿Cuál de estas palabras está escrita correctamente?',
      options: ['arbol', 'árbol', 'árbôl', 'arbòl'],
      correctIndex: 1,
      explanation: '"Árbol" es una palabra grave terminada en L (no en N, S ni vocal), por lo tanto lleva tilde.'
    },
    {
      id: 2, block: 'tildacion',
      question: 'Elige la opción correcta para completar la oración: "Mi ___ llegó tarde a casa."',
      options: ['mama', 'mamà', 'mamá', 'Mamá'],
      correctIndex: 2,
      explanation: '"Mamá" es una palabra aguda terminada en vocal, por lo tanto lleva tilde en la última sílaba.'
    },
    {
      id: 3, block: 'tildacion',
      question: '¿Cuál oración está escrita correctamente?',
      options: ['El medico llego tarde', 'El médico llego tarde', 'El medico llegó tarde', 'El médico llegó tarde'],
      correctIndex: 3,
      explanation: '"Médico" es esdrújula (siempre lleva tilde). "Llegó" es aguda terminada en vocal (lleva tilde).'
    },
    {
      id: 4, block: 'tildacion',
      question: '¿Qué palabra necesita tilde?',
      options: ['mesa', 'casa', 'camión', 'libro'],
      correctIndex: 2,
      explanation: '"Camión" es aguda terminada en N, por eso necesita tilde. Las demás son graves terminadas en vocal y no la necesitan.'
    },
    {
      id: 5, block: 'tildacion',
      question: '¿Cuál de estas palabras NO necesita tilde?',
      options: ['árbol', 'lápiz', 'zapato', 'músico'],
      correctIndex: 2,
      explanation: '"Zapato" es grave terminada en vocal, por lo que no lleva tilde. "Árbol" y "lápiz" son graves terminadas en consonante distinta de N o S; "músico" es esdrújula.'
    },

    // ─── BLOQUE B: Uso de Mayúsculas (Preguntas 6 al 10) ─────────
    {
      id: 6, block: 'mayusculas',
      question: '¿Cuál oración está escrita correctamente?',
      options: ['vivo en lima, perú', 'Vivo en Lima, Perú', 'vivo en Lima, perú', 'Vivo en lima, Perú'],
      correctIndex: 1,
      explanation: 'La oración debe iniciar con mayúscula. Los nombres de ciudades y países son nombres propios: "Lima", "Perú".'
    },
    {
      id: 7, block: 'mayusculas',
      question: '¿Cuál nombre propio está bien escrito?',
      options: ['ana garcía', 'Ana garcía', 'ana García', 'Ana García'],
      correctIndex: 3,
      explanation: 'Los nombres y apellidos son nombres propios y siempre se escriben con mayúscula inicial: "Ana García".'
    },
    {
      id: 8, block: 'mayusculas',
      question: '¿Cuál oración empieza correctamente?',
      options: ['hoy es un día soleado', 'Hoy es un día soleado', 'HOY es un día soleado', 'hOY es un día soleado'],
      correctIndex: 1,
      explanation: 'Las oraciones siempre comienzan con mayúscula, pero solo la primera letra.'
    },
    {
      id: 9, block: 'mayusculas',
      question: 'Elige la opción que completa correctamente: "Mi amigo ___ vive en ___."',
      options: ['carlos / trujillo', 'Carlos / trujillo', 'carlos / Trujillo', 'Carlos / Trujillo'],
      correctIndex: 3,
      explanation: 'Los nombres de personas y ciudades son propios y llevan mayúscula: "Carlos", "Trujillo".'
    },
    {
      id: 10, block: 'mayusculas',
      question: '¿Cuál de estas opciones usa MAL las mayúsculas?',
      options: ['Perú es un país bonito', 'Hoy comí arroz con pollo', 'mi Mamá cocina muy bien', 'El río Amazonas es largo'],
      correctIndex: 2,
      explanation: '"Mamá" no necesita mayúscula en medio de oración porque no es nombre propio. Además, la oración debería empezar con "Mi" (mayúscula).'
    },

    // ─── BLOQUE C: Uso de C, S, Z (Preguntas 11 al 15) ───────────
    {
      id: 11, block: 'uso_csz',
      question: '¿Cuál palabra está bien escrita?',
      options: ['sapato', 'zavato', 'zapato', 'çapato'],
      correctIndex: 2,
      explanation: 'Se escribe "zapato" con Z. En español, se usa Z antes de A, O, U.'
    },
    {
      id: 12, block: 'uso_csz',
      question: '¿Cuál es la forma correcta de escribir esta palabra?',
      options: ['sebolla', 'zebolla', 'cebolla', 'seboya'],
      correctIndex: 2,
      explanation: 'Se escribe "cebolla" con C. Antes de E e I se usa C (o S según la palabra), no Z.'
    },
    {
      id: 13, block: 'uso_csz',
      question: 'Elige la oración con todas las palabras bien escritas:',
      options: ['La caza del perro es grande', 'La casa del perro es grande', 'La kasa del perro es grande', 'La cassa del perro es grande'],
      correctIndex: 1,
      explanation: '"Casa" (vivienda) se escribe con S. "Caza" (acción de cazar) tiene otro significado.'
    },
    {
      id: 14, block: 'uso_csz',
      question: '¿Cuál de estas palabras está MAL escrita?',
      options: ['ciudad', 'cerveza', 'zopa', 'cielo'],
      correctIndex: 2,
      explanation: 'Lo correcto es "sopa" con S. "Zopa" no existe; la Z no corresponde aquí.'
    },
    {
      id: 15, block: 'uso_csz',
      question: 'Completa la oración: "El ___ de la fruta estaba dulce."',
      options: ['sumo', 'zumo', 'cumo', 'sumo con z'],
      correctIndex: 1,
      explanation: '"Zumo" (jugo) se escribe con Z. "Sumo" significa "supremo" o se refiere al deporte japonés.'
    },

    // ─── BLOQUE D: Puntuación (Preguntas 16 al 20) ───────────────
    {
      id: 16, block: 'puntuacion',
      question: '¿Qué signo le falta al final? "Hoy fui al parque con mis amigos___"',
      options: [', (coma)', '. (punto)', ': (dos puntos)', '; (punto y coma)'],
      correctIndex: 1,
      explanation: 'Una oración declarativa completa debe terminar con punto.'
    },
    {
      id: 17, block: 'puntuacion',
      question: '¿Cuál oración usa correctamente la coma?',
      options: ['Compré, manzanas peras y uvas', 'Compré manzanas, peras, y uvas', 'Compré manzanas, peras y uvas', 'Compré manzanas peras, y uvas'],
      correctIndex: 2,
      explanation: 'En una enumeración, los elementos se separan con coma, excepto el último que lleva "y" sin coma antes.'
    },
    {
      id: 18, block: 'puntuacion',
      question: '¿Qué signo falta al inicio? "___Cómo te llamas?"',
      options: ['. (punto)', ', (coma)', '¿ (signo de apertura)', '; (punto y coma)'],
      correctIndex: 2,
      explanation: 'En español, las preguntas llevan signo de apertura "¿" al inicio y signo de cierre "?" al final.'
    },
    {
      id: 19, block: 'puntuacion',
      question: '¿Cuál oración está puntuada correctamente?',
      options: ['María come, juega y duerme temprano', 'María, come juega y duerme temprano', 'María come juega, y duerme temprano', 'María come juega y, duerme temprano'],
      correctIndex: 0,
      explanation: 'En una enumeración de verbos, se separan con coma excepto antes de "y": "come, juega y duerme".'
    },
    {
      id: 20, block: 'puntuacion',
      question: 'Elige la opción con la puntuación correcta:',
      options: ['¡Qué bonito día hace hoy!', 'Qué bonito día hace hoy!', '¡Qué bonito día hace hoy', 'Que bonito día hace hoy!'],
      correctIndex: 0,
      explanation: 'Las exclamaciones en español llevan signo de apertura "¡" y cierre "!". "Qué" lleva tilde por ser exclamativo.'
    }
  ];

  // ═══════════════════════════════════════════════════════════════
  // Preguntas 21-40: Práctica adicional (refuerzo)
  // ═══════════════════════════════════════════════════════════════

  private readonly practiceQuestions: QuizQuestion[] = [

    // ─── Tildación extra (21-25) ──────────────────────────────────
    {
      id: 21, block: 'tildacion',
      question: '¿Cuál es la forma correcta?',
      options: ['telefono', 'teléfono', 'telefóno', 'telefonó'],
      correctIndex: 1,
      explanation: '"Teléfono" es una palabra esdrújula. Todas las esdrújulas siempre llevan tilde.'
    },
    {
      id: 22, block: 'tildacion',
      question: 'Selecciona la palabra correctamente acentuada:',
      options: ['exámen', 'examen', 'examén', 'èxamen'],
      correctIndex: 1,
      explanation: '"Examen" es grave terminada en N, por lo tanto NO lleva tilde.'
    },
    {
      id: 23, block: 'tildacion',
      question: '¿Cuál de estas palabras lleva tilde diacrítica correctamente?',
      options: ['El sabe la respuesta', 'Él sabe la respuesta', 'Èl sabe la respuesta', 'el sabe la Respuesta'],
      correctIndex: 1,
      explanation: '"Él" lleva tilde diacrítica cuando es pronombre personal. Sin tilde ("el") es artículo.'
    },
    {
      id: 24, block: 'tildacion',
      question: '¿Cuál oración usa correctamente la tilde?',
      options: ['Dame mas agua', 'Dame más agua', 'Dame màs agua', 'Dame Más agua'],
      correctIndex: 1,
      explanation: '"Más" lleva tilde diacrítica cuando es adverbio de cantidad. Sin tilde ("mas") equivale a "pero".'
    },
    {
      id: 25, block: 'tildacion',
      question: '¿Cuál palabra está correctamente escrita?',
      options: ['pagina', 'pàgina', 'página', 'pagiña'],
      correctIndex: 2,
      explanation: '"Página" es esdrújula (acento en la antepenúltima sílaba). Las esdrújulas siempre llevan tilde.'
    },

    // ─── Mayúsculas extra (26-30) ─────────────────────────────────
    {
      id: 26, block: 'mayusculas',
      question: '¿Cuál oración es correcta?',
      options: ['El Presidente viajó a europa', 'el presidente viajó a Europa', 'El presidente viajó a Europa', 'El presidente Viajó a europa'],
      correctIndex: 2,
      explanation: 'Los cargos como "presidente" van en minúscula. "Europa" es nombre propio y va en mayúscula.'
    },
    {
      id: 27, block: 'mayusculas',
      question: '¿Cuál opción es correcta?',
      options: ['Ayer fui al Colegio san marcos', 'ayer fui al colegio San Marcos', 'Ayer fui al colegio San Marcos', 'Ayer fui al colegio san marcos'],
      correctIndex: 2,
      explanation: 'Los nombres de instituciones llevan mayúscula ("San Marcos"), pero la palabra genérica "colegio" va en minúscula.'
    },
    {
      id: 28, block: 'mayusculas',
      question: '¿Qué oración tiene las mayúsculas correctas?',
      options: ['el río amazonas es largo', 'El río Amazonas es largo', 'El Río Amazonas es largo', 'el Río amazonas es largo'],
      correctIndex: 1,
      explanation: '"Amazonas" es nombre propio. "Río" en este contexto es genérico y va en minúscula.'
    },
    {
      id: 29, block: 'mayusculas',
      question: '¿Cuál está correctamente escrita?',
      options: ['Hablo español y Francés', 'Hablo Español y francés', 'Hablo español y francés', 'hablo español y francés'],
      correctIndex: 2,
      explanation: 'Los nombres de idiomas se escriben en minúscula en español: "español", "francés".'
    },
    {
      id: 30, block: 'mayusculas',
      question: '¿Cuál oración usa correctamente las mayúsculas?',
      options: ['El Lunes iré al Doctor', 'el lunes iré al doctor', 'El lunes iré al doctor', 'El lunes iré al Doctor'],
      correctIndex: 2,
      explanation: 'Los días de la semana y los cargos profesionales se escriben en minúscula: "lunes", "doctor".'
    },

    // ─── C, S, Z extra (31-35) ────────────────────────────────────
    {
      id: 31, block: 'uso_csz',
      question: '¿Cuál palabra está correctamente escrita?',
      options: ['conoser', 'conozer', 'conocer', 'conoçer'],
      correctIndex: 2,
      explanation: '"Conocer" se escribe con C. Antes de E se usa C en esta familia de palabras.'
    },
    {
      id: 32, block: 'uso_csz',
      question: '¿Cuál es la forma correcta?',
      options: ['organisación', 'organización', 'organizasión', 'organizacion'],
      correctIndex: 1,
      explanation: '"Organización" se escribe con Z en "-zación". Además lleva tilde por ser aguda terminada en N.'
    },
    {
      id: 33, block: 'uso_csz',
      question: '¿Cuál oración es correcta?',
      options: ['Voy a realisar el trabajo', 'Voy a realizar el trabajo', 'Voy a realiçar el trabajo', 'Voy a realicar el trabajo'],
      correctIndex: 1,
      explanation: '"Realizar" se escribe con Z. Los verbos terminados en -izar llevan Z.'
    },
    {
      id: 34, block: 'uso_csz',
      question: '¿Cuál palabra está bien escrita?',
      options: ['adolecente', 'adolescente', 'adolesente', 'adolezente'],
      correctIndex: 1,
      explanation: '"Adolescente" se escribe con SC. Es una excepción importante que hay que memorizar.'
    },
    {
      id: 35, block: 'uso_csz',
      question: '¿Cuál es correcta?',
      options: ['siencia', 'ciencia', 'ziensia', 'siensia'],
      correctIndex: 1,
      explanation: '"Ciencia" se escribe con C antes de I. La combinación CI- es la forma correcta.'
    },

    // ─── Puntuación extra (36-40) ─────────────────────────────────
    {
      id: 36, block: 'puntuacion',
      question: '¿Cuál oración tiene la puntuación correcta?',
      options: ['Quiero ir pero no puedo', 'Quiero ir, pero no puedo', 'Quiero ir. pero no puedo', 'Quiero, ir pero no puedo'],
      correctIndex: 1,
      explanation: 'Antes de "pero" siempre se escribe coma: "Quiero ir, pero no puedo."'
    },
    {
      id: 37, block: 'puntuacion',
      question: '¿Cuál usa correctamente los dos puntos?',
      options: ['Compré: estas frutas manzana y pera', 'Compré estas frutas: manzana y pera', 'Compré estas: frutas manzana y pera', ': Compré estas frutas manzana y pera'],
      correctIndex: 1,
      explanation: 'Los dos puntos se usan para introducir una enumeración que ha sido anunciada.'
    },
    {
      id: 38, block: 'puntuacion',
      question: '¿Cuál oración es correcta?',
      options: ['Hola Juan como estás', 'Hola Juan, como estás', 'Hola, Juan, ¿cómo estás?', 'Hola Juan, ¿como estás?'],
      correctIndex: 2,
      explanation: 'El vocativo "Juan" se separa con comas. La pregunta lleva "¿" al inicio. "Cómo" lleva tilde por ser interrogativo.'
    },
    {
      id: 39, block: 'puntuacion',
      question: '¿Cuál signo es correcto después de un saludo en una carta?',
      options: ['Estimado profesor,', 'Estimado profesor.', 'Estimado profesor:', 'Estimado profesor;'],
      correctIndex: 2,
      explanation: 'Después del saludo en una carta se usan dos puntos (:), no coma ni punto.'
    },
    {
      id: 40, block: 'puntuacion',
      question: '¿Cuál oración está correctamente puntuada?',
      options: ['Sí quiero ir', 'Sí, quiero ir', 'Si quiero ir,', 'Si, quiero ir'],
      correctIndex: 1,
      explanation: '"Sí" (afirmación) lleva tilde diacrítica y se separa con coma cuando precede a una oración: "Sí, quiero ir."'
    }
  ];

  getTestQuestions(): QuizQuestion[] {
    return [...this.testQuestions];
  }

  getPracticeQuestions(): QuizQuestion[] {
    return [...this.practiceQuestions];
  }

  getQuestions(): QuizQuestion[] {
    return [...this.testQuestions, ...this.practiceQuestions];
  }

  getQuestionsByBlock(block: QuizBlock): QuizQuestion[] {
    return this.getQuestions().filter(q => q.block === block);
  }

  getTestQuestionsByBlock(block: QuizBlock): QuizQuestion[] {
    return this.testQuestions.filter(q => q.block === block);
  }

  getBlockLabel(block: QuizBlock): string {
    const labels: Record<QuizBlock, string> = {
      tildacion: 'Tildación',
      mayusculas: 'Uso de Mayúsculas',
      uso_csz: 'Uso de C, S, Z',
      puntuacion: 'Puntuación'
    };
    return labels[block];
  }

  getAllBlocks(): QuizBlock[] {
    return ['tildacion', 'mayusculas', 'uso_csz', 'puntuacion'];
  }

  evaluateQuiz(attempts: QuizAttempt[]): QuizResult {
    const allQuestions = this.getQuestions();
    const correctAnswers = attempts.filter(a => a.isCorrect).length;
    const blocks = this.getAllBlocks();

    const byBlock = blocks.map(block => {
      const blockAttempts = attempts.filter(a => {
        const q = allQuestions.find(qq => qq.id === a.questionId);
        return q?.block === block;
      });
      return {
        block,
        total: blockAttempts.length,
        correct: blockAttempts.filter(a => a.isCorrect).length
      };
    });

    return {
      totalQuestions: attempts.length,
      correctAnswers,
      score: attempts.length > 0 ? Math.round((correctAnswers / attempts.length) * 100) : 0,
      byBlock,
      attempts,
      date: new Date()
    };
  }

  checkAnswer(questionId: number, selectedIndex: number): { isCorrect: boolean; explanation: string } {
    const allQuestions = this.getQuestions();
    const question = allQuestions.find(q => q.id === questionId);
    if (!question) return { isCorrect: false, explanation: 'Pregunta no encontrada.' };
    return {
      isCorrect: selectedIndex === question.correctIndex,
      explanation: question.explanation
    };
  }
}
