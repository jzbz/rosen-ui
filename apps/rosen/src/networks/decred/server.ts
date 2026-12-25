'use server';

import { z } from 'zod';

import { validateAddress as validateAddressCore } from '@rosen-network/base';
import {
  calculateFee as calculateFeeCore,
  generateLockTx as generateLockTxCore,
  getMinTransferCreator,
} from '@rosen-network/decred';
import { NETWORKS_KEYS } from '@rosen-ui/constants';

import { toSafeAction } from '@/safeServerAction';
import { getTokenMap } from '@/tokenMap/getServerTokenMap';

const networkSchema = z.enum(NETWORKS_KEYS as [string, ...string[]]);
const identifierSchema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[0-9a-zA-Z._:-]+$/);
const hexIdSchema = z.string().regex(/^[0-9a-fA-F]{64}$/);
const MAX_UINT64 = 0xffffffffffffffffn;
const amountValueSchema = z.union([
  z.bigint().nonnegative(),
  z.number().int().nonnegative(),
  z.string().min(1).max(64).regex(/^\d+$/),
]);
const uint64AmountSchema = amountValueSchema.refine((v) => BigInt(v) <= MAX_UINT64, {
  message: 'Fee exceeds 64-bit unsigned integer range',
});

export const calculateFee = toSafeAction(calculateFeeCore, {
  cache: 10 * 60 * 1000,
  schema: z.tuple([
    networkSchema,
    identifierSchema,
    z.number().int().min(0).max(1_000_000),
    hexIdSchema,
  ]),
  traceKey: 'decred:calculateFee',
});

export const generateLockTx = toSafeAction(generateLockTxCore(getTokenMap), {
  schema: z.tuple([
    z
      .object({
        amount: amountValueSchema,
        bridgeFee: uint64AmountSchema,
        lockAddress: z.string().min(20).max(64),
        networkFee: uint64AmountSchema,
        toAddress: z.string().min(1).max(256),
        toChain: networkSchema,
        token: z
          .object({
            tokenId: identifierSchema,
            decimals: z.number().int().min(0).max(18),
          })
          .passthrough(),
      })
      .passthrough(),
  ]),
  traceKey: 'decred:generateLockTx',
});

export const getMinTransfer = toSafeAction(getMinTransferCreator(getTokenMap), {
  cache: 10 * 60 * 1000,
  schema: z.tuple([
    z
      .object({
        tokenId: identifierSchema,
      })
      .passthrough(),
    networkSchema,
    hexIdSchema,
  ]),
  traceKey: 'decred:getMinTransfer',
});

export const validateAddress = toSafeAction(validateAddressCore, {
  cache: Infinity,
  schema: z.tuple([z.literal('decred'), z.string().max(64)]),
  traceKey: 'decred:validateAddress',
});
