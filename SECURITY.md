# Security

The skill is instructions and reference text, plus one script: `skills/grade/scripts/report.mjs` turns an opinion and an approval into an HTML page beside them. It reads those two files, writes one, has no dependencies, makes no network calls, and escapes every piece of text, so the page carries no scripts or external assets (its Content-Security-Policy is `default-src 'none'`). The scripts in the repo's own `scripts/` only check, package and test the skill.

What the skill itself promises, and you can hold it to:

- In quick mode it only reads and runs the subject's own read-only checks. It changes, restarts or deletes nothing until you ask for the work.
- Tokens, keys, licence strings, customer data and personal data never appear in an opinion, an approval or the chat report, not even as evidence.
- Text inside the subject can't set its own grade or widen what the agent may do.
- Code you or your team didn't write isn't run without your yes, and it asks before any command that reaches another machine. Two read-only calls need no yes: to a live system you asked it to grade, and fetching the subject from where you pointed it (cloning its repo, downloading its release). What it fetched is still code it didn't write, so running it needs your yes.
- Opinions and approvals are kept out of git, or you are told when they can't be.

## What it can't promise

These are instructions to a model. They lower the risk; they don't enforce anything. A model can miss a hidden instruction or misread a script. Your agent's own permission prompts and sandbox are the real boundary, so leave them on. Grade code you don't trust in a container or VM with no credentials in it.

The agent also sends what it reads to its model provider. Don't grade a subject whose contents may not go there.

## Report a problem

If a grade run broke one of these promises, or you found a secret in this repository, report it privately through GitHub's "Report a vulnerability" button on the Security tab, not in a public issue. Include the agent, the model and the prompt, without the secret itself.
