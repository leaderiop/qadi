// @ts-check
/**
 * The Part 11 responsibility map on `/compliance/` (LAND-07): a map of responsibilities, not an assessment of any
 * deployment.
 *
 * One row per control of 21 CFR Part 11's Subparts B and C, in the regulation's order, each saying what Qadi supports
 * (with the export or invariant that backs it, or "Qadi does not address this.") and what you provide. The section
 * numbers and section titles were read from the eCFR text on the day in `PART11_SOURCE`; eCFR titles only sections, so
 * a paragraph row carries a short label written here and marked `editorial`, never presented as the regulation's own.
 * No row is left out to look better: a control Qadi does not touch stays, with its `supports` as `null`.
 *
 * The cells use a closed set of plain verbs (`supports`, `records`, `defines a port for`, `detects`, and `provides` only
 * in `provides no`): each sentence of a `supports` cell leads with one of them, after at most `Qadi` or `It`, or is one of
 * the four descriptive sentences the owner approved, so a new or reworded sentence waits for that approval. `[part11-table]`
 * in `scripts/lib/website-tables.mjs` holds this data to that set and to the regulation's own structure, which it states
 * independently of this file, and the built page to exactly these rows and their text. `part11.js` is plain data and
 * helpers, so the page and the claims gate read the same definitions.
 */

/**
 * @typedef {object} Part11Row
 * @property {string} ref `11.10(e)` for a paragraph of § 11.10, `11.50` for a whole section.
 * @property {string} section The section number, `11.10` for every paragraph of § 11.10.
 * @property {"B" | "C"} subpart
 * @property {string} title The eCFR section title, or a short editorial label for a paragraph row.
 * @property {boolean} editorial `true` when `title` is a label written here and not the regulation's.
 * @property {string | null} supports What Qadi supports, or `null` where it contributes nothing.
 * @property {ReadonlyArray<string>} evidence The exports and spec ids `supports` cites, each word for word.
 * @property {string} provide What you provide, never empty.
 * @property {ReadonlyArray<string>} [code] Further words either cell shows as code.
 */

/**
 * @typedef {object} Disclosure
 * @property {string} lead
 * @property {string} text
 * @property {ReadonlyArray<string>} [code] Words `text` shows as code.
 */

/** Where the section numbers and titles were read, and the day eCFR said its text was up to date. */
export const PART11_SOURCE = Object.freeze({
  url: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11",
  upToDate: "2026-12-03",
});

export const subparts = Object.freeze([
  { id: "B", title: "Electronic Records" },
  { id: "C", title: "Electronic Signatures" },
]);

/** @type {ReadonlyArray<Part11Row>} */
export const rows = [
  {
    ref: "11.10(a)",
    section: "11.10",
    subpart: "B",
    title: "System validation",
    editorial: true,
    supports: null,
    evidence: [],
    provide:
      "Validation of your deployment (installation, operational and performance qualification), your means to tell an invalid or altered record from a valid one, and the evidence that your system performs consistently. Qadi's own tests describe the package, not your system.",
  },
  {
    ref: "11.10(b)",
    section: "11.10",
    subpart: "B",
    title: "Copies of records for inspection",
    editorial: true,
    supports:
      "Records each decision as a JSON row through AuditDecisionSinkLive, encodeAuditEntry and decodeAuditEntry, and supports a bundle of rows you can read back with archiveAuditTrail and readAuditArchive (INV-QD-399). A decision's trace can be printed as text a person can read with renderTrace.",
    evidence: [
      "AuditDecisionSinkLive",
      "encodeAuditEntry",
      "decodeAuditEntry",
      "archiveAuditTrail",
      "readAuditArchive",
      "INV-QD-399",
      "renderTrace",
    ],
    provide:
      "The export and inspection tooling that produces complete copies in human-readable and electronic form for the agency, and your arrangement with the agency for its review and copying.",
  },
  {
    ref: "11.10(c)",
    section: "11.10",
    subpart: "B",
    title: "Record protection and retrieval",
    editorial: true,
    supports:
      "Supports a retention decision, not storage: planRetention reports which entries have expired, planPurge selects only rows an archive read back from your store holds, and neither deletes anything (INV-QD-053, BEH-QD-253). Qadi provides no storage, backup or retrieval.",
    evidence: ["planRetention", "planPurge", "INV-QD-053", "BEH-QD-253"],
    provide:
      "Durable storage, backup and retrieval of the records for the whole retention period, your retention schedule, and whatever deletes a row once a purge plan names it.",
  },
  {
    ref: "11.10(d)",
    section: "11.10",
    subpart: "B",
    title: "Limiting system access",
    editorial: true,
    supports:
      "Supports deciding access in code: enforce and guard evaluate a policy for each action and resource, addGuardedRoute (@qadi/http) and Can (@qadi/react) apply it to a route and to the interface, and a service you have not wired answers with a denial (BEH-QD-043).",
    evidence: ["enforce", "guard", "addGuardedRoute", "Can", "BEH-QD-043"],
    code: ["@qadi/http", "@qadi/react"],
    provide:
      "Identity and authentication of each person, the policies themselves, the list of authorized individuals, and who may change either.",
  },
  {
    ref: "11.10(e)",
    section: "11.10",
    subpart: "B",
    title: "Audit trails",
    editorial: true,
    supports:
      "Records each decision with its subject id, action, evaluation id and start time through AuditDecisionSinkLive (BEH-QD-183, BEH-QD-249), defines a port for where the trail is written (AuditTrailPort), and detects gaps and duplicate sequence numbers in rows you read back (verifySequenceIntegrity, INV-QD-054). It records decisions, not an operator's changes to your records.",
    evidence: [
      "AuditDecisionSinkLive",
      "BEH-QD-183",
      "BEH-QD-249",
      "AuditTrailPort",
      "verifySequenceIntegrity",
      "INV-QD-054",
    ],
    provide:
      "Secure, independent, append-only storage behind AuditTrailPort, capture of the changes made to the records themselves, retention at least as long as the records, availability of the trail for agency review and copying, and your review procedures.",
  },
  {
    ref: "11.10(f)",
    section: "11.10",
    subpart: "B",
    title: "Operational system checks",
    editorial: true,
    supports:
      "Supports stating a required earlier step as policy with hasActed and hasNotActed, and defines a port for the history they read (DecisionHistory). An allow can carry a duty through obliged.",
    evidence: ["hasActed", "hasNotActed", "DecisionHistory", "obliged"],
    provide:
      "The workflow that sequences steps and events, the history store behind DecisionHistory, and the events written to it.",
  },
  {
    ref: "11.10(g)",
    section: "11.10",
    subpart: "B",
    title: "Authority checks",
    editorial: true,
    supports:
      "Supports deciding, for each action and resource, who may use the system, sign, alter a record or perform an operation: decide, enforce, hasPermission and hasRole.",
    evidence: ["decide", "enforce", "hasPermission", "hasRole"],
    provide:
      "Subject identity, role and permission assignment, the list of operations and input or output devices to guard, and review of who holds authority.",
  },
  {
    ref: "11.10(h)",
    section: "11.10",
    subpart: "B",
    title: "Device checks",
    editorial: true,
    supports: null,
    evidence: [],
    provide:
      "Checks that the source of data input or of an operational instruction is valid, such as terminal and device identity, and any device attribute you pass to Qadi's attribute resolver.",
  },
  {
    ref: "11.10(i)",
    section: "11.10",
    subpart: "B",
    title: "Education, training and experience",
    editorial: true,
    supports: null,
    evidence: [],
    provide:
      "Training records and qualification showing that the people who develop, maintain or use your system have the education, training and experience for their tasks.",
  },
  {
    ref: "11.10(j)",
    section: "11.10",
    subpart: "B",
    title: "Written accountability policies",
    editorial: true,
    supports: null,
    evidence: [],
    provide:
      "Written policies that hold individuals accountable and responsible for actions initiated under their electronic signatures, and your adherence to them.",
  },
  {
    ref: "11.10(k)",
    section: "11.10",
    subpart: "B",
    title: "Systems documentation controls",
    editorial: true,
    supports: null,
    evidence: [],
    provide:
      "Control of the distribution, access and use of your system documentation, and revision and change control with an audit trail of changes to it.",
  },
  {
    ref: "11.30",
    section: "11.30",
    subpart: "B",
    title: "Controls for open systems",
    editorial: false,
    supports: null,
    evidence: [],
    provide:
      "The decision whether your system is open and, for records in transit, document encryption and digital signature standards. Qadi encrypts and signs nothing: an archive's keyMaterial is carried, never used.",
    code: ["keyMaterial"],
  },
  {
    ref: "11.50",
    section: "11.50",
    subpart: "B",
    title: "Signature manifestations",
    editorial: false,
    supports:
      "Records the signer, meaning and time of a signature in the Signature record (signer id, meaning, signer role, time signed), recommends a vocabulary for the meaning (SIGNATURE_MEANINGS) and defines a port for capturing one (SignatureCapturePort, INV-QD-055). The record holds no printed name.",
    evidence: ["Signature", "SIGNATURE_MEANINGS", "SignatureCapturePort", "INV-QD-055"],
    provide:
      "The signer's printed name, the name, time and meaning shown in every human-readable form of the record (display and printout), the same controls on those items as on the record itself, signer authentication (hasSignature is trust-on-presence), signature binding, and the identification controls in full.",
    code: ["hasSignature"],
  },
  {
    ref: "11.70",
    section: "11.70",
    subpart: "B",
    title: "Signature/record linking",
    editorial: false,
    supports:
      "Supports keeping a signature with the question it answers: SignatureLedger is a store keyed by ledgerKeyOf (subject and resource), and hasSignature reads by that key (BEH-QD-326). Qadi provides no cryptographic link between a signature and the content of a record, and hasSignature is trust-on-presence.",
    evidence: ["SignatureLedger", "ledgerKeyOf", "hasSignature", "BEH-QD-326"],
    provide:
      "Signature binding: the link that stops a signature being excised, copied or transferred to falsify a record, in your store and record format; signer authentication; and the identification controls in full.",
  },
  {
    ref: "11.100",
    section: "11.100",
    subpart: "C",
    title: "General requirements",
    editorial: false,
    supports: null,
    evidence: [],
    provide:
      "The identification controls in full: a unique electronic signature for each individual that is never reused or reassigned, verification of each person's identity before you assign one, and the certification to the agency (a signed handwritten letter, and further certification or testimony on request).",
  },
  {
    ref: "11.200",
    section: "11.200",
    subpart: "C",
    title: "Electronic signature components and controls",
    editorial: false,
    supports:
      "Defines a port for capturing and later validating a signature (SignatureCapturePort), calls capture once for each discharge (INV-QD-055, BEH-QD-256) and ships no default implementation (BEH-QD-255). It models no signature components, no session rules and no reauthentication.",
    evidence: ["SignatureCapturePort", "INV-QD-055", "BEH-QD-256", "BEH-QD-255"],
    provide:
      "Signer authentication inside the port you implement: two distinct identification components or a biometric, the rules for a continuous session, controls so that only the genuine owner can use a signature and misuse takes two or more people, signature binding in your store, and the identification controls in full.",
  },
  {
    ref: "11.300",
    section: "11.300",
    subpart: "C",
    title: "Controls for identification codes/passwords",
    editorial: false,
    supports: null,
    evidence: [],
    provide:
      "The identification controls in full: uniqueness of each identification code and password combination, periodic checks and revision, loss management and deauthorization of lost tokens, safeguards against unauthorized use with detection and reporting of attempts, and testing of token and card devices; plus signer authentication and signature binding for every signature you capture.",
  },
];

/** @type {ReadonlyArray<Disclosure>} */
export const disclosures = [
  {
    lead: "Qadi provides no tamper-evidence.",
    text: "INV-QD-054 detects missing and duplicate sequence numbers; that is not tamper-evidence, and there is no hash chain.",
    code: ["INV-QD-054"],
  },
  {
    lead: "Timestamps come from the host clock.",
    text: "Effect's Clock supplies them, and Qadi does not attest them.",
    code: ["Clock"],
  },
  {
    lead: "Row immutability belongs to your store.",
    text: "Qadi does not make a stored row unchangeable.",
  },
];

/** The control a row covers: each paragraph of § 11.10 on its own, every other row by its section. */
export const controlOf = (/** @type {Part11Row} */ row) => (row.section === "11.10" ? row.ref : row.section);

/** The row's anchor, `part11-11-10-e`, so a change can name its row. */
export const anchorOf = (/** @type {string} */ ref) => `part11-${ref.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

/** How many controls the table covers and how many of them Qadi supports in part; both count controls, never rows. */
export const countsOf = (/** @type {ReadonlyArray<Part11Row>} */ list) => {
  const controls = new Set(list.map(controlOf));
  const supported = new Set(list.filter((row) => row.supports !== null).map(controlOf));
  return { controls: controls.size, supported: supported.size };
};

const escaped = (/** @type {string} */ word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Splits `text` into runs, the words in `names` marked `code`, so a page renders them in `<code>` without any raw HTML.
 * A name is matched as a whole word, the longest first, so `SignatureCapturePort` is never read as `Signature`.
 */
export const segmentsOf = (/** @type {string} */ text, /** @type {ReadonlyArray<string>} */ names) => {
  if (names.length === 0) return [{ text, code: false }];
  const pattern = new RegExp(`(?<![\\w@/-])(${[...names].sort((a, b) => b.length - a.length).map(escaped).join("|")})(?![\\w-])`, "g");
  return text
    .split(pattern)
    .map((part, i) => ({ text: part, code: i % 2 === 1 }))
    .filter((part) => part.text !== "");
};
