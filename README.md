# Slopper: Overlord Rising

[![A founder with a jetpack in front of the Slop Overlord and five other bosses, above the title Slopper: Overlord Rising](overlord-rising.jpg)](https://slopper.fun)

**An arcade climbing game about a timeline of AI slop.**

You climb from post to post. The Slop Overlord climbs after you. Every post is somebody announcing that everything has changed.

## Play

**[Play at slopper.fun](https://slopper.fun)**, free, on a computer or a phone.

To run it yourself, download the repository and open `index.html`. There is nothing to install and nothing to build.

To host your own copy, put the files on any static host. Before you do, change the slopper.fun address and the X account in the `<head>` of `index.html`.

## Controls

| | Computer | Phone |
|---|---|---|
| Run | Left and right arrows, or A and D | Hold the left or right side of the screen |
| Jump | Space (hold it to keep jumping) | Automatic |
| Use your super | Q | Tap your character's button |
| Launch with Seed Round money | S | Tap **Launch** |
| Pick a power card | 1, 2 or 3 | Tap the card |
| Pause | P or Esc | Tap the pause button |

The faster you run, the higher you jump. Skip posts to build a combo. Keep moving: if you stop steering, the Overlord speeds up.

If you don't want to press Space, turn on "Jump by yourself" in Settings.

The **Guide** in Settings explains every post, pick-up, power-up, card, super and boss.

## The climb

- **Five acts**, each with its own painted world and a boss at the end. Grab a green circle to shoot it, or skip a post in one jump. After the fifth, the worlds come round again, harder.
- **14 bosses**, in a new order every run. Each one fights in its own way, in three stages, and the feed turns into plain floors so you can see what is coming. In the last one it uses two moves at once. Dodge a move and your hits count double for a moment.
- **A super for every character.** Climbing charges it.
- **Power cards.** Beat a boss and pick one of three, from Common to Legendary.
- **Normal, Heroic and Mythic**, compared side by side in Settings. On Heroic the Overlord is faster and closer, reply guys come sooner, bosses are tougher and have one more move, and points count 1.5 times. Mythic goes further, gives every boss a second extra move, doubles your points and adds a twist to every act.
- **72 achievements** that unlock titles, picture frames and trails.
- **Daily quests** and player levels.
- **Play of the Game**: your best moment replays behind your score after a run. Save your score card as a picture, or share it.

### The bosses

![A fight with the Agent Swarm on a wide screen](docs/play.png)

| Boss | What it does |
|---|---|
| The Reply King | Builds walls of replies with one gap, and throws angry bubbles |
| The Funnel Baron | Pulls you into the lane under him and rains fake coins |
| The Hype Hydra | Fires rockets. Take off a head and it grows two small ones |
| The Algorithm | Follows you with its beam and hides the posts marked red |
| The Feed Titan | Steals the attacks of the others and mixes them |
| The Coin Reaper | Crashes the whole feed, and does not stay dead |
| The Padlock Prophet | Makes posts crack under you and locks one side of the screen |
| The Agent Swarm | Four agents, one boss, and they shuffle. Shoot the one with the crown |
| The Vibe Coder | Makes the posts slide, and swaps left and right |
| The Thought Leader | Closes in with an essay from both sides, then lets that sink in |
| The Lag King | Drops icicles and freezes the posts ahead |
| The Take Twins | One is all gloom, one is all hype. The post you land on decides your side |
| The Burnout Lord | Wants it by Friday. Brings a hammer and burning emails |
| The Old Prompt | Gives you orders. Obey, unless it says to ignore that |

## What's in the feed

- **Posts** by about 40 invented personas, plus charts, polls, articles, ads and how-to threads with a punchline.
- **Fake posts** that crumble when you land on them. They have no blue check, and a Community Note marks them all.
- **Show more**, which opens the post and launches you.
- **Reply guys** who shoot hot takes at you. Jump on them to ratio them.
- **Two AI agents** who get engaged, marry and have children, told one post at a time as you climb.

### Actions

Like, Repost and Quote launch you. Reply shoots back. Mute freezes the Overlord and the reply guys, so you can smash the frozen ones. Block takes one hit and sends it back. Delete drags fakes and reply guys into the trash. Follow gets you a helper, and Trending doubles your points.

**Going viral:** three Likes or Reposts set off explosions everywhere.

A **Bookmark** is rare. It is an extra life: when the Overlord catches you, you carry on from where you are, once.

### Meme power-ups

| Power-up | What it does |
|---|---|
| Zerg It! | You lead a swarm of tiny copies that eats posts and grows to 128 |
| Felt the AGI | The world slows down and you fly. Follow the golden thoughts |
| We're So Back | A rocket. Dodge the clouds and it launches you a second time. Otherwise, it's so over |
| Seed Round | Coins rain and you have $8M. Each launch burns $1M. Burn it all in time and you are a Unicorn |
| Vibe Mode | Every post you touch turns into something: a trampoline, a rocket, a duck, a cow |
| Touch Grass | A sunny meadow to bounce through, while the Overlord sneezes. Carry the pick-ups back |

**Fusions.** Grab a second power-up while one is running. Both run at once, and points count double. There are 11 fusions, such as Hive Mind, Push to Prod and Merge Conflict.

![The Hive Mind fusion, Touch Grass and the Push to Prod fusion on a phone](docs/power-ups.png)

## Modes

- **Play**: a new climb every time.
- **Daily climb**: the same timeline all day, with a ghost of your best run. The course depends on the size of your window.

There are 14 characters to unlock. You can also build your own or use your own picture. Progress and pictures stay in your browser.

![The menu, the Hype Hydra and the Burnout Lord on a phone](docs/phone.png)

## Code

Plain HTML, CSS and JavaScript on one canvas, with no build step. All the art is drawn in code, and all the sounds and music are made in code.

Only the fonts load from elsewhere, from Google Fonts. The website counts visits with Vercel Web Analytics; on any other host that script is missing and nothing is counted.

| File | What's in it |
|---|---|
| `index.html` | The page, and all the words: posts, threads and hot takes |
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
