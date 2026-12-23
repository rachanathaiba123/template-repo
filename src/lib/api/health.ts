import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.string().min(1),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export async function fetchHealth(
  fetchImpl: typeof fetch = fetch,
  baseUrl = "",
): Promise<HealthResponse> {
  const response = await fetchImpl(`${baseUrl}/api/health`, {
    headers: { accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Health request failed with status ${response.status}`);
  }

  return healthResponseSchema.parse(await response.json());
}
