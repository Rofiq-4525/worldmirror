async function read(path) {
  const res = await fetch(path);
  if (!res.ok) throw Error(path + " " + res.status);
  return res.text();
}

async function readData(name) {
  return JSON.parse(await read("./data/" + name + ".json"));
}

async function main() {
  if (!location.hash) history.replaceState(null, "", "#/");
  const names = ["media", "countries", "regions", "news",
    "community", "library", "courses"];
  const [{start}, layout, entries] = await Promise.all([
    import("./core/engine.js"),
    read("./core/layout.html"),
    Promise.all(names.map(async n => [n, await readData(n)]))
  ]);
  const data = Object.fromEntries(entries);
  const media = data.media;
  data.countries = JSON.parse(JSON.stringify(data.countries),
    (_, v) => typeof v === "string" && v.startsWith("@media:")
      ? media[v.slice(7)] : v);
  for (const k of ["news", "books", "authors"]) {
    document.documentElement.style.setProperty(
      "--wm-" + k, 'url("' + media[k] + '")');
  }
  document.getElementById("loading").outerHTML =
    layout.replace("{{logo}}", media.logo);
  await start(data, readData);
}

main().catch(error => {
  console.error(error);
  const el = document.getElementById("loading");
  if (el) el.textContent = "Could not load WorldMirror. Please refresh.";
});
