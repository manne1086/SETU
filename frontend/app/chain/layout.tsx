import React from 'react';
import { ChainProviders } from '../../components/chain/ChainProviders';

export default function ChainLayout({ children }: { children: React.ReactNode }) {
  return <ChainProviders>{children}</ChainProviders>;
}
