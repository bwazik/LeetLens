import { z } from "zod";

/**
 * The shape a row's `content` column has to hold. The column is jsonb, so the
 * database cannot check it for us; this schema is the check, and a row that
 * fails it is a bug worth seeing rather than a page that renders "undefined".
 */
export const problemContentSchema = z.object({
  statement: z.array(z.string()).default([]),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string().optional(),
      }),
    )
    .default([]),
  constraints: z.array(z.string()).default([]),
});

export type ProblemContent = z.infer<typeof problemContentSchema>;

export type Difficulty = "easy" | "medium" | "hard";

export interface Problem {
  number: number;
  slug: string;
  title: string;
  difficulty: Difficulty | null;
  tags: string[];
  content: ProblemContent;
  editorial: string | null;
  leetcodeUrl: string | null;
}
