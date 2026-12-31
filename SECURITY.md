# Security Policy

This project handles people's own LinkedIn data, so secure-by-default practices are a baseline. It follows the same standard as my [recipes](https://github.com/TheCyberLeader/recipes) and [cyber-mentoring](https://github.com/TheCyberLeader/cyber-mentoring) repos.

---

## Reporting a Vulnerability or Security Concern

Please **do not** open a public GitHub issue for security vulnerabilities. Report them privately:

1. Go to the **Security** tab of this repository
2. Click **"Report a vulnerability"**
3. Describe the issue, the steps to reproduce it and the potential impact

Never attach a LinkedIn export, `Shares.csv`, a photo or a screenshot of real data. Reproduce the problem with `sample/sample-analytics.xlsx` instead.

---

## Threat Model

This is a static page with no backend, no sign-in, no analytics and no dependencies. People download it and open it on their own computer, where it works offline. Files they add are read in their own browser.

**In scope:**
- Cross-site scripting through a spreadsheet, a pasted settings block or a form field
- Any change that lets the page send data somewhere
- Real LinkedIn data, photos or credentials committed by accident
- A malformed file that makes the page show wrong numbers without saying so

**Out of scope:**
- Server-side attacks and sign-in bypass (there is no server or sign-in)
- What a person chooses to share with an AI assistant or post on LinkedIn
- A computer or browser that is already compromised

---

## Secure Coding Practices

### 1. Output Encoding: XSS Prevention
- Text from files, settings or the form **must** pass through `esc()` before it reaches `innerHTML`
- Colors must match `#rrggbb` before use
- Prefer `textContent`. Never use `eval()`, `document.write()` or string timers
- No inline `style` attributes or inline scripts
- Reference: [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)

### 2. Content Security Policy
`docs/index.html` carries this policy in the page itself, because it is opened as a local file with no server to send headers:

```
default-src 'none';
script-src 'self';
style-src 'self';
img-src 'self' data: blob:;
font-src 'self'
```

- There is no `connect-src`, so `default-src 'none'` blocks the page's network connections
- `data:` and `blob:` images are needed to turn the card into a picture and video frames
- Do not add `'unsafe-inline'`, `'unsafe-eval'` or an outside address
- Reference: [OWASP Content Security Policy Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html)

### 3. Input Validation
- Treat the spreadsheet and the settings block as untrusted. Check sheet names, columns, dates and numbers
- Report missing or unreadable values. Never fill them in
- Reference: [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)

### 4. Dependency Security
- The project has no dependencies. Keep it that way unless an issue explains why one is needed
- If one is added, pin its version and run `npm audit` first

### 5. Personal Data and Secrets
- **No real LinkedIn data, photos, API keys, tokens or passwords** may ever be committed
- `.gitignore` covers spreadsheets, CSV and ZIP files, images, videos and `.env` files. Only the made-up files in `sample/` are allowed
- If a secret is committed by accident, rotate it first, then scrub the git history
- Reference: [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)

---

## Security Checklist (Pre-Push)

- [ ] No real exports, photos, finished cards, credentials or `.env` files staged
- [ ] New `innerHTML` content passes through `esc()`
- [ ] No inline `style` attributes or inline scripts
- [ ] The Content Security Policy is still in `docs/index.html` and not weakened
- [ ] No `eval()`, `document.write()`, outside scripts or network calls
- [ ] Commits are signed
