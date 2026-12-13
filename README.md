# Yak Stack

Draw a card, start a conversation. Yak Stack is a conversation starter card game for parties, families and teams: 10,055 prompts in 25 categories, 10 card designs, a custom photo back, and global like/dislike ratings shared by every player.

## What's in this folder

| File | What it does |
| --- | --- |
| `index.html` | All screens: splash, Home, Topics, Settings and the card play screen |
| `style.css` | Look and layout (burgundy and gold, Lora type) |
| `app.js` | Game logic, saved settings, sounds, and vote syncing |
| `designs.js` | The 10 card backs, the photo frame and the 10 card-front fonts |
| `prompts.json` | Every prompt: `[id, category, kids (1) or all ages (0), text]` |
| `config.js` | Your Supabase URL and anon key for global ratings |
| `sw.js`, `manifest.webmanifest`, `icons/` | Lets the app install to a phone home screen and work offline |
| `supabase/schema.sql` | One-time database setup for global ratings |
| `prompts/*.txt`, `build_prompts.py` | Source lists for each category and the script that builds `prompts.json` |

## Turn on global ratings (Supabase)

1. Create a free project at supabase.com.
2. In the project, open **SQL Editor**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Open **Project Settings > API** and copy the **Project URL** and the **anon public** key.
4. Paste both into `config.js` and publish the change.

Until a project is connected, votes are kept on each phone and synced automatically once the keys are added. Players stay anonymous: each phone gets a random ID, one vote per card, and changing a vote replaces it.

## Edit the prompts

Each category has a text file in `prompts/`. One prompt per line, starting with `K|` (kids can understand it, shown in Family Mode) or `A|` (all ages). Then rebuild:

```
python3 build_prompts.py --write
```

The script removes duplicates across categories and prints the count for each one.

## Install on a phone

Open the site in Safari (iPhone) or Chrome (Android), then choose **Add to Home Screen**. It opens full screen like an app and works offline after the first visit.
