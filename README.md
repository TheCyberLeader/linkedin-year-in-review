# LinkedIn Year in Review

Turn your own LinkedIn analytics into an animated year in review card: a 9-second video and a still image, sized for a LinkedIn post.

**It runs on your computer. Nothing to install, nothing uploaded, nothing to pay for.** You download this folder, open one file in Chrome or Edge, and add your own LinkedIn export. You'll need an internet connection to download the folder and get your export from LinkedIn. After that, the card creation happens completely offline.

![Sample card with made-up data](sample/sample-card.png)

*This sample uses a made-up person and made-up numbers. [Watch the sample video](sample/sample-card.mp4).*

## Make your own

### 1. Export your LinkedIn analytics

Do this on a computer.

1. On your LinkedIn home page, click **Post impressions** in the box under your name.
2. Open the date menu, choose **365 days**, then click **Show results**.
3. Click **Export**, then **Confirm**. You get a spreadsheet whose name starts with `AggregateAnalytics`.

The 365 days end today, so export on January 1 or soon after to cover a full calendar year. LinkedIn changes its menus now and then, so the wording may differ. The builder expects the English version of the file.

### 2. Download and open the builder

1. On this page, click **Code**, then **Download ZIP**.
2. Unzip the file.
3. Open the `docs` folder and double-click `index.html`. If it opens in another browser, open it in Chrome or Edge instead.

You'll see a sample card. From here on you can turn off your internet if you like.

### 3. Add your export

Under **1. Add your analytics export**, choose the spreadsheet from LinkedIn. The sample disappears and your numbers show up in a table and on the card. Check the table before you go on.

### 4. Make it yours

Fill in the boxes under **2. Make it yours**. The card changes as you type.

| Box | What to put in it |
| --- | --- |
| **Photo** | A JPG or PNG. Use the sliders to zoom and position it. Without a photo, the card shows your initials |
| **Name** and **Letters after your name** | Your name, and any credentials such as MBA |
| **Short headline** | What you do, in about 70 characters. Your full LinkedIn headline is usually too long to read on a phone |
| **Tagline** | One line that sums up your year, in about 50 characters. For example: *A year of small steps, shared out loud.* |
| **Title for top post 1** and **2** | A few words on what each post was about. LinkedIn's export only has links |
| **Topics** | Up to six, one per line, with a percentage: `Leadership, 40` |
| **Colors** | Pick a ready-made pair, or choose your own **Background** and **Accent** |

Anything you leave empty is left off the card, and the graphs grow to fill the space.

### 5. Download and post

Press **Download video** for the MP4 or **Download image** for the PNG. They save to your computer. Post the video on LinkedIn like any other video.

To keep your wording for next time, press **Save my settings to a file**. You can paste that file's text back in under step 3 of the page.

## Change the design

- **Colors:** use the choices in the page.
- **Your own color pairs, wording or layout:** open `docs/app.js` in a text editor. The color pairs are in `PRESETS`, and the card is drawn in `build()`.
- **With an AI assistant:** use the second prompt in [PROMPT.md](PROMPT.md) with the tool of your choice. It needs only this project's code, not your data. In a coding tool such as Claude Code, open this folder and ask. [CLAUDE.md](CLAUDE.md) explains how the page works, and Claude Code reads it automatically.

## Optional: use an AI assistant to help with the words

You don't need AI to make a card. An assistant can help you write a tagline, titles and a caption, and work out your topic percentages. Use the tool of your choice. The examples here use Claude, which is what this project was built with. Other tools haven't been tested.

> **This is the one step where your data leaves your computer.** Files you attach to an AI chat are sent to the company that runs it and handled under your privacy settings there. For Claude, that's Anthropic. Skip this section if you want everything to stay on your machine.

Copy the first prompt in [PROMPT.md](PROMPT.md) into your assistant and attach your export. It should end with a settings block that you paste into step 3 of the page.

For topic percentages, your assistant also needs the text of your posts:

1. On LinkedIn, go to **Settings & Privacy**, then **Data privacy**, then **Get a copy of your data**, and request the larger archive.
2. When LinkedIn emails you that it's ready, download it and take out `Shares.csv`.
3. Give your assistant **only `Shares.csv`**. The rest of the archive includes your private messages and contacts.

## Privacy and security

- **Your files stay on your computer.** The page reads them in your browser. There is no server, account, tracking or outside code.
- **The page can't make network connections.** A security policy inside it blocks them. [SECURITY.md](SECURITY.md) has the details.
- **Nothing is remembered.** Close the page and your data is gone from it. Only what you downloaded remains.
- **If you copy this project to your own GitHub,** don't add your export, photo or finished card. The `.gitignore` blocks the usual file types, but check before you push.

## Where the numbers come from

| On the card | In the export |
| --- | --- |
| Impressions | Sum of daily impressions, shown by month |
| New followers | Sum of daily new followers, shown as a running total |
| Engagements | Sum of daily engagements, shown as a running total |
| Top two posts | The TOP POSTS sheet, only posts published in the period |
| Topics, titles, tagline | You, or an AI assistant with your approval |

Nothing is estimated. Missing days are reported and left out. LinkedIn's file sometimes has negative daily engagements without saying why. They are included, so that line can dip.

Yearly likes and comments aren't on the card because the export lists them only for your most recent posts. There is no "top X%" ranking because the export has nothing to compare you with.

## If something goes wrong

- **"This is not an .xlsx file" or a missing sheet:** use the original file from LinkedIn, not a copy saved in another format.
- **The browser can't make an MP4:** use a current version of Chrome or Edge, or press **Replay** and record your screen.
- **An export that covers one month:** the graphs need at least two.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how changes are made here, and [SECURITY.md](SECURITY.md) to report a concern.

## License

[MIT](LICENSE). The Figtree font inside the page is under the [SIL Open Font License](licenses/Figtree-OFL.txt).

Built with assistance from [Claude Code](https://claude.com/claude-code). This is an independent project. It is not affiliated with or endorsed by LinkedIn or Anthropic.
