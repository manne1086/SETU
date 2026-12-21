import React from 'react';
import Link from 'next/link';
import { SignInPanel } from '../../components/chain/SignInPanel';

export default function ChainPage() {
  return (
    <main className="mx-auto max-w-xl space-y-6 px-6 py-16">
      <header className="space-y-2">
        <Link href="/app" className="text-xs text-forensic-textMuted underline">
          Back to console
        </Link>
        <h1 className="text-2xl font-bold">Officer sign-in</h1>
        <p className="text-sm text-forensic-textMuted">
          Connect your wallet and sign a message. Your role is read from the SetuRoles contract.
        </p>
      </header>
      <SignInPanel />
    </main>
  );
}
