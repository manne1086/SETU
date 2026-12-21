'use client';

import React from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';
import { activeChain } from './config';
import { RoleBadge } from './RoleBadge';
import { useSession } from './SessionProvider';
import { SIWE_MOCK } from './siweApi';

export function SignInPanel() {
  const { isConnected, chainId } = useAccount();
  const { session, signIn, signOut, pending, error } = useSession();
  const wrongChain = isConnected && chainId !== activeChain.id;

  return (
    <section className="space-y-4 rounded-2xl border border-forensic-border bg-forensic-surface p-6">
      {SIWE_MOCK && (
        <p className="text-xs text-forensic-amber">
          Mock login: no backend is checking the signature or the role.
        </p>
      )}
      <ConnectButton showBalance={false} />

      {wrongChain && <p className="text-sm text-forensic-rose">Switch your wallet to {activeChain.name}.</p>}

      {isConnected && !session && (
        <button
          type="button"
          onClick={signIn}
          disabled={pending || wrongChain}
          className="rounded-xl bg-forensic-accent px-4 py-2 text-sm font-bold text-[#0A0A0A] disabled:opacity-50"
        >
          {pending ? 'Waiting for wallet…' : 'Sign in with Ethereum'}
        </button>
      )}

      {session && (
        <div className="flex items-center gap-3">
          <RoleBadge />
          <button type="button" onClick={signOut} className="text-xs text-forensic-textMuted underline">
            Sign out
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-forensic-rose">
          {error}
        </p>
      )}
    </section>
  );
}
