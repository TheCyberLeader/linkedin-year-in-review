# Maintenance and Contributing Guide

This is a personal project. You're welcome to take it and build your own version under the [MIT license](LICENSE), and you don't need permission. This guide covers changes to this repo.

---

## 1. Issue Tracking

Every change has a GitHub Issue created **before** work begins. Use made-up data in issues, never your own export.

Reference the issue number in every commit message:

```
feat: add a square card size (#3)
fix: read dates from exports in day/month order (#7)
docs: update the export steps (#11)
```

| Prefix | Use for |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation |
| `refactor` | Restructuring without behavior change |
| `style` | Visual changes to the page or card |
| `chore` | Config and tooling |

## 2. Signed Commits

Sign every commit, so GitHub shows it as **Verified**. See [GitHub's guide to signing commits](https://docs.github.com/en/authentication/managing-commit-signature-verification/signing-commits). Commits made with Claude Code also carry its `Co-Authored-By` line.

## 3. Branches and Pull Requests

**All changes, including small fixes, must go through a branch and a Pull Request.** Direct pushes to `main` are blocked. No exceptions.

1. Create a branch named with a prefix from the table below
2. Make your changes in signed commits that reference the issue number
3. Push the branch and open a Pull Request that closes the issue
4. Resolve every review thread, then squash and merge
5. Delete the branch

| Prefix | Use for |
|---|---|
| `feature/` | New functionality |
| `fix/` | Bug fixes |
| `docs/` | Documentation |
| `refactor/` | Restructuring without behavior change |
| `style/` | Visual changes |

## 4. AI-Assisted Development

When using Claude Code or any AI tool on this project, the tool must always:

- Show the plan **before** executing it
- Show new files and replacements **before** creating or applying them
- Change **one file at a time**, never in bulk without review
- Create GitHub Issues for all changes, and always use a branch

**No change is applied without the developer reviewing and explicitly approving it first.**

## 5. Pre-Publishing Checks

- [ ] Open `docs/index.html` in Chrome and load `sample/sample-analytics.xlsx`. It should show 150,392 impressions, 767 new followers and 3,565 engagements
- [ ] Turn off the internet and check that everything still works
- [ ] Download the image and the video, and play the video to the end
- [ ] Try the card with and without a photo, topics and a tagline
- [ ] If the settings fields changed, update the JSON shape in `PROMPT.md`
- [ ] Go through the checklist in [SECURITY.md](SECURITY.md)
