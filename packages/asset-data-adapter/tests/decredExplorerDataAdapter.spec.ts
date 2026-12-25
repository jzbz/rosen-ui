import { TokenMap } from '@rosen-bridge/tokens';

import { DecredExplorerDataAdapter } from '../lib';
import { sampleTokenMapConfig } from './mocked';
import {
  expectedDecredGetAddressAssetsResult,
  expectedDecredNumericGetAddressAssetsResult,
  explorerClientDecredNumericReturnValue,
  explorerClientDecredReturnValue,
} from './mocked/decredExplorerDataAdapter.mock';

interface TestContext {
  adapter: DecredExplorerDataAdapter;
  mockTokenMap: TokenMap;
}

const mockClient = {
  get: vi.fn().mockReturnValue(explorerClientDecredReturnValue),
};

describe('DecredExplorerDataAdapter', () => {
  beforeEach<TestContext>(async (ctx) => {
    vi.clearAllMocks();
    mockClient.get.mockResolvedValue(explorerClientDecredReturnValue);
    vi.mock('@rosen-clients/rate-limited-axios', () => ({
      Axios: vi.fn(() => mockClient),
    }));

    ctx.mockTokenMap = new TokenMap();
    await ctx.mockTokenMap.updateConfigByJson(sampleTokenMapConfig);
    ctx.adapter = new DecredExplorerDataAdapter(
      ['DsExampleLockAddress'],
      ctx.mockTokenMap,
      'https://data.dcr.pw',
    );
  });

  describe('getAddressAssets', () => {
    /**
     * @target should fetch balances for native DCR asset from string balance response
     * @scenario
     * - axios client returns decred balance as atom string
     * @expected
     * - requests /insight/api/addr/{address}/balance and returns native dcr balance
     */
    it<TestContext>('should fetch balances for native asset from string response', async ({
      adapter,
    }) => {
      const result = await adapter.getAddressAssets('DsExampleLockAddress');

      expect(mockClient.get).toHaveBeenCalledWith('/insight/api/addr/DsExampleLockAddress/balance');
      expect(result).toEqual(expectedDecredGetAddressAssetsResult);
    });

    /**
     * @target should fetch balances for native DCR asset from numeric atom response
     * @scenario
     * - axios client returns decred balance as bare JSON integer
     * @expected
     * - result converts numeric atom count to bigint
     */
    it<TestContext>('should fetch balances for native asset from numeric response', async ({
      adapter,
    }) => {
      mockClient.get.mockResolvedValueOnce(explorerClientDecredNumericReturnValue);

      const result = await adapter.getAddressAssets('DsExampleLockAddress');

      expect(result).toEqual(expectedDecredNumericGetAddressAssetsResult);
    });

    /**
     * @target should reject invalid addresses and empty, negative, or malformed balance responses
     * @scenario
     * - pass traversal address and mock empty, negative, and non-numeric responses
     * @expected
     * - rejects invalid addresses without calling client.get, and rejects malformed responses
     */
    it<TestContext>('should reject invalid addresses and malformed or negative balance responses', async ({
      adapter,
    }) => {
      await expect(adapter.getAddressAssets('../other')).rejects.toThrow(/Invalid Decred address/);
      expect(mockClient.get).not.toHaveBeenCalled();

      mockClient.get.mockResolvedValueOnce({ data: '' });
      await expect(adapter.getAddressAssets('DsExampleLockAddress')).rejects.toThrow(
        /Invalid Decred balance/,
      );

      mockClient.get.mockResolvedValueOnce({ data: -1 });
      await expect(adapter.getAddressAssets('DsExampleLockAddress')).rejects.toThrow(
        /Invalid Decred balance/,
      );

      mockClient.get.mockResolvedValueOnce({ data: 'not-a-number' });
      await expect(adapter.getAddressAssets('DsExampleLockAddress')).rejects.toThrow(
        /Invalid Decred balance/,
      );
    });
  });

  describe('getRawTotalSupply', () => {
    /**
     * @target should return 0n for native-only chain
     * @scenario
     * - invoke getRawTotalSupply on DecredExplorerDataAdapter
     * @expected
     * - returns 0n
     */
    it<TestContext>('should return 0n', async ({ adapter }) => {
      expect(await adapter.getRawTotalSupply()).toEqual(0n);
    });
  });
});
