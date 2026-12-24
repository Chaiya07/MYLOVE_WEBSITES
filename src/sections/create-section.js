function createPolaroid(photo, photoIndex, decorative = false) {
  const card = document.createElement("figure");
  card.className = decorative ? "polaroid polaroid--gathered" : "polaroid";
  card.dataset.photoIndex = String(photoIndex);
  if (decorative) {
    card.setAttribute("aria-hidden", "true");
  }

  const inner = document.createElement("span");
  inner.className = "polaroid__inner";

  const front = document.createElement("span");
  front.className = "polaroid__face polaroid__front";

  const tape = document.createElement("span");
  tape.className = "polaroid__tape";
  tape.setAttribute("aria-hidden", "true");

  const media = document.createElement("span");
  media.className = "polaroid__media";

  const placeholder = document.createElement("span");
  placeholder.className = "polaroid__placeholder";
  placeholder.setAttribute("aria-hidden", "true");

  const image = document.createElement("img");
  image.className = "polaroid__image";
  image.alt = decorative ? "" : photo.alt;
  image.loading = !decorative && photoIndex === 0 ? "eager" : "lazy";
  image.decoding = "async";
  image.addEventListener("load", () => {
    const frame = image.closest(".polaroid");
    if (frame && image.naturalWidth && image.naturalHeight) {
      frame.style.setProperty(
        "--frame-ratio",
        String(image.naturalWidth / (image.naturalHeight + 42))
      );
    }
    placeholder.hidden = true;
    image.classList.add("is-loaded");
  });
  image.addEventListener("error", () => {
    image.hidden = true;
    placeholder.hidden = false;
  });
  image.src = photo.src;

  media.append(placeholder, image);
  front.append(tape, media);
  inner.append(front);
  card.append(inner);
  return card;
}

export function createSection(data, index) {
  const section = document.createElement("section");
  section.className = "story-section";
  section.id = data.id;
  section.dataset.scene = data.heading;
  section.setAttribute("aria-labelledby", `${data.id}-heading`);

  const content = document.createElement("div");
  content.className = "section__content";

  const heading = document.createElement(index === 0 ? "h1" : "h2");
  heading.className = "section__heading";
  heading.id = `${data.id}-heading`;
  if (data.headingLines?.length) {
    heading.setAttribute("aria-label", data.heading);
    data.headingLines.forEach((line, lineIndex) => {
      if (lineIndex > 0) {
        heading.append(document.createElement("br"));
      }
      heading.append(document.createTextNode(line));
    });
  } else {
    heading.textContent = data.heading;
  }

  content.append(heading);

  const paragraphs = Array.isArray(data.body)
    ? data.body
    : data.body
      ? [data.body]
      : [];
  for (const text of paragraphs) {
    const paragraph = document.createElement("p");
    paragraph.className = data.gallery?.length
      ? "section__text gallery-caption"
      : "section__text";
    paragraph.textContent = text;
    content.append(paragraph);
  }

  if (data.items?.length) {
    const list = document.createElement("ul");
    list.className = "section__list";
    for (const [itemIndex, text] of data.items.entries()) {
      const item = document.createElement("li");
      item.className = "section__list-item";
      item.dataset.itemIndex = String(itemIndex);
      const itemText = document.createElement("span");
      itemText.className = "section__list-text";
      itemText.textContent = text;
      item.append(itemText);
      list.append(item);
    }
    content.append(list);
  }

  if (data.choices?.length) {
    const choices = document.createElement("div");
    choices.className = "section__choices";
    for (const choice of data.choices) {
      const button = document.createElement("button");
      button.className = "control-button section__choice";
      button.type = "button";
      button.dataset.responseTarget = choice.response;
      button.setAttribute("aria-pressed", "false");
      button.textContent = choice.label;
      choices.append(button);
    }
    content.append(choices);
  }

  if (data.gallery?.length) {
    const gallery = document.createElement("div");
    gallery.className = "polaroid-gallery";

    for (const [photoIndex, photo] of data.gallery.entries()) {
      const block = document.createElement("div");
      block.className = "polaroid-block";
      block.dataset.photoBlock = String(photoIndex);
      block.append(createPolaroid(photo, photoIndex));
      gallery.append(block);
    }

    const gather = document.createElement("div");
    gather.className = "polaroid-gather";
    gather.setAttribute("aria-hidden", "true");
    const glow = document.createElement("span");
    glow.className = "gallery-glow";
    glow.setAttribute("aria-hidden", "true");
    const gatheredCards = document.createElement("div");
    gatheredCards.className = "polaroid-gather__cards";
    data.gallery.forEach((photo, photoIndex) => {
      gatheredCards.append(createPolaroid(photo, photoIndex, true));
    });
    gather.append(glow, gatheredCards);
    gallery.append(gather);
    content.append(gallery);
  }

  if (data.responses?.length) {
    const responses = document.createElement("div");
    responses.className = "section__responses";
    responses.setAttribute("aria-live", "polite");
    responses.setAttribute("aria-atomic", "true");
    for (const response of data.responses) {
      const paragraph = document.createElement("p");
      paragraph.className = "section__response";
      paragraph.dataset.response = response.id;
      paragraph.hidden = true;
      paragraph.textContent = response.text;
      responses.append(paragraph);
    }
    content.append(responses);
  }

  if (data.copyText) {
    const copyButton = document.createElement("button");
    copyButton.className = "control-button section__copy";
    copyButton.type = "button";
    copyButton.dataset.copyText = data.copyText;
    copyButton.hidden = true;
    copyButton.textContent = data.copyActionLabel;
    copyButton.setAttribute("aria-label", data.copyActionLabel);
    content.append(copyButton);

    const copyStatus = document.createElement("p");
    copyStatus.className = "section__copy-status";
    copyStatus.setAttribute("role", "status");
    copyStatus.setAttribute("aria-live", "polite");
    content.append(copyStatus);
  }

  if (data.image?.src) {
    const image = document.createElement("img");
    image.className = "section__image";
    image.src = data.image.src;
    image.alt = data.image.alt ?? "";
    image.loading = "lazy";
    image.decoding = "async";
    content.append(image);
  }

  section.append(content);
  return section;
}
