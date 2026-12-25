import type { AbstractLogger } from '@rosen-bridge/abstract-logger';
import type { TokenMap } from '@rosen-bridge/tokens';
import { Axios } from '@rosen-clients/rate-limited-axios';
import { NETWORKS } from '@rosen-ui/constants';

import { AbstractDataAdapter } from './abstracts';
import type { ChainAssetBalance } from './types';

const DECRED_ADAPTER_TIMEOUT_MS = 15_000;
const ADDRESS_SAFE_REGEX = /^[0-9A-Za-z]+$/;
const DIGITS_REGEX = /^\d+$/;

export class DecredExplorerDataAdapter extends AbstractDataAdapter {
  chain = NETWORKS.decred.key;
  protected client: Axios;

  constructor(
    protected addresses: string[],
    protected tokenMap: TokenMap,
    protected url: string = 'https://data.dcr.pw',
    logger?: AbstractLogger,
  ) {
    super(addresses, tokenMap, logger);

    this.client = new Axios({
      baseURL: url,
      timeout: DECRED_ADAPTER_TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  /**
   * Fetches raw chain assets for a given Decred address via Insight balance endpoint.
   *
   * @param {string} address - target Decred address
   * @returns {Promise<ChainAssetBalance[]>} list of asset balances for the address
   */
  getAddressAssets = async (address: string): Promise<ChainAssetBalance[]> => {
    if (typeof address !== 'string' || !ADDRESS_SAFE_REGEX.test(address)) {
      throw new Error(`Invalid Decred address [${address}]`);
    }
    const response = await this.client.get<number | string>(
      `/insight/api/addr/${encodeURIComponent(address)}/balance`,
    );
    const raw = response.data;
    let balance: bigint;
    if (typeof raw === 'number') {
      if (!Number.isSafeInteger(raw) || raw < 0) {
        throw new Error(`Invalid Decred balance response [${raw}]`);
      }
      balance = BigInt(raw);
    } else if (typeof raw === 'string') {
      const trimmed = raw.trim().replace(/^"|"$/g, '');
      if (!DIGITS_REGEX.test(trimmed)) {
        throw new Error(`Invalid Decred balance response [${raw}]`);
      }
      balance = BigInt(trimmed);
    } else {
      throw new Error(`Invalid Decred balance response [${String(raw)}]`);
    }
    return [
      {
        assetId: NETWORKS.decred.nativeToken,
        balance,
      },
    ];
  };

  /**
   * Returns the raw total supply of a wrapped token on Decred (native-only chain).
   *
   * @returns The raw total supply as a bigint
   */
  getRawTotalSupply = async () => 0n;
}
