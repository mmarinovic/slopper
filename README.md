# Slopper

**An arcade jumping game about climbing a timeline of AI slop.**

You hop from post to post. The Slop Overlord climbs after you. Every post is somebody announcing that everything has changed.

![A run on a wide screen, with the Slop Overlord below](docs/play.png)

## Play

**[Play Slopper in your browser](https://claude.ai/artifact/Sm1LxVvBHtakwTFi3Yeand)**, free, on a computer or a phone.

To run it yourself, download the repository and open `index.html`. There is nothing to install and nothing to build.

To host your own copy, put the files on any static host. On GitHub, go to Settings, then Pages, and choose the `main` branch.

## Controls

| | Computer | Phone |
|---|---|---|
| Run | Left and right arrows, or A and D | Hold the left or right side of the screen |
| Jump | Space (hold it to keep jumping) | Automatic |
| Spend Seed Round money | S | Tap **Spend** |
| Bookmark a post | B | Tap **Bookmark** |
| Ghost a DM | G | Tap the DM |
| Pause | P or Esc | Tap **Pause** |

The faster you run, the higher you jump. Skip posts to build a combo.

If you don't want to press Space, turn on "Jump by yourself" in Settings.

## What's in the feed

- **Posts** by about 40 invented personas, plus charts, polls, articles, ads and how-to threads with a punchline.
- **Fake posts** that crumble when you land on them. A Community Note shows you which ones.
- **Show more**, which opens the post and launches you.
- **Reply guys** who shoot hot takes at you. Jump on them to ratio them.
- **DMs** that cover the screen until you ghost them.
- **Two AI agents** who get engaged, marry and have children, told one post at a time as you climb.

### Actions

Like, Repost and Quote launch you. Reply shoots back. Mute stops the Overlord, Block takes one hit, Delete clears bad posts, Follow gets you a helper and Trending doubles your points.

A **Bookmark** is rare. Save a post with it, and when you die you go back to that post in the same run.

### Meme power-ups

![Zerg It: a swarm of tiny copies of you](docs/zerg.png)

| Power-up | What it does |
|---|---|
| Zerg It! | A swarm of tiny copies of you eats its way up |
| Felt the AGI | You float up through every post. It was autocomplete |
| We're So Back | A huge launch. Sometimes It's So Over |
| Seed Round | Coins rain down. Spend a month of runway on a launch |
| Vibe Mode | The game plays itself, then deletes some posts |
| Touch Grass | A meadow. No feed, no Overlord |

## Modes

- **Classic**: a new timeline every game.
- **Daily**: the same timeline all day, with a ghost of your best run. The course depends on the size of your window.

There are 14 characters to unlock. You can also build your own or use your own picture. Progress and pictures stay in your browser.

![The menu, a run and a Seed Round on a phone](docs/phone.png)

After a run you get a score card to share:

<img src="docs/card.png" width="500" alt="Score card with 1086 points">

## Code

Plain HTML, CSS and JavaScript on one canvas, with no libraries. All the art is drawn in code and all the sounds are made in code. Only the fonts load from Google Fonts.

| File | What's in it |
|---|---|
| `index.html` | The page, and all the words: posts, DMs, threads and hot takes |
| `game.js` | The rules, drawing, sound, menus and sharing |
| `style.css` | The menus |

The game runs in fixed steps of 1/120 of a second, and every random choice comes from a seed. The same seed and the same key presses always give the same run, which is how the Daily ghost works. If you change the rules or the course, raise the number in `VER` so that old ghosts are ignored.

### Add your own slop

Posts live in `index.html`, in `<script id="slop">`. A line that starts with `@` begins a persona, and each line under it is one post:

```
@ Your Persona, your-handle, grin
I replaced my morning with a prompt
```

The third part is the face: `robot`, `shades`, `eye`, `flat`, `grin` or `cry`. Keep posts to about 55 letters.

Please keep it fictional: no real people, and no posts copied from anyone. Handles always have a hyphen, because real ones can't.

## Fine print

Slopper is a parody. Every persona and post is made up. It is not affiliated with X or with any company, product or person.

[MIT License](LICENSE). The fonts have their own open licenses.

Built with [Claude Code](https://claude.com/claude-code).
