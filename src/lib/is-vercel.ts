/** True when running on Vercel (build or runtime). */
export function isVercel(): boolean {
  return process.env.VERCEL === "1";
}
