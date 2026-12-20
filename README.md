# usage-gauge

A Claude Code desktop mod that pins one line in the status area under the prompt:

```
usage  5h 25% | 7d 52% | 60m
```

- **5h / 7d:** plan usage for the 5-hour and 7-day windows.
- **Minutes:** time left on the 1-hour prompt cache, restarting after each reply (`cold` once it runs out). It assumes the 1-hour cache window.

It also adds a `/gauge` command that prints the percentages and reset times as text.

Usage appears once a response has reported it, so it works on subscription plans (Pro/Max) and shows `--` until then. The app prefixes the line with the plugin's name.

## Install

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `MBX913/usage-gauge`, then **Add plugin**.

In a terminal session:

```
/plugin install usage-gauge --marketplace MBX913/usage-gauge
```
