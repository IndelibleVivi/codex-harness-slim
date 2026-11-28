const optionalHeadings = new Set(["### Writing PR descriptions", "### Visualizations"]);

export function previewBase(text) {
  let removing = false;
  return text.split("\n").filter((line) => {
    if (/^#{1,3} /.test(line)) removing = optionalHeadings.has(line);
    return !removing;
  }).join("\n");
}

export function taggedBlock(text, tag) {
  const open = "<" + tag + ">";
  const close = "</" + tag + ">";
  const start = text.indexOf(open);
  if (start < 0) return null;
  const innerStart = start + open.length;
  const innerEnd = text.indexOf(close, innerStart);
  if (innerEnd < 0) return null;
  const nested = text.indexOf(open, innerStart);
  if (nested >= 0 && nested < innerEnd) return null;
  return { start, end: innerEnd + close.length, body: text.slice(innerStart, innerEnd) };
}

function skillListing(body) {
  const lines = body.split("\n");
  const heading = lines.indexOf("### Available skills");
  if (heading < 0) return { lines, entries: [] };
  const entries = [];
  for (let i = heading + 1; i < lines.length; i++) {
    if (/^#{1,3} /.test(lines[i])) break;
    const match = /^- (\S+?): /.exec(lines[i]);
    if (match) entries.push({ index: i, name: match[1] });
  }
  return { lines, entries };
}

export function skillsCount(block) {
  return skillListing(block.body).entries.length;
}

export function previewContext(text, prefixes = []) {
  const ads = taggedBlock(text, "recommended_plugins");
  const afterAd = ads ? text.slice(0, ads.start) + text.slice(ads.end) : text;
  if (!prefixes.length) return afterAd;

  const skills = taggedBlock(afterAd, "skills_instructions");
  if (!skills) return afterAd;
  const { lines, entries } = skillListing(skills.body);
  const omitted = new Set(entries.filter(({ name }) =>
    prefixes.some((prefix) => name.startsWith(prefix))
  ).map(({ index }) => index));
  if (!omitted.size) return afterAd;

  const body = lines.filter((_, index) => !omitted.has(index)).join("\n");
  const open = "<skills_instructions>";
  const close = "</skills_instructions>";
  return afterAd.slice(0, skills.start) + open + body + close + afterAd.slice(skills.end);
}
