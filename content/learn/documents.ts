import { gradeOf, topicOf } from "./titles";
import type { Draft, ToolId } from "./tools";

/**
 * The mock "AI": templates filled with the topic and grade found in the prompt.
 * Format: "## " heading, "- " bullet, "1. " numbered step, anything else a paragraph.
 */
interface Template {
  original: string;
  simple: string;
  spanish: string;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const templates: Record<ToolId, (topic: string, grade: string) => Template> = {
  chat: (t) => ({
    original: `Here is a way into ${t}.
## Start with
- Ask what people already think, and write down two different answers.
- Agree on one question you want to be able to answer by the end.
## Then
1. Look at one concrete example together.
2. Ask what would change your mind.
3. Finish with one sentence each: what is clearer now?
## Next step
Tell me the age group and the time you have, and I can turn this into a plan.`,
    simple: `Start with one question about ${t}. Look at one example. Then say what you learned in one sentence.`,
    spanish: `Una forma de empezar con «${t}».
## Para empezar
- Pregunta qué piensa ya el grupo y anota dos respuestas distintas.
- Elegid una pregunta para responder al final.
## Después
1. Mirad juntos un ejemplo concreto.
2. Terminad con una frase cada uno.`,
  }),
  homework: (t) => ({
    original: `Let’s work through ${t} one step at a time.
## What you need to know first
- What the question gives you, and what it asks for.
- One rule or key idea from your notes that fits.
## Work it out
1. Write down what you already know in your own words.
2. Do one small step and say why it is allowed.
3. Repeat until only the thing you are looking for is left.
4. Put your answer back into the question to check it.
## Watch out for
- Skipping the check at the end. It catches most mistakes.
- Doing two steps in one line.
## Your turn
Try the next question on your sheet and tell me your first step. I’ll check it before you go on.`,
    simple: `## The idea
Take ${t} in small steps.
## Do this
1. Write what you know.
2. Do one step.
3. Check it.
4. Do the next step.
## Stuck?
Tell me which step, and we will do it together.`,
    spanish: `Vamos a trabajar «${t}» paso a paso.
## Antes de empezar
- Qué datos te da la pregunta y qué te pide.
- Una regla de tus apuntes que encaje.
## Resuélvelo
1. Escribe lo que ya sabes con tus palabras.
2. Haz un paso pequeño y di por qué es correcto.
3. Repite hasta llegar a la respuesta.
4. Comprueba el resultado.`,
  }),
  content: (t, g) => ({
    original: `A one-page worksheet on ${t} for ${g}. About 20 minutes.
## Warm-up
1. Write three words you connect with ${t}.
2. Circle the one you could explain to a friend.
## Read and mark
Read the paragraph in your textbook. Underline one cause and put a box around one effect.
## Practise
1. Draw and label a diagram that shows how it works.
2. Finish the sentence: “This matters because…”
3. Give one example from where you live.
## Stretch
Write a question about ${t} that the page does not answer.`,
    simple: `## Before you read
Write one thing you know about ${t}.
## Draw
Draw a picture and add three labels.
## Finish the sentence
“I learned that…”`,
    spanish: `Ficha de una página sobre «${t}» para ${g}. Unos 20 minutos.
## Para empezar
1. Escribe tres palabras relacionadas con el tema.
2. Rodea la que podrías explicar a un amigo.
## Practica
1. Dibuja y rotula un esquema.
2. Completa la frase: «Esto es importante porque…»
3. Da un ejemplo de tu barrio.`,
  }),
  slides: (t, g) => ({
    original: `Five slides on ${t} for ${g}, with a note for each.
## Slide 1: ${capital(t)}
- The question we will answer today
- Note: take two guesses before moving on.
## Slide 2: What we already know
- Three facts from last lesson
- Note: ask a student to correct the false one.
## Slide 3: The big idea
- One diagram, three labels
- Note: build it up label by label.
## Slide 4: Look closer
- One real example with a photo
- Note: pairs discuss for two minutes.
## Slide 5: Check yourself
- Two quick questions and one to take home
- Note: collect answers on the way out.`,
    simple: `## Slide 1: ${capital(t)}
- What is it?
## Slide 2: See it
- One picture with three labels
## Slide 3: Say it
- Tell your partner one thing you learned`,
    spanish: `Cinco diapositivas sobre «${t}» para ${g}.
## Diapositiva 1: La pregunta
- Qué vamos a responder hoy
## Diapositiva 2: Lo que ya sabemos
- Tres datos de la última clase
## Diapositiva 3: La idea principal
- Un esquema con tres etiquetas
## Diapositiva 4: Un ejemplo real
- Comentadlo en parejas
## Diapositiva 5: Comprueba
- Dos preguntas rápidas`,
  }),
  analytics: (t, g) => ({
    original: `Sample data for ${g}: ${t}.
## In short
Most students are on track. Six need another look at one skill, and it is the same skill for all six.
## What stands out
- 21 of 28 students met the goal, up from 17 last month.
- Written explanations are the weakest area.
- Students who used the practice sheets improved the most.
## What to do next
1. Reteach written explanations to a group of six for 15 minutes.
2. Give the other 22 an extension task.
3. Check again in two weeks with three questions.`,
    simple: `## Good news
21 of 28 students met the goal.
## Needs work
Six students need help explaining their answers in writing.
## Do next
Work with those six for 15 minutes this week.`,
    spanish: `Datos de ejemplo para ${g}: «${t}».
## En resumen
La mayoría avanza bien. Seis estudiantes necesitan repasar la misma destreza.
## Lo más importante
- 21 de 28 alcanzaron el objetivo; el mes pasado fueron 17.
- Las explicaciones escritas son el punto más débil.
## Próximos pasos
1. Repasar con un grupo de seis durante 15 minutos.
2. Volver a comprobar en dos semanas.`,
  }),
  quiz: (t, g) => ({
    original: `Five questions on ${t} for ${g}. 10 marks, about 15 minutes.
## Questions
1. In one sentence, explain ${t}. (1 mark)
2. Name two things that are needed for it to happen. (2 marks)
3. Draw and label a simple diagram. (3 marks)
4. A student says it “just happens by itself”. What would you tell them? (2 marks)
5. Give one example from everyday life and explain it. (2 marks)
## Rubric
- Secure (8–10): explains causes and uses the right terms.
- Developing (5–7): describes what happens but not why.
- Beginning (0–4): names parts without linking them.
## Marking tip
Question 4 shows misconceptions best. Read those answers first.`,
    simple: `## Questions
1. What do you know about ${t}?
2. Name one thing it needs.
3. Draw it and add two labels.
## Marks
One mark for each question, and one for clear labels.`,
    spanish: `Cinco preguntas sobre «${t}» para ${g}. 10 puntos.
## Preguntas
1. Explica en una frase qué significa. (1 punto)
2. Nombra dos cosas necesarias para que ocurra. (2 puntos)
3. Dibuja y rotula un esquema. (3 puntos)
4. Da un ejemplo cotidiano y explícalo. (4 puntos)
## Criterios
- Logrado (8–10): explica las causas con los términos correctos.
- En proceso (5–7): describe, pero no explica por qué.`,
  }),
  lesson: (t, g) => ({
    original: `A 50-minute lesson on ${t} for ${g}.
## Goal
By the end, students can explain ${t} using one example of their own.
## Starter (8 min)
- Show one photo. Ask: “What is going on here, and how do you know?”
- Collect three ideas on the board. Leave the wrong ones up for now.
## Main activity (27 min)
1. Model one example and think aloud. (7 min)
2. Pairs sort eight cards into causes and effects. (12 min)
3. Each pair explains one link to another pair. (8 min)
## Check (10 min)
- Return to the starter ideas. Students fix one and say why.
## Exit ticket (5 min)
- “One thing that would change if…” Finish the sentence.
## You will need
- One photo, eight cards per pair, exit slips`,
    simple: `## Goal
Students can explain ${t} in their own words.
## Do
1. Look at a photo and talk about it.
2. Sort cards with a partner.
3. Say one thing you learned.
## Bring
- A photo and a set of cards`,
    spanish: `Clase de 50 minutos sobre «${t}» para ${g}.
## Objetivo
Al final, cada estudiante explica el tema con un ejemplo propio.
## Inicio (8 min)
- Muestra una foto y pregunta: «¿Qué está pasando y cómo lo sabes?»
## Actividad principal (27 min)
1. Explica un ejemplo en voz alta.
2. En parejas, clasifican ocho tarjetas en causas y efectos.
3. Cada pareja explica una relación a otra pareja.
## Cierre (15 min)
- Corrigen una idea del inicio y dicen por qué.`,
  }),
  newsletter: (t) => ({
    original: `Dear families,
We would like to tell you about ${t}. Here is what is happening and how you can take part.
## What to know
- When: Thursday, 4:00 to 5:30 pm
- Where: main hall, entrance on the school side
- Who: every family is welcome, younger children too
## How to help
- Ask your child what they are most looking forward to.
- Reply by Tuesday if you can spare 30 minutes to help set up.
## Questions?
Reply to this message or call the school office before 3 pm.
Thank you for your support.`,
    simple: `Dear families,
Please join us for ${t}.
- Thursday, 4:00 pm
- Main hall
- Everyone is welcome
Questions? Call the school office.`,
    spanish: `Queridas familias:
Queremos contarles sobre «${t}».
## Información
- Cuándo: jueves, de 16:00 a 17:30
- Dónde: salón principal
- Quién: todas las familias son bienvenidas
## Cómo ayudar
- Respondan antes del martes si pueden ayudar 30 minutos.
Gracias por su apoyo.`,
  }),
  feedback: (t) => ({
    original: `Feedback on ${t}, ready for you to adjust.
## What works
- Your opening makes the point straight away, so the reader knows where you are going.
- You back up your second point with a clear example.
## One thing to improve
Your third paragraph says what happened but not why it matters. Add one sentence that starts with “This shows that…”.
## Next step
1. Reread paragraph three aloud.
2. Add the missing sentence.
3. Swap with a partner and ask if the link is clear.`,
    simple: `## Good
Your first sentence is clear.
## Fix
Tell the reader why paragraph three matters.
## Try
Start with “This shows that…”.`,
    spanish: `Comentarios sobre «${t}».
## Lo que funciona
- El comienzo presenta la idea con claridad.
- El segundo punto tiene un buen ejemplo.
## Para mejorar
El tercer párrafo cuenta qué pasó, pero no por qué importa. Añade una frase que empiece con «Esto demuestra que…».`,
  }),
  attendance: (t, g) => ({
    original: `Sample data for ${g}: ${t}.
## Check in this week
- Student A: 5 days missed, mostly Mondays
- Student B: 4 days missed, late work in two subjects
- Student C: 4 days missed, all in the last two weeks
## Suggested first step
1. A short, friendly call home from someone the student knows.
2. Ask what is getting in the way before talking about rules.
3. Agree on one small change and a date to talk again.
## Keep in mind
A pattern is a reason to ask, not a conclusion. Check with the class teacher first.`,
    simple: `## Three students to check on
- Student A: 5 days missed
- Student B: 4 days missed
- Student C: 4 days missed
## First step
Call home and ask how you can help.`,
    spanish: `Datos de ejemplo para ${g}: «${t}».
## Contactar esta semana
- Estudiante A: 5 días de ausencia, casi siempre lunes
- Estudiante B: 4 días de ausencia y tareas atrasadas
- Estudiante C: 4 días de ausencia en dos semanas
## Primer paso
1. Una llamada breve y amable a la familia.
2. Preguntar qué dificulta la asistencia.`,
  }),
};

/** Keeps the headings with their first two lines each. */
function shorten(text: string): string {
  let kept = 0;
  return text
    .split("\n")
    .filter((line) => {
      if (line.startsWith("## ")) {
        kept = 0;
        return true;
      }
      kept += 1;
      return kept <= 2;
    })
    .slice(0, 10)
    .filter((line, index, lines) => !(line.startsWith("## ") && index === lines.length - 1))
    .join("\n");
}

const LEVELS = `
## Three ways in
- Support: give sentence starters and a worked example. Do the first step together.
- On level: use the task as written.
- Extension: compare two cases and defend which one is the better example.`;

export function documentFor({ toolId, prompt, variant }: Draft): string {
  const template = templates[toolId](topicOf(prompt), gradeOf(prompt));
  if (variant === "shorter") return shorten(template.original);
  if (variant === "levels") return template.original + LEVELS;
  return template[variant];
}
