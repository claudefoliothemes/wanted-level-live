# Wanted Level Live

A live theme for the Claude Code desktop app: a hot sunset over a bay city, with five wanted stars that light when you press.

![A pink and orange sunset over a bay with black palm trees, a neon MOTEL sign, a causeway, an art-deco hotel with OCEAN in neon, a coral convertible followed by a police car, a helicopter with a searchlight, and five stars at the top right, three of them lit](assets/preview.gif)

> **Unofficial fan theme.** This is fan art after the mood of the GTA games. It is not made by, endorsed by, or affiliated with Rockstar Games or Take-Two Interactive, and nothing from the games is in it: no logo, no lettering, no characters, no map, no sound. Every shape is drawn from scratch.

## What it does

- **The city.** A big low sun sits on the far skyline behind tall palms and a roadside neon MOTEL sign. An art-deco hotel glows pink and cyan with OCEAN down its tower, traffic crosses a causeway, and a coral convertible cruises the road at the foot of the window.
- **The stars.** Five stars hang at the top right. Press anywhere to commit a crime and one lights.
- **One star:** police lights race along the causeway.
- **Two stars:** a cruiser comes up behind the convertible.
- **Three stars:** a helicopter flies in and sweeps the water with its searchlight.
- **Five stars:** the skyline pulses red and blue.
- **Lying low.** Leave it alone for twenty seconds and the stars go out one at a time. Now and then the city finds a little trouble of its own, never past three stars.
- **Sound** is off until you turn it on: surf, a warm synth pad, and a short siren whoop when you press.
- **Where things sit.** The scene is dimmed behind your chat and behind the sidebar, so text stays easy to read.

Use dark mode.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install wanted-level-live --marketplace claudefoliothemes/wanted-level-live
```

From a shell:

```
claude plugin install wanted-level-live --marketplace claudefoliothemes/wanted-level-live
```

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `claudefoliothemes/wanted-level-live`, then **Add plugin**. Restart the app if the theme does not show straight away.

To remove it:

```
claude plugin uninstall wanted-level-live
```

## What is in it

| File | What it does |
| --- | --- |
| `hooks/shader.ts` | The whole moving scene, drawn by your graphics card |
| `hooks/scene.js` | A simpler picture of it, for machines where shaders do not play |
| `hooks/register.tsx` | Sets the colors, the backdrop, and the sound |
| `hooks/make-colors.js` | Builds the full color set from a few base colors |

The theme runs no commands and makes no network calls.

## More themes

This one stands on its own. The ClaudeFolio collection of original themes is at [claudefolio.com/themes](https://claudefolio.com/themes).

## License

The code is MIT licensed. The license covers the code and the drawing; it grants nothing in the games, their names, or their brands, which belong to their owners.
