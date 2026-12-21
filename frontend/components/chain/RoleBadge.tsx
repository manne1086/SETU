'use client';

import React from 'react';
import { parseRole, roleLabel } from './roles';
import { useSession } from './SessionProvider';

export function RoleBadge() {
  const { session } = useSession();
  if (!session) return null;
  const role = parseRole(session.role);
  return (
    <span className="rounded-full border border-forensic-accent/40 bg-forensic-accent/10 px-3 py-1 font-mono text-xs font-bold text-forensic-accent">
      {role ? roleLabel(role) : 'No officer role'}
    </span>
  );
}
