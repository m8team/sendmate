import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { forms } from "../src/db/schema";
import { createForm, db, mockFetch, postForm, postJson, waitFor } from "./helpers";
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
