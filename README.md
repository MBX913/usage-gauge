# usage-gauge

A Claude Code desktop mod that shows your 5-hour and 7-day plan usage as two small bars above the prompt box, in the style of the context gauge. It also adds a `/gauge` command that prints the percentages and reset times as text.

Usage appears once a response has reported it, so it works on subscription plans (Pro/Max) and shows `--` until then.

## Install

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `MBX913/usage-gauge`, then **Add plugin**.

In a terminal session:

```
/plugin install usage-gauge --marketplace MBX913/usage-gauge
```
