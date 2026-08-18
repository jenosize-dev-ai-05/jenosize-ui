/**
 * The paste-URL classification, and the probe's lifecycle.
 *
 * **`classifyPastedUrl` is pure and needs no engine**, unlike `suggestion.test.ts` — it reads a string,
 * not a document. What it DOES need is the real-world table below: the cases that matter are the ones
 * that decide whether a network request happens, and each row is a shape a person actually pastes.
 *
 * The gstatic row is the reason the whole two-tier design exists — see `paste-image.ts`. If someone
 * ever "simplifies" the classifier to an extension sniff, that row is what fails.
 */
import { describe, expect, it, vi } from "vitest";

import { classifyPastedUrl, createImageProbe, hasBase64Image, type PastedUrlKind } from "./paste-image";

describe("classifyPastedUrl", () => {
  const cases: readonly [label: string, input: string, expected: PastedUrlKind][] = [
    ["a plain .png", "https://cdn.example.com/a/photo.png", "image"],
    ["an extension behind a query", "https://cdn.example.com/photo.png?w=800&fm=webp", "image"],
    ["an extension behind a hash", "https://cdn.example.com/photo.jpg#top", "image"],
    ["UPPERCASE extension", "https://cdn.example.com/PHOTO.PNG", "image"],
    [".jpeg as well as .jpg", "https://cdn.example.com/a.jpeg", "image"],
    ["every other listed extension", "https://cdn.example.com/a.avif", "image"],
    ["surrounding whitespace is trimmed", "  https://cdn.example.com/a.webp\n", "image"],
    // The point of the row: `http:` is accepted too, because plenty of intranets and older CDNs are
    // not on TLS, and the classifier has to say so rather than quietly refusing them.
    // eslint-disable-next-line unicorn/prefer-https -- asserting http is accepted IS the assertion
    ["http, not only https", "http://cdn.example.com/a.gif", "image"],

    // The case the design exists for: Google Images. No extension, path is `/images`, and the answer
    // is unknowable from the string.
    ["the Google Images thumbnail", "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQWcByVuh6Co9sGIqivzNpStKki-puAcl1HdsoSHLkuxw&s", "probe"],
    ["a signed S3 link", "https://bucket.s3.amazonaws.com/8f21?X-Amz-Signature=abc", "probe"],
    ["an ordinary page URL is also a candidate", "https://example.com", "probe"],
    ["a trailing-slash path", "https://example.com/gallery/", "probe"],
    // `.png` in the QUERY, not the path — the classifier reads `pathname`, so this must not be an
    // instant image. It is exactly the string a naive `/\.png/` test gets wrong.
    ["an extension in the query only", "https://example.com/render?file=photo.png", "probe"],

    ["a data: URL", "data:image/png;base64,iVBORw0KGgo=", "no"],
    ["a javascript: URL", "javascript:alert(1)", "no"],
    ["a blob: URL", "blob:https://example.com/8f21-4c", "no"],
    ["ftp", "ftp://host.example.com/a.png", "no"],
    ["a relative path", "/assets/photo.png", "no"],
    ["a protocol-relative URL", "//cdn.example.com/a.png", "no"],
    ["a bare hostname", "example.com/a.png", "no"],
    ["prose that contains a URL", "look at https://cdn.example.com/a.png", "no"],
    ["two URLs", "https://a.example.com/1.png https://b.example.com/2.png", "no"],
    ["an empty paste", " ".repeat(3), "no"],
  ];

  it.each(cases)("%s", (_label, input, expected) => {
    expect(classifyPastedUrl(input)).toBe(expected);
  });
});

describe("hasBase64Image", () => {
  it("sees a data: image pasted as text", () => {
    expect(hasBase64Image("data:image/png;base64,iVBORw0KGgo=", "")).toBe(true);
  });

  it("sees a data: image inside pasted HTML — the screenshot case the parse rule drops", () => {
    expect(hasBase64Image("", '<img src="data:image/png;base64,iVBORw0KGgo=" alt="">')).toBe(true);
  });

  it("is not fooled by an ordinary image paste", () => {
    expect(hasBase64Image("", '<img src="https://cdn.example.com/a.png">')).toBe(false);
  });

  it("is not fooled by the word `data:` in prose", () => {
    expect(hasBase64Image("see data: the results", "<p>see data: the results</p>")).toBe(false);
  });
});

/**
 * A fake `Image` whose load is under the test's control.
 *
 * jsdom does not fetch, so `new Image()` there never fires `load` OR `error` — a probe against the real
 * class would hang rather than fail, which is why this is stubbed rather than left to the environment.
 */
interface FakeImageInstance {
  src: string;
  naturalWidth: number;
  referrerPolicy: string;
  decoding: string;
  /** Fire the `load` or `error` listener the probe registered, as the browser would. */
  fire(type: "load" | "error"): void;
}

function stubImage() {
  const instances: FakeImageInstance[] = [];
  class FakeImage {
    private readonly listeners = new Map<string, () => void>();
    src = "";
    naturalWidth = 0;
    referrerPolicy = "";
    decoding = "";
    constructor() {
      instances.push(this as unknown as FakeImageInstance);
    }
    addEventListener(type: string, handler: () => void) {
      this.listeners.set(type, handler);
    }
    fire(type: string) {
      this.listeners.get(type)?.();
    }
  }
  vi.stubGlobal("Image", FakeImage);
  return instances;
}

describe("createImageProbe", () => {
  it("resolves true when the URL loads with real dimensions", async () => {
    const images = stubImage();
    const probe = createImageProbe();
    const answer = probe.check("https://cdn.example.com/x");

    const image = images[0]!;
    expect(image.src).toBe("https://cdn.example.com/x");
    image.naturalWidth = 640;
    image.fire("load");

    await expect(answer).resolves.toBe(true);
    vi.unstubAllGlobals();
  });

  it("resolves false on an error — the link simply stays a link", async () => {
    const images = stubImage();
    const probe = createImageProbe();
    const answer = probe.check("https://example.com/not-an-image");

    images[0]!.fire("error");

    await expect(answer).resolves.toBe(false);
    vi.unstubAllGlobals();
  });

  it("resolves false for a zero-dimension load — the tracking-pixel case", async () => {
    const images = stubImage();
    const probe = createImageProbe();
    const answer = probe.check("https://example.com/pixel");

    images[0]!.naturalWidth = 0;
    images[0]!.fire("load");

    await expect(answer).resolves.toBe(false);
    vi.unstubAllGlobals();
  });

  it("never sends the referrer", async () => {
    const images = stubImage();
    const probe = createImageProbe();
    void probe.check("https://cdn.example.com/x");

    expect(images[0]!.referrerPolicy).toBe("no-referrer");
    vi.unstubAllGlobals();
  });

  it("asks the network ONCE per URL, and answers the second paste from the memo", async () => {
    const images = stubImage();
    const probe = createImageProbe();

    const first = probe.check("https://cdn.example.com/x");
    // A second paste of the same URL while the first is still in flight must not open a second request.
    const concurrent = probe.check("https://cdn.example.com/x");
    expect(images).toHaveLength(1);

    images[0]!.naturalWidth = 100;
    images[0]!.fire("load");
    await expect(first).resolves.toBe(true);
    await expect(concurrent).resolves.toBe(true);

    // And a paste after the answer is known asks nothing at all.
    await expect(probe.check("https://cdn.example.com/x")).resolves.toBe(true);
    expect(images).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it("resolves an in-flight probe to false on dispose, and refuses to start new ones", async () => {
    const images = stubImage();
    const probe = createImageProbe();
    const answer = probe.check("https://cdn.example.com/x");

    probe.dispose();

    await expect(answer).resolves.toBe(false);
    // The abort clears `src`, which is what cancels the request in engines that honour it.
    expect(images[0]!.src).toBe("");

    await expect(probe.check("https://cdn.example.com/y")).resolves.toBe(false);
    expect(images).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it("does not remember an aborted probe as a negative answer", async () => {
    const images = stubImage();
    const probe = createImageProbe();
    const answer = probe.check("https://cdn.example.com/x");
    probe.dispose();
    await answer;

    // A fresh probe (a remount) must be free to ask again — the first one never got an answer.
    const second = createImageProbe();
    void second.check("https://cdn.example.com/x");
    expect(images).toHaveLength(2);
    vi.unstubAllGlobals();
  });

  it("resolves false where there is no Image at all — every server", async () => {
    vi.stubGlobal("Image", undefined);
    const probe = createImageProbe();
    await expect(probe.check("https://cdn.example.com/x")).resolves.toBe(false);
    vi.unstubAllGlobals();
  });
});
