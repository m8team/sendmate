import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { forms } from "../src/db/schema";
import { SELF } from "cloudflare:test";
import { escapeHtml } from "../src/lib/http";
import { addAddress, addEmailChannel, api, createForm, createUser, db, mockFetch, postForm, postJson, signIn, waitFor } from "./helpers";
import { LOCALES, detectLocale, fromAcceptLanguage, matchLocale, messagesFor, plural, textDirection } from "@sendm8/shared/i18n";
import { notificationEmail, zeroSignupConfirmEmail } from "../src/email/templates";

describe("language tags", () => {
  it("maps browser tags to the languages we write, Chinese by script", () => {
    expect(matchLocale("zh-CN")).toBe("zh-Hans");
    expect(matchLocale("zh")).toBe("zh-Hans");
    expect(matchLocale("zh-TW")).toBe("zh-Hant");
    expect(matchLocale("zh-Hant-HK")).toBe("zh-Hant");
    expect(matchLocale("pt-BR")).toBe("pt");
    expect(matchLocale("es-419")).toBe("es");
    expect(matchLocale("iw")).toBe("he");
    expect(matchLocale("nl")).toBeNull();
  });

  it("reads Accept-Language by preference, skipping languages we don't write", () => {
    expect(fromAcceptLanguage("nl-NL,nl;q=0.9,de;q=0.8,en;q=0.5")).toBe("de");
    expect(fromAcceptLanguage("en;q=0.3, fr-CA")).toBe("fr");
    expect(fromAcceptLanguage("*")).toBeNull();
    expect(fromAcceptLanguage(undefined)).toBeNull();
  });

  it("knows which languages run right to left", () => {
    expect(textDirection("ar")).toBe("rtl");
    expect(textDirection("he")).toBe("rtl");
    expect(textDirection("ja")).toBe("ltr");
  });

  it("uses each language's own plural rules", () => {
    const ar = plural("ar");
    const forms = { zero: "zero", one: "one", two: "two", few: "few", many: "many", other: "other" };
    expect([0, 1, 2, 3, 11, 100].map((n) => ar(n, forms))).toEqual(["zero", "one", "two", "few", "many", "other"]);
    expect(plural("ja")(1, { one: "one", other: "other" })).toBe("other");
  });
});

describe("picking a form's language", () => {
  it("goes by the writing system of what the form sends", () => {
    // Real first submissions, from agents testing forms they'd just built.
    expect(detectLocale({ texts: ["测评配置测试", "这是一条用于验证邮箱的配置测试，请忽略。"] })).toBe("zh-Hans");
    expect(detectLocale({ texts: ["預約人", "請問這個週末還有位子嗎？謝謝"] })).toBe("zh-Hant");
    expect(detectLocale({ texts: ["お問い合わせありがとうございます"] })).toBe("ja");
    expect(detectLocale({ texts: ["안녕하세요 문의드립니다"] })).toBe("ko");
    expect(detectLocale({ texts: ["مرحبا، أود الاستفسار عن الأسعار"] })).toBe("ar");
    expect(detectLocale({ texts: ["שלום, אשמח לפרטים"] })).toBe("he");
    expect(detectLocale({ texts: ["Здравствуйте, хочу заказать сайт"] })).toBe("ru");
  });

  it("needs two words only one Latin-script language uses", () => {
    expect(detectLocale({ texts: ["Nombre", "Nicolas Uribe", "Empresa", "Más de $10 millones"] })).toBe("es");
    expect(detectLocale({ texts: ["Olá, gostaria de um orçamento"] })).toBe("pt");
    expect(detectLocale({ texts: ["Bonjour, merci pour votre site"] })).toBe("fr");
    expect(detectLocale({ texts: ["Hallo, ich möchte eine Anfrage stellen"] })).toBe("de");
    expect(detectLocale({ texts: ["Merhaba, teşekkürler"] })).toBe("tr");
    // One stray match is a name, not a language.
    expect(detectLocale({ texts: ["Maria Nome", "Hi there, quick question about pricing"] })).toBeNull();
  });

  it("falls back to the browser, then the owner's mail provider, then the site's country", () => {
    expect(detectLocale({ texts: ["test"], acceptLanguage: "zh-TW,zh;q=0.9" })).toBe("zh-Hant");
    expect(detectLocale({ texts: ["test"], ownerEmail: "2501586199@qq.com" })).toBe("zh-Hans");
    expect(detectLocale({ texts: ["test"], ownerEmail: "someone@mail.ru" })).toBe("ru");
    expect(detectLocale({ texts: ["test"], ownerEmail: "x@gmail.com", referrer: "https://tomliwpc.com.br/" })).toBe("pt");
    // .co is used everywhere as a short .com, so it says nothing.
    expect(detectLocale({ texts: ["test"], ownerEmail: "paul@kinvara.co" })).toBeNull();
  });
});

describe("translated emails", () => {
  it("has every string in every language", () => {
    const shape = (o: unknown): string[] =>
      typeof o === "object" && o !== null ? Object.entries(o).flatMap(([k, v]) => shape(v).map((p) => `${k}.${p}`)) : [typeof o];
    const english = shape(messagesFor("en"));
    for (const locale of LOCALES) expect(shape(messagesFor(locale)), locale).toEqual(english);
  });

  it("writes right-to-left languages right to left, with a line in English at the end", () => {
    const email = zeroSignupConfirmEmail({ email: "owner@example.sa", site: "shop.example.sa", waiting: 2, confirmUrl: "https://sendm8.test/confirm/x", formEndpoint: "https://sendm8.test/f/abc", locale: "ar" });
    expect(email.html).toContain('<html lang="ar" dir="rtl">');
    expect(email.html).toContain("text-align:right");
    expect(email.html).toContain("In English: a website form wants to send its messages");
    expect(email.text).toContain("In English:");
  });

  it("words a confirmation with no message waiting as a form set up for the owner, in every language", () => {
    for (const locale of LOCALES) {
      const t = messagesFor(locale).email.confirm;
      const email = zeroSignupConfirmEmail({ email: "owner@example.sa", site: "shop.example.sa", waiting: 0, confirmUrl: "https://sendm8.test/confirm/x", formEndpoint: "https://sendm8.test/f/abc", locale });
      expect(email.text, locale).toContain(t.scriptedHeading);
      expect(email.text, locale).not.toContain(t.heading);
      // The preview line in the inbox doesn't say "0 messages waiting".
      expect(email.html, locale).not.toContain(t.preheader({ waiting: 0 }));
    }
  });

  it("keeps English emails free of the English summary line", () => {
    const email = notificationEmail({ formName: "Contact", data: { name: "Ada" }, submittedAt: Date.UTC(2026, 11, 8, 9, 14), referrer: null, submissionUrl: "u", settingsUrl: "s", reportUrl: "r" });
    expect(email.html).not.toContain("In English:");
    expect(email.text).toContain("8 Dec 2026, 09:14 UTC");
  });
});

describe("remembering a form's language", () => {
  const formFor = (email: string) => db().select().from(forms).where(eq(forms.ownerEmail, email)).get();
  let n = 0;
  const unique = () => `lang${Date.now()}${n++}@i18n-test.dev`;

  it("decides it from the first submission and writes the confirmation in it", async () => {
    const http = mockFetch();
    const email = unique();
    await postJson(email, { 姓名: "王先生", 留言: "请问明天晚上还有包间吗？谢谢" }, { referer: "https://room-booking.example.cn/" });
    expect((await formFor(email))!.settings.locale).toBe("zh-Hans");
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email));
    expect(sent.html).toContain('<html lang="zh-Hans" dir="ltr">');
  });

  it("goes by the browser when the text doesn't say, and keeps the first answer", async () => {
    mockFetch();
    const email = unique();
    await postForm(email, { name: "Ana", message: "test" }, { referer: "https://example.org/", "accept-language": "es-MX,es;q=0.9" });
    expect((await formFor(email))!.settings.locale).toBe("es");
    await postForm(email, { name: "Ana", message: "Hallo, ich möchte eine Anfrage stellen" }, { referer: "https://example.org/" });
    expect((await formFor(email))!.settings.locale).toBe("es");
  });

  it("gives an existing form without one a language on its next submission", async () => {
    mockFetch();
    const email = unique();
    const form = await createForm({ userId: null, ownerEmail: email, status: "active" });
    await postJson(form.id, { message: "Bonjour, merci pour votre réponse" });
    expect((await db().select().from(forms).where(eq(forms.id, form.id)).get())!.settings.locale).toBe("fr");
  });

  it("leaves forms in an account alone: their owners read English, like the dashboard", async () => {
    mockFetch();
    const form = await createForm({ status: "active" });
    await postJson(form.id, { message: "Bonjour, merci pour votre réponse" });
    expect((await db().select().from(forms).where(eq(forms.id, form.id)).get())!.settings.locale).toBeUndefined();
  });
});

describe("pages and errors visitors read", () => {
  it("writes submission errors in the browser's language and keeps the code for scripts", async () => {
    const french = await postJson("frm_doesnotexist", { message: "hi" }, { "accept-language": "fr-FR,fr;q=0.9" });
    const body = await french.json<{ error: { code: string; message: string } }>();
    expect(body.error).toEqual({ code: "form_not_found", message: messagesFor("fr").visitor.form_not_found });

    // No Accept-Language: an agent or curl, which gets the English it always did.
    const plain = await postJson("frm_doesnotexist", { message: "hi" });
    expect((await plain.json<{ error: { message: string } }>()).error.message).toBe("This form doesn't exist. Check the form's action URL.");

    const page = await postForm("frm_doesnotexist", { message: "hi" }, { "accept-language": "ar" });
    const html = await page.text();
    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain(escapeHtml(messagesFor("ar").page.error.heading));
  });

  it("translates each field's error as well as the summary", async () => {
    mockFetch();
    const form = await createForm({ status: "active" });
    const res = await postJson(form.id, { email: "not-an-address" }, { "accept-language": "ja" });
    expect(res.status).toBe(422);
    const body = await res.json<{ error: { message: string }; errors: { message: string }[] }>();
    expect(body.errors[0]!.message).toBe(messagesFor("ja").visitor.invalid_email);
    expect(body.error.message).toBe(messagesFor("ja").visitor.invalid_email);
  });
});

describe("the confirmation page", () => {
  async function tokenFor(email: string, headers: Record<string, string> = {}) {
    const http = mockFetch();
    await postForm(email, { message: "Hello there, a test message" }, { referer: "https://example.org/", ...headers });
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email));
    return sent.text.match(/\/confirm\/([\w-]+)/)![1]!;
  }

  it("opens in the owner's language and offers every other one", async () => {
    const token = await tokenFor(`conf${Date.now()}@i18n-test.dev`, { "accept-language": "ko" });
    const html = await (await SELF.fetch(`https://sendm8.test/confirm/${token}`)).text();
    expect(html).toContain('<html lang="ko" dir="ltr">');
    for (const locale of LOCALES.filter((l) => l !== "ko")) expect(html).toContain(`?lang=${locale}`);
  });

  it("remembers a language picked on the page for the owner's later emails", async () => {
    const email = `pick${Date.now()}@i18n-test.dev`;
    const token = await tokenFor(email, { "accept-language": "en" });
    const res = await SELF.fetch(`https://sendm8.test/confirm/${token}?lang=he`);
    expect(await res.text()).toContain('<html lang="he" dir="rtl">');
    expect((await db().select().from(forms).where(eq(forms.ownerEmail, email)).get())!.settings.locale).toBe("he");
    // Reopened without asking, it stays in Hebrew.
    expect(await (await SELF.fetch(`https://sendm8.test/confirm/${token}`)).text()).toContain('lang="he"');
  });
});

describe("changing language from an email", () => {
  it("links every owner email to a page that switches the language of the rest", async () => {
    const http = mockFetch();
    const email = `switch${Date.now()}@i18n-test.dev`;
    await postForm(email, { message: "Hello there, a test message" }, { referer: "https://example.org/", "accept-language": "en" });
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email));
    const link = sent.text.match(/https:\/\/[^\s]+\/language\/[\w.-]+/)![0];
    expect(sent.html).toContain(link);

    // Opening it changes nothing: a mail scanner might.
    const page = await (await SELF.fetch(link)).text();
    for (const locale of LOCALES) expect(page).toContain(`?lang=${locale}`);
    expect((await db().select().from(forms).where(eq(forms.ownerEmail, email)).get())!.settings.locale).toBe("en");

    const picked = await (await SELF.fetch(`${link}?lang=tr`)).text();
    expect(picked).toContain('<html lang="tr"');
    expect(picked).toContain(escapeHtml(messagesFor("tr").page.languagePage.saved));
    expect((await db().select().from(forms).where(eq(forms.ownerEmail, email)).get())!.settings.locale).toBe("tr");
  });

  it("refuses a link whose address was changed", async () => {
    const http = mockFetch();
    const email = `forge${Date.now()}@i18n-test.dev`;
    await postForm(email, { message: "Hello there, a test message" }, { referer: "https://example.org/" });
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === email));
    const signature = sent.text.match(/\/language\/[\w-]+\.(\w+)/)![1];
    const forged = btoa("victim@example.com").replace(/=+$/, "");
    expect((await SELF.fetch(`https://sendm8.test/language/${forged}.${signature}?lang=ar`)).status).toBe(400);
  });

  it("leaves the link out of emails to owners with an account", async () => {
    const email = notificationEmail({ formName: "Contact", data: { message: "hi" }, submittedAt: 0, referrer: null, submissionUrl: "u", settingsUrl: "s", reportUrl: "r" });
    expect(email.text).not.toContain("/language/");
  });
});

describe("the dashboard's language", () => {
  it("is saved for the account and writes its emails in it", async () => {
    const owner = await createUser();
    const session = await signIn(owner.id);
    expect((await api<{ data: { locale: string | null } }>("/me", { headers: session.headers })).body.data.locale).toBeNull();
    expect((await api("/settings/locale", { method: "PUT", body: { locale: "de" }, headers: session.headers })).status).toBe(200);
    expect((await api<{ data: { locale: string | null } }>("/me", { headers: session.headers })).body.data.locale).toBe("de");
    expect((await api("/settings/locale", { method: "PUT", body: { locale: "nl" }, headers: session.headers })).status).toBe(422);

    const http = mockFetch();
    const form = await createForm({ userId: owner.id, name: "Kontakt" });
    const address = await addAddress(owner.id, `${owner.id}@inbox.test`);
    await addEmailChannel(form.id, address.id, address.email);
    await postJson(form.id, { message: "Hallo" });
    const sent = await waitFor(async () => http.emails().find((e) => e.to[0] === address.email));
    expect(sent.html).toContain('<html lang="de" dir="ltr">');
    expect(sent.text).not.toContain("/language/");
  });
});
