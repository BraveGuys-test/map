import {getDefaultCountryConfig} from '@packages/country-config/src/index';
import {getBoundaryAvailability} from '@packages/geo-engine/src/index';
import {listPlannedCapabilities} from '@packages/analytics-engine/src/index';
import {listCategoryGroups} from '@packages/category-registry/src/index';
import {listCandidateSources} from '@packages/provider-contracts/src/index';

/**
 * Read-only Phase 0 configuration facade exposing validated package definitions to the UI.
 */
export function getPhaseZeroOverview() {
  const country = getDefaultCountryConfig();
  return {
    country,
    boundaryAvailability: getBoundaryAvailability(country),
    categoryGroups: listCategoryGroups(),
    candidateSources: listCandidateSources(),
    plannedCapabilities: listPlannedCapabilities(),
  };
}
