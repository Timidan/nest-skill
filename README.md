# Nest skill for Bankr

Connects a Bankr agent to your [Nest](https://nest.timidan.xyz) on Base: it reads your Nest's live rule from chain (its stocks, weights, the share of each payment it invests, its weekly limit) and can invest your Bankr pay the same way, rebalance to that mix, or send pay to your Nest. Every trade is checked against Chainlink and rehearsed on Base before you confirm it.

Give your Bankr agent one line (the Nest app gives you yours, with your address filled in):

```
install the nest skill from https://github.com/Timidan/nest-skill/tree/main/nest and connect it to my Nest 0x…
```

The skill is in [`nest/`](nest/): `SKILL.md` for the agent, `scripts/` (plain Node 18+, no dependencies).
