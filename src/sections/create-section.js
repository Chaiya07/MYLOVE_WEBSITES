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

  const body = document.createElement("p");
  body.className = "section__placeholder";
  body.textContent = data.body;

  content.append(heading, body);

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
