import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Trash2,
  Save,
  ArrowUpRight,
  Copy,
  Globe2,
  CalendarDays,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import {
  api,
  useSession,
  useToast,
  useAction,
  Button,
  Field,
  Badge,
  Empty,
  UploadField,
  money,
  minor,
  major,
  localDate,
  datetime,
} from "./lib";
import { useUnsavedChanges, SectionNav } from "./ui";
const PROFILE_SECTIONS = [
  ["profile-look", "Look"],
  ["profile-pictures", "Pictures"],
  ["profile-story", "Story"],
  ["profile-contact", "Contact"],
  ["profile-gallery", "Gallery"],
  ["profile-publish", "Publish"],
];
import { ProofForm } from "./public";
import { BrandPreview, ColourControls, MainProfessionField } from "./branding";
import { TourFields, emptyTour } from "./tour-fields";
import { withMainProfession } from "../shared/site-flow.mjs";
import { professionFor } from "../shared/professions.mjs";

const currencies = ["NGN", "XOF", "GHS", "USD", "EUR"];
export function CurrencyField({ value, onChange }) {
  return (
    <Field label="Currency">
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {currencies.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </Field>
  );
}
function profileDraft(b) {
  return {
    name: b.name,
    tagline: b.tagline || "",
    headline: b.headline || "",
    bio: b.bio || "",
    location: b.location || "",
    areas: b.areas || [],
    professions: b.professions || [],
    email: b.email || "",
    phone: b.phone || "",
    accent: b.accent || "#c5f36b",
    themeMode: b.themeMode || "dark",
    avatar: b.avatar || "",
    cover: b.cover || "",
    appIcon: b.appIcon || "",
    social: b.social || {},
    gallery: b.gallery || [],
    timezone: b.timezone || "Africa/Lagos",
    published: !!b.published,
  };
}
export function ProfileEditor({ business: b, refresh }) {
  const [form, setForm] = useState(() => profileDraft(b)),
    [saved, setSaved] = useState(() => JSON.stringify(profileDraft(b))),
    action = useAction(),
    { bootstrap } = useSession();
  const update = (key, value) =>
    setForm((previous) => {
      const next = typeof value === "function" ? value(previous[key]) : value,
        result = { ...previous, [key]: next };
      if (key === "professions" && next[0] !== previous.professions[0]) {
        const old = professionFor(
          previous.professions[0],
          bootstrap?.professions,
        );
        if (
          !previous.headline ||
          previous.headline === old.title ||
          previous.headline === "Make it an experience."
        )
          result.headline = professionFor(
            next[0],
            bootstrap?.professions,
          ).title;
      }
      return result;
    });
  const changeMain = (id) =>
    setForm((previous) => {
      const oldRole = professionFor(
          previous.professions[0],
          bootstrap?.professions,
        ),
        nextRole = professionFor(id, bootstrap?.professions);
      return {
        ...previous,
        professions: withMainProfession(previous.professions, id),
        ...(!previous.headline ||
        previous.headline === oldRole.title ||
        previous.headline === "Make it an experience."
          ? { headline: nextRole.title }
          : {}),
      };
    });
  const dirty = JSON.stringify(form) !== saved;
  useUnsavedChanges(dirty);
  const submit = (event) => {
    event.preventDefault();
    action.run(async () => {
      const body = {
        ...form,
        areas: form.areas.filter(Boolean),
        gallery: form.gallery.filter((image) => image.url),
      };
      const result = await api("/api/business/" + b.slug + "/profile", {
        method: "PATCH",
        body,
      });
      const next = profileDraft(result.business);
      setForm(next);
      setSaved(JSON.stringify(next));
      await refresh();
    }, "Your profile and website theme are saved");
  };
  return (
    <div className="profile-editor-layout">
      <form onSubmit={submit} className="editor-form profile-editor-form">
        <SectionNav label="Profile sections" sections={PROFILE_SECTIONS} />
        <section id="profile-look" className="scroll-mt-28 panel colour-panel">
          <div className="panel-heading">
            <div>
              <h2>A space that feels like you.</h2>
              <p>Choose the atmosphere, then make the colour your own.</p>
            </div>
            <Badge>{dirty ? "Previewing changes" : "Saved look"}</Badge>
          </div>
          <ColourControls business={form} onChange={update} />
        </section>
        <section id="profile-pictures" className="scroll-mt-28 panel">
          <div className="panel-heading">
            <div>
              <h2>Put a face to the name.</h2>
              <p>Each picture has its own place on your website.</p>
            </div>
          </div>
          <div className="profile-uploads">
            <div>
              <h3>Profile picture</h3>
              <p>Beside your name and in your workspace.</p>
              <UploadField
                slug={b.slug}
                label="Profile picture"
                value={form.avatar}
                onChange={(url) => update("avatar", url)}
              />
            </div>
            <div>
              <h3>Cover image</h3>
              <p>The main image on your home page.</p>
              <UploadField
                slug={b.slug}
                label="Cover image"
                value={form.cover}
                onChange={(url) => update("cover", url)}
              />
            </div>
            <div>
              <h3>App icon</h3>
              <p>The picture people keep on their phones.</p>
              <UploadField
                slug={b.slug}
                label="App icon / picture"
                value={form.appIcon}
                onChange={(url) => update("appIcon", url)}
              />
            </div>
          </div>
        </section>
        <section id="profile-story" className="scroll-mt-28 panel">
          <div className="panel-heading">
            <div>
              <h2>Your story, in your words.</h2>
              <p>Give people a feel for who you are and what you bring.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Business / stage name">
              <input
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
              />
            </Field>
            <Field label="Tagline">
              <input
                maxLength={120}
                value={form.tagline}
                onChange={(e) => update("tagline", e.target.value)}
              />
            </Field>
            <Field label="Homepage headline" className="span-2">
              <textarea
                rows={2}
                maxLength={180}
                value={form.headline}
                onChange={(e) => update("headline", e.target.value)}
              />
            </Field>
            <Field label="Your story" className="span-2">
              <textarea
                rows={5}
                maxLength={3000}
                value={form.bio}
                onChange={(e) => update("bio", e.target.value)}
              />
            </Field>
            <Field label="Location">
              <input
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
              />
            </Field>
            <Field
              label="Areas you cover"
              hint="Separate locations with commas."
            >
              <input
                value={form.areas.join(", ")}
                onChange={(e) =>
                  update(
                    "areas",
                    e.target.value.split(",").map((value) => value.trim()),
                  )
                }
              />
            </Field>
          </div>
          <Field label="What do you do?">
            <span className="profession-options">
              {bootstrap?.professions.map((p) => (
                <label key={p.id}>
                  <input
                    type="checkbox"
                    checked={form.professions.includes(p.id)}
                    onChange={(e) =>
                      update("professions", (list) =>
                        e.target.checked
                          ? [...list, p.id]
                          : list.filter((value) => value !== p.id),
                      )
                    }
                  />
                  {p.name}
                </label>
              ))}
            </span>
          </Field>
          <MainProfessionField
            professions={form.professions}
            catalogue={bootstrap?.professions}
            onChange={changeMain}
          />
          <Field label="Business time zone">
            <select
              value={form.timezone}
              onChange={(e) => update("timezone", e.target.value)}
            >
              {[
                "Africa/Lagos",
                "Africa/Porto-Novo",
                "Africa/Accra",
                "Africa/Abidjan",
                "Africa/Johannesburg",
                "Europe/London",
                "America/New_York",
              ].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Field>
        </section>
        <section id="profile-contact" className="scroll-mt-28 panel">
          <div className="panel-heading">
            <div>
              <h2>Let's stay connected.</h2>
              <p>The contact details and social links your visitors can use.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Business email">
              <input
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
              />
            </Field>
            <Field label="Phone / WhatsApp" hint="Include the country code.">
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
              />
            </Field>
            {["instagram", "tiktok", "facebook", "youtube", "website"].map(
              (key) => (
                <Field key={key} label={key[0].toUpperCase() + key.slice(1)}>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={form.social[key] || ""}
                    onChange={(e) =>
                      update("social", (previous) => ({
                        ...previous,
                        [key]: e.target.value,
                      }))
                    }
                  />
                </Field>
              ),
            )}
          </div>
        </section>
        <section id="profile-gallery" className="scroll-mt-28 panel">
          <div className="panel-heading">
            <div>
              <h2>Moments worth sharing.</h2>
              <p>Photos and flyers that give people a feel for your work.</p>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={form.gallery.length >= 30}
              onClick={() =>
                update("gallery", (list) => [...list, { url: "", caption: "" }])
              }
              icon={<Plus size={16} />}
            >
              Add image
            </Button>
          </div>
          <div className="gallery-editor">
            {form.gallery.map((image, index) => (
              <div key={index}>
                <UploadField
                  slug={b.slug}
                  label={"Gallery image " + (index + 1)}
                  value={image.url}
                  onChange={(url) =>
                    update("gallery", (list) =>
                      list.map((item, i) =>
                        i === index ? { ...item, url } : item,
                      ),
                    )
                  }
                />
                <Field label={"Image caption " + (index + 1)}>
                  <input
                    value={image.caption}
                    maxLength={180}
                    onChange={(e) =>
                      update("gallery", (list) =>
                        list.map((item, i) =>
                          i === index
                            ? { ...item, caption: e.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </Field>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={"Remove gallery image " + (index + 1)}
                  onClick={() =>
                    update("gallery", (list) =>
                      list.filter((_, i) => i !== index),
                    )
                  }
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
        </section>
        <section id="profile-publish" className="scroll-mt-28 panel publish-panel">
          <div>
            <h3>Ready for your people?</h3>
            <p>
              Add your story, location and email, then publish your website.
            </p>
          </div>
          <label className="switch-label">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => update("published", e.target.checked)}
            />
            <span className="switch" />
            {form.published ? "Published" : "Draft"}
          </label>
        </section>
        {action.error && (
          <p role="alert" className="form-error">
            {action.error}
          </p>
        )}
        <div className="profile-savebar">
          <span className={dirty ? "unsaved" : ""}>
            {dirty ? "You have unsaved changes" : "All changes saved"}
          </span>
          <div>
            {dirty && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  const next = profileDraft(b);
                  setForm(next);
                  setSaved(JSON.stringify(next));
                }}
              >
                Reset changes
              </Button>
            )}
            <Button type="submit" busy={action.busy} icon={<Save size={17} />}>
              Save profile & theme
            </Button>
          </div>
        </div>
      </form>
      <aside className="profile-preview-pane">
        <div className="profile-preview-heading">
          <span className="eyebrow">Your live preview</span>
          <span className="status-dot" />
        </div>
        <BrandPreview business={form} catalogue={bootstrap?.professions} />
        <p>
          Your colours and pictures update here as you edit. Save to update the
          website your visitors see.
        </p>
        <Link className="btn btn-secondary" to={"/p/" + b.slug} target="_blank">
          Open saved website <ArrowUpRight size={16} />
        </Link>
      </aside>
    </div>
  );
}
export function ServiceEditor({ service, business, slug, onDone }) {
  const [s, setS] = useState(
      service
        ? { ...service, displayPrice: major(service.price, service.currency) }
        : {
            title: "",
            description: "",
            category: business?.professions?.[0] || "mc",
            duration: 4,
            active: true,
            priceMode: "quote",
            price: 0,
            displayPrice: 0,
            currency: "NGN",
            questions: [],
          },
    ),
    action = useAction(),
    { bootstrap } = useSession();
  const set = (k, v) => setS({ ...s, [k]: v });
  const submit = (e) => {
    e.preventDefault();
    action.run(
      async () => {
        await api(
          `/api/business/${slug}/services${service ? "/" + service.id : ""}`,
          {
            method: service ? "PUT" : "POST",
            body: {
              ...s,
              deliverables: (s.deliverables || [])
                .map((value) => value.trim())
                .filter(Boolean),
              price: minor(s.displayPrice, s.currency),
            },
          },
        );
        onDone();
      },
      service ? "Service updated" : "Service created",
    );
  };
  return (
    <form className="modal-body" onSubmit={submit}>
      <div className="form-grid">
        <Field label="Service name" className="span-2">
          <input
            value={s.title}
            onChange={(e) => set("title", e.target.value)}
            required
            minLength={2}
            maxLength={120}
          />
        </Field>
        <Field label="Profession">
          <select
            value={s.category}
            onChange={(e) => set("category", e.target.value)}
          >
            {bootstrap?.professions
              .filter((p) => !business || business.professions.includes(p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Duration in hours">
          <input
            type="number"
            min="0.5"
            max="168"
            step="0.5"
            value={s.duration}
            onChange={(e) => set("duration", Number(e.target.value))}
            required
          />
        </Field>
        <Field label="Description" className="span-2">
          <textarea
            value={s.description}
            onChange={(e) => set("description", e.target.value)}
            maxLength={1800}
          />
        </Field>
        <Field label="Pricing">
          <select
            value={s.priceMode}
            onChange={(e) => set("priceMode", e.target.value)}
          >
            <option value="quote">Request a quote</option>
            <option value="fixed">Show a starting / fixed price</option>
          </select>
        </Field>
        <CurrencyField
          value={s.currency}
          onChange={(v) => set("currency", v)}
        />
        {s.priceMode === "fixed" && (
          <Field label="Price">
            <input
              type="number"
              min="0"
              step="0.01"
              value={s.displayPrice}
              onChange={(e) => set("displayPrice", e.target.value)}
              required
            />
          </Field>
        )}
      </div>
      <Field label="Package inclusions" hint="One item per line.">
        <textarea
          value={(s.deliverables || []).join("\n")}
          onChange={(e) => set("deliverables", e.target.value.split("\n"))}
        />
      </Field>
      <div className="panel-heading">
        <div>
          <h3>Booking questions</h3>
          <p>Name, email, phone and date are always included.</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            set("questions", [
              ...s.questions,
              {
                key: `question_${Date.now()}`,
                label: "",
                type: "text",
                required: true,
              },
            ])
          }
          icon={<Plus size={15} />}
        >
          Add question
        </Button>
      </div>
      <div className="question-list">
        {s.questions.map((q, i) => (
          <div className="question-editor" key={q.key}>
            <div className="form-grid">
              <Field label={`Question ${i + 1}`}>
                <input
                  required
                  value={q.label}
                  onChange={(e) =>
                    set(
                      "questions",
                      s.questions.map((v, j) =>
                        j === i ? { ...v, label: e.target.value } : v,
                      ),
                    )
                  }
                />
              </Field>
              <Field label="Answer type">
                <select
                  value={q.type}
                  onChange={(e) =>
                    set(
                      "questions",
                      s.questions.map((v, j) =>
                        j === i
                          ? {
                              ...v,
                              type: e.target.value,
                              options:
                                e.target.value === "select"
                                  ? ["Yes", "No"]
                                  : undefined,
                            }
                          : v,
                      ),
                    )
                  }
                >
                  <option value="text">Short answer</option>
                  <option value="textarea">Long answer</option>
                  <option value="number">Number</option>
                  <option value="select">Choose an option</option>
                </select>
              </Field>
              {q.type === "select" && (
                <Field label="Options, separated by commas" className="span-2">
                  <input
                    required
                    value={(q.options || []).join(", ")}
                    onChange={(e) =>
                      set(
                        "questions",
                        s.questions.map((v, j) =>
                          j === i
                            ? {
                                ...v,
                                options: e.target.value
                                  .split(",")
                                  .map((x) => x.trim()),
                              }
                            : v,
                        ),
                      )
                    }
                  />
                </Field>
              )}
            </div>
            <div className="row-between">
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={q.required}
                  onChange={(e) =>
                    set(
                      "questions",
                      s.questions.map((v, j) =>
                        j === i ? { ...v, required: e.target.checked } : v,
                      ),
                    )
                  }
                />
                Required answer
              </label>
              <button
                type="button"
                className="icon-btn danger"
                aria-label="Remove question"
                onClick={() =>
                  set(
                    "questions",
                    s.questions.filter((_, j) => j !== i),
                  )
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <label className="check-label">
        <input
          type="checkbox"
          checked={s.active}
          onChange={(e) => set("active", e.target.checked)}
        />
        Show this service on my website
      </label>
      {action.error && <p className="form-error">{action.error}</p>}
      <div className="modal-actions">
        <Button busy={action.busy} type="submit">
          {service ? "Save service" : "Create service"}
          <ArrowUpRight size={17} />
        </Button>
      </div>
    </form>
  );
}
export function EventEditor({ event, slug, onDone, kind = "event" }) {
  const [e, setE] = useState(
      event
        ? {
            ...event,
            lineup: event.lineup || [],
            kind: event.kind || "event",
            startsAt: localDate(event.startsAt),
            endsAt: localDate(event.endsAt),
            salesEnd: event.salesEnd ? localDate(event.salesEnd) : "",
            tiers: event.tiers.map((t) => ({
              ...t,
              displayPrice: major(t.price, event.currency),
            })),
          }
        : {
            kind,
            tour: kind === "tour" ? emptyTour() : undefined,
            lineup: [],
            title: "",
            description: "",
            venue: "",
            address: "",
            startsAt: "",
            endsAt: "",
            salesEnd: "",
            capacity: 100,
            currency: "NGN",
            image: "",
            published: false,
            cancelled: false,
            tiers: [
              {
                id: "general",
                name: "General admission",
                price: 0,
                displayPrice: 0,
              },
            ],
          },
    ),
    action = useAction();
  const set = (k, v) => setE({ ...e, [k]: v });
  const submit = (ev) => {
    ev.preventDefault();
    action.run(
      async () => {
        const body = {
          ...e,
          ...(e.kind === "tour"
            ? {
                tour: {
                  ...e.tour,
                  ...Object.fromEntries(
                    ["languages", "includes", "excludes", "bring"].map(
                      (key) => [
                        key,
                        (e.tour[key] || [])
                          .map((value) => value.trim())
                          .filter(Boolean),
                      ],
                    ),
                  ),
                },
              }
            : {}),
          lineup: (e.lineup || []).filter((person) => person.name.trim()),
          startsAt: new Date(e.startsAt).toISOString(),
          endsAt: new Date(e.endsAt).toISOString(),
          salesEnd: e.salesEnd ? new Date(e.salesEnd).toISOString() : "",
          tiers: e.tiers.map((t) => ({
            ...t,
            price: minor(t.displayPrice, e.currency),
          })),
        };
        await api(
          `/api/business/${slug}/events${event ? "/" + event.id : ""}`,
          { method: event ? "PUT" : "POST", body },
        );
        onDone();
      },
      event ? "Event updated" : "Event created",
    );
  };
  return (
    <form className="modal-body" onSubmit={submit}>
      <UploadField
        slug={slug}
        label="Event image / flyer"
        value={e.image}
        onChange={(url) => set("image", url)}
      />
      <Field label="Event title">
        <input
          required
          minLength={3}
          value={e.title}
          onChange={(ev) => set("title", ev.target.value)}
        />
      </Field>
      <Field label="What’s happening?">
        <textarea
          maxLength={4000}
          value={e.description}
          onChange={(ev) => set("description", ev.target.value)}
        />
      </Field>
      <div className="form-grid">
        <Field label="Start date & time">
          <input
            type="datetime-local"
            required
            value={e.startsAt}
            onChange={(ev) => set("startsAt", ev.target.value)}
          />
        </Field>
        <Field label="End date & time">
          <input
            type="datetime-local"
            required
            value={e.endsAt}
            onChange={(ev) => set("endsAt", ev.target.value)}
          />
        </Field>
        <Field label="Venue">
          <input
            required
            minLength={2}
            value={e.venue}
            onChange={(ev) => set("venue", ev.target.value)}
          />
        </Field>
        <Field label="Address">
          <input
            value={e.address}
            onChange={(ev) => set("address", ev.target.value)}
          />
        </Field>
        <Field label="Total capacity">
          <input
            type="number"
            required
            min="1"
            max="1000000"
            value={e.capacity}
            onChange={(ev) => set("capacity", Number(ev.target.value))}
          />
        </Field>
        <CurrencyField
          value={e.currency}
          onChange={(v) => set("currency", v)}
        />
        <Field label="Ticket sales close (optional)" className="span-2">
          <input
            type="datetime-local"
            value={e.salesEnd}
            onChange={(ev) => set("salesEnd", ev.target.value)}
          />
        </Field>
      </div>
      {e.kind === "tour" ? (
        <TourFields value={e.tour} onChange={(tour) => set("tour", tour)} />
      ) : (
        <section className="event-lineup-editor">
          <div className="panel-heading">
            <div>
              <h3>Performers & event lineup</h3>
              <p>Hosts, DJs, artists, speakers and special guests.</p>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={e.lineup.length >= 30}
              onClick={() =>
                set("lineup", [...e.lineup, { name: "", role: "" }])
              }
            >
              Add performer
            </Button>
          </div>
          {e.lineup.map((person, index) => (
            <div className="form-grid" key={index}>
              <Field label={"Performer " + (index + 1) + " name"}>
                <input
                  value={person.name}
                  onChange={(ev) =>
                    set(
                      "lineup",
                      e.lineup.map((item, i) =>
                        i === index ? { ...item, name: ev.target.value } : item,
                      ),
                    )
                  }
                />
              </Field>
              <Field label={"Performer " + (index + 1) + " role"}>
                <input
                  value={person.role}
                  placeholder="DJ / host / artist"
                  onChange={(ev) =>
                    set(
                      "lineup",
                      e.lineup.map((item, i) =>
                        i === index ? { ...item, role: ev.target.value } : item,
                      ),
                    )
                  }
                />
              </Field>
              <button
                type="button"
                className="icon-btn danger"
                aria-label={"Remove performer " + (index + 1)}
                onClick={() =>
                  set(
                    "lineup",
                    e.lineup.filter((_, i) => i !== index),
                  )
                }
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </section>
      )}
      <div className="panel-heading">
        <div>
          <h3>{e.kind === "tour" ? "Tour places & prices" : "Ticket types"}</h3>
          <p>Set the price to 0 for a free ticket.</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            set("tiers", [
              ...e.tiers,
              { id: `tier_${Date.now()}`, name: "", displayPrice: 0 },
            ])
          }
          icon={<Plus size={16} />}
        >
          Add type
        </Button>
      </div>
      {e.tiers.map((t, i) => (
        <div className="tier-editor" key={t.id}>
          <Field label="Ticket name">
            <input
              required
              value={t.name}
              onChange={(ev) =>
                set(
                  "tiers",
                  e.tiers.map((v, j) =>
                    i === j ? { ...v, name: ev.target.value } : v,
                  ),
                )
              }
            />
          </Field>
          <Field label={`Price (${e.currency})`}>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={t.displayPrice}
              onChange={(ev) =>
                set(
                  "tiers",
                  e.tiers.map((v, j) =>
                    i === j ? { ...v, displayPrice: ev.target.value } : v,
                  ),
                )
              }
            />
          </Field>
          <button
            className="icon-btn danger"
            type="button"
            disabled={e.tiers.length === 1}
            aria-label="Remove ticket type"
            onClick={() =>
              set(
                "tiers",
                e.tiers.filter((_, j) => j !== i),
              )
            }
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      <label className="check-label">
        <input
          type="checkbox"
          checked={e.published}
          onChange={(ev) => set("published", ev.target.checked)}
        />
        Publish event and announce it to subscribers
      </label>
      {event && (
        <label className="check-label danger">
          <input
            type="checkbox"
            checked={e.cancelled}
            onChange={(ev) => set("cancelled", ev.target.checked)}
          />
          Mark this event cancelled
        </label>
      )}
      {action.error && <p className="form-error">{action.error}</p>}
      <div className="modal-actions">
        <Button type="submit" busy={action.busy}>
          {e.kind === "tour"
            ? event
              ? "Save tour departure"
              : "Create tour departure"
            : event
              ? "Save event"
              : "Create event"}
          <ArrowUpRight size={17} />
        </Button>
      </div>
    </form>
  );
}
export function AccountsEditor({
  accounts = [],
  endpoint,
  onDone,
  platform = false,
}) {
  const [list, setList] = useState(accounts),
    action = useAction();
  const set = (i, k, v) =>
    setList(list.map((a, j) => (i === j ? { ...a, [k]: v } : a)));
  const submit = (e) => {
    e.preventDefault();
    action.run(async () => {
      await api(endpoint, {
        method: platform ? "PATCH" : "PUT",
        body: platform ? { platformAccounts: list } : { accounts: list },
      });
      onDone?.();
    }, "Receiving accounts saved");
  };
  return (
    <form onSubmit={submit} className="accounts-editor">
      {list.map((a, i) => (
        <div className="receiving-account-editor" key={a.id}>
          <div className="row-between">
            <h3>Receiving account {i + 1}</h3>
            <button
              type="button"
              className="icon-btn danger"
              aria-label="Remove receiving account"
              onClick={() => setList(list.filter((_, j) => j !== i))}
            >
              <Trash2 size={17} />
            </button>
          </div>
          <div className="form-grid">
            <Field label="Label">
              <input
                value={a.label}
                required
                minLength={2}
                onChange={(e) => set(i, "label", e.target.value)}
                placeholder="Naira account / MoMo"
              />
            </Field>
            <Field label="Payment method">
              <select
                value={a.type}
                onChange={(e) => set(i, "type", e.target.value)}
              >
                <option value="bank">Bank transfer</option>
                <option value="momo">Mobile Money</option>
              </select>
            </Field>
            <CurrencyField
              value={a.currency}
              onChange={(v) => set(i, "currency", v)}
            />
            <Field label="Bank / MoMo provider">
              <input
                required
                minLength={2}
                value={a.provider}
                onChange={(e) => set(i, "provider", e.target.value)}
              />
            </Field>
            <Field label="Account holder’s name">
              <input
                required
                minLength={2}
                value={a.holder}
                onChange={(e) => set(i, "holder", e.target.value)}
              />
            </Field>
            <Field label="Account / MoMo number">
              <input
                required
                minLength={5}
                value={a.number}
                onChange={(e) => set(i, "number", e.target.value)}
              />
            </Field>
            <Field label="Transfer instructions (optional)" className="span-2">
              <textarea
                value={a.instructions}
                maxLength={500}
                onChange={(e) => set(i, "instructions", e.target.value)}
              />
            </Field>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        onClick={() =>
          setList([
            ...list,
            {
              id: crypto.randomUUID(),
              label: "",
              type: "bank",
              currency: "NGN",
              provider: "",
              holder: "",
              number: "",
              instructions: "",
            },
          ])
        }
        icon={<Plus size={16} />}
      >
        Add receiving account
      </Button>
      <p className="small muted">
        Only add accounts you control. Customers see the matching currency when
        payment becomes due.
      </p>
      {action.error && <p className="form-error">{action.error}</p>}
      <div className="modal-actions">
        <Button type="submit" busy={action.busy} icon={<Save size={16} />}>
          Save accounts
        </Button>
      </div>
    </form>
  );
}
export function StaffEditor({ slug, events, staff, onDone }) {
  const [selected, setSelected] = useState(staff?.permissions || ["scan"]),
    [eventIds, setEventIds] = useState(staff?.eventIds || []),
    [invite, setInvite] = useState(null),
    { bootstrap } = useSession(),
    action = useAction(),
    toast = useToast();
  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    action.run(
      async () => {
        const r = await api(
          `/api/business/${slug}/staff/${staff ? staff.id : "invite"}`,
          {
            method: staff ? "PATCH" : "POST",
            body: { email: form.get("email"), permissions: selected, eventIds },
          },
        );
        if (r.path) setInvite(r.path);
        else onDone();
      },
      staff ? "Permissions updated" : "Invitation created",
    );
  };
  if (invite)
    return (
      <div className="modal-body">
        <div className="success-icon">
          <ShieldCheck size={32} />
        </div>
        <h3>Your invitation is ready.</h3>
        <p>
          Share this private link with your team member. It expires in seven
          days and can be used once.
        </p>
        <div className="copy-box">
          <code>{window.location.origin + invite}</code>
          <Button
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(
                window.location.origin + invite,
              );
              toast("Invitation link copied");
            }}
            icon={<Copy size={16} />}
          >
            Copy
          </Button>
        </div>
        <div className="modal-actions">
          <Button onClick={onDone}>Done</Button>
        </div>
      </div>
    );
  return (
    <form className="modal-body" onSubmit={submit}>
      {staff ? (
        <p>
          Permissions for <strong>{staff.name}</strong> ({staff.email})
        </p>
      ) : (
        <Field label="Team member’s email">
          <input type="email" name="email" required />
        </Field>
      )}
      <h3>What can they do?</h3>
      <div className="permission-grid">
        {bootstrap?.permissions.map((p) => (
          <label key={p}>
            <input
              type="checkbox"
              checked={selected.includes(p)}
              onChange={(e) =>
                setSelected(
                  e.target.checked
                    ? [...selected, p]
                    : selected.filter((v) => v !== p),
                )
              }
            />
            <span>
              <strong>
                {
                  {
                    scan: "Scan & check in tickets",
                    payments: "Review customer payments",
                    events: "Manage events & ticket orders",
                    bookings: "Manage booking requests",
                    content: "Edit profile & services",
                    notifications: "Send announcements",
                    analytics: "View statistics",
                    staff: "Invite team members",
                    planning: "Manage event plans & run of show",
                    deliveries: "Manage private client galleries & reviews",
                  }[p]
                }
              </strong>
            </span>
          </label>
        ))}
      </div>
      <h3>Which events?</h3>
      <p className="small muted">
        Leave all unchecked for access to all events. Selecting events restricts
        their event, planning, payment and scanning access.
      </p>
      <div className="event-permissions">
        {events.map((e) => (
          <label className="check-label" key={e.id}>
            <input
              type="checkbox"
              checked={eventIds.includes(e.id)}
              onChange={(ev) =>
                setEventIds(
                  ev.target.checked
                    ? [...eventIds, e.id]
                    : eventIds.filter((v) => v !== e.id),
                )
              }
            />
            {e.title}
          </label>
        ))}
      </div>
      {action.error && <p className="form-error">{action.error}</p>}
      <div className="modal-actions">
        <Button type="submit" busy={action.busy} disabled={!selected.length}>
          {staff ? "Save permissions" : "Create invitation"}
          <ArrowUpRight size={17} />
        </Button>
      </div>
    </form>
  );
}
export function BookingDecision({ booking: b, slug, onDone }) {
  const [decision, setDecision] = useState(
      b.status === "requested" ? "accept" : "cancel",
    ),
    [currency, setCurrency] = useState(b.currency || "NGN"),
    action = useAction();
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    action.run(async () => {
      await api(`/api/business/${slug}/bookings/${b.id}/decision`, {
        method: "POST",
        body: {
          action: decision,
          amount: minor(f.get("amount") || 0, currency),
          currency,
          payBy: f.get("payBy")
            ? new Date(f.get("payBy")).toISOString()
            : undefined,
          note: f.get("note") || "",
        },
      });
      onDone();
    }, "Booking updated");
  };
  return (
    <form className="modal-body" onSubmit={submit}>
      <Badge status={b.status} />
      <h3>{b.serviceTitle}</h3>
      <div className="detail-lines">
        <span>
          {b.name} · {b.email}
        </span>
        <span>{b.phone}</span>
        <span>
          {datetime(b.starts_at)} — {datetime(b.ends_at)}
        </span>
      </div>
      <div className="answers-list">
        {Object.entries(b.answers || {}).map(([k, v]) => (
          <div key={k}>
            <span>{k.replaceAll("_", " ")}</span>
            <strong>{String(v)}</strong>
          </div>
        ))}
      </div>
      {b.notes && <p className="info-banner">{b.notes}</p>}
      <Field label="Decision">
        <select value={decision} onChange={(e) => setDecision(e.target.value)}>
          {b.status === "requested" && (
            <>
              <option value="accept">Confirm availability & quote</option>
              <option value="decline">Decline this request</option>
            </>
          )}
          <option value="cancel">Cancel booking</option>
        </select>
      </Field>
      {decision === "accept" && (
        <div className="form-grid">
          <Field label="Agreed price (0 for free)">
            <input type="number" name="amount" min="0" step="0.01" required />
          </Field>
          <CurrencyField value={currency} onChange={setCurrency} />
          <Field
            label="Payment deadline"
            className="span-2"
            hint="Required for paid bookings. Must be before the start time."
          >
            <input
              type="datetime-local"
              name="payBy"
              min={localDate()}
              max={localDate(b.starts_at)}
            />
          </Field>
        </div>
      )}
      {decision !== "accept" && (
        <p className="help-note mb-5 border-warning/30 bg-warning-soft text-warning" role="note">
          The customer will see this on their private booking page. It can't be undone, so add a short message
          explaining why.
        </p>
      )}
      <Field label="Message for the customer">
        <textarea
          name="note"
          maxLength={1500}
          placeholder="They’ll see this on their private booking page."
        />
      </Field>
      {action.error && <p className="form-error">{action.error}</p>}
      <div className="modal-actions">
        <Button
          type="submit"
          busy={action.busy}
          variant={decision === "accept" ? "primary" : "danger"}
        >
          {decision === "accept"
            ? "Confirm & send quote"
            : decision === "decline"
              ? "Decline request"
              : "Cancel booking"}
        </Button>
      </div>
    </form>
  );
}
export function DomainPanel({ data, refresh }) {
  const b = data.business,
    action = useAction(),
    toast = useToast(),
    session = useSession();
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    action.run(async () => {
      await api(`/api/business/${b.slug}/domains`, {
        method: "POST",
        body: { hostname: f.get("hostname") },
      });
      await refresh();
    }, "Domain added. Add its DNS records to continue.");
  };
  return (
    <div className="stack">
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Your website address</h2>
            <p>Your platform address is created with your profile.</p>
          </div>
          <Globe2 size={24} />
        </div>
        <div className="copy-box">
          <code>
            {session.bootstrap?.tenantRouting === "path"
              ? window.location.origin + "/p/" + b.slug
              : b.slug +
                "." +
                (session.bootstrap?.baseDomain || "localhost") +
                (session.bootstrap?.baseDomain === "localhost" &&
                window.location.port
                  ? ":" + window.location.port
                  : "")}
          </code>
          <Link to={`/p/${b.slug}`} className="btn btn-secondary">
            Open profile <ArrowUpRight size={16} />
          </Link>
        </div>
        <p className="small muted">
          {session.bootstrap?.tenantRouting === "path"
            ? "Your website is available at the address above. A custom domain can be connected below."
            : "Platform subdomains become public when Techverse connects its main domain and wildcard HTTPS hosting."}
        </p>
      </div>
      <div className="panel">
        <h2>Your own domain</h2>
        <p className="muted">
          Connect an address you already own, such as www.yourname.com.
        </p>
        {!b.features.customDomain ? (
          <div className="info-banner">
            Custom domains are not enabled on your account. Contact Techverse to
            enable this feature.
          </div>
        ) : (
          <>
            <form onSubmit={submit} className="inline-form">
              <Field label="Domain name">
                <input
                  name="hostname"
                  required
                  placeholder="www.yourname.com"
                />
              </Field>
              <Button type="submit" busy={action.busy}>
                Add domain
              </Button>
            </form>
            {data.domains.map((d) => (
              <div key={d.id} className="domain-record">
                <div className="row-between">
                  <h3>{d.hostname}</h3>
                  <Badge status={d.verified ? "confirmed" : "pending"}>
                    {d.verified
                      ? "Ownership verified"
                      : "Awaiting DNS verification"}
                  </Badge>
                </div>
                <p className="small">
                  Add a TXT record at <code>_promote.{d.hostname}</code> with
                  this value:
                </p>
                <div className="copy-box">
                  <code>promote-verification={d.token}</code>
                  <button
                    className="icon-btn"
                    aria-label="Copy DNS verification value"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        `promote-verification=${d.token}`,
                      );
                      toast("DNS value copied");
                    }}
                  >
                    <Copy size={16} />
                  </button>
                </div>
                <p className="small muted">
                  Also point this domain to the Techverse hosting ingress.
                  Ownership verification and working HTTPS are separate setup
                  steps.
                </p>
                <div className="button-row">
                  <Button
                    variant="secondary"
                    busy={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        await api(
                          `/api/business/${b.slug}/domains/${d.id}/verify`,
                          { method: "POST" },
                        );
                        await refresh();
                      }, "Domain ownership verified")
                    }
                  >
                    Check DNS
                  </Button>
                  <ConfirmAction
                    title={`Remove ${d.hostname || "this domain"}?`}
                    description="Visitors using this address will no longer reach your website. You can connect it again later, but DNS will need to be verified again."
                    confirmLabel="Remove domain"
                    onConfirm={() =>
                      action.run(async () => {
                        await api(`/api/business/${b.slug}/domains/${d.id}`, {
                          method: "DELETE",
                        });
                        await refresh();
                      }, "Domain removed")
                    }
                  >
                    Remove
                  </ConfirmAction>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
export function BillingPanel({ data, refresh }) {
  const [selected, setSelected] = useState(null),
    b = data.business;
  return (
    <div className="stack">
      <div
        className={`billing-status ${b.status === "billing_hold" ? "held" : ""}`}
      >
        <div>
          <span className="eyebrow">Your Techverse account</span>
          <h2>
            {b.status === "billing_hold"
              ? "A payment needs your attention."
              : data.billingEnabled
                ? "You’re ready to make things happen."
                : "You’re on the free launch."}
          </h2>
          <p>
            {b.status === "billing_hold"
              ? "Submit proof for the outstanding invoice. Access returns after Techverse verifies payment."
              : data.billingEnabled
                ? "Assigned invoices and payment deadlines appear below."
                : "Techverse billing is switched off. Your enabled features are available without a platform bill."}
          </p>
        </div>
        <Badge status={b.status} />
      </div>
      <div className="panel">
        <h2>Your invoices</h2>
        {data.invoices.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Amount</th>
                  <th>Due</th>
                  <th>Hold begins</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <strong>{i.title}</strong>
                      <small>{i.id.slice(-10)}</small>
                    </td>
                    <td>{money(i.amount, i.currency)}</td>
                    <td>{datetime(i.due_at)}</td>
                    <td>{datetime(i.hold_at)}</td>
                    <td>
                      <Badge status={i.status} />
                    </td>
                    <td>
                      {["unpaid", "rejected"].includes(i.status) && (
                        <Button
                          variant="secondary"
                          onClick={() => setSelected(i)}
                        >
                          Pay invoice
                        </Button>
                      )}
                      {i.status === "awaiting_review" && (
                        <span className="small muted">Proof under review</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={ShieldCheck} title="No invoices to pay">
            Any platform bills assigned by Techverse will appear here.
          </Empty>
        )}
      </div>
      {selected && (
        <div className="panel">
          <div className="panel-heading">
            <h2>{selected.title}</h2>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
          {selected.proofs
            ?.filter((p) => p.note)
            .map((p) => (
              <p className="alert-banner" key={p.id}>
                {p.note}
              </p>
            ))}
          <ProofForm
            endpoint={`/api/business/${b.slug}/invoices/${selected.id}/proof`}
            amount={selected.amount}
            currency={selected.currency}
            accounts={data.platformAccounts}
            onSuccess={async () => {
              setSelected(null);
              await refresh();
            }}
          />
        </div>
      )}
    </div>
  );
}
