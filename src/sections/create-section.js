export function createSection(data, index) {
  const section = document.createElement("section");
  section.className = "story-section";
  section.id = data.id;
  section.setAttribute("aria-labelledby", `${data.id}-heading`);

  const content = document.createElement("div");
  content.className = "section__content";

  const heading = document.createElement(index === 0 ? "h1" : "h2");
  heading.className = "section__heading";
  heading.id = `${data.id}-heading`;
  heading.textContent = data.heading;

  content.append(heading);

  const paragraphs = Array.isArray(data.body)
    ? data.body
    : data.body
      ? [data.body]
      : [];
  for (const text of paragraphs) {
    const paragraph = document.createElement("p");
    paragraph.className = "section__text";
    paragraph.textContent = text;
    content.append(paragraph);
  }

  if (data.items?.length) {
    const list = document.createElement("ul");
    list.className = "section__list";
    for (const text of data.items) {
      const item = document.createElement("li");
      item.textContent = text;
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

    for (const photo of data.gallery) {
      const card = document.createElement("button");
      card.className = "polaroid";
      card.type = "button";
      card.setAttribute("aria-label", photo.label);
      card.setAttribute("aria-pressed", "false");

      const inner = document.createElement("span");
      inner.className = "polaroid__inner";

      const front = document.createElement("span");
      front.className = "polaroid__face polaroid__front";

      const media = document.createElement("span");
      media.className = "polaroid__media";

      const placeholder = document.createElement("span");
      placeholder.className = "polaroid__placeholder";
      placeholder.setAttribute("aria-hidden", "true");

      const image = document.createElement("img");
      image.className = "polaroid__image";
      image.alt = photo.alt;
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("load", () => {
        placeholder.hidden = true;
        image.classList.add("is-loaded");
      });
      image.addEventListener("error", () => {
        image.hidden = true;
        placeholder.hidden = false;
      });
      image.src = photo.src;

      media.append(placeholder, image);
      front.append(media);

      const back = document.createElement("span");
      back.className = "polaroid__face polaroid__back";
      back.setAttribute("aria-hidden", "true");

      inner.append(front, back);
      card.append(inner);
      gallery.append(card);
    }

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
