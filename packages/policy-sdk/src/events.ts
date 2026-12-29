import { parseEventLogs, type Address, type Hex } from "viem";
import { abi, safeAbi } from "./index";
import { rpcClient } from "./reads";

/** Read a bounded page, splitting ranges when an RPC enforces a smaller limit.
 * Recheck the anchor before presenting the page as canonical. */
export async function readEvents(
  url: string,
  guard: Address,
  from: bigint,
  to: bigint,
  safe?: Address,
) {
  if (from < 0n || to < from || to - from >= 1000n)
    throw Error("Choose a range of at most 1000 blocks");
  const client = rpcClient(url);
  const anchor = await client.getBlock({ blockNumber: to });
  async function logsFor(
    target: Address,
    start: bigint,
    end: bigint,
  ): Promise<Awaited<ReturnType<typeof client.getLogs>>> {
    try {
      return await client.getLogs({
        address: target,
        fromBlock: start,
        toBlock: end,
      });
    } catch (error) {
      if (
        start === end ||
        !/range|too many|limit|response size|exceed|query returned|block span/i.test(
          String(error),
        )
      )
        throw error;
      const middle = (start + end) / 2n;
      return [
        ...(await logsFor(target, start, middle)),
        ...(await logsFor(target, middle + 1n, end)),
      ];
    }
  }
  const guardLogs = await logsFor(guard, from, to);
  const safeLogs = safe ? await logsFor(safe, from, to) : [];
  const decoded = [
    ...parseEventLogs({ abi, logs: guardLogs, strict: true }),
    ...parseEventLogs({ abi: safeAbi, logs: safeLogs, strict: true }).filter(
      (l) => ["ChangedGuard", "ChangedModuleGuard"].includes(l.eventName),
    ),
  ].sort((a, b) =>
    a.blockNumber === b.blockNumber
      ? Number(a.logIndex) - Number(b.logIndex)
      : a.blockNumber > b.blockNumber
        ? 1
        : -1,
  );
  const timestamps = new Map<bigint, Promise<bigint>>();
  const result = await Promise.all(
    decoded.map(async (log) => {
      const block = log.blockNumber as bigint;
      if (!timestamps.has(block))
        timestamps.set(
          block,
          client.getBlock({ blockNumber: block }).then((b) => {
            if (b.hash !== log.blockHash)
              throw Error("Chain reorganized. Refresh this page.");
            return b.timestamp;
          }),
        );
      return {
        name: log.eventName,
        args: log.args,
        hash: log.transactionHash as Hex,
        block,
        timestamp: await timestamps.get(block)!,
      };
    }),
  );
  if (anchor.hash !== (await client.getBlock({ blockNumber: to })).hash)
    throw Error("Chain reorganized. Refresh this page.");
  return result;
}
