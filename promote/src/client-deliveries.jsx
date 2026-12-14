import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Plus,
  LockKeyhole,
  Camera,
  Film,
  Copy,
  ExternalLink,
  Check,
  Heart,
  Download,
  Upload,
  Save,
  ShieldCheck,
  Clock3,
  Link2,
  MessageSquare,
  Image as ImageIcon,
} from "lucide-react";
import {
  api,
  useRemote,
  useLive,
  useAction,
  useToast,
  PageHeading,
  Loading,
  ErrorState,
  Empty,
  Button,
  Modal,
  ConfirmAction,
  Field,
  Badge,
  localDate,
  datetime,
  TenantIdentity,
  Avatar,
} from "./lib";
import { themeStyle } from "../shared/theme.mjs";
import { ProfessionalVideo } from "./professional-public";

export default function ClientDeliveries({ data: d }) {
  const b = d.business,
    remote = useRemote(`/api/business/${b.slug}/deliveries`),
    [edit, setEdit] = useState(null),
    [share, setShare] = useState(""),
    action = useAction(),
    toast = useToast();
  useLive(b.slug, remote.refresh);
  if (remote.loading) return <Loading />;
  if (remote.error)
    return <ErrorState error={remote.error} retry={remote.refresh} />;
  const { deliveries = [], assets = [] } = remote.data || {},
    link = (item) =>
      action.run(async () => {
        const result = await api(
          `/api/business/${b.slug}/deliveries/${item.id}/link`,
          { method: "POST" },
        );
        setShare(window.location.origin + result.sharePath);
        await remote.refresh();
      }, "Fresh private link created");
  return (
    <>
      <PageHeading
        title="Your client deliveries"
        description="Private photo selections, film reviews and final delivery. Your clients use a private link; they do not need an account."
        action={
          <Button
            icon={<Plus size={16} />}
            onClick={() => setEdit({ create: true })}
          >
            Create private delivery
          </Button>
        }
      />
      <div className="delivery-owner-intro">
        <LockKeyhole size={26} />
        <div>
          <h2>A private space for the final details.</h2>
          <p>
            Upload client files here, separate from your public portfolio.
            Choose whether downloads are available, collect selections or
            feedback, and set an expiry date.
          </p>
        </div>
      </div>
      <div className="delivery-owner-grid">
        {deliveries.map((item) => (
          <article className="panel delivery-owner-card" key={item.id}>
            <div className="row-between">
              <span className="delivery-type-icon">
                {item.mode === "film-review" ? (
                  <Film size={22} />
                ) : (
                  <Camera size={22} />
                )}
              </span>
              <Badge
                status={
                  item.revoked
                    ? "rejected"
                    : new Date(item.expiresAt) < new Date()
                      ? "expired"
                      : item.reviewStatus
                }
              >
                {item.revoked
                  ? "Link revoked"
                  : new Date(item.expiresAt) < new Date()
                    ? "Expired"
                    : item.reviewStatus.replaceAll("_", " ")}
              </Badge>
            </div>
            <h2>{item.title}</h2>
            <p>
              {item.clientName}
              {item.clientEmail && <small>{item.clientEmail}</small>}
            </p>
            <div className="delivery-owner-meta">
              <span>{item.assetIds.length} files</span>
              <span>{item.selectedIds?.length || 0} selected</span>
              <span>
                {item.allowDownloads ? "Downloads enabled" : "Review access"}
              </span>
            </div>
            <small>
              <Clock3 size={13} /> Link expires {datetime(item.expiresAt)}
            </small>
            {item.feedback && (
              <div className="delivery-feedback">
                <MessageSquare size={16} />
                <p>{item.feedback}</p>
              </div>
            )}
            <div className="button-row">
              <Button variant="secondary" onClick={() => setEdit(item)}>
                Edit delivery
              </Button>
              <Button
                variant="ghost"
                onClick={() => link(item)}
                busy={action.busy}
                title="Previous links stop working when replaced."
              >
                Create / replace link
              </Button>
              {!item.revoked && (
                <ConfirmAction
                  title="Revoke this private link?"
                  description="Your client will lose access straight away. Their selections and feedback are kept, and you can create a new link at any time."
                  confirmLabel="Revoke link"
                  onConfirm={() =>
                    action.run(async () => {
                      await api(
                        `/api/business/${b.slug}/deliveries/${item.id}/state`,
                        { method: "PATCH", body: { action: "revoke" } },
                      );
                      await remote.refresh();
                    }, "Private link revoked")
                  }
                >
                  Revoke link
                </ConfirmAction>
              )}
              {item.reviewStatus !== "awaiting_review" && (
                <Button
                  variant="ghost"
                  onClick={() =>
                    action.run(async () => {
                      await api(
                        `/api/business/${b.slug}/deliveries/${item.id}/state`,
                        { method: "PATCH", body: { action: "reopen-review" } },
                      );
                      await remote.refresh();
                    }, "Client review reopened")
                  }
                >
                  Reopen review
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
      {!deliveries.length && (
        <Empty
          icon={LockKeyhole}
          title="A good delivery deserves its own space"
          action={
            <Button onClick={() => setEdit({ create: true })}>
              Create your first client delivery
            </Button>
          }
        >
          Share a private photo selection, review a film or deliver a content
          project.
        </Empty>
      )}
      {edit && (
        <Modal
          wide
          title={
            edit.create ? "Create a private delivery" : "Edit private delivery"
          }
          onClose={() => setEdit(null)}
        >
          <DeliveryEditor
            item={edit.create ? null : edit}
            assets={assets}
            business={b}
            onDone={(path) => {
              setEdit(null);
              remote.refresh();
              if (path) setShare(window.location.origin + path);
            }}
          />
        </Modal>
      )}
      {share && (
        <Modal title="Your private delivery link" onClose={() => setShare("")}>
          <div className="modal-body delivery-share">
            <ShieldCheck size={38} />
            <h3>Ready for your client.</h3>
            <p>
              Copy this link and share it directly with your client. Anyone
              holding it can access the delivery until it expires or you revoke
              it. Creating a replacement link disables the previous link.
            </p>
            <div className="copy-box">
              <code>{share}</code>
              <Button
                variant="secondary"
                icon={<Copy size={15} />}
                onClick={async () => {
                  await navigator.clipboard.writeText(share);
                  toast("Private delivery link copied");
                }}
              >
                Copy
              </Button>
            </div>
            <a
              className="btn btn-primary"
              href={share}
              target="_blank"
              rel="noreferrer"
            >
              Preview client page <ExternalLink size={16} />
            </a>
          </div>
        </Modal>
      )}
    </>
  );
}
function DeliveryEditor({ item, assets, business: b, onDone }) {
  const [form, setForm] = useState(
      item
        ? { ...item, expiresAt: localDate(item.expiresAt) }
        : {
            title: "",
            clientName: "",
            clientEmail: "",
            message: "",
            assetIds: [],
            allowDownloads: false,
            expiresAt: localDate(new Date(Date.now() + 14 * 86400000)),
            mode: b.professions.includes("photographer")
              ? "photo-selection"
              : b.professions.includes("videographer")
                ? "film-review"
                : "content-review",
            externalLink: "",
          },
    ),
    [files, setFiles] = useState(assets),
    action = useAction(),
    upload = useAction(),
    set = (key, value) =>
      setForm((previous) => ({ ...previous, [key]: value }));
  const addFiles = (event) => {
    const chosen = [...event.target.files];
    event.target.value = "";
    upload.run(async () => {
      for (const file of chosen) {
        const body = new FormData();
        body.append("media", file);
        const result = await api(`/api/business/${b.slug}/delivery-assets`, {
          method: "POST",
          body,
        });
        setFiles((previous) => [result, ...previous]);
        setForm((previous) => ({
          ...previous,
          assetIds: [...previous.assetIds, result.id],
        }));
      }
    }, "Private files uploaded");
  };
  return (
    <form
      className="modal-body delivery-editor"
      onSubmit={(event) => {
        event.preventDefault();
        action.run(async () => {
          const result = await api(
            `/api/business/${b.slug}/deliveries${item ? "/" + item.id : ""}`,
            {
              method: item ? "PUT" : "POST",
              body: {
                ...form,
                expiresAt: new Date(form.expiresAt).toISOString(),
              },
            },
          );
          onDone(result.sharePath);
        }, "Private delivery saved");
      }}
    >
      <div className="form-grid">
        <Field label="Delivery title" className="span-2">
          <input
            required
            minLength={2}
            maxLength={140}
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
          />
        </Field>
        <Field label="Client name">
          <input
            required
            minLength={2}
            maxLength={120}
            value={form.clientName}
            onChange={(event) => set("clientName", event.target.value)}
          />
        </Field>
        <Field label="Client email (optional)">
          <input
            type="email"
            value={form.clientEmail}
            onChange={(event) => set("clientEmail", event.target.value)}
          />
        </Field>
        <Field label="Client workflow">
          <select
            value={form.mode}
            onChange={(event) => set("mode", event.target.value)}
          >
            <option value="photo-selection">Choose favourite photos</option>
            <option value="film-review">Review a film</option>
            <option value="content-review">Review a content project</option>
          </select>
        </Field>
        <Field label="Private link expires">
          <input
            type="datetime-local"
            required
            min={localDate()}
            value={form.expiresAt}
            onChange={(event) => set("expiresAt", event.target.value)}
          />
        </Field>
      </div>
      <Field label="A message for your client">
        <textarea
          value={form.message}
          maxLength={3000}
          onChange={(event) => set("message", event.target.value)}
          placeholder="Explain what to choose, review or approve."
        />
      </Field>
      <section className="private-upload-panel">
        <LockKeyhole size={22} />
        <div>
          <h3>Private client files</h3>
          <p>
            Photos up to 20 MB. MP4 / WebM review films up to 40 MB. These files
            stay outside your public uploads library.
          </p>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
            aria-label="Upload private photos or films"
            disabled={upload.busy}
            onChange={addFiles}
          />
          {upload.busy && <p role="status">Uploading private files...</p>}
          {upload.error && <p className="form-error">{upload.error}</p>}
        </div>
      </section>
      <div className="delivery-file-picker">
        {files.map((file) => (
          <label
            key={file.id}
            className={form.assetIds.includes(file.id) ? "selected" : ""}
          >
            <div>
              {file.mime.startsWith("image/") ? (
                <img src={file.url} alt={file.name} loading="lazy" />
              ) : (
                <Film size={32} />
              )}
              <input
                type="checkbox"
                checked={form.assetIds.includes(file.id)}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    assetIds: event.target.checked
                      ? [...previous.assetIds, file.id]
                      : previous.assetIds.filter((id) => id !== file.id),
                  }))
                }
              />
            </div>
            <span>{file.name}</span>
            <small>{(file.size / 1024 / 1024).toFixed(1)} MB</small>
          </label>
        ))}
      </div>
      <Field
        label="Full-size delivery link (optional)"
        hint="Use this for final files hosted elsewhere or films larger than the review upload limit. It is shown inside the private client page."
      >
        <input
          type="url"
          value={form.externalLink}
          placeholder="https://..."
          onChange={(event) => set("externalLink", event.target.value)}
        />
      </Field>
      <label className="check-label">
        <input
          type="checkbox"
          checked={form.allowDownloads}
          onChange={(event) => set("allowDownloads", event.target.checked)}
        />
        Show download buttons and enable original photo downloads
      </label>
      <p className="small muted">
        Clients can view review media. Download controls do not add copy
        protection to streamed films. Changing the files or review workflow
        reopens the client review.
      </p>
      {action.error && <p className="form-error">{action.error}</p>}
      <div className="modal-actions">
        <Button
          type="submit"
          busy={action.busy}
          disabled={
            upload.busy || (!form.assetIds.length && !form.externalLink)
          }
          icon={<Save size={16} />}
        >
          Save private delivery
        </Button>
      </div>
    </form>
  );
}
export function ClientDeliveryPage() {
  const { deliveryId } = useParams(),
    [ready, setReady] = useState(false),
    [sessionError, setSessionError] = useState(""),
    remote = useRemote(ready ? `/api/guest/deliveries/${deliveryId}` : null),
    [selected, setSelected] = useState([]),
    [feedback, setFeedback] = useState(""),
    [photo, setPhoto] = useState(null),
    action = useAction();
  useEffect(() => {
    let active = true;
    setReady(false);
    setSessionError("");
    const token = window.location.hash.slice(1);
    const start = async () => {
      try {
        if (token) {
          await api(`/api/guest/deliveries/${deliveryId}/session`, {
            method: "POST",
            body: { access: token },
          });
          window.history.replaceState(null, "", window.location.pathname);
        }
        if (active) setReady(true);
      } catch (error) {
        if (active) setSessionError(error.message);
      }
    };
    start();
    return () => {
      active = false;
    };
  }, [deliveryId]);
  useEffect(() => {
    if (remote.data) {
      setSelected(remote.data.delivery.selectedIds || []);
      setFeedback(remote.data.delivery.feedback || "");
    }
  }, [remote.data]);
  if (sessionError) return <ErrorState error={sessionError} />;
  if (!ready || remote.loading)
    return <Loading text="Opening your private delivery..." />;
  if (remote.error) return <ErrorState error={remote.error} />;
  if (!remote.data) return null;
  const { business: b, delivery, assets } = remote.data,
    locked = delivery.reviewStatus !== "awaiting_review";
  const review = (decision) =>
    action.run(
      async () => {
        await api(`/api/guest/deliveries/${deliveryId}/review`, {
          method: "PUT",
          body: { selectedIds: selected, feedback, decision },
        });
        await remote.refresh();
      },
      decision === "save-selection"
        ? "Your selection is saved"
        : "Your review has been sent",
    );
  return (
    <div
      className={
        "artist-site client-delivery-site theme-" + (b.themeMode || "dark")
      }
      style={themeStyle(b)}
    >
      <TenantIdentity business={b} />
      <header className="client-delivery-header container">
        <Link to={`/p/${b.slug}`}>
          <Avatar business={b} />
          <strong>{b.name}</strong>
        </Link>
        <span>
          <LockKeyhole size={14} /> Private client space
        </span>
      </header>
      <main className="container client-delivery-main">
        <section className="client-delivery-heading">
          <span className="eyebrow">
            HELLO, {delivery.clientName.toUpperCase()}
          </span>
          <h1>{delivery.title}</h1>
          {delivery.message && <p>{delivery.message}</p>}
          <div>
            <span>
              <Clock3 size={15} />
              Available until {datetime(delivery.expiresAt)}
            </span>
            <Badge status={delivery.reviewStatus}>
              {delivery.reviewStatus.replaceAll("_", " ")}
            </Badge>
          </div>
          {delivery.mode === "photo-selection" && (
            <p>
              {locked
                ? "Your final photo selection has been submitted."
                : "Choose your favourites below, save your progress, then send the final selection."}
            </p>
          )}
        </section>
        <div className="client-file-grid">
          {assets.map((asset, index) => (
            <article
              key={asset.id}
              className={selected.includes(asset.id) ? "is-selected" : ""}
            >
              <div className="client-file-media">
                {asset.mime.startsWith("image/") ? (
                  <button
                    type="button"
                    onClick={() => setPhoto(asset)}
                    aria-label={`View client photo ${index + 1}`}
                  >
                    <img
                      src={asset.previewUrl}
                      alt={asset.name}
                      loading="lazy"
                    />
                  </button>
                ) : (
                  <ProfessionalVideo
                    key={asset.url}
                    url={asset.url}
                    title={asset.name}
                  />
                )}
              </div>
              <div className="client-file-caption">
                <span>{asset.name}</span>
                {delivery.mode === "photo-selection" &&
                  asset.mime.startsWith("image/") && (
                    <button
                      type="button"
                      className={selected.includes(asset.id) ? "selected" : ""}
                      disabled={locked}
                      aria-label={`${selected.includes(asset.id) ? "Unselect" : "Select"} photo ${index + 1}`}
                      aria-pressed={selected.includes(asset.id)}
                      onClick={() =>
                        setSelected((previous) =>
                          previous.includes(asset.id)
                            ? previous.filter((id) => id !== asset.id)
                            : [...previous, asset.id],
                        )
                      }
                    >
                      <Heart
                        size={17}
                        fill={
                          selected.includes(asset.id) ? "currentColor" : "none"
                        }
                      />
                    </button>
                  )}
                {delivery.allowDownloads && (
                  <a
                    href={asset.url + "?download=1"}
                    aria-label={`Download ${asset.name}`}
                  >
                    <Download size={17} />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
        {delivery.externalLink && (
          <a
            className="btn btn-accent delivery-external-link"
            href={delivery.externalLink}
            target="_blank"
            rel="noreferrer"
          >
            Open the full delivery <ExternalLink size={17} />
          </a>
        )}
        <section className="client-review-panel">
          <div>
            <span className="eyebrow">The final details</span>
            <h2>
              {locked
                ? "Your review is with " + b.name
                : delivery.mode === "photo-selection"
                  ? `${selected.length} photos selected`
                  : "What do you think?"}
            </h2>
            <p>
              {locked
                ? "The professional can reopen this review if anything needs to change."
                : "Your feedback goes privately to the professional."}
            </p>
          </div>
          <Field label="Your feedback">
            <textarea
              value={feedback}
              disabled={locked}
              maxLength={4000}
              rows={4}
              onChange={(event) => setFeedback(event.target.value)}
            />
          </Field>
          {!locked && (
            <div className="button-row">
              {delivery.mode === "photo-selection" ? (
                <>
                  <Button
                    variant="secondary"
                    busy={action.busy}
                    onClick={() => review("save-selection")}
                  >
                    Save my selection
                  </Button>
                  <Button
                    busy={action.busy}
                    disabled={!selected.length}
                    onClick={() => review("submit-selection")}
                  >
                    Send final selection <Check size={16} />
                  </Button>
                </>
              ) : (
                <>
                  <Button busy={action.busy} onClick={() => review("approve")}>
                    Approve this work <Check size={16} />
                  </Button>
                  <Button
                    variant="secondary"
                    busy={action.busy}
                    disabled={feedback.trim().length < 3}
                    onClick={() => review("request-changes")}
                  >
                    Request changes
                  </Button>
                </>
              )}
            </div>
          )}
          {action.error && (
            <p role="alert" className="form-error">
              {action.error}
            </p>
          )}
        </section>
      </main>
      <footer className="container client-delivery-footer">
        <span>A private delivery from {b.name}.</span>
        <span>Powered by Techverse</span>
      </footer>
      {photo && (
        <Modal wide title={photo.name} onClose={() => setPhoto(null)}>
          <div className="client-photo-lightbox">
            <img src={photo.previewUrl} alt={photo.name} />
            {delivery.allowDownloads && (
              <a className="btn btn-accent" href={photo.url + "?download=1"}>
                Download original <Download size={16} />
              </a>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
