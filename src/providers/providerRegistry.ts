import {listCandidateSources, createDisabledProviderAdapter} from '@packages/provider-contracts/src/index';
import type {DataProviderContract} from '@packages/provider-contracts/src/index';

/**
 * Returns Phase 0 disabled provider adapters matching documented candidate sources.
 * No external network requests are performed.
 */
export function getConfiguredProviders(): readonly DataProviderContract[] {
  return listCandidateSources().map((descriptor) => createDisabledProviderAdapter(descriptor));
}
