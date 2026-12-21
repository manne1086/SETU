'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { BaseError } from 'viem';
import { createSiweMessage } from 'viem/siwe';
import { useAccount, useAccountEffect, useSignMessage } from 'wagmi';
import { activeChain } from './config';
import { getNonce, verifySignature, VerifyResponse } from './siweApi';

// Separate from the engine's `token` key, so wallet login and the demo login do not collide.
const STORAGE_KEY = 'setu_chain_session';

interface SessionValue {
  /** Null unless the signed-in address is the connected one. */
  session: VerifyResponse | null;
  signIn: () => Promise<void>;
  signOut: () => void;
  pending: boolean;
  error: string | null;
}

const SessionContext = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside ChainProviders');
  return value;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { address } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const [stored, setStored] = useState<VerifyResponse | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) setStored(JSON.parse(raw));
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const signOut = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setStored(null);
    setError(null);
  }, []);

  useAccountEffect({ onDisconnect: signOut });
  useEffect(() => setError(null), [address]);

  const signIn = useCallback(async () => {
    if (!address) return;
    setPending(true);
    setError(null);
    try {
      const message = createSiweMessage({
        address,
        chainId: activeChain.id,
        domain: window.location.host,
        uri: window.location.origin,
        version: '1',
        statement: 'Sign in to SETU Chain. This does not send a transaction or cost gas.',
        nonce: await getNonce(),
        expirationTime: new Date(Date.now() + 10 * 60 * 1000),
      });
      const signature = await signMessageAsync({ message });
      const result = await verifySignature(message, signature, address);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      setStored(result);
    } catch (e) {
      setError(e instanceof BaseError ? e.shortMessage : e instanceof Error ? e.message : 'Sign-in failed');
    } finally {
      setPending(false);
    }
  }, [address, signMessageAsync]);

  const session =
    stored && address && stored.address.toLowerCase() === address.toLowerCase() ? stored : null;

  return (
    <SessionContext.Provider value={{ session, signIn, signOut, pending, error }}>
      {children}
    </SessionContext.Provider>
  );
}
