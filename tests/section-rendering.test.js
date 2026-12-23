import assert from "node:assert/strict";
import test from "node:test";
import { content } from "../src/content.js";
import { createSection } from "../src/sections/create-section.js";

class ElementStub {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.dataset = {};
    this.hidden = false;
    this.listeners = new Map();
    this.classList = { add() {} };
  }

  append(...elements) {
    this.children.push(...elements);
  }

  setAttribute() {}

  addEventListener(name, listener) {
    this.listeners.set(name, listener);
  }
}

test("choice responses render hidden until a choice is selected", () => {
  const previousDocument = globalThis.document;
  globalThis.document = {
    createElement: (tagName) => new ElementStub(tagName),
    createTextNode: (text) => ({ textContent: text })
  };

  try {
    const section = createSection(content.sections[8], 8);
    const sectionContent = section.children[0];
    const responses = sectionContent.children.find(
      (element) => element.className === "section__responses"
    );
    const copyButton = sectionContent.children.find(
      (element) => element.className === "control-button section__copy"
    );

    assert.deepEqual(
      responses.children.map((response) => response.dataset.response),
      ["yes", "not-yet"]
    );
    assert.ok(responses.children.every((response) => response.hidden));
    assert.equal(copyButton.hidden, true);
    assert.equal(copyButton.dataset.copyText, "ตกลง ♡");
  } finally {
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }
});

test("gallery images are lazy-loaded and fall back to a soft placeholder", () => {
  const previousDocument = globalThis.document;
  globalThis.document = {
    createElement: (tagName) => new ElementStub(tagName)
  };

  try {
    const section = createSection(content.sections[5], 5);
    const sectionContent = section.children[0];
    const gallery = sectionContent.children.find(
      (element) => element.className === "polaroid-gallery"
    );
    const card = gallery.children.find((element) => element.className === "polaroid");
    const cardInner = card.children[0];
    const front = cardInner.children[0];
    const media = front.children[1];
    const placeholder = media.children[0];
    const image = media.children[1];

    assert.equal(image.loading, "eager");
    assert.equal(image.src, content.sections[5].gallery[0].src);
    image.listeners.get("error")();
    assert.equal(image.hidden, true);
    assert.equal(placeholder.hidden, false);
  } finally {
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }
});
