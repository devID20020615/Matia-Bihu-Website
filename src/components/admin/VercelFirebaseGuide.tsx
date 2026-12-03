import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  BOOTSTRAPPED_OWNER_EMAIL,
  CUSTOM_FIREBASE_STORAGE_KEY,
  activeFirebaseConfig,
} from '../../firebase';
import rawFirestoreRules from '../../../firestore.rules?raw';

interface VercelFirebaseGuideProps {
  isUnauthorizedDomainError?: boolean;
  onToast?: (msg: string) => void;
}

interface ParsedSdkSnippet {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId: string;
  firestoreDatabaseId: string;
}

function parseFirebaseSnippet(input: string): Partial<ParsedSdkSnippet> {
  const result: Partial<ParsedSdkSnippet> = {};
  const keys: (keyof ParsedSdkSnippet)[] = [
    'apiKey',
    'authDomain',
    'projectId',
    'storageBucket',
    'messagingSenderId',
    'appId',
    'measurementId',
    'firestoreDatabaseId',
  ];

  for (const key of keys) {
    const regex = new RegExp(`["']?${key}["']?\\s*[:=]\\s*["']([^"'\\n\\r]+)["']`, 'i');
    const match = input.match(regex);
    if (match && match[1]) {
      result[key] = match[1].trim();
    }
  }

  // Also support VITE_FIREBASE_* format if user pastes an .env block
  const envMap: [keyof ParsedSdkSnippet, string][] = [
    ['apiKey', 'VITE_FIREBASE_API_KEY'],
    ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
    ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
    ['storageBucket', 'VITE_FIREBASE_STORAGE_BUCKET'],
    ['messagingSenderId', 'VITE_FIREBASE_MESSAGING_SENDER_ID'],
    ['appId', 'VITE_FIREBASE_APP_ID'],
    ['measurementId', 'VITE_FIREBASE_MEASUREMENT_ID'],
    ['firestoreDatabaseId', 'VITE_FIREBASE_DATABASE_ID'],
  ];

  for (const [field, envKey] of envMap) {
    if (!result[field]) {
      const regex = new RegExp(`^\\s*${envKey}\\s*=\\s*["']?([^"'\\n\\r#]+)["']?`, 'im');
      const match = input.match(regex);
      if (match && match[1]) {
        result[field] = match[1].trim();
      }
    }
  }

  return result;
}

export function VercelFirebaseGuide({
  isUnauthorizedDomainError = false,
  onToast,
}: VercelFirebaseGuideProps) {
  const currentDomain =
    typeof window !== 'undefined' && window.location.hostname
      ? window.location.hostname
      : 'matiaanchalikrongalibihu.vercel.app';

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [snippetInput, setSnippetInput] = useState('');
  const [showRulesPreview, setShowRulesPreview] = useState(false);

  const parsed = parseFirebaseSnippet(snippetInput);
  const hasValidParsedConfig = Boolean(parsed.apiKey && parsed.projectId);

  const effectiveProjectId =
    parsed.projectId || activeFirebaseConfig.projectId || 'euphoric-griffin-577bw';

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast?.(`${label} copied to clipboard.`);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2400);
    } catch {
      onToast?.('Clipboard permission denied. Please select and copy manually.');
    }
  };

  const generatedEnvBlock = [
    `VITE_FIREBASE_API_KEY=${parsed.apiKey || activeFirebaseConfig.apiKey}`,
    `VITE_FIREBASE_AUTH_DOMAIN=${parsed.authDomain || (parsed.projectId ? `${parsed.projectId}.firebaseapp.com` : activeFirebaseConfig.authDomain)}`,
    `VITE_FIREBASE_PROJECT_ID=${parsed.projectId || activeFirebaseConfig.projectId}`,
    `VITE_FIREBASE_STORAGE_BUCKET=${parsed.storageBucket || (parsed.projectId ? `${parsed.projectId}.firebasestorage.app` : activeFirebaseConfig.storageBucket)}`,
    `VITE_FIREBASE_MESSAGING_SENDER_ID=${parsed.messagingSenderId || activeFirebaseConfig.messagingSenderId}`,
    `VITE_FIREBASE_APP_ID=${parsed.appId || activeFirebaseConfig.appId}`,
    `VITE_FIREBASE_DATABASE_ID=${parsed.firestoreDatabaseId || activeFirebaseConfig.firestoreDatabaseId}`,
  ].join('\n');

  const handleApplyInBrowser = () => {
    if (!parsed.apiKey || !parsed.projectId) return;
    const payload = {
      apiKey: parsed.apiKey,
      authDomain: parsed.authDomain || `${parsed.projectId}.firebaseapp.com`,
      projectId: parsed.projectId,
      storageBucket: parsed.storageBucket || `${parsed.projectId}.firebasestorage.app`,
      messagingSenderId: parsed.messagingSenderId || '',
      appId: parsed.appId || '',
      measurementId: parsed.measurementId || '',
      firestoreDatabaseId: parsed.firestoreDatabaseId || '(default)',
    };
    window.localStorage.setItem(CUSTOM_FIREBASE_STORAGE_KEY, JSON.stringify(payload));
    window.location.reload();
  };

  const handleClearBrowserOverride = () => {
    window.localStorage.removeItem(CUSTOM_FIREBASE_STORAGE_KEY);
    window.location.reload();
  };

  return (
    <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-bg)] p-4 space-y-4 text-left">
      {/* Status Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {isUnauthorizedDomainError ? (
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
            )}
            <h3 className="text-xs font-semibold uppercase tracking-wider">
              {isUnauthorizedDomainError
                ? 'Fix "auth/unauthorized-domain" on Vercel'
                : 'Vercel & Firebase Domain Authorization Guide'}
            </h3>
          </div>
          <p className="text-xs text-[var(--adm-muted)] leading-relaxed">
            Connected to your Firebase project{' '}
            <span className="font-mono font-semibold text-[var(--adm-ink)]">
              {activeFirebaseConfig.projectId}
            </span>
            . To allow Google Sign-In on{' '}
            <span className="font-mono font-semibold text-[var(--adm-ink)]">{currentDomain}</span>, add{' '}
            <span className="font-mono text-[var(--adm-ink)]">{currentDomain}</span> under{' '}
            <strong>Firebase Console → Authentication → Settings → Authorized domains</strong>.
          </p>
        </div>

        {activeFirebaseConfig.source === 'browser_override' && (
          <button
            type="button"
            onClick={handleClearBrowserOverride}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-500/15 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" /> Reset Browser Config
          </button>
        )}
      </div>

      {/* Active Domain & Project Diagnostic Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2">
          <div className="min-w-0">
            <span className="block text-[10px] font-mono uppercase text-[var(--adm-muted)]">
              Current Domain to Authorize
            </span>
            <span className="block truncate font-mono text-xs font-semibold text-[var(--adm-ink)]">
              {currentDomain}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void copyText('domain', currentDomain, 'Domain')}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer shrink-0"
          >
            {copiedKey === 'domain' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            {copiedKey === 'domain' ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] px-3 py-2">
          <div className="min-w-0">
            <span className="block text-[10px] font-mono uppercase text-[var(--adm-muted)]">
              Active Firebase Project ({activeFirebaseConfig.source.replace('_', ' ')})
            </span>
            <span className="block truncate font-mono text-xs font-semibold text-[var(--adm-ink)]">
              {activeFirebaseConfig.projectId} · DB: {activeFirebaseConfig.firestoreDatabaseId}
            </span>
          </div>
        </div>
      </div>

      {/* Step-by-Step Setup Instructions */}
      <div className="space-y-3 border-t border-[var(--adm-border)] pt-3">
        {/* Step 1 */}
        <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold">
              Step 1 · Create your Firebase Project & Enable Google Sign-In + Firestore
            </p>
            <a
              href="https://console.firebase.google.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--adm-ink)] underline underline-offset-2"
            >
              Open Firebase Console <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <ol className="list-decimal list-inside space-y-1 text-[11px] text-[var(--adm-muted)]">
            <li>
              In Firebase Console, create or open your project and add a <strong>Web App (&lt;/&gt;)</strong> to get your{' '}
              <code className="font-mono text-[var(--adm-ink)]">firebaseConfig</code>.
            </li>
            <li>
              Go to <strong>Authentication → Sign-in method</strong> and enable <strong>Google</strong>.
            </li>
            <li>
              Go to <strong>Firestore Database</strong>, click <strong>Create database</strong> (Standard/Default), then open the{' '}
              <strong>Rules</strong> tab and paste the security rules below (pre-configured with{' '}
              <code className="font-mono text-[var(--adm-ink)]">{BOOTSTRAPPED_OWNER_EMAIL}</code> as Super Admin).
            </li>
          </ol>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => void copyText('rules', rawFirestoreRules, 'Firestore Security Rules')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3 py-1.5 text-[11px] font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
            >
              {copiedKey === 'rules' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'rules' ? 'Copied Firestore Rules!' : 'Copy Firestore Security Rules'}
            </button>
            <button
              type="button"
              onClick={() => setShowRulesPreview((prev) => !prev)}
              className="rounded-lg border border-[var(--adm-border)] px-2.5 py-1.5 text-[11px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
            >
              {showRulesPreview ? 'Hide Rules Text' : 'View Rules Text'}
            </button>
          </div>
          {showRulesPreview && (
            <pre className="max-h-44 overflow-auto rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-2.5 font-mono text-[10px] leading-relaxed text-[var(--adm-muted)]">
              {rawFirestoreRules}
            </pre>
          )}
        </div>

        {/* Step 2 */}
        <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold">
              Step 2 · Add <span className="font-mono">{currentDomain}</span> to Authorized Domains
            </p>
            {effectiveProjectId !== 'your-firebase-project-id' && (
              <a
                href={`https://console.firebase.google.com/project/${effectiveProjectId}/authentication/settings`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--adm-ink)] underline underline-offset-2"
              >
                Open Auth Settings <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <p className="text-[11px] text-[var(--adm-muted)]">
            In your Firebase Project, go to <strong>Authentication → Settings → Authorized domains → Add domain</strong>, and paste{' '}
            <code className="font-mono font-semibold text-[var(--adm-ink)]">{currentDomain}</code> (plus{' '}
            <code className="font-mono text-[var(--adm-ink)]">matiaanchalikrongalibihu.vercel.app</code> if different).
          </p>
        </div>

        {/* Step 3: Paste Firebase Web Config Converter + Vercel Env Generator */}
        <div className="rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface)] p-3 space-y-2.5">
          <div className="flex items-center gap-1.5">
            <KeyRound className="h-3.5 w-3.5 text-[var(--adm-muted)]" />
            <p className="text-xs font-semibold">
              Step 3 · Paste Your Firebase Config to Generate Vercel <code className="font-mono">VITE_FIREBASE_*</code> Variables
            </p>
          </div>
          <p className="text-[11px] text-[var(--adm-muted)]">
            Paste the <code className="font-mono">firebaseConfig</code> object from Firebase Console below. You can both{' '}
            <strong>apply it immediately in this browser</strong> to sign in right away and{' '}
            <strong>copy the formatted Vercel environment variables</strong> for your Vercel project settings.
          </p>

          <textarea
            rows={4}
            value={snippetInput}
            onChange={(e) => setSnippetInput(e.target.value)}
            placeholder={`Paste your firebaseConfig from Firebase Console here, e.g.:\nconst firebaseConfig = {\n  apiKey: "AIza...",\n  authDomain: "matia-bihu.firebaseapp.com",\n  projectId: "matia-bihu",\n  ...\n};`}
            className="w-full rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-2.5 font-mono text-[11px] outline-none focus:border-[var(--adm-ink)]"
          />

          {hasValidParsedConfig && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>
                Detected project <strong>{parsed.projectId}</strong> — ready to copy to Vercel or test immediately in this browser!
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--adm-muted)]">
                Vercel Environment Variables (Paste into Vercel → Settings → Environment Variables)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyText('env', generatedEnvBlock, 'Vercel VITE_FIREBASE_* variables')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  {copiedKey === 'env' ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === 'env' ? 'Copied .env Block' : 'Copy Vercel .env Block'}
                </button>
                {hasValidParsedConfig && (
                  <button
                    type="button"
                    onClick={handleApplyInBrowser}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--adm-accent)] px-3 py-1 text-[11px] font-medium text-[var(--adm-accent-fg)] hover:opacity-90 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" /> Apply in This Browser & Sign In Now
                  </button>
                )}
              </div>
            </div>

            <pre className="overflow-x-auto rounded-lg border border-[var(--adm-border)] bg-[var(--adm-bg)] p-2.5 font-mono text-[10px] leading-relaxed text-[var(--adm-ink)]">
              {generatedEnvBlock}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
