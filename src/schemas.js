// Source of truth for the whoareyou output schemas.
// `npm run schemas` writes these to schemas/*.json.

export const SPEC_VERSION = "0.3.0";

const $schema = "https://json-schema.org/draft/2020-12/schema";
const BASE = "https://github.com/team-mirae/whoareyou/blob/main/schemas/";

// Reserved values for free-text fields, and what each tells an agent to do.
export const RESERVED = {
  "[redacted]": "withheld; don't ask for it or guess it",
  "[ask]": "not published; ask the person if you need it",
  "[any]": "no preference; any reasonable choice is fine",
  "[none]": "doesn't apply, e.g. no pronouns, so use their name",
};
export const LEGEND = `Bracketed values are reserved: ${Object.entries(RESERVED)
  .map(([k, v]) => `${k} = ${v}`)
  .join("; ")}.`;

// Free text: a non-empty string. A fully bracketed string must be a reserved value.
const req = { type: "string", minLength: 1, anyOf: [{ enum: Object.keys(RESERVED) }, { not: { pattern: "^\\[.*\\]$" } }] };
// Optional fields: omitted or null.
const opt = (s) => ({ anyOf: [s, { type: "null" }] });
const str = opt(req);
const url = opt({ type: "string", format: "uri" });
const country = { type: "string", pattern: "^[A-Z]{2}$", description: "ISO 3166-1 alpha-2" };
const bcp47 = { type: "string", pattern: "^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$", description: "BCP 47 language tag" };

const obj = (properties, required = []) => ({
  type: "object",
  properties: { spec_version: { type: "string", const: SPEC_VERSION }, ...properties },
  required: ["spec_version", ...required],
  additionalProperties: false,
});

const ageMethod = opt({
  enum: ["floor", "round", "ceil", "korean", "year"],
  description:
    "floor: completed years since birth (international age, 만 나이). " +
    "round: to the nearest whole year. " +
    "ceil: completed years, plus one unless today is the birthday. " +
    "korean: Korean counting age (세는 나이), current year minus birth year plus one. " +
    "year: Korean year age (연 나이), current year minus birth year.",
});

const pronunciation = {
  type: "object",
  properties: {
    of: { enum: ["pen_name", "full_name", "given_names", "surnames"] },
    lang: opt(bcp47),
    written: { ...str, description: "The name as written in that language, e.g. 성민준" },
    ipa: str,
    hint: { ...str, description: "Plain-text respelling, e.g. 'sung min-joon'" },
  },
  required: ["of"],
  additionalProperties: false,
};

export const tools = {
  get_name: {
    description: "The person's names and how to pronounce them.",
    schema: obj(
      {
        pen_name: req,
        full_name: req,
        given_names: str,
        surnames: str,
        pronunciations: opt({ type: "array", items: pronunciation }),
      },
      ["pen_name", "full_name"],
    ),
  },
  get_identity: {
    description: "Pronouns and basic identity: birth, gender, countries of residence and citizenship.",
    schema: obj(
      {
        second_person_pronoun: req,
        third_person_pronoun_nominative: { ...req, description: "Subject form, e.g. he, she, they" },
        third_person_pronoun_objective: { ...req, description: "Object form, e.g. him, her, them" },
        birth_year: opt({ type: "integer" }),
        birth_month: opt({ type: "integer", minimum: 1, maximum: 12 }),
        gender: str,
        country_of_birth: opt(country),
        countries_of_residence: opt({ type: "array", items: country }),
        countries_of_citizenship: opt({ type: "array", items: country }),
      },
      ["second_person_pronoun", "third_person_pronoun_nominative", "third_person_pronoun_objective"],
    ),
  },
  get_occupation: {
    description: "Current job title, organization and field.",
    schema: obj(
      { title: req, organization: { ...req, description: "'self-employed' and 'student' are allowed" }, field: str },
      ["title", "organization"],
    ),
  },
  get_contact: {
    description: "How to reach the person, and which channel they prefer.",
    schema: obj(
      {
        preferred_channel: req,
        email: opt({ type: "string", format: "email" }),
        website: url,
        socials: opt({
          type: "array",
          items: {
            type: "object",
            properties: { platform: req, handle: req, url },
            required: ["platform", "handle"],
            additionalProperties: false,
          },
        }),
      },
      ["preferred_channel"],
    ),
  },
  get_languages: {
    description: "Languages the person uses, with proficiency.",
    schema: obj(
      {
        languages: {
          type: "array",
          items: {
            type: "object",
            properties: { tag: bcp47, proficiency: opt({ enum: ["native", "fluent", "conversational", "basic", "learning"] }) },
            required: ["tag"],
            additionalProperties: false,
          },
        },
      },
      ["languages"],
    ),
  },
  get_location: {
    description: "Time zone and general location. Working hours are in local time.",
    schema: obj(
      {
        time_zone: { ...req, description: "IANA time zone, e.g. Asia/Seoul" },
        city: str,
        region: str,
        country: opt(country),
        working_hours: opt({
          type: "object",
          properties: { start: { type: "string", pattern: "^\\d{2}:\\d{2}$" }, end: { type: "string", pattern: "^\\d{2}:\\d{2}$" }, days: opt({ type: "array", items: { enum: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] } }) },
          required: ["start", "end"],
          additionalProperties: false,
        }),
      },
      ["time_zone"],
    ),
  },
  get_photo: {
    description: "A profile photo URL that can be fetched directly.",
    schema: obj(
      {
        url: { type: "string", format: "uri" },
        alt: str,
        width: opt({ type: "integer", minimum: 1 }),
        height: opt({ type: "integer", minimum: 1 }),
        updated: opt({ type: "string", format: "date" }),
      },
      ["url"],
    ),
  },
  get_links: {
    description: "Links to the person's websites and profiles.",
    schema: obj(
      {
        links: {
          type: "array",
          items: { type: "object", properties: { label: req, url: { type: "string", format: "uri" } }, required: ["label", "url"], additionalProperties: false },
        },
      },
      ["links"],
    ),
  },
  get_preferences: {
    description: "How the person wants to be addressed, and things agents should not do.",
    schema: obj({
      register: opt({ enum: ["formal", "informal"] }),
      age: opt({
        type: "object",
        description: "How to count ages: 'self' for this person's age, 'others' for other people's ages when talking to them.",
        properties: { self: ageMethod, others: ageMethod },
        additionalProperties: false,
      }),
      language: opt({
        type: "object",
        description: "Preferred language (BCP 47) by who is communicating with this person.",
        properties: {
          humans: opt({ ...bcp47, description: "For messages from human senders" }),
          third_party_agents: opt({ ...bcp47, description: "For non-human third parties: other people's agents, bots and automated systems" }),
          own_agent: opt({ ...bcp47, description: "For this person's own agent" }),
        },
        additionalProperties: false,
      }),
      address_as: str,
      prefer: opt({ type: "array", items: req, description: "Free-form things the person would like agents to do." }),
      avoid: opt({ type: "array", items: req, description: "Free-form things agents should not do." }),
    }),
  },
};

// Section of profile.json each tool reads.
export const sectionOf = (tool) => tool.replace(/^get_/, "");

const all = {
  description: "Every other tool's output in one call.",
  schema: obj(
    Object.fromEntries(
      Object.entries(tools).map(([name, t]) => {
        const { spec_version, ...props } = t.schema.properties;
        return [sectionOf(name), { ...t.schema, properties: props, required: t.schema.required.filter((r) => r !== "spec_version") }];
      }),
    ),
    Object.keys(tools).map(sectionOf),
  ),
};
tools.get_all = all;

export const withMeta = (name, schema) => ({ $schema, $id: `${BASE}${name}.json`, title: name, ...schema });
