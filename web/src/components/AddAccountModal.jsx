import React, { useState } from 'react';
import { api } from '../lib/api';
import Modal from './Modal.jsx';

// Standard Telegram login for YOUR OWN number: phone -> code (sent to that
// phone) -> 2FA password if the account has one. The person at the keyboard is
// the account owner entering their own code.
export default function AddAccountModal({ onClose, onAdded, onLocked }) {
  const [step, setStep] = useState('phone'); // phone | code | password | done
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function guard(err) {
    if (err.status === 401) return onLocked();
    setError(err.message || 'Something went wrong.');
  }

  async function start(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.loginStart(phone.trim());
      setStep('code');
    } catch (err) {
      guard(err);
    } finally {
      setBusy(false);
    }
  }

  async function sendCode(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const out = await api.loginCode(phone.trim(), code.trim());
      if (out.status === 'password_needed') setStep('password');
      else if (out.status === 'done') finish();
      else setError('Still processing — check the code and try again.');
    } catch (err) {
      guard(err);
    } finally {
      setBusy(false);
    }
  }

  async function sendPassword(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const out = await api.loginPassword(phone.trim(), password);
      if (out.status === 'done') finish();
      else setError('Could not complete sign-in. Try again.');
    } catch (err) {
      guard(err);
    } finally {
      setBusy(false);
    }
  }

  function finish() {
    setStep('done');
    onAdded();
    setTimeout(onClose, 500);
  }

  async function cancel() {
    try {
      if (phone) await api.loginCancel(phone.trim());
    } catch (e) {}
    onClose();
  }

  return (
    <Modal title="Add account" onClose={cancel}>
      {step === 'phone' && (
        <form onSubmit={start}>
          <label htmlFor="phone">Phone number</label>
          <input
            id="phone"
            autoFocus
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 555 123 4567"
          />
          <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
            Telegram will send a login code to this number.
          </p>
          <Footer busy={busy} error={error} submit="Send code" disabled={!phone.trim()} onCancel={cancel} />
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={sendCode}>
          <label htmlFor="code">Login code</label>
          <input
            id="code"
            autoFocus
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="12345"
          />
          <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
            Sent to {phone} in the Telegram app.
          </p>
          <Footer busy={busy} error={error} submit="Verify" disabled={!code.trim()} onCancel={cancel} />
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={sendPassword}>
          <label htmlFor="pw">Two-step password</label>
          <input
            id="pw"
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="your 2FA password"
          />
          <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
            This account has two-step verification enabled.
          </p>
          <Footer busy={busy} error={error} submit="Sign in" disabled={!password} onCancel={cancel} />
        </form>
      )}

      {step === 'done' && (
        <div style={{ padding: '8px 0' }}>
          <div style={{ fontWeight: 600 }}>Signed in.</div>
          <div className="muted" style={{ fontSize: 13 }}>Added to your accounts.</div>
        </div>
      )}
    </Modal>
  );
}

function Footer({ busy, error, submit, disabled, onCancel }) {
  return (
    <>
      {error && (
        <div style={{ fontSize: 13, marginTop: 12 }}>
          <span style={{ borderBottom: '2px solid var(--ink)' }}>{error}</span>
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 18, justifyContent: 'flex-end' }}>
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary" disabled={busy || disabled}>
          {busy ? 'Working…' : submit}
        </button>
      </div>
    </>
  );
}
