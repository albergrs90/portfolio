import { test, expect, type Page } from "@playwright/test";

const CONVERSATION_ID = "11111111-1111-4111-8111-111111111111";
const TOKEN = "a".repeat(43);
const REPLY = "He trabajado con React en AYESA y en mis proyectos propios.";

const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers":
    "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) => ({
  status,
  headers: { ...CORS_HEADERS, "content-type": "application/json" },
  body: JSON.stringify(body),
});

async function mockAssistant(page: Page) {
  await page.route("**/functions/v1/portfolio-assistant", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: CORS_HEADERS });
      return;
    }

    const body = route.request().postDataJSON() as {
      action?: string;
      locale?: string;
    };

    if (body.action === "history") {
      await route.fulfill(
        json({
          conversationId: CONVERSATION_ID,
          locale: body.locale ?? "es",
          messages: [],
        }),
      );
      return;
    }

    if (body.action === "reset") {
      await route.fulfill(json({ ok: true }));
      return;
    }

    await route.fulfill(
      json({
        conversationId: CONVERSATION_ID,
        token: TOKEN,
        reply: REPLY,
        locale: body.locale ?? "es",
        createdAt: new Date().toISOString(),
      }),
    );
  });
}

test.describe("AI Portfolio Assistant", () => {
  // La interfaz se adapta al idioma del navegador; el visitante ya no elige
  // entre español e inglés dentro del chat.
  test.use({ locale: "es-ES" });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("portfolio-analytics-consent", "denied");
      sessionStorage.clear();
    });
    await mockAssistant(page);
  });

  test("muestra el botón del asistente en la barra de navegación, abre el chat y lo cierra", async ({
    page,
  }) => {
    await page.goto("/");

    const trigger = page.getByRole("button", { name: "Alberto AI" });
    await expect(trigger).toBeVisible();

    await trigger.click();
    const dialog = page.getByRole("dialog", { name: /Asistente del portfolio/ });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText("Hola, soy el asistente virtual de este portfolio."),
    ).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: "Privacidad" }),
    ).toBeVisible();

    await dialog.getByRole("button", { name: "Cerrar el asistente" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeVisible();
  });

  test("envía una pregunta, muestra la respuesta y guarda la sesión", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Alberto AI" })
      .click();

    const dialog = page.getByRole("dialog", { name: /Asistente del portfolio/ });
    const input = dialog.getByRole("textbox", {
      name: "Escribe tu pregunta…",
    });

    await input.fill("¿Qué experiencia tienes con React?");
    await dialog.getByRole("button", { name: "Enviar mensaje" }).click();

    await expect(
      dialog.getByText("¿Qué experiencia tienes con React?", { exact: true }),
    ).toBeVisible();
    await expect(dialog.getByText(REPLY)).toBeVisible();

    const session = await page.evaluate(() =>
      sessionStorage.getItem("portfolio-assistant-session"),
    );
    expect(session).toContain(CONVERSATION_ID);
    expect(session).toContain(TOKEN);
  });

  test("no muestra el selector de idioma", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Alberto AI" })
      .click();

    const dialog = page.getByRole("dialog", { name: /Asistente del portfolio/ });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("group", { name: /idioma/i }),
    ).toHaveCount(0);
    await expect(
      dialog.getByRole("button", { name: "es", exact: true }),
    ).toHaveCount(0);
    await expect(
      dialog.getByRole("button", { name: "en", exact: true }),
    ).toHaveCount(0);
  });

  test("nueva conversación pide confirmación y borra el historial", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Alberto AI" })
      .click();

    const dialog = page.getByRole("dialog", { name: /Asistente del portfolio/ });
    await dialog
      .getByRole("textbox", { name: "Escribe tu pregunta…" })
      .fill("¿Qué proyectos has desarrollado?");
    await dialog.getByRole("button", { name: "Enviar mensaje" }).click();
    await expect(dialog.getByText(REPLY)).toBeVisible();

    const confirm = page.getByRole("alertdialog", {
      name: "¿Empezar una nueva conversación?",
    });

    await dialog
      .getByRole("button", { name: "Nueva conversación" })
      .click();
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Cancelar" }).click();
    await expect(confirm).not.toBeVisible();
    await expect(dialog.getByText(REPLY)).toBeVisible();

    await dialog
      .getByRole("button", { name: "Nueva conversación" })
      .click();
    await expect(confirm).toBeVisible();
    await confirm.getByRole("button", { name: "Empezar de nuevo" }).click();

    await expect(confirm).not.toBeVisible();
    await expect(dialog.getByText(REPLY)).not.toBeVisible();
    await expect(
      dialog.getByText("Hola, soy el asistente virtual de este portfolio."),
    ).toBeVisible();

    const session = await page.evaluate(() =>
      sessionStorage.getItem("portfolio-assistant-session"),
    );
    expect(session).toBeNull();
  });

  test("el modal de nueva conversación se cierra con Escape sin cerrar el chat", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Alberto AI" })
      .click();

    const dialog = page.getByRole("dialog", { name: /Asistente del portfolio/ });
    await dialog
      .getByRole("button", { name: "Nueva conversación" })
      .click();

    const confirm = page.getByRole("alertdialog", {
      name: "¿Empezar una nueva conversación?",
    });
    await expect(confirm).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(confirm).not.toBeVisible();
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  });

  test("muestra un aviso cuando se supera el límite de consultas", async ({
    page,
  }) => {
    await page.route("**/functions/v1/portfolio-assistant", async (route) => {
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: CORS_HEADERS });
        return;
      }

      const body = route.request().postDataJSON() as { action?: string };
      if (body.action === "history") {
        await route.fulfill(
          json({
            conversationId: CONVERSATION_ID,
            locale: "es",
            messages: [],
          }),
        );
        return;
      }

      await route.fulfill(
        json(
          {
            error: "Demasiadas consultas",
            code: "rate_limit",
            retryAfter: 60,
          },
          429,
        ),
      );
    });

    await page.goto("/");
    await page
      .getByRole("button", { name: "Alberto AI" })
      .click();

    const dialog = page.getByRole("dialog", { name: /Asistente del portfolio/ });
    await dialog
      .getByRole("textbox", { name: "Escribe tu pregunta…" })
      .fill("Hola");
    await dialog.getByRole("button", { name: "Enviar mensaje" }).click();

    await expect(dialog.getByRole("alert")).toContainText(
      /varias consultas seguidas/,
    );
  });
});
