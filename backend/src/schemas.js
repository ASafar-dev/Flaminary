import * as z from "zod";

const email = z.string().trim().toLowerCase().max(254, "Keep the email address within 254 characters.").pipe(z.email("Enter a valid email address."));
const password = z.string().min(8, "Use at least 8 characters for the password.").refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Use a password of 72 UTF-8 bytes or fewer.");

export const registerSchema = z.strictObject({
  name: z.string().trim().min(2, "Use at least 2 characters for your name.").max(80, "Keep your name within 80 characters."),
  email,
  password,
});
export const loginSchema = z.strictObject({ email, password });
export const emptyQuerySchema = z.strictObject({});
export const idSchema = z.strictObject({ id: z.uuid("Use a valid challenge ID.") });
export const completionSchema = z.strictObject({ completed: z.boolean() });

export const challengeSchema = z.strictObject({
  title: z.string().trim().min(3, "Use at least 3 characters for the title.").max(70, "Keep the title within 70 characters."),
  description: z.string().trim().min(20, "Use at least 20 characters for the description.").max(600, "Keep the description within 600 characters."),
  category: z.enum(["Fill", "Groove"]),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  kitPieces: z.array(z.enum(["kick", "snare", "rack-tom", "floor-tom", "hi-hat", "ride", "crash"]))
    .min(1, "Choose at least one kit piece.").max(7)
    .refine((pieces) => new Set(pieces).size === pieces.length, "Choose each kit piece once."),
  restrictions: z.string().trim().min(10, "Use at least 10 characters for the restriction.").max(300, "Keep the restriction within 300 characters."),
  bpm: z.number().int().min(40).max(240),
  timeSignature: z.enum(["4/4", "3/4", "6/8", "7/8"]),
  minutes: z.number().int().min(5).max(45),
});

export const todayQuerySchema = z.strictObject({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format.").refine((value) => {
    const date = new Date(`${value}T12:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Use a real calendar date."),
});
