# Nest skill for Bankr

Connects a Bankr agent to your [Nest](https://nest.timidan.xyz) on Base: it reads your Nest's live rule from chain (its stocks, weights, the share of each payment it invests, its weekly limit) and can invest your Bankr pay the same way, rebalance to that mix, or send pay to your Nest. If you approve your Bankr wallet in the Nest app (the Bankr button), it can also buy your Nest's picks with your Nest's own USDC: the stock lands in your Nest, and Nest's contracts hold it to your picks, your weekly limit and the Chainlink price floor. Every trade is checked against Chainlink and rehearsed on Base before you confirm it.

Give your Bankr agent one line (the Nest app gives you yours, with your address filled in):

```
install the nest skill from https://github.com/Timidan/nest-skill/tree/main/nest and connect it to my Nest 0x…
```

The skill is in [`nest/`](nest/): `SKILL.md` for the agent, `scripts/` (plain Node 18+, no dependencies).
