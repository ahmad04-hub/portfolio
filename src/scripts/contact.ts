// Contact form: client-side validation, then an AJAX POST to Formspree.
// Without JavaScript the form still posts normally (native validation + Formspree's own page).
// All visible text comes from data-msg-* attributes rendered from the i18n files.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TIMEOUT_MS = 15000;

type FieldName = 'name' | 'email' | 'message';

export function initContactForm() {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return;
  const msg = form.dataset;
  const button = form.querySelector<HTMLButtonElement>('[data-send]')!;
  const label = form.querySelector<HTMLElement>('[data-send-label]')!;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const idleLabel = label.textContent ?? '';
  const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement | HTMLTextAreaElement;

  // JS takes over validation so errors use our own translated messages.
  form.noValidate = true;
  let attempted = false;
  let sending = false;

  const rules: Record<FieldName, (v: string) => string | null> = {
    name: (v) => (v.trim() ? null : msg.msgName!),
    email: (v) => (EMAIL_RE.test(v.trim()) ? null : msg.msgEmail!),
    message: (v) => (v.trim().length >= 10 ? null : msg.msgMessage!),
  };

  function check(n: FieldName): boolean {
    const el = field(n);
    const error = rules[n](el.value);
    const slot = form!.querySelector<HTMLElement>(`[data-error-for="${n}"]`)!;
    slot.textContent = error ?? '';
    el.closest('.field')?.classList.toggle('is-invalid', !!error);
    if (error) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    return !error;
  }

  function setStatus(text: string, kind: '' | 'error' | 'success') {
    status.classList.toggle('is-error', kind === 'error');
    status.classList.toggle('is-success', kind === 'success');
    status.textContent = text;
  }

  function setSending(on: boolean) {
    sending = on;
    button.classList.toggle('is-sending', on);
    if (on) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
    label.textContent = on ? msg.msgSending! : idleLabel;
  }

  // After the first submit attempt, fix errors as the user types.
  (Object.keys(rules) as FieldName[]).forEach((n) => {
    field(n).addEventListener('input', () => { if (attempted) check(n); });
    field(n).addEventListener('blur', () => { if (attempted) check(n); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    attempted = true;

    const invalid = (Object.keys(rules) as FieldName[]).filter((n) => !check(n));
    if (invalid.length) {
      setStatus(msg.msgSummary!, 'error');
      field(invalid[0]).focus();
      return;
    }

    const data = new FormData(form);
    // Honeypot filled in: almost certainly a bot. Pretend it worked, send nothing.
    if (String(data.get('_gotcha') ?? '').trim()) {
      form.reset();
      attempted = false;
      setStatus(msg.msgSuccess!, 'success');
      return;
    }

    setStatus('', '');
    setSending(true);
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' },
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      attempted = false;
      setStatus(msg.msgSuccess!, 'success');
    } catch {
      // Keep what the user typed so they can retry or copy it into an email.
      setStatus(msg.msgFailure!, 'error');
    } finally {
      clearTimeout(timer);
      setSending(false);
    }
  });
}
