# whoareyou — spec 0.3.0

A whoareyou server answers "who are you?" about one person, for AI agents.

## Transport

- MCP over Streamable HTTP, usually at `https://<domain>/mcp`.
- Stateless: no sessions, no `Mcp-Session-Id`. Every request stands alone.
- No authentication. Everything a server returns is public.
- CORS allows any origin.

## Tools

Every tool is read-only, idempotent, and takes no arguments. Each returns
`structuredContent` matching its schema in [`schemas/`](schemas), and the same
JSON as text in `content`. The schema is also the tool's `outputSchema`.

| Tool | Required fields |
|---|---|
| `get_name` | `pen_name`, `full_name` |
| `get_identity` | `second_person_pronoun`, `third_person_pronoun_nominative`, `third_person_pronoun_objective` |
| `get_occupation` | `title`, `organization` |
| `get_contact` | `preferred_channel` |
| `get_languages` | `languages` |
| `get_location` | `time_zone` |
| `get_photo` | `url` |
| `get_links` | `links` |
| `get_preferences` | (none) |
| `get_all` | every section above, keyed without the `get_` prefix |

Servers may also expose the `get_all` output as the resource `whoareyou://profile`.

## Field rules

- A required field is a non-empty string.
- An optional field is either omitted or `null`. Clients treat both the same:
  nothing was said, so don't guess.
- Free-text fields (any string without a fixed format) may hold a reserved
  value instead of an answer. A string that is entirely in brackets must be one
  of these:

  | Value | Meaning | What an agent does |
  |---|---|---|
  | `[redacted]` | Withheld on purpose | Don't ask, don't guess, work around it |
  | `[ask]` | Not published | Ask the person directly if it's needed |
  | `[any]` | No preference | Pick any reasonable value |
  | `[none]` | Doesn't apply | Go without; for a pronoun, use their name |

  Fields with a fixed format (email, URL, country, language, date, number,
  enum) can't hold reserved values; omit them instead.
- Servers append a one-line legend of the reserved values to every tool
  description and to the server instructions.
- Countries are ISO 3166-1 alpha-2 (`KR`), languages are BCP 47 (`ko-KR`),
  time zones are IANA (`Asia/Seoul`), dates are ISO 8601 (`2026-12-17`).
- No extra fields. Propose additions as a change to this spec.

## Versioning

Every response carries `spec_version`. Adding an optional field is a minor
bump; anything else is a major bump. Before 1.0.0, breaking changes bump
the minor version instead.

## Changes

- 0.3.0: reserved values `[redacted]`, `[ask]`, `[any]`, `[none]` for
  free-text fields. Other fully bracketed strings are now invalid.
  Optional `age` in `get_preferences`: how to count ages (`floor`, `round`,
  `ceil`, `korean`, `year`) for the person and for others.
  Optional `language` in `get_preferences`: preferred language for human
  senders (`humans`), non-human third parties (`third_party_agents`) and the
  person's own agent (`own_agent`). Language tags must be well-formed BCP 47.
  Optional `prefer` in `get_preferences`: free-form things the person would
  like agents to do, the counterpart of `avoid`.
- 0.2.0: `third_person_pronoun` split into `third_person_pronoun_nominative`
  (he) and `third_person_pronoun_objective` (him).
