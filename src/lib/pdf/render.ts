import { AppError, ErrorCode } from "@/lib/errors";
import { isVercel } from "@/lib/is-vercel";

const PDF_OPTIONS = {
  format: "Letter" as const,
  printBackground: true,
  margin: { top: "0.6in", right: "0.6in", bottom: "0.6in", left: "0.6in" },
};

async function renderWithPlaywrightCore(
  html: string,
  launch: () => Promise<import("playwright-core").Browser>,
): Promise<Buffer> {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "domcontentloaded" });
    const pdf = await page.pdf(PDF_OPTIONS);
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

async function renderWithLocalPlaywright(html: string): Promise<Buffer> {
  const { chromium } = await import("playwright");
  return renderWithPlaywrightCore(html, () =>
    chromium.launch({ headless: true }),
  );
}

/** Vercel / AWS Lambda: bundled Chromium via @sparticuz/chromium (P5-DEP-02). */
async function renderWithServerlessChromium(html: string): Promise<Buffer> {
  const chromium = (await import("@sparticuz/chromium")).default;
  const { chromium: playwrightChromium } = await import("playwright-core");

  return renderWithPlaywrightCore(html, async () =>
    playwrightChromium.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    }),
  );
}

export async function renderHtmlToPdf(html: string): Promise<Buffer> {
  try {
    if (isVercel()) {
      return await renderWithServerlessChromium(html);
    }
    return await renderWithLocalPlaywright(html);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "PDF render failed";
    if (/executable doesn't exist|chromium|playwright install/i.test(message)) {
      throw new AppError(
        ErrorCode.INTERNAL_ERROR,
        "PDF export requires Chromium. Locally run: npx playwright install chromium",
        { cause: error },
      );
    }
    throw new AppError(ErrorCode.INTERNAL_ERROR, "PDF generation failed.", {
      cause: error,
    });
  }
}
