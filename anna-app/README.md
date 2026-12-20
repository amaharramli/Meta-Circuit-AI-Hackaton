# Scheme AI — Anna App

Breadboard photo -> AI circuit diagnosis, running on Anna models via `anna.llm.complete` (image input).

- `bundle/` static UI (no build step)
- No executa: all AI calls go through the host LLM API, billed to the user's Anna credits.

```bash
anna-app validate --strict
anna-app apps publish   # push + cut
anna-app apps submit-review
```
