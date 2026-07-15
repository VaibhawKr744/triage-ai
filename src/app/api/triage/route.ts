import Groq from "groq-sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { chatTurnSchema, triageResultSchema, MIN_FOLLOWUP_QUESTIONS, MAX_FOLLOWUP_QUESTIONS, TRIAGE_SYSTEM_PROMPT } from "@/lib/triage";

const requestSchema = z.object({ conversation: z.array(chatTurnSchema).min(1) });

// Groq's structured-output param takes a plain JSON schema, so we derive it straight from
// the zod schema instead of hand-maintaining a second copy (as Gemini's Type enum required).
const responseJsonSchema = z.toJSONSchema(triageResultSchema);

const REQUEST_TIMEOUT_MS = 15_000;

export async function POST(request: Request) {
  const body = requestSchema.safeParse(await request.json());
  if (!body.success) {
    console.error("[triage] invalid request body", body.error.flatten());
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { conversation } = body.data;
  console.log(`[triage] request received, ${conversation.length} turn(s)`);

  // Each assistant turn so far is a question already asked. Hard bounds enforced here in
  // code — never rely on the model alone to honor the min/max instructions in the prompt.
  const questionsAsked = conversation.filter((turn) => turn.role === "assistant").length;
  const mustKeepAsking = questionsAsked < MIN_FOLLOWUP_QUESTIONS;
  const mustFinish = questionsAsked >= MAX_FOLLOWUP_QUESTIONS;

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY, timeout: REQUEST_TIMEOUT_MS });
  const startedAt = Date.now();

  async function callGroq(forceKeepAsking: boolean) {
    const reminder = mustFinish
      ? `You have reached the maximum of ${MAX_FOLLOWUP_QUESTIONS} questions. Set "done" to true now and give your best final verdict based on everything gathered so far — do not ask another question.`
      : forceKeepAsking
        ? `You have only asked ${questionsAsked} question(s) so far, which is below the required minimum of ${MIN_FOLLOWUP_QUESTIONS}. You MUST set "done" to false and ask another clarifying question now — do not give a final verdict yet, even for an apparent emergency.`
        : null;

    const response = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        { role: "system", content: TRIAGE_SYSTEM_PROMPT },
        ...conversation.map((turn) => ({ role: turn.role, content: turn.text })),
        ...(reminder ? [{ role: "system" as const, content: reminder }] : []),
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "triage_result", schema: responseJsonSchema, strict: true },
      },
    });

    const text = response.choices[0]?.message?.content;
    if (!text) throw new Error("Empty response from model");
    return triageResultSchema.parse(JSON.parse(text));
  }

  try {
    console.log(
      "[triage] calling Groq...",
      mustFinish ? "(forcing final verdict, question cap reached)" : mustKeepAsking ? "(below minimum question count)" : "",
    );
    let result = await callGroq(false);
    console.log(`[triage] Groq responded in ${Date.now() - startedAt}ms, done = ${result.done}`);

    // Hard minimum: if the model tried to conclude before enough questions were asked,
    // retry once with an explicit correction rather than silently trusting an early verdict.
    if (mustKeepAsking && result.done) {
      console.warn(`[triage] model concluded after only ${questionsAsked} question(s), retrying with correction`);
      result = await callGroq(true);
      console.log(`[triage] retry done = ${result.done}`);
      if (result.done) {
        console.error("[triage] model still concluded early after correction — proceeding with its verdict anyway");
      }
    }

    // Hard maximum: never trust the model alone to stop.
    if (mustFinish) result = { ...result, done: true };

    console.log("[triage] success, done =", result.done);
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[triage] call failed after ${Date.now() - startedAt}ms:`, error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `Triage model call failed: ${message}` }, { status: 502 });
  }
}
