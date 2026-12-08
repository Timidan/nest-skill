// nest skill: a Nest account's live rule, read straight from Base. A Nest wallet's rule is the spend permission it
// signed for Nest's router: its extraData holds the picked stocks, the share kept and each pick's weight, and its
// allowance is the weekly limit. Coinbase's permission manager logs every approval and revocation with the whole
// permission, so no Nest server is needed. A rule shows here once Nest has made its first buy under it (that is when
// the permission is approved on chain).
import { NEST_ROUTER, NEST_ROUTER_FROM_BLOCK, STOCKS, USDC } from "./markets.mjs";
import { big, logs, strip0x, wordAt } from "./chain.mjs";

const SPM = "0xf85210B21cC50302F477BA56686d2019dC9b67Ad";
const APPROVED = "0x40a18f36db551498d122b5bfe203819b4c710502e7401e2bd6d2ccc6d2ceb558"; // SpendPermissionApproved(bytes32,(…))
const REVOKED = "0xff59e520513907d7deffc74c82b5492b06b2988d7d03dacfd4995de47fe94c95"; // SpendPermissionRevoked(bytes32,(…))
const addr = (w) => "0x" + w.slice(24).toLowerCase();

/** The permission in an approval or revocation log: one dynamic tuple, so a head offset, nine fields, then extraData. */
function permissionOf(data) {
  const d = strip0x(data), t = Number(big(wordAt(d, 0))) / 32, f = (i) => wordAt(d, t + i);
  const extraAt = t + Number(big(f(8))) / 32, extraLen = Number(big(wordAt(d, extraAt)));
  return {
    account: addr(f(0)), spender: addr(f(1)), token: addr(f(2)), allowance: big(f(3)), end: Number(big(f(6))),
    extraData: d.slice((extraAt + 1) * 64, (extraAt + 1) * 64 + extraLen * 2),
  };
}

/** Nest's rule layout: (address[] stocks, uint16 keepBps, uint8[] weights, bool settled). */
function ruleOf(extra) {
  const list = (at) => { const n = Number(big(wordAt(extra, at))); return Array.from({ length: n }, (_, i) => wordAt(extra, at + 1 + i)); };
  const tokens = list(Number(big(wordAt(extra, 0))) / 32).map(addr);
  const weights = list(Number(big(wordAt(extra, 2))) / 32).map((w) => Number(big(w)));
  return { tokens, keepBps: Number(big(wordAt(extra, 1))), weights, settled: big(wordAt(extra, 3)) === 1n };
}

/**
 * The live rule of the Nest wallet at `address`: the latest permission it signed for Nest's router in USDC that is
 * neither revoked nor past its end. Throws with a sentence for the user when there is none.
 */
export async function nestRule(address, nowSeconds) {
  const who = address.toLowerCase(), router = NEST_ROUTER.toLowerCase(), usdc = USDC.toLowerCase();
  const [approved, revoked] = await Promise.all([logs(SPM, [APPROVED], NEST_ROUTER_FROM_BLOCK), logs(SPM, [REVOKED], NEST_ROUTER_FROM_BLOCK)]);
  const gone = new Set(revoked.map((l) => l.topics[1]));
  let live = null;
  for (const l of approved) {
    if (gone.has(l.topics[1])) continue;
    const p = permissionOf(l.data);
    if (p.account !== who || p.spender !== router || p.token !== usdc || p.end <= nowSeconds) continue;
    if (!live || BigInt(l.blockNumber) > live.block) live = { block: BigInt(l.blockNumber), p };
  }
  if (!live) throw new Error("This wallet has no Nest rule on Base yet. Its rule shows here once Nest has made its first buy under it; until then the user can turn the rule on in the Nest app and pay in.");
  const r = ruleOf(live.p.extraData);
  const picks = r.tokens.map((t) => STOCKS.find((s) => s.token.toLowerCase() === t)?.ticker);
  if (picks.some((t) => !t)) throw new Error("This Nest rule picks a stock this skill does not trade yet.");
  return {
    nest: who, picks, weights: Object.fromEntries(picks.map((t, i) => [t, r.weights[i]])),
    investPct: 100 - r.keepBps / 100, keepPct: r.keepBps / 100, weeklyUsd: Number(live.p.allowance) / 1e6, waitsForSettle: r.settled,
  };
}

/** A Nest account's mix in the shape plan and portfolio take (like an index, with weights). */
export const nestIndex = (rule) => ({ id: "nest", name: "Nest mix", members: rule.picks, weights: rule.weights, nest: rule.nest });
