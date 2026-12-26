import { describe, expect, it } from "vitest";
import type { ParsedSubmission } from "../src/pipeline/parse";
import { assessSpam, botLeadSigns, disposableDomain, looksLikeGibberish, submitterEmail } from "../src/pipeline/spam";

const parsed = (fields: Record<string, string>, special: Record<string, string> = {}): ParsedSubmission => ({
  fields,
  special,
  droppedFiles: [],
  files: [],
});

/** A real person, in a browser, on a page. */
const browser = { referrer: "https://yourstudio.com/contact", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15" };
const real = { name: "Alex Moreno", email: "alex@moreno.dev", message: "Hiya! Loved the portfolio. Are you free for a quick project in October?" };

describe("disposable addresses", () => {
  it("spots throwaway providers, including subdomains", () => {
    expect(disposableDomain("bot@mailinator.com")).toBe("mailinator.com");
    expect(disposableDomain("BOT@Inbox.Mailinator.com")).toBe("mailinator.com");
    expect(disposableDomain("someone@yopmail.fr")).toBe("yopmail.fr");
    expect(disposableDomain("alex@moreno.dev")).toBeNull();
    // The domain a prober used, which the list missed, and the rest of that provider's family.
    expect(disposableDomain("x@guerrillamailblock.com")).toBe("guerrillamailblock.com");
    expect(disposableDomain("x@guerrillamail.net")).toBe("guerrillamail.net");
    expect(disposableDomain("x@mail.tm")).toBe("mail.tm");
    // Provider names as a label's start catch domains the list has never seen.
    expect(disposableDomain("x@guerrillamail-new.xyz")).toBe("guerrillamail-new.xyz");
    expect(disposableDomain("x@tempmail.dev")).toBe("tempmail.dev");
    expect(disposableDomain("x@inbox.mailinator-new.org")).toBe("inbox.mailinator-new.org");
    // ...but not businesses that merely resemble them.
    for (const fine of ["a@templatemail.com", "a@mailchimp.com", "a@gmail.com", "a@tempo.io", "a@guerrilla-marketing.co"]) expect(disposableDomain(fine), fine).toBeNull();
    // Not a trailing-substring match: a real company whose domain ends in the same letters.
    expect(disposableDomain("hi@nottempmail.com")).toBeNull();
    expect(disposableDomain(null)).toBeNull();
    expect(disposableDomain("nonsense")).toBeNull();
  });

  it("uses the maintained list and our own additions, without catching real providers", () => {
    // Public inboxes agents used to get a form confirmed (Dec 2026), and a test-only SMTP service.
    expect(disposableDomain("alex.morgan.portfolio@mailsac.com")).toBe("mailsac.com");
    expect(disposableDomain("x@inbox.mailsac.com")).toBe("mailsac.com");
    expect(disposableDomain("j4m6e7egoub7ilmn@ethereal.email")).toBe("ethereal.email");
    // Real providers, including the inboxes AI agents read for their owners.
    for (const fine of ["a@gmail.com", "a@outlook.com", "a@qq.com", "a@naver.com", "a@proton.me", "a@mail.grokbot.com", "a@agentmail.to", "a@agent.qq.com", "a@yahoo.com", "a@icloud.com"]) {
      expect(disposableDomain(fine), fine).toBeNull();
    }
    // A listed subdomain doesn't condemn its parent: the list names one address host on dynv6.net, not all of it.
    expect(disposableDomain("a@0-mailer.dynv6.net")).toBe("0-mailer.dynv6.net");
    expect(disposableDomain("a@dynv6.net")).toBeNull();
  });

  it("knows the temp-mail domains a script opened forms with, and leaves their neighbours alone", () => {
    for (const domain of ["autonknowme.com", "disposable.dhc.house", "gtemp.biz.id", "jmaie.com", "nesiamail.my.id", "smail.pw", "tetono.com", "yaoi.web.id"]) {
      expect(disposableDomain(`x@${domain}`), domain).toBe(domain);
      expect(disposableDomain(`x@inbox.${domain}`), domain).toBe(domain);
    }
    // The throwaway inboxes are on one host of a personal domain, whose own mail is ordinary.
    expect(disposableDomain("a@dhc.house")).toBeNull();
    // Permanent mailboxes on a subdomain of a service whose main domain hands out 24-hour ones.
    expect(disposableDomain("a@amail.autonknowme.com")).toBeNull();
    // biz.id, my.id and web.id are where Indonesian businesses and people register, so only the names above count.
    for (const fine of ["a@toko.biz.id", "a@nama.my.id", "a@sekolah.web.id", "a@gmail.my.id", "a@smail.com", "a@notjmaie.com"]) {
      expect(disposableDomain(fine), fine).toBeNull();
    }
  });

  it("finds the submitter's address from _replyto or an email field", () => {
    expect(submitterEmail(parsed({ email: " Alex@Moreno.dev " }))).toBe("alex@moreno.dev");
    expect(submitterEmail(parsed({ email: "x@y.dev" }, { _replyto: "reply@moreno.dev" }))).toBe("reply@moreno.dev");
    expect(submitterEmail(parsed({ email: "not an address" }))).toBeNull();
    expect(submitterEmail(parsed({ message: "hi" }))).toBeNull();
  });
});

describe("gibberish", () => {
  it.each([
    ["asdkjhasdkjhasdkjh", true],
    ["asdfghjklqwertyuiop", true],
    ["Hjkl hjkl hjkl hjkl hjkl", true],
    ["ksjdfhgksjdfhgksjdfhgksjdfhg", true],
    // Real messages, in a few shapes.
    ["Hiya! Loved the portfolio. Are you free for a quick project in October?", false],
    ["Could you send over a quote for a five page marketing site, please?", false],
    ["Grüße aus Berlin, ich hätte gern ein Angebot für die Webseite.", false],
    ["こんにちは、お見積りをお願いできますか。", false],
    ["const handler = require('./handler'); module.exports = handler;", false],
    ["NASA JPL HTML CSS API SDK JSON HTTP", false],
    ["Thanks!", false],
    // Long real words, including a German compound, must survive.
    ["internationalisation", false],
    ["antidisestablishmentarianism", false],
    ["Rechtsschutzversicherung", false],
    ["counterrevolutionary", false],
    ["zxcvbnmzxcvbnmzxcvbnm", true],
  ])("%s → %s", (text, expected) => {
    expect(looksLikeGibberish(text)).toBe(expected);
  });
});

describe("scoring a submission", () => {
  it("leaves a real message from a browser at zero", () => {
    expect(assessSpam(parsed(real), {}, browser)).toMatchObject({ status: "ok", score: 0, reasons: [] });
  });

  it("nudges posts with no browser and no page, without ever calling them spam", () => {
    const verdict = assessSpam(parsed(real), {}, { userAgent: "WindowsPowerShell/5.1.26100.9444", referrer: null });
    expect(verdict).toMatchObject({ status: "ok", score: 0.15, reasons: ["no_browser"] });
    // An AJAX call from a page still counts as a browser.
    expect(assessSpam(parsed(real), {}, { ...browser, referrer: null }).score).toBe(0);
    expect(assessSpam(parsed(real), {}, { userAgent: null, referrer: "https://yourstudio.com/contact" }).score).toBe(0);
  });

  it("doesn't nudge a post with no browser when the form's owner says their server posts to it", () => {
    const fromServer = assessSpam(parsed(real), {}, { userAgent: "node", referrer: null, serverPosts: true });
    expect(fromServer).toMatchObject({ status: "ok", score: 0, reasons: [] });
  });

  it("scores throwaway addresses and keyboard mash, but neither alone is spam", () => {
    const throwaway = assessSpam(parsed({ ...real, email: "bot@mailinator.com" }), {}, browser);
    expect(throwaway).toMatchObject({ status: "ok", score: 0.25, reasons: ["disposable_email:mailinator.com"] });

    const mash = assessSpam(parsed({ email: "alex@moreno.dev", message: "asdkjhasdkjhasdkjh" }), {}, browser);
    expect(mash).toMatchObject({ status: "ok", score: 0.3, reasons: ["gibberish"] });
  });

  it("adds up to spam when the signals pile on", () => {
    const verdict = assessSpam(
      parsed({
        email: "seo@guerrillamail.com",
        message: "Dear owner, our SEO agency builds backlinks. See https://a.test https://b.test https://c.test https://d.test",
      }),
      {},
      { userAgent: "python-requests/2.32", referrer: null },
    );
    expect(verdict.status).toBe("spam");
    expect(verdict.score).toBeGreaterThanOrEqual(0.8);
    expect(verdict.reasons).toEqual(expect.arrayContaining(["links:4", "phrases:2", "disposable_email:guerrillamail.com", "no_browser"]));
  });

  it("still drops honeypot hits and holds credential forms first", () => {
    expect(assessSpam(parsed(real, { _gotcha: "bot" }), {}, browser)).toMatchObject({ status: "spam", score: 1, drop: true });
    expect(assessSpam(parsed({ ...real, password: "hunter2" }), {}, browser)).toMatchObject({ status: "held", reasons: ["sensitive_field:password"] });
  });
});

describe("marketplace phishing", () => {
  const lure =
    "Hi there! Good news: Order #VT-748292 sold and is paid, with funds safely reserved in your pending balance. We just need a quick profile check before releasing your shipping label. Complete it here: http://a29.at/";

  it("bins the sold-and-paid lure when it names a marketplace or poses as one in the reply-to", () => {
    expect(assessSpam(parsed({ message: `Vinted: ${lure}` }), {}, browser)).toMatchObject({ status: "spam", reasons: ["marketplace_phish"] });
    const posing = assessSpam(parsed({ email: "sender@example.com", message: lure }, { _replyto: "notify@poshmark.com" }), {}, browser);
    expect(posing.status).toBe("spam");
    expect(posing.reasons).toContain("marketplace_phish");
    // Some copies name no marketplace at all; two different lures and a link are enough.
    expect(assessSpam(parsed({ email: "sender@example.com", message: lure }), {}, browser).status).toBe("spam");
  });

  it("leaves buyers, shops and link-free messages alone", () => {
    // A buyer asking about a listing: a marketplace and a link, but no lure.
    expect(assessSpam(parsed({ ...real, message: "Is the jacket on your Vinted still available? https://www.vinted.co.uk/items/123" }), {}, browser).reasons).toEqual([]);
    // A shop customer: a lure-ish phrase and a link, but no marketplace.
    expect(assessSpam(parsed({ ...real, message: "My shipping label didn't print, can you resend it? https://myshop.test/orders/9" }), {}, browser).reasons).toEqual([]);
    // No link: nowhere to send the victim.
    expect(assessSpam(parsed({ ...real, message: "Vinted says my funds are pending, is that normal for your shop?" }), {}, browser).reasons).toEqual([]);
  });
});

describe("bots an owner reported", () => {
  const structured = { name: "Test", company: "Test Company", phone: "+79990000000", email: "someone@gmail.com", industry: "Other" };

  it("bins the placeholder-phone probe however the number is written", () => {
    for (const phone of ["+79990000000", "+7 999 000-00-00", "7 (999) 000 00 00"]) {
      expect(assessSpam(parsed({ ...structured, phone }), {}, browser)).toMatchObject({ status: "spam", reasons: ["placeholder_phone"] });
    }
    // A real Russian mobile is fine.
    expect(assessSpam(parsed({ ...structured, phone: "+7 999 123-45-67" }), {}, browser).reasons).toEqual([]);
  });

  it("bins pitches from lead-gen sending domains, and nothing else about lead generation", () => {
    const pitch = { name: "Aida Fuller", company: "NA", email: "hello@boostleadgen.com", message: "We can grow your pipeline." };
    expect(assessSpam(parsed(pitch), {}, browser)).toMatchObject({ status: "spam", reasons: ["leadgen_sender"] });
    expect(assessSpam(parsed({ ...pitch, email: "x@ultraleadgeneration.com" }), {}, browser).status).toBe("spam");
    // A genuine enquiry that talks about lead generation is untouched.
    expect(assessSpam(parsed({ ...real, message: "Can your form send leads to our CRM for lead generation?" }), {}, browser).reasons).toEqual([]);
  });

  it("doesn't judge a short message by the page URL the form adds", () => {
    const callback = { name: "Екатерина", phone: "+79511869689", task: "Перезвоните", page: "https://yourstudio.com/contact#form" };
    expect(assessSpam(parsed(callback), {}, browser).reasons).toEqual([]);
    // A URL to somewhere else is still the whole message, but it isn't called gibberish too.
    const dump = { name: "Bob", message: "https://cheap-pills.example/buy-now-ukrbtstxz" };
    expect(assessSpam(parsed(dump), {}, browser).reasons).toEqual(["url_only_message"]);
    // Without a referrer to compare with, a bare URL still counts.
    expect(assessSpam(parsed(callback), {}, { ...browser, referrer: null }).reasons).toContain("url_only_message");
  });

  it("flags a generated two-surname company name, without binning it on that alone", () => {
    const lead = { name: "Hailie Jacobson", company: "Kozey - Braun", email: "m.mcdermott@example.org", phone: "555 0142", interest: "Pricing" };
    expect(assessSpam(parsed(lead), {}, browser)).toMatchObject({ status: "ok", reasons: ["generated_company"] });
    expect(assessSpam(parsed({ ...lead, Organisation: "Altenwerth - Feeney", company: "" }), {}, browser).reasons).toEqual(["generated_company"]);
    // Real names with a dash, or the same shape outside a company field, are left alone.
    for (const company of ["Smith & Sons", "Coca-Cola", "Acme - UK Ltd", "Marks and Spencer"]) {
      expect(assessSpam(parsed({ ...lead, company }), {}, browser).reasons).toEqual([]);
    }
    expect(assessSpam(parsed({ ...lead, company: "Acme", interest: "Kozey - Braun" }), {}, browser).reasons).toEqual([]);
  });
});

describe("the form-filling bot that asks for your price", () => {
  // As it reached a lift company's form: every field carries one of the tool's fingerprints.
  const lead = { name: "RobertGeors", company: "google", email: "axiyozoloci051@gmail.com", phone: "111137111", message: "Dia duit, theastaigh uaim do phraghas a fháil." };

  it("bins a lead with two of the tool's fingerprints, whichever two the form has fields for", () => {
    expect(assessSpam(parsed(lead), {}, browser)).toMatchObject({ status: "spam", reasons: ["bot_lead:company+name+phone+address"] });
    // Other forms it filled: no phone, no company, no email, and the other brands it gives.
    expect(assessSpam(parsed({ name: "Robertmet", organisation: "AliExpress", service: "ai-automation", message: "Hai, saya ingin tahu harga Anda." }), {}, browser)).toMatchObject({ status: "spam", reasons: ["bot_lead:company+name"] });
    expect(assessSpam(parsed({ name: "Robertideby", email: "aveyekoha655@gmail.com", equipment: "Cargo van", message: "Hallo, ek wou jou prys ken." }), {}, browser)).toMatchObject({ status: "spam", reasons: ["bot_lead:name+address"] });
    expect(assessSpam(parsed({ name: "JeremyAlery", business: "Google", message: "Read the news and earn $50,000,000 per month" }), {}, browser).status).toBe("spam");
  });

  it("bins on its phone numbers alone: the template only makes eight", () => {
    for (const phone of ["541137541", "115437541", "545437111", "111137111"]) {
      expect(assessSpam(parsed({ name: "Sam Hill", phone, town: "Socastee", message: "Ndewo" }), {}, browser)).toMatchObject({ status: "spam", reasons: ["bot_lead:phone"] });
    }
    expect(assessSpam(parsed({ name: "Sam Hill", phone: "541137542", message: "Call me" }), {}, browser).reasons).toEqual([]);
    expect(assessSpam(parsed({ name: "Sam Hill", phone: "+44 541137541", message: "Call me" }), {}, browser).reasons).toEqual([]);
  });

  it("only flags a lone brand or run-together name, and ignores a lone address", () => {
    // Someone who does work at Google, writing a real enquiry.
    expect(assessSpam(parsed({ ...real, company: "Google" }), {}, browser)).toMatchObject({ status: "ok", score: 0.2, reasons: ["bot_sign:company"] });
    expect(assessSpam(parsed({ ...real, name: "Robertkat" }), {}, browser)).toMatchObject({ status: "ok", score: 0.2, reasons: ["bot_sign:name"] });
    // Plenty of real Gmail addresses read consonant-vowel with three digits.
    expect(assessSpam(parsed({ ...real, email: "afifireda010@gmail.com" }), {}, browser).reasons).toEqual([]);
  });

  it("leaves real names, companies and addresses alone", () => {
    for (const name of ["Robertson", "Roberts", "Roberta", "Roberto", "Williams", "Jacobsen", "Danielle", "Stephenson", "Thomas", "Robert Liark", "Jeremy", "Petersen", "Andrea", "Martinez", "Christina"]) {
      expect(botLeadSigns({ name, company: "Acme" }), name).toEqual([]);
    }
    for (const company of ["Google Cloud Partners Ltd", "Applewood Dental", "Amazonia Tours", "Meta Joinery"]) {
      expect(botLeadSigns({ name: "Alex Moreno", company }), company).toEqual([]);
    }
    // A brand outside a company field, and a run-together name outside a name field, say nothing.
    expect(botLeadSigns({ name: "Alex Moreno", found_us_via: "google", username: "RobertLiark" })).toEqual([]);
    for (const email of ["robert.smith@gmail.com", "sakura12@gmail.com", "makoto123@outlook.com", "bob123@gmail.com"]) {
      expect(botLeadSigns({ name: "Alex Moreno", email }), email).toEqual([]);
    }
  });
});
