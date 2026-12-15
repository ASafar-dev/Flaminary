import * as z from "zod";
import {
    CHALLENGE_CATEGORIES,
    DIFFICULTIES,
    KIT_PIECES,
    TIME_SIGNATURES,
} from "../data/constants.js";

function passwordByteLength(value) {
    let bytes = 0;
    for (const character of value) {
        const point = character.codePointAt(0);
        bytes += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
    }
    return bytes;
}

const passwordSchema = z.string().min(8, "Use at least 8 characters for the password.").refine(
    (password) => passwordByteLength(password) <= 72,
    "Keep the password to 72 UTF-8 bytes or fewer.",
);

export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().max(254, "Keep the email address within 254 characters.").pipe(z.email("Enter a valid email address.")),
    password: passwordSchema,
});

export const registerSchema = loginSchema.extend({
    name: z.string().trim().min(2, "Use at least 2 characters for your name.").max(80, "Keep your name to 80 characters or fewer."),
});

export const challengeSchema = z.object({
    title: z
        .string()
        .trim()
        .min(3, "Use at least 3 characters for the title.")
        .max(70, "Keep the title to 70 characters or fewer."),
    description: z
        .string()
        .trim()
        .min(20, "Describe the challenge in at least 20 characters.")
        .max(600, "Keep the description to 600 characters or fewer."),
    category: z.enum(CHALLENGE_CATEGORIES, { error: "Choose Fill or Groove." }),
    difficulty: z.enum(DIFFICULTIES, { error: "Choose a difficulty." }),
    kitPieces: z
        .array(z.enum(KIT_PIECES.map((piece) => piece.id)))
        .min(1, "Choose at least one piece of the kit.")
        .max(KIT_PIECES.length)
        .refine(
            (pieces) => new Set(pieces).size === pieces.length,
            "Select each kit piece only once.",
        ),
    restrictions: z
        .string()
        .trim()
        .min(10, "Describe at least one restriction (10 characters minimum).")
        .max(300, "Keep the restrictions to 300 characters or fewer."),
    bpm: z.coerce
        .number()
        .int("Use a whole number for BPM.")
        .min(40, "BPM must be at least 40.")
        .max(240, "BPM must be 240 or less."),
    timeSignature: z.enum(TIME_SIGNATURES, { error: "Choose a time signature." }),
    minutes: z.coerce
        .number()
        .int("Use a whole number of minutes.")
        .min(5, "Practice time must be at least 5 minutes.")
        .max(45, "Practice time must be 45 minutes or less."),
});

export function getFieldErrors(error) {
    const errors = {};
    for (const issue of error.issues) {
        const field = issue.path[0] || "form";
        if (!errors[field]) errors[field] = issue.message;
    }
    return errors;
}
